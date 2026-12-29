/**
 * HyperFrames tools.
 *
 * These are first-class built-in tools of this agent, not an extension: the
 * agent exists to author `composition/index.html`, so verifying and rendering
 * that composition are part of the host. They are read-only diagnostics plus a
 * render action; source edits still go through read/write/edit.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { accessSync, existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Type } from "typebox";
import { checkAccount, resolveAccountContext } from "../account.ts";
import { getPackageDir, getPackageJsonPath } from "../../config.ts";
import { execCommand } from "../exec.ts";
import { checkCreditsCoverage } from "../media/credits.ts";
import { findFfmpeg, probeMedia } from "../media/probe.ts";
import { getActiveWorkspace } from "../workspace.ts";
import { resizeImage } from "../../utils/image-resize.ts";
import type { AgentToolResult, ToolDefinition } from "../extensions/types.ts";
import { type TypeBoxAgentTool, wrapToolDefinition } from "./tool-definition-wrapper.ts";

const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;
const MAX_OUTPUT_CHARS = 8_000;
const MAX_ERRORS = 8;
const MAX_FRAMES = 3;
const MESSAGE_CHARS = 160;

// ---------------------------------------------------------------------------
// CLI runner
// ---------------------------------------------------------------------------

interface ProcessResult {
	code: number;
	stdout: string;
	stderr: string;
}

function defaultHyperframesBin(): string {
	const pkgDir = getPackageDir();
	const sibling = path.join(pkgDir, "..", "hyperframes", "bin", "hyperframes.mjs");
	if (existsSync(sibling)) return sibling;
	// Source runs resolve packageDir to src/orca; walk up to the workspace packages directory.
	let dir = pkgDir;
	for (let i = 0; i < 4; i++) {
		dir = path.dirname(dir);
		const candidate = path.join(dir, "hyperframes", "bin", "hyperframes.mjs");
		if (existsSync(candidate)) return candidate;
	}
	return sibling;
}

function hyperframesBin(): string {
	const override = process.env.VIDEO_OPS_HYPERFRAMES_BIN?.trim();
	if (override) return override;
	const dir = process.env.ORCA_HYPERFRAMES_DIR?.trim();
	if (dir) return path.join(dir, "bin", "hyperframes.mjs");
	return defaultHyperframesBin();
}

export function hyperframesAvailability(): { ok: true; bin: string } | { ok: false; bin: string; message: string } {
	const bin = hyperframesBin();
	if (existsSync(bin)) return { ok: true, bin };
	return {
		ok: false,
		bin,
		message: `HYPERFRAMES_UNAVAILABLE: HyperFrames CLI not found at ${bin}; set VIDEO_OPS_HYPERFRAMES_BIN to bin/hyperframes.mjs or ORCA_HYPERFRAMES_DIR to the hyperframes package directory`,
	};
}

function browserPath(): string | undefined {
	const override = process.env.VIDEO_OPS_BROWSER_PATH ?? process.env.HYPERFRAMES_BROWSER_PATH;
	if (override) return override;
	const candidates =
		process.platform === "win32"
			? [
					path.join(process.env.ProgramFiles ?? "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
					path.join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
					path.join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe"),
				]
			: process.platform === "darwin"
				? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
				: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
	return candidates.find((candidate) => {
		if (candidate.length === 0) return false;
		try {
			accessSync(candidate);
			return true;
		} catch {
			return false;
		}
	});
}

function renderTimeoutMs(): number {
	const configured = Number(process.env.VIDEO_OPS_RENDER_TIMEOUT_MS);
	return Number.isFinite(configured) && configured > 0 ? configured : 15 * 60_000;
}

/** Long films need more than the 15-minute floor; scale with authored duration. */
function renderTimeoutFor(html: string): number {
	const duration = Number(/data-duration\s*=\s*["']([0-9.]+)["']/i.exec(html)?.[1]);
	const base = renderTimeoutMs();
	if (!Number.isFinite(duration) || duration <= 0) return base;
	return Math.min(60 * 60_000, Math.max(base, Math.ceil(duration * 5_000)));
}

function compositionMeta(html: string): { duration?: number; width?: number; height?: number } {
	const attr = (name: string): number | undefined => {
		const value = Number(new RegExp(`\\b${name}\\s*=\\s*["']([0-9.]+)["']`, "i").exec(html)?.[1]);
		return Number.isFinite(value) && value > 0 ? value : undefined;
	};
	return { duration: attr("data-duration"), width: attr("data-width"), height: attr("data-height") };
}

export async function runHyperframes(args: string[], cwd: string, timeoutMs = renderTimeoutMs()): Promise<ProcessResult> {
	const available = hyperframesAvailability();
	if (!available.ok) return { code: 127, stdout: "", stderr: available.message };
	const bin = available.bin;
	const browser = browserPath();
	return new Promise<ProcessResult>((resolve, reject) => {
		const child = spawn(process.execPath, [bin, ...args], {
			cwd,
			windowsHide: true,
			shell: false,
			env: {
				...process.env,
				PWD: cwd,
				NO_COLOR: "1",
				...(browser ? { HYPERFRAMES_BROWSER_PATH: browser } : {}),
			},
		});
		let stdout = "";
		let stderr = "";
		let settled = false;
		const append = (current: string, chunk: Buffer): string =>
			current.length >= MAX_OUTPUT_BYTES ? current : current + chunk.toString();
		const timer = setTimeout(() => {
			if (settled) return;
			settled = true;
			child.kill("SIGKILL");
			reject(new Error(`hyperframes timed out after ${timeoutMs}ms`));
		}, timeoutMs);
		child.stdout.on("data", (chunk: Buffer) => {
			stdout = append(stdout, chunk);
		});
		child.stderr.on("data", (chunk: Buffer) => {
			stderr = append(stderr, chunk);
		});
		child.on("error", (error) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			reject(error);
		});
		child.on("close", (code) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			resolve({ code: code ?? 1, stdout, stderr });
		});
	});
}

