/**
 * hf_media: TTS, image, BGM and probing for the active episode.
 *
 * The tool only produces ordinary files under composition/assets/ and short
 * metadata; the composition remains the single HyperFrames source of truth.
 */
import { createHash } from "node:crypto";
import fsp from "node:fs/promises";
import path from "node:path";
import { Type } from "typebox";
import { readAccountStyle, resolveCanvasForProject } from "../account.ts";
import type { AgentToolResult, ToolDefinition } from "../extensions/types.ts";
import { readCredits, upsertCredit, writeCredits } from "../media/credits.ts";
import { appendImageStyle, generateImage as generateImageImpl } from "../media/image.ts";
import { readBgmCatalog, selectTrack, trackFile } from "../media/bgm.ts";
import { getMediaConfig } from "../media/config.ts";
import { probeMedia as probeMediaImpl, transcodeBgm as transcodeBgmImpl } from "../media/probe.ts";
import {
	aspectRatioFromCanvas,
	ensureAssetsDir,
	hashInput,
	isFile,
	planDuration,
	readManifest,
	relativeAssetPath,
	resolveAssetPath,
	resolveMediaProject,
	resolveProbePath,
	writeManifest,
	type MediaProject,
} from "../media/project.ts";
import { synthesizeSpeech as synthesizeSpeechImpl } from "../media/tts.ts";
import {
	MediaError,
	type MediaFailure,
	type MediaManifest,
	type ProbeResult,
} from "../media/types.ts";

const TTS_MAX_LINES = 50;
const TTS_MAX_CHARS = 20_000;
const IMAGE_MAX_PROMPTS = 4;
const PROBE_MAX_PATHS = 50;

const mediaLineSchema = Type.Object({
	id: Type.String({ pattern: "^[a-zA-Z0-9_-]{1,64}$" }),
	text: Type.String({ minLength: 1, maxLength: 2000 }),
	voice: Type.Optional(Type.String({ maxLength: 120 })),
	speed: Type.Optional(Type.Number({ minimum: 0.5, maximum: 2 })),
});

const mediaImageSchema = Type.Object({
	id: Type.String({ pattern: "^[a-zA-Z0-9_-]{1,64}$" }),
	prompt: Type.String({ minLength: 1, maxLength: 2000 }),
	out: Type.Optional(Type.String({ maxLength: 200 })),
	aspectRatio: Type.Optional(Type.String({ maxLength: 16 })),
	size: Type.Optional(Type.String({ maxLength: 16 })),
});

const mediaImportSchema = Type.Object({
	id: Type.Optional(Type.String({ pattern: "^[a-zA-Z0-9_-]{1,64}$" })),
	from: Type.String({ minLength: 1, maxLength: 1000, description: "Source file: absolute, or relative to the project" }),
	to: Type.Optional(
		Type.String({ maxLength: 200, description: "Destination under composition/assets/, e.g. assets/news/a.jpg" }),
	),
	source: Type.Optional(Type.String({ maxLength: 300, description: "Publisher or author, e.g. 中新网" })),
	url: Type.Optional(Type.String({ maxLength: 2000, description: "Original article or asset URL" })),
	license: Type.Optional(Type.String({ maxLength: 300, description: "License or usage note" })),
	note: Type.Optional(Type.String({ maxLength: 500 })),
});

const mediaSchema = Type.Object({
	action: Type.Union([
		Type.Literal("tts"),
		Type.Literal("image"),
		Type.Literal("music"),
		Type.Literal("probe"),
		Type.Literal("import"),
	]),
	lines: Type.Optional(Type.Array(mediaLineSchema, { maxItems: TTS_MAX_LINES })),
	voice: Type.Optional(Type.String({ maxLength: 120 })),
	speed: Type.Optional(Type.Number({ minimum: 0.5, maximum: 2 })),
	prompts: Type.Optional(Type.Array(mediaImageSchema, { maxItems: IMAGE_MAX_PROMPTS })),
	imports: Type.Optional(Type.Array(mediaImportSchema, { maxItems: 20 })),
	track: Type.Optional(Type.String({ maxLength: 120 })),
	query: Type.Optional(Type.String({ maxLength: 200 })),
	duration: Type.Optional(Type.Number({ minimum: 0, maximum: 3600 })),
	out: Type.Optional(Type.String({ maxLength: 200 })),
	paths: Type.Optional(Type.Array(Type.String({ maxLength: 300 }), { maxItems: PROBE_MAX_PATHS })),
	overwrite: Type.Optional(Type.Boolean()),
});

