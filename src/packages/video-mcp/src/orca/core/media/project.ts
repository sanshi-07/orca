import { createHash } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { parseFrontmatter } from "../../utils/frontmatter.ts";
import { resolveWorkspaceForCwd, type WorkspaceContext } from "../workspace.ts";
import { MediaError, type MediaManifest } from "./types.ts";

export type MediaProject = {
	workspace: WorkspaceContext;
	projectDir: string;
	compositionDir: string;
	assetsDir: string;
};

export function resolveMediaProject(cwd: string): MediaProject {
	const workspace = resolveWorkspaceForCwd(cwd);
	if (workspace.mode === "account") {
		throw new MediaError(
			"MEDIA_NO_PROJECT",
			"the account root has no active project; pass --project <id> or cd into projects/<id>",
		);
	}
	const projectDir = workspace.cwd;
	const compositionDir = path.join(projectDir, "composition");
	if (!isDirectory(compositionDir)) {
		throw new MediaError("MEDIA_NO_PROJECT", `composition/ not found in ${projectDir}`);
	}
	return {
		workspace,
		projectDir,
		compositionDir,
		assetsDir: path.join(compositionDir, "assets"),
	};
}

export async function ensureAssetsDir(project: MediaProject): Promise<void> {
	await fsp.mkdir(project.assetsDir, { recursive: true });
}

/**
 * Resolve an output path relative to composition/. The result must stay inside
 * composition/assets/; absolute paths, drive letters and `..` are rejected.
 */
export function resolveAssetPath(project: MediaProject, relative: string): string {
	const input = relative.trim().replace(/\\/g, "/");
	if (!input) throw new MediaError("MEDIA_INVALID_ARGS", "empty asset path");
	if (path.isAbsolute(input) || /^[A-Za-z]:/.test(input)) {
		throw new MediaError("MEDIA_PATH_UNSAFE", `absolute paths are not allowed: ${relative}`);
	}
	if (input.split("/").includes("..")) {
		throw new MediaError("MEDIA_PATH_UNSAFE", `parent segments are not allowed: ${relative}`);
	}
	const target = path.resolve(project.compositionDir, input);
	if (!isInside(project.assetsDir, target)) {
		throw new MediaError("MEDIA_PATH_UNSAFE", `output must be under composition/assets/: ${relative}`);
	}
	return target;
}

/** Path as written in HTML, relative to composition/. */
export function relativeAssetPath(project: MediaProject, absolute: string): string {
	return path.relative(project.compositionDir, absolute).split(path.sep).join("/");
}

export function resolveProbePath(project: MediaProject, input: string): string {
	const target = path.resolve(project.projectDir, input);
	const roots = [project.projectDir, project.workspace.account?.dir].filter((root): root is string => Boolean(root));
	if (!roots.some((root) => isInside(root, target))) {
		throw new MediaError("MEDIA_PATH_UNSAFE", `probe path must stay inside the project or account: ${input}`);
	}
	return target;
}

export async function readManifest(project: MediaProject): Promise<MediaManifest> {
	try {
		const parsed = JSON.parse(await fsp.readFile(path.join(project.assetsDir, "media.json"), "utf8")) as MediaManifest;
		return parsed?.version === 1 ? parsed : { version: 1 };
	} catch {
		return { version: 1 };
	}
}

export async function writeManifest(project: MediaProject, manifest: MediaManifest): Promise<void> {
	await ensureAssetsDir(project);
	const file = path.join(project.assetsDir, "media.json");
	const temp = `${file}.tmp-${process.pid}`;
	await fsp.writeFile(temp, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
	await fsp.rename(temp, file);
}

export function hashInput(value: unknown): string {
	return `sha256:${createHash("sha256").update(stableStringify(value)).digest("hex")}`;
}

export function readPlanFrontmatter(projectDir: string): Record<string, unknown> {
	try {
		const raw = fs.readFileSync(path.join(projectDir, "plan.md"), "utf8");
		return parseFrontmatter(raw).frontmatter;
	} catch {
		return {};
	}
}

export function planDuration(projectDir: string): number | undefined {
	const value = Number(readPlanFrontmatter(projectDir).duration);
	return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function aspectRatioFromCanvas(canvas: { width?: number; height?: number } | undefined): string | undefined {
	const width = Number(canvas?.width);
	const height = Number(canvas?.height);
	if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return undefined;
	const divisor = gcd(Math.round(width), Math.round(height));
	return `${Math.round(width) / divisor}:${Math.round(height) / divisor}`;
}

export function isDirectory(value: string): boolean {
	try {
		return fs.statSync(value).isDirectory();
	} catch {
		return false;
	}
}

export function isFile(value: string): boolean {
	try {
		return fs.statSync(value).isFile();
	} catch {
		return false;
	}
}

export function isInside(parent: string, child: string): boolean {
	const relative = path.relative(parent, child);
	return !relative.startsWith("..") && !path.isAbsolute(relative);
}

function gcd(a: number, b: number): number {
	let left = Math.abs(a);
	let right = Math.abs(b);
	while (right) {
		const next = left % right;
		left = right;
		right = next;
	}
	return left || 1;
}

function stableStringify(value: unknown): string {
	if (value === null || typeof value !== "object") return JSON.stringify(value);
	if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
	const record = value as Record<string, unknown>;
	return `{${Object.keys(record)
		.sort()
		.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
		.join(",")}}`;
}