/** HyperFrames prints banners before JSON; take the outermost object. */
export function parseHyperframesJson(output: string): Record<string, unknown> | null {
	const start = output.indexOf("{");
	const end = output.lastIndexOf("}");
	if (start === -1 || end <= start) return null;
	try {
		return JSON.parse(output.slice(start, end + 1)) as Record<string, unknown>;
	} catch {
		return null;
	}
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
	return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function count(value: unknown): number {
	const n = Number(value ?? 0);
	return Number.isFinite(n) ? n : 0;
}

function truncate(value: unknown, max: number): string {
	const text = String(value ?? "");
	return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function compactCheck(value: unknown): Record<string, unknown> {
	if (!isRecord(value)) return {};
	if (value.ok === false && isRecord(value.error)) {
		return { ok: false, error: truncate(value.error.message, MESSAGE_CHARS) };
	}
	if (Array.isArray(value.findings) && value.errorCount !== undefined) {
		return {
			ok: Boolean(value.ok),
			e: count(value.errorCount),
			w: count(value.warningCount),
		};
	}
	const result: Record<string, unknown> = { ok: value.ok !== false };
	const sections: Record<string, Record<string, number | boolean>> = {};
	const errors: Array<Record<string, string>> = [];
	let hidden = 0;
	for (const [key, entry] of Object.entries(value)) {
		if (key.startsWith("_") || !isRecord(entry)) continue;
		if (!Array.isArray(entry.findings) && entry.errorCount === undefined) continue;
		sections[key] = { ok: entry.ok !== false, e: count(entry.errorCount), w: count(entry.warningCount) };
		for (const finding of Array.isArray(entry.findings) ? entry.findings : []) {
			if (!isRecord(finding) || finding.severity !== "error") continue;
			if (errors.length >= MAX_ERRORS) {
				hidden += 1;
				continue;
			}
			errors.push({
				where: key,
				code: truncate(finding.code, 60),
				message: truncate(finding.message, MESSAGE_CHARS),
			});
		}
	}
	result.sections = sections;
	if (errors.length > 0) result.errors = errors;
	if (hidden > 0) result.hiddenErrors = hidden;
	return result;
}

/** Sum the compact per-section counts and keep the warning breakdown for the summary line. */
function sectionTotals(compact: Record<string, unknown>): {
	errors: number;
	warnings: number;
	warningsBySection: Array<[string, number]>;
} {
	const sections = isRecord(compact.sections) ? compact.sections : {};
	let errors = count(compact.e);
	let warnings = count(compact.w);
	const warningsBySection: Array<[string, number]> = [];
	for (const [key, entry] of Object.entries(sections)) {
		if (!isRecord(entry)) continue;
		errors += count(entry.e);
		const sectionWarnings = count(entry.w);
		warnings += sectionWarnings;
		if (sectionWarnings > 0) warningsBySection.push([key, sectionWarnings]);
	}
	return { errors, warnings, warningsBySection };
}

type SampledFrame = { t?: number; path: string };

export async function snapshotFrames(
	compositionDir: string,
	projectDir: string,
	since: number,
	limit = MAX_FRAMES,
): Promise<SampledFrame[]> {
	const root = path.join(compositionDir, ".hyperframes", "artifacts", "snapshots");
	const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
	const frames: SampledFrame[] = [];
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const dir = path.join(root, entry.name);
		const stat = await fs.stat(dir).catch(() => undefined);
		if (!stat || stat.mtimeMs < since) continue;
		const files = await fs.readdir(dir).catch(() => []);
		for (const file of files) {
			// Snapshot dirs also contain finding-*.png diagnostics; only the
			// frame-at-<t>s captures answer "what does this second look like".
			const match = /^frame-.*?at-([0-9.]+)s\.png$/i.exec(file);
			if (!match) continue;
			const t = Number(match[1]);
			frames.push({
				...(Number.isFinite(t) ? { t } : {}),
				path: path.relative(projectDir, path.join(dir, file)).split(path.sep).join("/"),
			});
		}
	}
	return frames.sort((a, b) => (a.t ?? 0) - (b.t ?? 0) || a.path.localeCompare(b.path)).slice(0, limit);
}

function framesFromCheckOutput(
	parsed: Record<string, unknown> | null,
	compositionDir: string,
	projectDir: string,
): SampledFrame[] {
	const snapshots = isRecord(parsed?.snapshots) ? parsed.snapshots : undefined;
	const files = snapshots && Array.isArray(snapshots.files) ? snapshots.files : [];
	const frames: SampledFrame[] = [];
	for (const file of files) {
		if (typeof file !== "string") continue;
		const normalized = file.replace(/\\/g, "/");
		const name = path.basename(normalized);
		const match = /^frame-.*?at-([0-9.]+)s\.png$/i.exec(name);
		if (!match) continue;
		const t = Number(match[1]);
		frames.push({
			...(Number.isFinite(t) ? { t } : {}),
			path: path
				.relative(projectDir, path.resolve(compositionDir, normalized))
				.split(path.sep)
				.join("/"),
		});
	}
	return frames;
}

function parseSeconds(value: string | undefined): number[] {
	return (value ?? "")
		.split(",")
		.map((part) => part.trim())
		.filter((part) => part.length > 0)
		.map((part) => Number(part))
		.filter((number) => Number.isFinite(number) && number >= 0);
}

function sheetTimes(params: HfVerifyInput, duration: number | undefined): number[] {
	const count = Math.min(Math.max(params.count ?? 9, 2), 12);
	const explicit = parseSeconds(params.at);
	if (explicit.length > 0) return explicit.slice(0, count);

	let start = 0;
	let end = duration ?? 0;
	const range = parseSeconds(params.range);
	if (range.length === 2 && range[1] > range[0]) {
		start = range[0];
		end = range[1];
	}
	if (!(end > start)) return [];
	return Array.from({ length: count }, (_, index) =>
		Math.round((start + ((end - start) * (index + 0.5)) / count) * 100) / 100,
	);
}

async function buildSheet(
	frames: SampledFrame[],
	projectDir: string,
	columns: number | undefined,
	maxWidth: number | undefined,
): Promise<string> {
	if (frames.length === 0) throw new Error("no frames to tile");
	const work = await fs.mkdtemp(path.join(os.tmpdir(), "orca-agent-sheet-"));
	try {
		for (let index = 0; index < frames.length; index++) {
			await fs.copyFile(
				path.resolve(projectDir, frames[index].path),
				path.join(work, `frame-${String(index).padStart(2, "0")}.png`),
			);
		}
		const cols = Math.min(Math.max(columns ?? 3, 1), frames.length);
		const rows = Math.ceil(frames.length / cols);
		const tileWidth = maxWidth ? Math.max(120, Math.floor(maxWidth / cols) - 16) : 480;
		const ffmpeg = await findFfmpeg();
		const outDir = path.join(projectDir, "renders", "sheets");
		await fs.mkdir(outDir, { recursive: true });
		const out = path.join(outDir, `${new Date().toISOString().replace(/[:.]/g, "-")}.png`);
		const command = await execCommand(
			ffmpeg,
			[
				"-y",
				"-v",
				"error",
				"-framerate",
				"1",
				"-i",
				path.join(work, "frame-%02d.png"),
				"-vf",
				`scale=${tileWidth}:-1,tile=${cols}x${rows}:padding=8:margin=8`,
				"-frames:v",
				"1",
				out,
			],
			process.cwd(),
			{ timeout: 120_000 },
		);
		if (command.code !== 0) {
			throw new Error(command.stderr.trim() || `ffmpeg exited ${command.code}`);
		}
		return path.relative(projectDir, out).split(path.sep).join("/");
	} finally {
		await fs.rm(work, { recursive: true, force: true }).catch(() => undefined);
	}
}

function result(summary: string, data: unknown, isError = false): AgentToolResult<unknown> {
	return {
		content: [{ type: "text", text: summary }],
		details: data,
		structuredContent: data as never,
		...(isError ? { isError: true } : {}),
	};
}

function compositionDir(projectDir: string): string {
	return path.join(projectDir, "composition");
}

/**
 * Account roots are not render targets. Selecting a video via `--project` or
 * `cd projects/<id>` makes the workspace cwd the episode directory, so hf tools
 * can use it directly; starting at the account root must fail instead of
 * writing a composition or renders beside `projects/`.
 */
export function assertProjectScope(projectDir: string): void {
	const active = getActiveWorkspace();
	if (active && samePath(active.cwd, projectDir) && active.mode === "account") {
		throw new Error(
			`NO_ACTIVE_PROJECT: ${projectDir} is an account root; pass --project <id> or cd into projects/<id>`,
		);
	}
	const account = resolveAccountContext(projectDir);
	if (account && !account.projectDir) {
		throw new Error(
			`NO_ACTIVE_PROJECT: ${projectDir} is an account root; pass --project <id> or cd into projects/<id>`,
		);
	}
}

function samePath(a: string, b: string): boolean {
	const left = path.resolve(a);
	const right = path.resolve(b);
	return process.platform === "win32" ? left.toLowerCase() === right.toLowerCase() : left === right;
}

export async function assertComposition(projectDir: string): Promise<string> {
	const dir = compositionDir(projectDir);
	const index = path.join(dir, "index.html");
	const stat = await fs.stat(index).catch(() => undefined);
	if (!stat?.isFile()) {
		throw new Error(`composition/index.html not found in ${projectDir}; write it first`);
	}
	return dir;
}

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const VERIFY_ACTIONS = ["verify", "lint", "check", "timeline", "doctor", "sheet"] as const;

const hfVerifySchema = Type.Object({
	action: Type.Optional(
		Type.Union(
			VERIFY_ACTIONS.map((action) => Type.Literal(action)),
			{ description: "verify (default) = lint + check; or a single read-only command" },
		),
	),
	at: Type.Optional(
		Type.String({ description: "verify/check: comma-separated seconds, e.g. 1.5,12,24; at most 3 samples" }),
	),
	components: Type.Optional(
		Type.String({ description: "verify/check: only report findings involving these CSS selectors" }),
	),
	range: Type.Optional(
		Type.String({ description: "verify/check: runtime sample interval as start,end seconds" }),
	),
	atTransitions: Type.Optional(
		Type.Boolean({ description: "verify/check: also sample tween start/end boundaries" }),
	),
	craft: Type.Optional(
		Type.Boolean({ description: "verify/check: run the craft pass (default true); false skips dead stretches/readability" }),
	),
	captionZone: Type.Optional(
		Type.String({ description: "check: caption band x0=0;y0=.82;x1=1;y1=1[;severity=...]" }),
	),
	safeZone: Type.Optional(
		Type.String({ description: "check: tiktok, reels, shorts, standard or off" }),
	),
	samples: Type.Optional(
		Type.Integer({ minimum: 1, maximum: 60, description: "check: number of midpoint samples" }),
	),
	count: Type.Optional(
		Type.Integer({ minimum: 2, maximum: 12, description: "sheet: number of frames to sample (default 9)" }),
	),
	columns: Type.Optional(
		Type.Integer({ minimum: 1, maximum: 4, description: "sheet: grid columns (default 3)" }),
	),
	maxWidth: Type.Optional(
		Type.Integer({
			minimum: 240,
			maximum: 2000,
			description: "verify/sheet: downscale sampled frames and sheet tiles to this width to save tokens",
		}),
	),
});

function appendCheckOptions(args: string[], params: HfVerifyInput): void {
	if (params.components?.trim()) args.push("--components", params.components.trim());
	if (params.range?.trim()) args.push("--range", params.range.trim());
	if (params.atTransitions) args.push("--at-transitions");
	if (params.craft === false) args.push("--no-craft");
	if (params.captionZone?.trim()) args.push("--caption-zone", params.captionZone.trim());
	if (params.safeZone?.trim()) args.push("--safe-zone", params.safeZone.trim());
	if (params.samples !== undefined) args.push("--samples", String(params.samples));
}

const RENDER_QUALITIES = ["draft", "looks", "delivery"] as const;

const hfRenderSchema = Type.Object({
	quality: Type.Optional(
		Type.Union(
			RENDER_QUALITIES.map((quality) => Type.Literal(quality)),
			{ description: "Render quality; omit to keep the HyperFrames default" },
		),
	),
	out: Type.Optional(Type.String({ description: "Output MP4 path, relative to the project" })),
	range: Type.Optional(
		Type.String({
			description:
				"Render only start,end seconds (MP4, integer fps, SDR). The clip starts at 0. Useful for checking one scene without re-rendering the film.",
		}),
	),
	wait: Type.Optional(
		Type.Boolean({
			description: "Wait for the render (default true). false starts a background job and returns its id.",
		}),
	),
	action: Type.Optional(
		Type.Union([Type.Literal("render"), Type.Literal("status"), Type.Literal("logs")], {
			description: "render (default), status of background jobs, or logs for one job",
		}),
	),
	id: Type.Optional(
		Type.String({ description: "status/logs: background render id; omit for the most recent job" }),
	),
});

/** Parse "start,end" into HyperFrames --start/--end seconds. */
function parseRenderRange(value: string | undefined): { start: number; end?: number } | undefined {
	if (!value?.trim()) return undefined;
	const parts = value.split(",").map((part) => part.trim());
	const start = Number(parts[0]);
	const end = parts[1] === undefined || parts[1] === "" ? undefined : Number(parts[1]);
	if (!Number.isFinite(start) || start < 0) {
		throw new Error(`RENDER_RANGE_INVALID: ${value}; expected start,end seconds with start >= 0`);
	}
	if (end !== undefined && (!Number.isFinite(end) || end <= start)) {
		throw new Error(`RENDER_RANGE_INVALID: ${value}; end must be greater than start`);
	}
	return { start, end };
}

export type HfVerifyInput = {
	action?: (typeof VERIFY_ACTIONS)[number];
	at?: string;
	components?: string;
	range?: string;
	atTransitions?: boolean;
	craft?: boolean;
	captionZone?: string;
	safeZone?: string;
	samples?: number;
	count?: number;
	columns?: number;
	maxWidth?: number;
};
export type HfRenderInput = {
	quality?: (typeof RENDER_QUALITIES)[number];
	out?: string;
	range?: string;
	wait?: boolean;
	action?: "render" | "status" | "logs";
	id?: string;
};

async function downscaleFrames(
	projectDir: string,
	frames: SampledFrame[],
	maxWidth: number | undefined,
): Promise<SampledFrame[]> {
	if (!maxWidth || frames.length === 0) return frames;
	const outDir = path.join(projectDir, "renders", "frames");
	const result: SampledFrame[] = [];
	for (const frame of frames) {
		const absolute = path.resolve(projectDir, frame.path);
		try {
			const bytes = await fs.readFile(absolute);
			const resized = await resizeImage(new Uint8Array(bytes), "image/png", {
				maxWidth,
				maxHeight: Math.round(maxWidth * 2),
				jpegQuality: 85,
			});
			if (!resized?.wasResized) {
				result.push(frame);
				continue;
			}
			await fs.mkdir(outDir, { recursive: true });
			const extension = resized.mimeType === "image/jpeg" ? ".jpg" : ".png";
			const base = path.basename(absolute, path.extname(absolute));
			const output = path.join(outDir, `${base}-w${maxWidth}${extension}`);
			await fs.writeFile(output, Buffer.from(resized.data, "base64"));
			result.push({ ...frame, path: path.relative(projectDir, output).split(path.sep).join("/") });
		} catch {
			result.push(frame);
		}
	}
	return result;
}

// ---------------------------------------------------------------------------
// Font preflight
// ---------------------------------------------------------------------------

/**
 * Fonts that are safe to reference without embedding: generic families and the
 * fonts that ship with Windows/macOS/browsers. Everything else has to come from
 * an `@font-face` with a local file, or `hf_render` fails on machines where the
 * font is not installed.
 */
const GENERIC_FONT_FAMILIES = new Set([
	"serif",
	"sans-serif",
	"monospace",
	"cursive",
	"fantasy",
	"system-ui",
	"ui-serif",
	"ui-sans-serif",
	"ui-monospace",
	"ui-rounded",
	"emoji",
	"math",
	"fangsong",
	"inherit",
	"initial",
	"unset",
	"revert",
	"-apple-system",
	"blinkmacsystemfont",
	"segoe ui",
	"roboto",
	"helvetica",
	"helvetica neue",
	"arial",
	"verdana",
	"tahoma",
	"trebuchet ms",
	"georgia",
	"times",
	"times new roman",
	"courier new",
	"menlo",
	"monaco",
	"consolas",
	"pingfang sc",
	"hiragino sans gb",
	"microsoft yahei",
	"noto sans cjk sc",
	"source han sans sc",
	"wenquanyi micro hei",
]);

export type FontIssueCode = "font_not_embedded" | "font_file_missing" | "font_remote";

export type FontIssue = {
	code: FontIssueCode;
	family: string;
	file: string;
	message: string;
};

export type FontCheckResult = {
	ok: boolean;
	issues: FontIssue[];
	families: string[];
	files: string[];
};

function normalizeFontFamily(raw: string): string {
	return raw
		.trim()
		.replace(/^["']|["']$/g, "")
		.replace(/\s+/g, " ")
		.toLowerCase();
}

async function fileExists(file: string): Promise<boolean> {
	try {
		return (await fs.stat(file)).isFile();
	} catch {
		return false;
	}
}

async function htmlFilesForFontCheck(compositionDir: string): Promise<string[]> {
	const files: string[] = [];
	const index = path.join(compositionDir, "index.html");
	if (await fileExists(index)) files.push(index);
	const compositions = path.join(compositionDir, "compositions");
	try {
		for (const name of await fs.readdir(compositions)) {
			if (name.toLowerCase().endsWith(".html")) files.push(path.join(compositions, name));
		}
	} catch {
		// No sub-compositions.
	}
	return files;
}

/**
 * Read-only font audit for the composition and its sub-compositions.
 * Reports fonts used without a local `@font-face`, remote-only fonts, and
 * `@font-face` URLs that point at files which do not exist.
 */
export async function checkFontEmbedding(compositionDir: string): Promise<FontCheckResult> {
	const files = await htmlFilesForFontCheck(compositionDir);
	const embedded = new Map<string, { file: string; src: string }>();
	const used = new Map<string, string>();
	const issues: FontIssue[] = [];
	const seen = new Set<string>();

	const addIssue = (issue: FontIssue): void => {
		const key = `${issue.code}:${issue.family}:${issue.file}`;
		if (seen.has(key)) return;
		seen.add(key);
		issues.push(issue);
	};

	for (const file of files) {
		const html = await fs.readFile(file, "utf8").catch(() => "");
		if (!html) continue;

		for (const match of html.matchAll(/@font-face\s*\{([\s\S]*?)\}/gi)) {
			const body = match[1];
			const familyMatch = /font-family\s*:\s*([^;]+)/i.exec(body);
			if (!familyMatch) continue;
			const family = normalizeFontFamily(familyMatch[1].split(",")[0] ?? "");
			if (!family) continue;
			const srcMatch = /src\s*:\s*([^;]+)/i.exec(body);
			embedded.set(family, { file, src: srcMatch?.[1] ?? "" });
		}

		for (const match of html.matchAll(/font-family\s*:\s*([^;}]+)/gi)) {
			for (const part of match[1].split(",")) {
				const family = normalizeFontFamily(part);
				if (!family) continue;
				if (!used.has(family)) used.set(family, file);
			}
		}
	}

	for (const [family, entry] of embedded) {
		const urls = [...entry.src.matchAll(/url\(\s*(['"]?)([^'")\s]+)\1\s*\)/gi)].map((match) => match[2]);
		let hasLocal = false;
		for (const url of urls) {
			if (/^data:/i.test(url)) {
				hasLocal = true;
				continue;
			}
			if (/^https?:/i.test(url)) {
				addIssue({
					code: "font_remote",
					family,
					file: entry.file,
					message: `@font-face for '${family}' loads a remote URL; offline renders can fail. Use a local woff2 under composition/assets/fonts/.`,
				});
				continue;
			}
			const clean = decodeURI(url.split(/[?#]/)[0] ?? "");
			const absolute = path.isAbsolute(clean) ? clean : path.resolve(path.dirname(entry.file), clean);
			if (await fileExists(absolute)) {
				hasLocal = true;
			} else {
				addIssue({
					code: "font_file_missing",
					family,
					file: entry.file,
					message: `@font-face for '${family}' points at a missing file: ${absolute}`,
				});
			}
		}
		if (!hasLocal && urls.length > 0) {
			addIssue({
				code: "font_not_embedded",
				family,
				file: entry.file,
				message: `@font-face for '${family}' has no usable local source; hf_render needs an embedded woff2.`,
			});
		}
	}

	for (const [family, file] of used) {
		if (GENERIC_FONT_FAMILIES.has(family)) continue;
		if (embedded.has(family)) continue;
		addIssue({
			code: "font_not_embedded",
			family,
			file,
			message: `'${family}' is used without a local @font-face; hf_render fails when the font is not installed. Add one pointing at composition/assets/fonts/*.woff2.`,
		});
	}

	return {
		ok: issues.length === 0,
		issues,
		families: [...used.keys()].sort(),
		files,
	};
}

// ---------------------------------------------------------------------------
// Definitions
// ---------------------------------------------------------------------------

export function createHfVerifyToolDefinition(
	projectDir: string,
): ToolDefinition<typeof hfVerifySchema, unknown> {
	return {
		name: "hf_verify",
		label: "HyperFrames verify",
		description:
			"Run the read-only HyperFrames checks for composition/index.html. verify (default) runs lint then check and returns one compact summary; at samples seconds and returns up to 3 frame paths; sheet samples up to 12 frames into one contact-sheet PNG. Also supports lint, check, timeline and doctor; components/range narrow check to one scene.",
		promptSnippet: "Verify the HyperFrames composition in one call",
		promptGuidelines: [
			"After editing only copy, font size or color, use action=lint; full check and frames are unnecessary.",
			"After layout, timing or media changes, use verify; pass components (e.g. #scene2) and range to keep the check scoped.",
			"Pass at (e.g. 1.5,12,24, max 3 samples) to sample those seconds and return {t, path} frames.",
			"For a whole-film overview, use action=sheet (count/columns/range); read the single PNG instead of many frames.",
			"Pass maxWidth (e.g. 1200) to downscale sheet tiles or sampled frames when image tokens matter.",
			"hf_verify never edits the composition; use write/edit for source changes.",
		],
		parameters: hfVerifySchema,
		async execute(_toolCallId, params: HfVerifyInput) {
			assertProjectScope(projectDir);
			const cwd = await assertComposition(projectDir);
			const available = hyperframesAvailability();
			if (!available.ok) {
				return result(available.message, { ok: false, code: "HYPERFRAMES_UNAVAILABLE", path: available.bin }, true);
			}
			const action = params.action ?? "verify";
			const at = params.at?.trim();

			if (action === "verify") {
				const startedAt = Date.now();
				const lint = await runHyperframes(["lint", ".", "--json"], cwd);
				const lintJson = parseHyperframesJson(lint.stdout);
				const lintErrors = isRecord(lintJson) ? count(lintJson.errorCount) : lint.code === 0 ? 0 : 1;
				if (lint.code !== 0 || lintErrors > 0) {
					const data = { ok: false, action, stage: "lint", check: compactCheck(lintJson) };
					return result(`FAIL lint: ${lintErrors} error${lintErrors === 1 ? "" : "s"}`, data, true);
				}

				const checkArgs = ["check", "--json"];
				// A cached check does not write fresh snapshots, so an `at`
				// request would silently return zero frames. Force a real pass.
				if (at) checkArgs.push("--at", at, "--snapshots", "--no-cache");
				appendCheckOptions(checkArgs, params);
				const check = await runHyperframes(
					checkArgs,
					cwd,
					Math.min(renderTimeoutMs(), 300_000),
				);
				const compact = compactCheck(parseHyperframesJson(check.stdout));
				const ok = check.code === 0 && compact.ok !== false;
				const frames = at
					? await downscaleFrames(projectDir, await snapshotFrames(cwd, projectDir, startedAt), params.maxWidth)
					: [];
				const totals = sectionTotals(compact);
				const fontCheck = await checkFontEmbedding(cwd);
				const credits = await checkCreditsCoverage(cwd);
				const lintWarnings = isRecord(lintJson) ? count(lintJson.warningCount) : 0;
				const hasLintSection = isRecord(compact.sections) && "lint" in compact.sections;
				const creditWarnings = credits.missing.length > 0 ? 1 : 0;
				const warnings =
					totals.warnings + (hasLintSection ? 0 : lintWarnings) + fontCheck.issues.length + creditWarnings;
				const warningBits = totals.warningsBySection.map(([key, n]) => `${key} ${n}`);
				if (!hasLintSection && lintWarnings > 0) warningBits.unshift(`lint ${lintWarnings}`);
				if (fontCheck.issues.length > 0) warningBits.push(`fonts ${fontCheck.issues.length}`);
				if (creditWarnings > 0) warningBits.push(`credits ${credits.missing.length}`);
				const warningDetail = warningBits.length > 0 ? ` (${warningBits.join(", ")})` : "";
				const summary = `${ok ? "PASS" : "FAIL"} · ${totals.errors}E/${warnings}W${warningDetail}${
					frames.length > 0 ? ` · ${frames.length} frame${frames.length > 1 ? "s" : ""}` : ""
				}`;
				const data = {
					ok,
					check: compact,
					fonts: fontCheck,
					credits,
					...(frames.length > 0 ? { frames } : {}),
					summary,
				};
				const fontLines = fontCheck.issues
					.slice(0, 3)
					.map((issue) => `- ${issue.code}: ${issue.message}`);
				const creditLines =
					credits.missing.length > 0
						? [
								"assets:",
								`- ${credits.missing.length} image asset(s) have no assets/credits.json entry; use hf_media action=import or add them manually.`,
								...credits.missing.slice(0, 3).map((asset) => `- ${asset}`),
							]
						: [];
				const frameLines = frames
					.map((frame) => `- ${frame.t !== undefined ? `${frame.t}s ` : ""}${frame.path}`)
					.join("\n");
				return result(
					[
						data.summary,
						...(fontLines.length > 0 ? ["fonts:", ...fontLines] : []),
						...creditLines,
						...(frameLines ? ["frames:", frameLines] : []),
					].join("\n"),
					data,
					!ok,
				);
			}

			if (action === "sheet") {
				const html = await fs.readFile(path.join(cwd, "index.html"), "utf8").catch(() => "");
				const times = sheetTimes(params, compositionMeta(html).duration);
				if (times.length < 2) {
					return result(
						"SHEET_FAILED: pass at/range, or give composition/index.html a data-duration",
						{ ok: false, action, code: "SHEET_NO_SAMPLES" },
						true,
					);
				}
				// HyperFrames keeps at most five snapshots per check, so sample in
				// small batches and merge the frame lists.
				const frames: SampledFrame[] = [];
				let lastCheck: ProcessResult | undefined;
				for (let index = 0; index < times.length; index += 5) {
					const chunk = times.slice(index, index + 5);
					const startedAt = Date.now();
					const checkArgs = ["check", "--json", "--at", chunk.join(","), "--snapshots", "--no-cache"];
					if (params.components?.trim()) checkArgs.push("--components", params.components.trim());
					lastCheck = await runHyperframes(
						checkArgs,
						cwd,
						Math.min(renderTimeoutMs(), 300_000),
					);
					const fromJson = framesFromCheckOutput(parseHyperframesJson(lastCheck.stdout), cwd, projectDir);
					frames.push(
						...(fromJson.length > 0
							? fromJson
							: await snapshotFrames(cwd, projectDir, startedAt, chunk.length)),
					);
				}
				const unique = [...new Map(frames.map((frame) => [frame.path, frame])).values()]
					.sort((a, b) => (a.t ?? 0) - (b.t ?? 0) || a.path.localeCompare(b.path))
					.slice(0, times.length);
				if (unique.length === 0) {
					const detail = truncate(lastCheck?.stderr || lastCheck?.stdout || "", 800);
					return result(
						`SHEET_FAILED: no frame snapshots were produced\n${detail}`,
						{ ok: false, action, times },
						true,
					);
				}
				try {
					const sheet = await buildSheet(unique, projectDir, params.columns, params.maxWidth);
					const data = { ok: true, action, sheet, frames: unique, times };
					return result(`sheet ${unique.length} frames · ${sheet}`, data);
				} catch (error) {
					const message = error instanceof Error ? error.message : String(error);
					return result(`SHEET_FAILED: ${message}`, { ok: false, action, times, frames: unique }, true);
				}
			}

			const args: string[] = [action];
			if (at) args.push("--at", at);
			if (action === "lint") args.push(".", "--json");
			if (action === "check") appendCheckOptions(args, params);
			if (!args.includes("--json")) args.push("--json");
			const command = await runHyperframes(args, cwd);
			const parsed = parseHyperframesJson(command.stdout);
			const json = parsed
				? action === "check" || action === "lint"
					? compactCheck(parsed)
					: parsed
				: undefined;
			const output = command.stderr.trim() || command.stdout;
			const text = output.length > MAX_OUTPUT_CHARS ? `${output.slice(0, MAX_OUTPUT_CHARS)}\n…truncated` : output;
			const data = {
				ok: command.code === 0,
				action,
				...(command.code !== 0 ? { exitCode: command.code } : {}),
				...(json !== undefined ? { result: json } : { output: text }),
			};
			const status = `${action} ${data.ok ? "ok" : "failed"}`;
			return result(
				json !== undefined ? `${status}\n${truncate(JSON.stringify(json), 1200)}` : `${status}\n${truncate(text, 2000)}`,
				data,
				!data.ok,
			);
		},
	};
}

// ---------------------------------------------------------------------------
// Background render jobs
// ---------------------------------------------------------------------------

type RenderJob = {
	id: string;
	status: "running" | "done" | "failed";
	output: string;
	log: string;
	startedAt: string;
	finishedAt?: string;
	exitCode?: number;
	bytes?: number;
	error?: string;
};

function renderJobsDir(projectDir: string): string {
	return path.join(projectDir, "renders", ".jobs");
}

function newRenderJobId(): string {
	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	return `${stamp}-${Math.random().toString(36).slice(2, 8)}`;
}

async function readRenderJob(projectDir: string, id?: string): Promise<RenderJob | undefined> {
	const dir = renderJobsDir(projectDir);
	const file = id ? path.join(dir, `${id}.json`) : undefined;
	if (file) {
		const text = await fs.readFile(file, "utf8").catch(() => undefined);
		if (!text) return undefined;
		try {
			return JSON.parse(text) as RenderJob;
		} catch {
			return undefined;
		}
	}
	const entries = await fs.readdir(dir).catch(() => [] as string[]);
	const jobs = entries.filter((entry) => entry.endsWith(".json"));
	if (jobs.length === 0) return undefined;
	let newest: { job: RenderJob; mtime: number } | undefined;
	for (const entry of jobs) {
		const full = path.join(dir, entry);
		const stat = await fs.stat(full).catch(() => undefined);
		const text = await fs.readFile(full, "utf8").catch(() => undefined);
		if (!stat || !text) continue;
		try {
			const job = JSON.parse(text) as RenderJob;
			if (!newest || stat.mtimeMs > newest.mtime) newest = { job, mtime: stat.mtimeMs };
		} catch {
			// Skip malformed jobs.
		}
	}
	return newest?.job;
}

/** Start the bundled renderer in a detached process so a long render outlives this tool call. */
async function startBackgroundRender(
	projectDir: string,
	compositionCwd: string,
	args: string[],
	outputPath: string,
): Promise<RenderJob> {
	const id = newRenderJobId();
	const dir = renderJobsDir(projectDir);
	const jobFile = path.join(dir, `${id}.json`);
	const logFile = path.join(dir, `${id}.log`);
	const job: RenderJob = {
		id,
		status: "running",
		output: outputPath,
		log: logFile,
		startedAt: new Date().toISOString(),
	};
	await fs.mkdir(dir, { recursive: true });
	await fs.writeFile(jobFile, `${JSON.stringify(job, null, 2)}\n`, "utf8");
	// The wrapper outlives the agent process: it runs the renderer, streams its
	// output to the job log, and records the terminal state in the job JSON.
	const wrapper = `
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const [bin, cwd, out, jobFile, logFile, ...args] = process.argv.slice(1);
const write = (status, extra) => {
  const prev = (() => { try { return JSON.parse(fs.readFileSync(jobFile, "utf8")); } catch { return {}; } })();
  fs.writeFileSync(jobFile, JSON.stringify({ ...prev, status, finishedAt: new Date().toISOString(), ...extra }, null, 2) + "\\n");
};
const log = fs.openSync(logFile, "a");
const child = spawn(process.execPath, [bin, ...args], {
  cwd,
  stdio: ["ignore", log, log],
  env: { ...process.env, PWD: cwd, NO_COLOR: "1" },
  windowsHide: true,
});
child.on("error", (error) => { try { fs.writeSync(log, String(error && error.stack || error) + "\\n"); } catch {} write("failed", { error: String(error && error.message || error) }); });
child.on("exit", (code, signal) => {
  try { fs.closeSync(log); } catch {}
  const bytes = (() => { try { return fs.statSync(out).size; } catch { return undefined; } })();
  write(code === 0 ? "done" : "failed", { exitCode: code === null ? undefined : code, ...(signal ? { error: "signal " + signal } : {}), ...(bytes !== undefined ? { bytes } : {}) });
});
`;
	const browser = browserPath();
	const child = spawn(
		process.execPath,
		["-e", wrapper, hyperframesBin(), compositionCwd, outputPath, jobFile, logFile, ...args],
		{
			cwd: compositionCwd,
			detached: true,
			stdio: "ignore",
			windowsHide: true,
			env: {
				...process.env,
				PWD: compositionCwd,
				NO_COLOR: "1",
				...(browser ? { HYPERFRAMES_BROWSER_PATH: browser } : {}),
			},
		},
	);
	child.unref();
	return job;
}

async function writeBackgroundArtifacts(projectDir: string, job: RenderJob): Promise<{ warnings: string[] }> {
	const warnings: string[] = [];
	if (!job.output) return { warnings: ["job has no output"] };
	const probed = await probeMedia(job.output).catch(() => undefined);
	const indexHtml = await fs.readFile(path.join(projectDir, "composition", "index.html"), "utf8").catch(() => "");
	const bytes = job.bytes ?? (await fs.stat(job.output).catch(() => undefined))?.size;
	const version = await fs
		.readFile(getPackageJsonPath(), "utf8")
		.then((text) => JSON.parse(text)?.version)
		.catch(() => undefined);
	const manifest = {
		file: path.basename(job.output),
		sha256: await fs
			.readFile(job.output)
			.then((buffer) => createHash("sha256").update(buffer).digest("hex"))
			.catch(() => undefined),
		...(bytes !== undefined ? { bytes } : {}),
		...(probed?.duration !== undefined ? { duration: probed.duration } : {}),
		...(probed?.width !== undefined ? { width: probed.width } : {}),
		...(probed?.height !== undefined ? { height: probed.height } : {}),
		...(probed ? { hasAudio: probed.hasAudio } : {}),
		createdAt: job.finishedAt ?? new Date().toISOString(),
		compositionSha256: createHash("sha256").update(indexHtml).digest("hex"),
		...(typeof version === "string" ? { toolVersion: version } : {}),
	};
	try {
		await fs.writeFile(`${job.output}.manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
		await fs.mkdir(path.join(projectDir, "renders"), { recursive: true });
		await fs.writeFile(
			path.join(projectDir, "renders", "latest.json"),
			`${JSON.stringify({ file: path.basename(job.output), updatedAt: manifest.createdAt }, null, 2)}\n`,
			"utf8",
		);
	} catch (error) {
		warnings.push(`manifest not written: ${error instanceof Error ? error.message : String(error)}`);
	}
	return { warnings };
}

export function createHfRenderToolDefinition(
	projectDir: string,
): ToolDefinition<typeof hfRenderSchema, unknown> {
	return {
		name: "hf_render",
		label: "HyperFrames render",
		description:
			"Render composition/index.html to an MP4 with the bundled HyperFrames CLI. Writes to renders/ by default; use quality to pick draft, looks or delivery. range renders one span; wait=false starts a background job and returns an id; action=status/logs reports that job.",
		promptSnippet: "Render the composition to MP4",
		promptGuidelines: [
			"Render only after hf_verify passes; fix lint/check errors first.",
			"Use quality=draft while iterating and delivery for the final output.",
			"Use range=start,end to check one scene without re-rendering the film.",
			"Use wait=false for long renders, then poll action=status id=...; logs are available with action=logs.",
			"hf_render refuses while composition/.draft is unapplied; apply or discard it first.",
			"If account style checks fail, fix the composition; do not retry the same render.",
		],
		parameters: hfRenderSchema,
		async execute(_toolCallId, params: HfRenderInput) {
			const action = params.action ?? "render";

			if (action === "status" || action === "logs") {
				const job = await readRenderJob(projectDir, params.id?.trim());
				if (!job) {
					return result(
						`NO_RENDER_JOB${params.id ? `: ${params.id}` : ""}; start one with hf_render wait=false`,
						{ ok: false, code: "NO_RENDER_JOB" },
						true,
					);
				}
				if (action === "logs") {
					const text = await fs.readFile(job.log, "utf8").catch(() => "");
					const tail = text.length > 4000 ? `…\n${text.slice(-4000)}` : text;
					return result(`render ${job.id} · ${job.status}\n${tail || "(no log yet)"}`, {
						ok: true,
						action,
						job,
					});
				}
				let warnings: string[] = [];
				if (job.status === "done") {
					warnings = (await writeBackgroundArtifacts(projectDir, job)).warnings;
				}
				const probed = job.output ? await probeMedia(job.output).catch(() => undefined) : undefined;
				const bits = [
					`render ${job.id} · ${job.status}`,
					probed?.duration !== undefined ? `${probed.duration.toFixed(2)}s` : undefined,
					probed?.width && probed?.height ? `${probed.width}x${probed.height}` : undefined,
					probed ? (probed.hasAudio ? "audio" : "no audio") : undefined,
					...(warnings.length > 0 ? warnings : []),
				].filter(Boolean);
				return result(bits.join(" · "), {
					ok: job.status !== "failed",
					action,
					job,
					...(probed ? { probe: probed } : {}),
					...(warnings.length > 0 ? { warnings } : {}),
				}, job.status === "failed");
			}

			assertProjectScope(projectDir);
			const cwd = await assertComposition(projectDir);
			const draft = await fs.stat(path.join(cwd, ".draft", "index.html")).catch(() => undefined);
			if (draft?.isFile()) {
				return result(
					"DRAFT_PENDING: composition/.draft/index.html exists; run hf_draft action=apply or action=discard before rendering",
					{ ok: false, code: "DRAFT_PENDING" },
					true,
				);
			}
			const indexHtml = await fs.readFile(path.join(cwd, "index.html"), "utf8").catch(() => "");
			const expected = compositionMeta(indexHtml);
			const active = getActiveWorkspace();
			const accountDir = active && samePath(active.cwd, projectDir) ? active.account?.dir : undefined;
			const account = await checkAccount(projectDir, undefined, accountDir);
			if (account && !account.ok) {
				const lines = account.violations.map((violation) => `- ${violation.id}: ${violation.message}`);
				return result(
					`ACCOUNT_FAILED (${account.violations.length})\n${lines.join("\n")}`,
					{ ok: false, account },
					true,
				);
			}
			const available = hyperframesAvailability();
			if (!available.ok) {
				return result(available.message, { ok: false, code: "HYPERFRAMES_UNAVAILABLE", path: available.bin }, true);
			}
			const startedAt = Date.now();
			const outputPath = path.resolve(
				projectDir,
				params.out ?? path.join("renders", `${new Date().toISOString().replace(/[:.]/g, "-")}.mp4`),
			);
			const outputRelative = path.relative(projectDir, outputPath);
			if (outputRelative.startsWith("..") || path.isAbsolute(outputRelative)) {
				return result(
					`OUTPUT_OUTSIDE_PROJECT: ${params.out} resolves outside ${projectDir}`,
					{ ok: false },
					true,
				);
			}
			await fs.mkdir(path.dirname(outputPath), { recursive: true });
			let range: { start: number; end?: number } | undefined;
			try {
				range = parseRenderRange(params.range);
			} catch (error) {
				return result(
					error instanceof Error ? error.message : String(error),
					{ ok: false, code: "RENDER_RANGE_INVALID" },
					true,
				);
			}
			const renderArgs = [
				"render",
				"-c",
				"./index.html",
				"-o",
				outputPath,
				...(params.quality ? ["--quality", params.quality] : []),
				...(range ? ["--start", String(range.start)] : []),
				...(range?.end !== undefined ? ["--end", String(range.end)] : []),
			];
			if (params.wait === false) {
				const job = await startBackgroundRender(projectDir, cwd, renderArgs, outputPath);
				return result(
					`render started in the background · job ${job.id} · ${path.relative(projectDir, outputPath) || outputPath}\ncheck with hf_render action=status id=${job.id}; logs with action=logs`,
					{ ok: true, action: "render", background: true, jobId: job.id, job },
				);
			}
			const command = await runHyperframes(renderArgs, cwd, renderTimeoutFor(indexHtml));
			if (command.code !== 0) {
				const detail = truncate(command.stderr || command.stdout, 2000);
				const data = { ok: false, exitCode: command.code, output: detail };
				return result(`RENDER_FAILED (exit ${command.code})\n${detail}`, data, true);
			}
			const stat = await fs.stat(outputPath).catch(() => undefined);
			if (!stat?.isFile()) {
				return result("RENDER_FAILED: render exited 0 but produced no MP4", { ok: false }, true);
			}
			const relative = path.relative(projectDir, outputPath);
			const probed = await probeMedia(outputPath).catch(() => undefined);
			const warnings: string[] = [];
			if (probed) {
				if (expected.duration && probed.duration && Math.abs(probed.duration - expected.duration) > 0.2) {
					warnings.push(`duration ${probed.duration.toFixed(2)}s differs from data-duration ${expected.duration}s`);
				}
				if (expected.width && probed.width && expected.width !== probed.width) {
					warnings.push(`width ${probed.width} differs from data-width ${expected.width}`);
				}
				if (expected.height && probed.height && expected.height !== probed.height) {
					warnings.push(`height ${probed.height} differs from data-height ${expected.height}`);
				}
			}
			const expectsAudio = /<audio\b|<video\b[^>]*\bdata-has-audio\s*=\s*["']true["']/i.test(indexHtml);
			if (expectsAudio && probed && !probed.hasAudio) {
				warnings.push("composition declares audio but the output has no audio stream");
			}
			const manifestPath = `${outputPath}.manifest.json`;
			try {
				const version = await fs
					.readFile(getPackageJsonPath(), "utf8")
					.then((text) => JSON.parse(text)?.version)
					.catch(() => undefined);
				const manifest = {
					file: path.basename(outputPath),
					sha256: createHash("sha256").update(await fs.readFile(outputPath)).digest("hex"),
					bytes: stat.size,
					...(probed?.duration !== undefined ? { duration: probed.duration } : {}),
					...(probed?.width !== undefined ? { width: probed.width } : {}),
					...(probed?.height !== undefined ? { height: probed.height } : {}),
					...(probed ? { hasAudio: probed.hasAudio } : {}),
					createdAt: new Date().toISOString(),
					compositionSha256: createHash("sha256").update(indexHtml).digest("hex"),
					...(typeof version === "string" ? { toolVersion: version } : {}),
				};
				await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
				await fs.mkdir(path.join(projectDir, "renders"), { recursive: true });
				await fs.writeFile(
					path.join(projectDir, "renders", "latest.json"),
					`${JSON.stringify({ file: path.basename(outputPath), updatedAt: manifest.createdAt }, null, 2)}\n`,
					"utf8",
				);
			} catch (error) {
				warnings.push(`manifest not written: ${error instanceof Error ? error.message : String(error)}`);
			}
			const data = {
				ok: true,
				output: relative.startsWith("..") || path.isAbsolute(relative)
					? outputPath
					: relative.split(path.sep).join("/"),
				bytes: stat.size,
				durationMs: Date.now() - startedAt,
				...(probed?.duration !== undefined ? { duration: probed.duration } : {}),
				...(probed?.width !== undefined ? { width: probed.width } : {}),
				...(probed?.height !== undefined ? { height: probed.height } : {}),
				...(probed ? { hasAudio: probed.hasAudio } : {}),
				...(warnings.length > 0 ? { warnings } : {}),
			};
			const warningTail = warnings.length > 0 ? ` · ${warnings.length}W` : "";
			return result(
				[`rendered ${data.output} (${Math.round(stat.size / 1024)} KB)${warningTail}`, ...warnings.map((w) => `- ${w}`)].join("\n"),
				data,
			);
		},
	};
}

export function createHfVerifyTool(projectDir: string): TypeBoxAgentTool<typeof hfVerifySchema> {
	return wrapToolDefinition(createHfVerifyToolDefinition(projectDir));
}

export function createHfRenderTool(projectDir: string): TypeBoxAgentTool<typeof hfRenderSchema> {
	return wrapToolDefinition(createHfRenderToolDefinition(projectDir));
}

export const hfVerifyToolSystemPromptContribution = {
	snippet: "Verify the HyperFrames composition in one call",
	guidelines: [],
} as const;

export const hfRenderToolSystemPromptContribution = {
	snippet: "Render the composition to MP4",
	guidelines: [],
} as const;