export type MediaImport = {
	id?: string;
	from: string;
	to?: string;
	source?: string;
	url?: string;
	license?: string;
	note?: string;
};

export type MediaInput = {
	action: "tts" | "image" | "music" | "probe" | "import";
	lines?: Array<{ id: string; text: string; voice?: string; speed?: number }>;
	voice?: string;
	speed?: number;
	prompts?: Array<{ id: string; prompt: string; out?: string; aspectRatio?: string; size?: string }>;
	imports?: MediaImport[];
	track?: string;
	query?: string;
	duration?: number;
	out?: string;
	paths?: string[];
	overwrite?: boolean;
};

export type MediaDeps = {
	synthesizeSpeech?: typeof synthesizeSpeechImpl;
	generateImage?: typeof generateImageImpl;
	probe?: typeof probeMediaImpl;
	transcodeBgm?: typeof transcodeBgmImpl;
};

type MediaFile = {
	id?: string;
	path: string;
	duration?: number;
	bytes?: number;
	width?: number;
	height?: number;
	skipped?: boolean;
};

export function createMediaToolDefinition(
	cwd: string,
	deps: MediaDeps = {},
): ToolDefinition<typeof mediaSchema, unknown> {
	const synthesizeSpeech = deps.synthesizeSpeech ?? synthesizeSpeechImpl;
	const generateImage = deps.generateImage ?? generateImageImpl;
	const probe = deps.probe ?? probeMediaImpl;
	const transcodeBgm = deps.transcodeBgm ?? transcodeBgmImpl;

	return {
		name: "hf_media",
		label: "HyperFrames media",
		description:
			"Generate or select media for the active episode: tts (batch narration and real durations), image (batch images), music (account BGM library, loop/trim), probe (ffprobe metadata), import (copy external media and record provenance). Files go under composition/assets/.",
		promptSnippet: "Generate narration, images and BGM for the composition",
		promptGuidelines: [
			"Run hf_media action=tts once with the whole script; use the returned durations for data-start/data-duration.",
			"Run hf_media action=image with up to 4 prompts; files land in composition/assets/img/ and paths are relative to composition/.",
			"Run hf_media action=music with track or query after narration; duration defaults to plan.md duration.",
			"Use hf_media action=probe to read real duration/hasAudio before writing audio tags.",
			"After downloading news photos or other external media, run hf_media action=import with source/url/license so assets/credits.json stays complete.",
			"Output paths must stay under composition/assets/; never write outside the project.",
		],
		parameters: mediaSchema,
		async execute(_toolCallId, params: MediaInput): Promise<AgentToolResult<unknown>> {
			try {
				const project = resolveMediaProject(cwd);
				const config = getMediaConfig();
				const style = project.workspace.account ? readAccountStyle(project.workspace.account.dir) : undefined;
				const manifest = await readManifest(project);
				const overwrite = params.overwrite === true;

				if (params.action === "tts") {
					return await runTts(project, manifest, style, params, config, overwrite, { synthesizeSpeech, probe });
				}
				if (params.action === "image") {
					return await runImage(project, manifest, style, params, config, overwrite, { generateImage, probe });
				}
				if (params.action === "music") {
					return await runMusic(project, manifest, params, config, overwrite, { transcodeBgm, probe });
				}
				if (params.action === "import") {
					return await runImport(project, params);
				}
				return await runProbe(project, params, { probe });
			} catch (error) {
				return errorResult(error, params.action);
			}
		},
	};
}

