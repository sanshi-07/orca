import fs from "node:fs/promises";
import path from "node:path";
import { execCommand } from "../exec.ts";
import { isFile } from "./project.ts";
import { MediaError, type ProbeResult } from "./types.ts";

type ProbeStream = {
	codec_type?: string;
	codec_name?: string;
	sample_rate?: string;
	channels?: number;
	width?: number;
	height?: number;
	duration?: string;
};

type ProbeJson = {
	streams?: ProbeStream[];
	format?: { duration?: string };
};

async function findTool(envName: string, command: string): Promise<string> {
	const override = process.env[envName]?.trim().replace(/^"(.*)"$/, "$1");
	if (override && isFile(override)) return override;

	const candidates = process.platform === "win32" ? [command, `${command}.exe`] : [command];
	for (const candidate of candidates) {
		const result = await execCommand(candidate, ["-version"], process.cwd(), { timeout: 5_000 }).catch(() => undefined);
		if (result?.code === 0) return candidate;
	}
	throw new MediaError(
		"MEDIA_FFMPEG_MISSING",
		`${command} not found; install ffmpeg or set ${envName}`,
	);
}

export async function findFfprobe(): Promise<string> {
	return findTool("HYPERFRAMES_FFPROBE_PATH", "ffprobe");
}

export async function findFfmpeg(): Promise<string> {
	return findTool("HYPERFRAMES_FFMPEG_PATH", "ffmpeg");
}

export async function probeMedia(file: string): Promise<ProbeResult> {
	if (!isFile(file)) {
		throw new MediaError("MEDIA_PROBE_FAILED", `file not found: ${file}`);
	}
	const ffprobe = await findFfprobe();
	const result = await execCommand(
		ffprobe,
		["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file],
		process.cwd(),
		{ timeout: 30_000 },
	);
	if (result.code !== 0) {
		throw new MediaError("MEDIA_PROBE_FAILED", truncate(result.stderr || result.stdout, 200));
	}

	let parsed: ProbeJson;
	try {
		parsed = JSON.parse(result.stdout) as ProbeJson;
	} catch {
		throw new MediaError("MEDIA_PROBE_FAILED", "ffprobe returned invalid JSON");
	}

	const streams = parsed.streams ?? [];
	const audio = streams.find((stream) => stream.codec_type === "audio");
	const video = streams.find((stream) => stream.codec_type === "video");
	const duration = Number(audio?.duration ?? video?.duration ?? parsed.format?.duration);

	return {
		path: file,
		...(Number.isFinite(duration) && duration > 0 ? { duration } : {}),
		hasAudio: Boolean(audio),
		...(audio?.codec_name ? { codec: audio.codec_name } : {}),
		...(audio?.sample_rate ? { sampleRate: Number(audio.sample_rate) } : {}),
		...(audio?.channels !== undefined ? { channels: audio.channels } : {}),
		...(video?.width !== undefined ? { width: video.width } : {}),
		...(video?.height !== undefined ? { height: video.height } : {}),
	};
}

/** Loop or trim a BGM source to the requested duration. */
export async function transcodeBgm(source: string, target: string, duration: number): Promise<void> {
	const ffmpeg = await findFfmpeg();
	const temp = path.join(path.dirname(target), `.${path.basename(target)}.tmp-${process.pid}-${Date.now()}.mp3`);
	await fs.mkdir(path.dirname(target), { recursive: true });
	try {
		const result = await execCommand(
			ffmpeg,
			[
				"-nostdin",
				"-v",
				"error",
				"-stream_loop",
				"-1",
				"-i",
				source,
				"-t",
				String(duration),
				"-c:a",
				"libmp3lame",
				"-b:a",
				"192k",
				temp,
			],
			process.cwd(),
			{ timeout: 60_000 },
		);
		if (result.code !== 0) {
			throw new MediaError("MEDIA_LOOP_FAILED", truncate(result.stderr || result.stdout, 200));
		}
		await fs.rename(temp, target);
	} finally {
		await fs.rm(temp, { force: true }).catch(() => undefined);
	}
}

function truncate(value: string, limit: number): string {
	const text = value.trim();
	return text.length > limit ? `${text.slice(0, limit)}…` : text;
}