// ---------------------------------------------------------------------------
// tts
// ---------------------------------------------------------------------------

async function runTts(
	project: MediaProject,
	manifest: MediaManifest,
	style: ReturnType<typeof readAccountStyle>,
	params: MediaInput,
	config: ReturnType<typeof getMediaConfig>,
	overwrite: boolean,
	deps: Pick<Required<MediaDeps>, "synthesizeSpeech" | "probe">,
): Promise<AgentToolResult<unknown>> {
	const lines = params.lines ?? [];
	if (lines.length === 0) throw new MediaError("MEDIA_INVALID_ARGS", "tts requires lines");
	if (lines.length > TTS_MAX_LINES) throw new MediaError("MEDIA_INVALID_ARGS", `at most ${TTS_MAX_LINES} lines`);
	const ids = new Set<string>();
	let totalChars = 0;
	for (const line of lines) {
		if (ids.has(line.id)) throw new MediaError("MEDIA_INVALID_ARGS", `duplicate line id: ${line.id}`);
		ids.add(line.id);
		const text = line.text.trim();
		if (!text) throw new MediaError("MEDIA_INVALID_ARGS", `empty text for ${line.id}`);
		totalChars += text.length;
	}
	if (totalChars > TTS_MAX_CHARS) throw new MediaError("MEDIA_INVALID_ARGS", `script exceeds ${TTS_MAX_CHARS} characters`);

	const defaultVoice = params.voice?.trim() || style?.voice?.trim() || config.tts.voice;
	const defaultSpeed = params.speed ?? 1;
	await ensureAssetsDir(project);
	manifest.voice ??= {};

	const outcomes = await mapLimit(lines, 2, async (line) => {
		const voice = line.voice?.trim() || defaultVoice;
		const speed = line.speed ?? defaultSpeed;
		const text = line.text.trim();
		const relative = `assets/voice/${line.id}.mp3`;
		const absolute = resolveAssetPath(project, relative);
		const hash = hashInput({
			kind: "tts",
			provider: config.tts.provider,
			model: config.tts.model,
			voice,
			speed,
			text,
		});
		const existing = manifest.voice?.[line.id];

		if (!overwrite && existing?.hash === hash && isFile(absolute)) {
			return {
				file: {
					id: line.id,
					path: relativeAssetPath(project, absolute),
					duration: existing.duration,
					bytes: await fsp.stat(absolute).then((stat) => stat.size).catch(() => undefined),
					skipped: true,
				} satisfies MediaFile,
			};
		}

		try {
			await deps.synthesizeSpeech(config.tts, { text, voice, speed, out: absolute, timeoutMs: config.tts.timeoutMs });
			const probed = await deps.probe(absolute);
			if (!probed.hasAudio || !probed.duration) {
				throw new MediaError("MEDIA_TTS_FAILED", "generated file has no readable audio duration");
			}
			const bytes = await fsp.stat(absolute).then((stat) => stat.size).catch(() => undefined);
			manifest.voice![line.id] = {
				path: relativeAssetPath(project, absolute),
				hash,
				duration: probed.duration,
				voice,
				speed,
				textChars: text.length,
			};
			return {
				file: {
					id: line.id,
					path: relativeAssetPath(project, absolute),
					duration: probed.duration,
					...(bytes !== undefined ? { bytes } : {}),
					skipped: false,
				} satisfies MediaFile,
			};
		} catch (error) {
			return { failure: failureOf(line.id, error, "MEDIA_TTS_FAILED") };
		}
	});

	const files: MediaFile[] = [];
	const failed: MediaFailure[] = [];
	for (const outcome of outcomes) {
		if (outcome.file) files.push(outcome.file);
		if (outcome.failure) failed.push(outcome.failure);
	}
	await writeManifest(project, manifest);
	const totalDuration = files.reduce((sum, file) => sum + (file.duration ?? 0), 0);
	const ok = files.length > 0;
	const details = { ok, action: "tts", totalDuration, files, failed };
	const linesOut = [
		`tts ${ok ? "ok" : "failed"}: ${files.length}/${lines.length}, total ${round(totalDuration)}s`,
		...files.map(
			(file) =>
				`${file.id} ${round(file.duration ?? 0)}s ${file.path}${file.skipped ? " (skipped)" : ""}${file.bytes !== undefined ? ` ${Math.round(file.bytes / 1024)}KB` : ""}`,
		),
		...failed.map((failure) => `${failure.id} FAILED ${failure.code}: ${failure.message}`),
	];
	return result(linesOut.join("\n"), details, !ok);
}

// ---------------------------------------------------------------------------
// image
// ---------------------------------------------------------------------------

async function runImage(
	project: MediaProject,
	manifest: MediaManifest,
	style: ReturnType<typeof readAccountStyle>,
	params: MediaInput,
	config: ReturnType<typeof getMediaConfig>,
	overwrite: boolean,
	deps: Pick<Required<MediaDeps>, "generateImage" | "probe">,
): Promise<AgentToolResult<unknown>> {
	const prompts = params.prompts ?? [];
	if (prompts.length === 0) throw new MediaError("MEDIA_INVALID_ARGS", "image requires prompts");
	if (prompts.length > IMAGE_MAX_PROMPTS) throw new MediaError("MEDIA_INVALID_ARGS", `at most ${IMAGE_MAX_PROMPTS} prompts`);
	const ids = new Set<string>();
	for (const item of prompts) {
		if (ids.has(item.id)) throw new MediaError("MEDIA_INVALID_ARGS", `duplicate prompt id: ${item.id}`);
		ids.add(item.id);
	}
	await ensureAssetsDir(project);
	manifest.images ??= {};

	const files: MediaFile[] = [];
	const failed: MediaFailure[] = [];
	for (const item of prompts) {
		const out = item.out?.trim() || `assets/img/${item.id}`;
		const target = resolveAssetPath(project, out);
		const canvas = resolveCanvasForProject(project.projectDir, style);
		const aspectRatio = item.aspectRatio?.trim() || aspectRatioFromCanvas(canvas);
		const size = item.size?.trim() || config.image.size;
		const prompt = appendImageStyle(item.prompt.trim(), style?.imageStyle);
		const hash = hashInput({
			kind: "image",
			provider: config.image.provider,
			model: config.image.model,
			prompt,
			aspectRatio,
			size,
		});
		const existing = manifest.images?.[item.id];
		const existingPath = existing ? resolveAssetPath(project, existing.path) : undefined;

		if (!overwrite && existing?.hash === hash && existingPath && isFile(existingPath)) {
			files.push({
				id: item.id,
				path: existing.path,
				...(existing.width !== undefined ? { width: existing.width } : {}),
				...(existing.height !== undefined ? { height: existing.height } : {}),
				bytes: await fsp.stat(existingPath).then((stat) => stat.size).catch(() => undefined),
				skipped: true,
			});
			continue;
		}

		try {
			const generated = await deps.generateImage(config.image, prompt, {
				aspectRatio,
				size,
				timeoutMs: config.image.timeoutMs,
			});
			const finalPath = withExtension(target, generated.extension);
			await fsp.mkdir(path.dirname(finalPath), { recursive: true });
			await fsp.writeFile(finalPath, generated.data);
			const probed = await deps.probe(finalPath).catch(() => undefined);
			const bytes = await fsp.stat(finalPath).then((stat) => stat.size).catch(() => undefined);
			const relative = relativeAssetPath(project, finalPath);
			manifest.images![item.id] = {
				path: relative,
				hash,
				model: config.image.model,
				...(aspectRatio ? { aspectRatio } : {}),
				...(probed?.width !== undefined ? { width: probed.width } : {}),
				...(probed?.height !== undefined ? { height: probed.height } : {}),
			};
			files.push({
				id: item.id,
				path: relative,
				...(probed?.width !== undefined ? { width: probed.width } : {}),
				...(probed?.height !== undefined ? { height: probed.height } : {}),
				...(bytes !== undefined ? { bytes } : {}),
				skipped: false,
			});
		} catch (error) {
			failed.push(failureOf(item.id, error, "MEDIA_IMAGE_FAILED"));
		}
	}

	await writeManifest(project, manifest);
	if (files.length > 0) {
		try {
			const credits = await readCredits(project.compositionDir);
			for (const file of files) {
				const absolute = resolveAssetPath(project, file.path);
				const bytes = await fsp.readFile(absolute).catch(() => undefined);
				if (!bytes) continue;
				upsertCredit(credits, {
					path: file.path,
					sha256: createHash("sha256").update(bytes).digest("hex"),
					bytes: bytes.length,
					source: "hf_media image",
					note: `model=${config.image.model}`,
					importedAt: new Date().toISOString(),
				});
			}
			await writeCredits(project.compositionDir, credits);
		} catch {
			// Provenance is auxiliary; never fail a successful image run over it.
		}
	}
	const ok = files.length > 0;
	const details = { ok, action: "image", files, failed };
	const lines = [
		`image ${ok ? "ok" : "failed"}: ${files.length}/${prompts.length}`,
		...files.map(
			(file) =>
				`${file.id} ${file.path}${file.width && file.height ? ` ${file.width}x${file.height}` : ""}${file.skipped ? " (skipped)" : ""}`,
		),
		...failed.map((failure) => `${failure.id} FAILED ${failure.code}: ${failure.message}`),
	];
	return result(lines.join("\n"), details, !ok);
}

// ---------------------------------------------------------------------------
// music
// ---------------------------------------------------------------------------

async function runMusic(
	project: MediaProject,
	manifest: MediaManifest,
	params: MediaInput,
	config: ReturnType<typeof getMediaConfig>,
	overwrite: boolean,
	deps: Pick<Required<MediaDeps>, "transcodeBgm" | "probe">,
): Promise<AgentToolResult<unknown>> {
	const catalog = readBgmCatalog(project.workspace, config.bgm);
	if (!params.track?.trim() && !params.query?.trim()) {
		const tracks = catalog.tracks.map((track) => ({
			id: track.id,
			file: track.file,
			mood: track.mood,
			...(track.bpm !== undefined ? { bpm: track.bpm } : {}),
			...(track.duration !== undefined ? { duration: track.duration } : {}),
		}));
		const details = { ok: true, action: "music", mode: "list", tracks };
		return result(
			tracks.length > 0
				? `tracks: ${tracks.map((track) => track.id).join(", ")}`
				: `no BGM tracks in ${catalog.dir}`,
			details,
		);
	}

	const track = selectTrack(catalog, { track: params.track, query: params.query });
	const source = trackFile(catalog, track);
	const duration = params.duration ?? planDuration(project.projectDir) ?? voiceTotal(manifest);
	if (!duration || !Number.isFinite(duration) || duration <= 0) {
		throw new MediaError(
			"MEDIA_INVALID_ARGS",
			"music needs duration; pass duration or set it in plan.md",
		);
	}
	const out = params.out?.trim() || "assets/audio/bgm.mp3";
	const target = resolveAssetPath(project, out);
	const hash = hashInput({ kind: "music", track: track.id, source: track.file, duration });
	const existing = manifest.bgm;
	if (!overwrite && existing?.hash === hash && isFile(target)) {
		return result(
			`bgm ${track.id} ${round(existing.duration)}s ${existing.path} (skipped)`,
			{
				ok: true,
				action: "music",
				mode: "pick",
				track: track.id,
				path: existing.path,
				duration: existing.duration,
				skipped: true,
			},
		);
	}

	await fsp.mkdir(path.dirname(target), { recursive: true });
	await deps.transcodeBgm(source, target, duration);
	const probed = await deps.probe(target);
	const sourceDuration = track.duration ?? (await deps.probe(source).catch(() => undefined))?.duration;
	const actualDuration = probed.duration ?? duration;
	const relative = relativeAssetPath(project, target);
	manifest.bgm = { path: relative, track: track.id, duration: actualDuration, hash };
	await writeManifest(project, manifest);
	const details = {
		ok: true,
		action: "music",
		mode: "pick",
		track: track.id,
		path: relative,
		duration: actualDuration,
		...(sourceDuration !== undefined ? { sourceDuration } : {}),
		looped: sourceDuration !== undefined && duration > sourceDuration,
	};
	return result(
		`bgm ${track.id} -> ${relative} ${round(actualDuration)}s${details.looped ? " (looped)" : ""}`,
		details,
	);
}

// ---------------------------------------------------------------------------
// probe
// ---------------------------------------------------------------------------

async function runProbe(
	project: MediaProject,
	params: MediaInput,
	deps: Pick<Required<MediaDeps>, "probe">,
): Promise<AgentToolResult<unknown>> {
	const paths = params.paths ?? [];
	if (paths.length === 0) throw new MediaError("MEDIA_INVALID_ARGS", "probe requires paths");
	if (paths.length > PROBE_MAX_PATHS) throw new MediaError("MEDIA_INVALID_ARGS", `at most ${PROBE_MAX_PATHS} paths`);

	const files: Array<ProbeResult & { path: string }> = [];
	const failed: MediaFailure[] = [];
	for (const input of paths) {
		try {
			const absolute = resolveProbePath(project, input);
			const probed = await deps.probe(absolute);
			files.push({
				...probed,
				path: relativeOrAbsolute(project, absolute),
			});
		} catch (error) {
			failed.push(failureOf(input, error, "MEDIA_PROBE_FAILED"));
		}
	}
	const ok = files.length > 0;
	const details = { ok, action: "probe", files, failed };
	const lines = [
		`probe ${ok ? "ok" : "failed"}: ${files.length}/${paths.length}`,
		...files.map(
			(file) =>
				`${file.path} ${file.duration !== undefined ? `${round(file.duration)}s` : "?"} audio=${file.hasAudio ? "yes" : "no"}${file.codec ? ` ${file.codec}` : ""}${file.sampleRate ? ` ${file.sampleRate}Hz` : ""}${file.channels ? ` ${file.channels}ch` : ""}${file.width && file.height ? ` ${file.width}x${file.height}` : ""}`,
		),
		...failed.map((failure) => `${failure.id} FAILED ${failure.code}: ${failure.message}`),
	];
	return result(lines.join("\n"), details, !ok);
}

// ---------------------------------------------------------------------------
// import
// ---------------------------------------------------------------------------

async function runImport(project: MediaProject, params: MediaInput): Promise<AgentToolResult<unknown>> {
	const imports = params.imports ?? [];
	if (imports.length === 0) throw new MediaError("MEDIA_INVALID_ARGS", "import requires imports");
	await ensureAssetsDir(project);
	const credits = await readCredits(project.compositionDir);
	const files: Array<{ id?: string; path: string; sha256: string; bytes: number; skipped: boolean }> = [];
	const failed: MediaFailure[] = [];

	for (const item of imports) {
		const id = item.id ?? item.from;
		try {
			const sourcePath = path.isAbsolute(item.from)
				? item.from
				: path.resolve(project.projectDir, item.from);
			const stat = await fsp.stat(sourcePath);
			if (!stat.isFile()) throw new MediaError("MEDIA_IMPORT_FAILED", `not a file: ${sourcePath}`);
			const bytes = await fsp.readFile(sourcePath);
			const sha256 = createHash("sha256").update(bytes).digest("hex");

			let to = item.to?.trim() || `assets/images/${path.basename(sourcePath)}`;
			if (!to.startsWith("assets/")) to = `assets/${to}`;
			let target = resolveAssetPath(project, to);
			if (isFile(target)) {
				const existing = createHash("sha256").update(await fsp.readFile(target)).digest("hex");
				if (existing !== sha256) {
					const extension = path.extname(to);
					to = `${to.slice(0, to.length - extension.length)}-${sha256.slice(0, 8)}${extension}`;
					target = resolveAssetPath(project, to);
				}
			}
			await fsp.mkdir(path.dirname(target), { recursive: true });
			if (path.resolve(sourcePath) !== path.resolve(target)) {
				await fsp.copyFile(sourcePath, target);
			}

			const relative = relativeAssetPath(project, target);
			upsertCredit(credits, {
				path: relative,
				sha256,
				bytes: bytes.length,
				...(item.source?.trim() ? { source: item.source.trim() } : {}),
				...(item.url?.trim() ? { url: item.url.trim() } : {}),
				...(item.license?.trim() ? { license: item.license.trim() } : {}),
				...(item.note?.trim() ? { note: item.note.trim() } : {}),
				importedAt: new Date().toISOString(),
			});
			files.push({ id: item.id, path: relative, sha256, bytes: bytes.length, skipped: false });
		} catch (error) {
			failed.push(failureOf(id, error, "MEDIA_IMPORT_FAILED"));
		}
	}

	await writeCredits(project.compositionDir, credits);
	const ok = files.length > 0;
	const details = { ok, action: "import", files, failed, credits: "assets/credits.json" };
	const lines = [
		`import ${ok ? "ok" : "failed"}: ${files.length}/${imports.length}`,
		...files.map((file) => `${file.path} ${Math.round(file.bytes / 1024)}KB sha256:${file.sha256.slice(0, 12)}`),
		...failed.map((failure) => `${failure.id} FAILED ${failure.code}: ${failure.message}`),
	];
	return result(lines.join("\n"), details, !ok);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function result(summary: string, data: unknown, isError = false): AgentToolResult<unknown> {
	return {
		content: [{ type: "text", text: summary }],
		details: data,
		structuredContent: data as never,
		...(isError ? { isError: true } : {}),
	};
}

function errorResult(error: unknown, action: string): AgentToolResult<unknown> {
	const failure = failureOf(action, error, "MEDIA_INVALID_ARGS");
	return result(`${failure.code}: ${failure.message}`, { ok: false, action, failed: [failure] }, true);
}

function failureOf(id: string, error: unknown, fallback: string): MediaFailure {
	if (error instanceof MediaError) {
		return { id, code: error.code, message: error.message.slice(error.code.length + 2) };
	}
	const message = error instanceof Error ? error.message : String(error);
	return { id, code: fallback, message: truncate(message, 200) };
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
	const results = new Array<R>(items.length);
	let next = 0;
	const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (true) {
			const index = next++;
			if (index >= items.length) return;
			results[index] = await fn(items[index], index);
		}
	});
	await Promise.all(workers);
	return results;
}

function withExtension(target: string, extension: string): string {
	const current = path.extname(target);
	return current ? `${target.slice(0, -current.length)}${extension}` : `${target}${extension}`;
}

function voiceTotal(manifest: MediaManifest): number | undefined {
	const values = Object.values(manifest.voice ?? {}).map((entry) => entry.duration);
	const total = values.reduce((sum, duration) => sum + duration, 0);
	return total > 0 ? total : undefined;
}

function relativeOrAbsolute(project: MediaProject, absolute: string): string {
	const relative = path.relative(project.projectDir, absolute);
	return relative.startsWith("..") || path.isAbsolute(relative)
		? absolute.split(path.sep).join("/")
		: relative.split(path.sep).join("/");
}

function round(value: number): string {
	return (Math.round(value * 100) / 100).toFixed(2).replace(/\.?0+$/, "");
}

function truncate(value: string, limit: number): string {
	const text = value.trim();
	return text.length > limit ? `${text.slice(0, limit)}…` : text;
}