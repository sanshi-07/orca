/**
 * Workspace resolution.
 *
 * A video agent is not a coding agent: its workspace is an account (brand /
 * channel), and an episode is the unit HyperFrames actually renders. This module
 * resolves the launch directory into one immutable context so tools never have
 * to guess which project a bare cwd refers to.
 */
import fsSync from "node:fs";
import fs from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { getPackageDir } from "../config.ts";
import { parseFrontmatter } from "../utils/frontmatter.ts";
import { formatAccountBody, formatCanvas, readAccountStyle, resolveCanvasForProject } from "./account.ts";

export type WorkspaceMode = "account" | "project" | "standalone";

export type WorkspaceErrorCode =
	| "WORKSPACE_NOT_FOUND"
	| "ACCOUNT_NOT_FOUND"
	| "ACCOUNT_CONFLICT"
	| "ACCOUNT_REQUIRED"
	| "PROJECT_NOT_FOUND"
	| "PROJECT_CONFLICT"
	| "PROJECT_OUTSIDE_ACCOUNT"
	| "PROJECT_EXISTS"
	| "NO_ACTIVE_PROJECT";

export class WorkspaceError extends Error {
	readonly code: WorkspaceErrorCode;

	constructor(code: WorkspaceErrorCode, message: string) {
		super(`${code}: ${message}`);
		this.name = "WorkspaceError";
		this.code = code;
	}
}

export interface AccountRef {
	name: string;
	dir: string;
}

export interface EpisodeRef {
	id: string;
	dir: string;
	planPath: string;
}

export interface WorkspaceContext {
	mode: WorkspaceMode;
	launchCwd: string;
	cwd: string;
	account?: AccountRef;
	activeEpisode?: EpisodeRef;
}

export interface ResolveWorkspaceOptions {
	account?: string;
	project?: string;
	accountsRoot?: string;
}

export interface EpisodeSummary {
	id: string;
	status: string;
	theme: string;
	duration?: number;
	updated: string;
	hasPlan: boolean;
	hasComposition: boolean;
	hasRender: boolean;
}

export interface EpisodeInfo extends EpisodeSummary {
	dir: string;
	planPath: string;
	body?: string;
}

export interface AccountSummary {
	id: string;
	title: string;
	status: string;
	dir: string;
	projects: number;
	updated: string;
	hasStyle: boolean;
	hasAssets: boolean;
}

export interface AccountInfo extends AccountSummary {
	stylePreview?: string;
	recent: EpisodeSummary[];
}

export interface RenderManifest {
	file?: string;
	sha256?: string;
	bytes?: number;
	duration?: number;
	width?: number;
	height?: number;
	hasAudio?: boolean;
	createdAt?: string;
	compositionSha256?: string;
	toolVersion?: string;
}

export interface RenderSummary {
	file: string;
	path: string;
	bytes: number;
	updated: string;
	latest: boolean;
	manifest?: RenderManifest;
}

const PROJECT_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;
const ACCOUNT_ID_PATTERN = PROJECT_ID_PATTERN;

// One process has one workspace. Tools and extensions use this when the tool's
// captured cwd is the resolved workspace cwd, so an explicitly configured
// account path outside ORCA_AGENT_ACCOUNTS_ROOT still resolves consistently.
let activeWorkspace: WorkspaceContext | undefined;

export function setActiveWorkspace(workspace: WorkspaceContext): void {
	activeWorkspace = workspace;
}

export function getActiveWorkspace(): WorkspaceContext | undefined {
	return activeWorkspace;
}

export function getAccountsRoot(): string {
	const override = process.env.ORCA_AGENT_ACCOUNTS_ROOT?.trim();
	return path.resolve(override || path.join(homedir(), ".orca-agent", "accounts"));
}

export function resolveWorkspace(
	launchCwd: string,
	options: ResolveWorkspaceOptions = {},
): WorkspaceContext {
	// Resolve symlinks and Windows junctions so a launch path through an alias
	// (for example ~/.orca-agent pointing at Orca's agent-data root) still matches the
	// canonical accounts root and keeps account/project mode.
	const accountsRoot = canonicalPath(options.accountsRoot ?? getAccountsRoot());
	const launch = canonicalPath(launchCwd);

	const explicitAccount = options.account?.trim();
	let accountDir: string | undefined;
	if (explicitAccount) {
		accountDir =
			path.isAbsolute(explicitAccount) || /[\\/]/.test(explicitAccount)
				? path.resolve(explicitAccount)
				: path.join(accountsRoot, explicitAccount);
		if (!isDirectory(accountDir)) {
			throw new WorkspaceError("ACCOUNT_NOT_FOUND", `account not found: ${accountDir}`);
		}
	} else {
		accountDir = findAccountAncestor(launch, accountsRoot);
	}

	if (!accountDir) {
		if (looksLikeProject(launch)) {
			return { mode: "standalone", launchCwd: launch, cwd: launch };
		}
		throw new WorkspaceError(
			"WORKSPACE_NOT_FOUND",
			`${launch} is neither inside an account nor a HyperFrames project; pass --account or cd into a project`,
		);
	}

	const account: AccountRef = { name: path.basename(accountDir), dir: accountDir };
	const projectsDir = path.join(accountDir, "projects");
	const ancestorId = findProjectAncestor(launch, accountDir);
	let activeEpisode: EpisodeRef | undefined;

	if (options.project?.trim()) {
		const targetDir = resolveProjectOption(accountDir, options.project.trim());
		if (ancestorId && !pathsEqual(path.join(projectsDir, ancestorId), targetDir)) {
			throw new WorkspaceError(
				"PROJECT_CONFLICT",
				`launch directory is project ${ancestorId}, but --project points to ${targetDir}`,
			);
		}
		activeEpisode = episodeRef(targetDir);
	} else if (ancestorId) {
		activeEpisode = episodeRef(path.join(projectsDir, ancestorId));
	}

	return {
		mode: activeEpisode ? "project" : "account",
		launchCwd: launch,
		cwd: activeEpisode?.dir ?? accountDir,
		account,
		...(activeEpisode ? { activeEpisode } : {}),
	};
}

/** Resolve the current process workspace, reusing the startup result when it matches. */
export function resolveWorkspaceForCwd(cwd: string): WorkspaceContext {
	const active = activeWorkspace;
	if (active && pathsEqual(active.cwd, cwd)) return active;
	return resolveWorkspace(cwd);
}

/** Best-effort variant for prompts: an unknown directory is not a fatal error. */
export function tryResolveWorkspace(cwd: string): WorkspaceContext | undefined {
	try {
		return resolveWorkspaceForCwd(cwd);
	} catch {
		return undefined;
	}
}

export function requireActiveEpisode(workspace: WorkspaceContext): EpisodeRef {
	if (!workspace.activeEpisode) {
		throw new WorkspaceError(
			"NO_ACTIVE_PROJECT",
			"no active project; pass --project <id>, cd into projects/<id>, or create one with orca_projects",
		);
	}
	return workspace.activeEpisode;
}

// ---------------------------------------------------------------------------
// Prompt context
// ---------------------------------------------------------------------------

export function formatWorkspaceContext(workspace: WorkspaceContext): string {
	const lines: string[] = [
		`mode: ${workspace.mode}`,
		`launch cwd: ${workspace.launchCwd}`,
		`tool cwd: ${workspace.cwd}`,
	];

	if (workspace.account) {
		lines.push(`account: ${workspace.account.name}`, `account dir: ${workspace.account.dir}`);
	}
	if (workspace.activeEpisode) {
		lines.push(
			`active project: ${workspace.activeEpisode.id}`,
			`project dir: ${workspace.activeEpisode.dir}`,
			`plan: ${workspace.activeEpisode.planPath}`,
		);
		if (workspace.account) {
			const canvas = resolveCanvasForProject(
				workspace.activeEpisode.dir,
				readAccountStyle(workspace.account.dir),
			);
			if (canvas) lines.push(`canvas: ${formatCanvas(canvas)} (plan.md overrides style.md)`);
		}
	} else if (workspace.account) {
		lines.push("active project: (none)");
	}

	if (workspace.account) {
		lines.push("", formatAccountBody(workspace.account.dir));
	} else {
		lines.push("", "## Project", `- root: ${workspace.cwd}`);
	}

	return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Episodes
// ---------------------------------------------------------------------------

export async function listEpisodes(accountDir: string, limit = 50): Promise<EpisodeSummary[]> {
	const projectsDir = path.join(accountDir, "projects");
	const entries = await fs.readdir(projectsDir, { withFileTypes: true }).catch(() => []);
	const episodes = await Promise.all(
		entries
			.filter((entry) => entry.isDirectory())
			.map((entry) => readEpisodeSummary(path.join(projectsDir, entry.name), entry.name)),
	);
	return episodes.sort((a, b) => b.updated.localeCompare(a.updated) || b.id.localeCompare(a.id)).slice(0, limit);
}

export async function readEpisodeInfo(
	accountDir: string,
	id: string,
	detail: "summary" | "plan" = "summary",
): Promise<EpisodeInfo> {
	validateProjectId(id);
	const dir = path.join(accountDir, "projects", id);
	const summary = await readEpisodeSummary(dir, id);
	const body = detail === "plan" ? await fs.readFile(path.join(dir, "plan.md"), "utf8").catch(() => undefined) : undefined;
	return {
		...summary,
		dir,
		planPath: path.join(dir, "plan.md"),
		...(body !== undefined ? { body: body.length > 4000 ? `${body.slice(0, 4000)}…` : body } : {}),
	};
}

export async function createEpisode(
	accountDir: string,
	input: { id: string; theme: string; duration?: number },
): Promise<EpisodeRef> {
	validateProjectId(input.id);
	const theme = input.theme.trim();
	if (!theme) throw new WorkspaceError("PROJECT_NOT_FOUND", "theme is required to create a project");

	const dir = path.join(accountDir, "projects", input.id);
	if (isDirectory(dir)) {
		throw new WorkspaceError("PROJECT_EXISTS", `project already exists: ${dir}`);
	}

	await fs.mkdir(path.join(dir, "composition", "assets"), { recursive: true });
	await fs.mkdir(path.join(dir, "renders"), { recursive: true });
	await copyTemplateAssets(accountDir, dir);
	const plan = [
		"---",
		"status: draft",
		`theme: ${yamlScalar(theme)}`,
		...(input.duration !== undefined ? [`duration: ${input.duration}`] : []),
		"facts: []",
		"---",
		"",
		`# ${input.id} · ${theme}`,
		"",
		"## 目标",
		"",
		"- ",
		"",
	].join("\n");
	await fs.writeFile(path.join(dir, "plan.md"), plan, "utf8");
	return episodeRef(dir);
}

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------

type AccountJson = {
	id?: string;
	title?: string;
	status?: string;
	createdAt?: string;
};

function validateAccountId(id: string): void {
	if (!ACCOUNT_ID_PATTERN.test(id)) {
		throw new WorkspaceError(
			"ACCOUNT_NOT_FOUND",
			`invalid account name "${id}"; use 1-32 lowercase letters, digits or dashes`,
		);
	}
}

async function readAccountJson(dir: string): Promise<AccountJson> {
	const text = await fs.readFile(path.join(dir, "account.json"), "utf8").catch(() => undefined);
	if (!text) return {};
	try {
		const parsed = JSON.parse(text);
		return parsed && typeof parsed === "object" && !Array.isArray(parsed)
			? (parsed as AccountJson)
			: {};
	} catch {
		return {};
	}
}

async function writeAccountJson(dir: string, value: AccountJson): Promise<void> {
	await fs.writeFile(path.join(dir, "account.json"), `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function listAccounts(root: string, includeArchived = false): Promise<AccountSummary[]> {
	const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
	const accounts = await Promise.all(
		entries
			.filter((entry) => entry.isDirectory())
			.map(async (entry) => readAccountSummary(path.join(root, entry.name), entry.name)),
	);
	return accounts
		.filter((account) => includeArchived || account.status !== "archived")
		.sort((a, b) => b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id));
}

export async function readAccount(root: string, name: string): Promise<AccountInfo> {
	validateAccountId(name);
	const dir = path.join(root, name);
	if (!isDirectory(dir)) {
		throw new WorkspaceError("ACCOUNT_NOT_FOUND", `account not found: ${dir}`);
	}
	const summary = await readAccountSummary(dir, name);
	const [style, recent] = await Promise.all([
		fs.readFile(path.join(dir, "style.md"), "utf8").catch(() => undefined),
		listEpisodes(dir, 5),
	]);
	return {
		...summary,
		...(style ? { stylePreview: style.slice(0, 1500) } : {}),
		recent,
	};
}

export async function createAccount(
	root: string,
	name: string,
	title?: string,
): Promise<{ account: AccountInfo; created: boolean }> {
	validateAccountId(name);
	await fs.mkdir(root, { recursive: true });
	const dir = path.join(root, name);
	if (isDirectory(dir)) {
		return { account: await readAccount(root, name), created: false };
	}
	await Promise.all([
		fs.mkdir(path.join(dir, "skills"), { recursive: true }),
		fs.mkdir(path.join(dir, "assets", "brand"), { recursive: true }),
		fs.mkdir(path.join(dir, "assets", "bgm"), { recursive: true }),
		fs.mkdir(path.join(dir, "projects"), { recursive: true }),
	]);
	const resolvedTitle = title?.trim() || name;
	await writeAccountJson(dir, {
		id: name,
		title: resolvedTitle,
		createdAt: new Date().toISOString(),
		status: "active",
	});
	await fs.writeFile(
		path.join(dir, "style.md"),
		[
			"---",
			"canvas: 1920x1080",
			"colors:",
			'  background: "#0B0B0F"',
			'  foreground: "#FFFFFF"',
			'  accent: "#4F8CFF"',
			"fonts:",
			'  heading: "Inter"',
			'  body: "Inter"',
			"logo: assets/brand/logo.svg",
			"---",
			"",
			`# ${resolvedTitle}`,
			"",
			"账号风格说明（可编辑）：画布、颜色、字体、logo、voice、bgm、imageStyle。",
			"",
		].join("\n"),
		"utf8",
	);
	return { account: await readAccount(root, name), created: true };
}

export async function setAccountStatus(
	root: string,
	name: string,
	status: string,
): Promise<AccountInfo> {
	validateAccountId(name);
	const dir = path.join(root, name);
	if (!isDirectory(dir)) {
		throw new WorkspaceError("ACCOUNT_NOT_FOUND", `account not found: ${dir}`);
	}
	const current = await readAccountJson(dir);
	await writeAccountJson(dir, { ...current, id: current.id ?? name, status });
	return readAccount(root, name);
}

export async function removeAccount(root: string, name: string): Promise<void> {
	validateAccountId(name);
	const resolvedRoot = path.resolve(root);
	const dir = path.resolve(path.join(root, name));
	if (!isInside(resolvedRoot, dir) || !isDirectory(dir)) {
		throw new WorkspaceError("ACCOUNT_NOT_FOUND", `account not found: ${dir}`);
	}
	const active = (await listEpisodes(dir, 1000)).filter((episode) => episode.status !== "archived");
	if (active.length > 0) {
		throw new WorkspaceError(
			"ACCOUNT_CONFLICT",
			`${active.length} active episode(s) under ${dir}; archive or remove them first (${active
				.map((episode) => episode.id)
				.slice(0, 8)
				.join(", ")})`,
		);
	}
	await fs.rm(dir, { recursive: true, force: false });
}

async function readAccountSummary(dir: string, id: string): Promise<AccountSummary> {
	const [json, stat, hasStyle, hasAssets, episodes] = await Promise.all([
		readAccountJson(dir),
		fs.stat(path.join(dir, "account.json")).catch(() => undefined),
		isFileAsync(path.join(dir, "style.md")),
		isDirectoryAsync(path.join(dir, "assets")),
		listEpisodes(dir, 1000),
	]);
	return {
		id,
		title: textOr(json.title, id),
		status: textOr(json.status, "active"),
		dir,
		projects: episodes.length,
		updated: (stat?.mtime ?? new Date(0)).toISOString(),
		hasStyle,
		hasAssets,
	};
}

// ---------------------------------------------------------------------------
// Episode updates, removal and renders
// ---------------------------------------------------------------------------

export interface EpisodePlanUpdates {
	theme?: string;
	duration?: number;
	status?: string;
}

export async function setEpisodePlan(
	accountDir: string,
	id: string,
	updates: EpisodePlanUpdates,
): Promise<EpisodeInfo> {
	validateProjectId(id);
	const dir = path.join(accountDir, "projects", id);
	const planPath = path.join(dir, "plan.md");
	const plan = await fs.readFile(planPath, "utf8").catch(() => undefined);
	if (plan === undefined) {
		throw new WorkspaceError("PROJECT_NOT_FOUND", `project not found: ${dir}`);
	}
	await fs.writeFile(planPath, updateFrontmatter(plan, updates), "utf8");
	return readEpisodeInfo(accountDir, id);
}

export async function removeEpisode(accountDir: string, id: string): Promise<void> {
	validateProjectId(id);
	const projectsDir = path.join(accountDir, "projects");
	const dir = path.join(projectsDir, id);
	if (!isInside(projectsDir, dir) || !isDirectory(dir)) {
		throw new WorkspaceError("PROJECT_NOT_FOUND", `project not found: ${dir}`);
	}
	await fs.rm(dir, { recursive: true, force: false });
}

export async function listRenders(accountDir: string, id: string): Promise<RenderSummary[]> {
	validateProjectId(id);
	const rendersDir = path.join(accountDir, "projects", id, "renders");
	const latest = await readLatestRender(rendersDir);
	const entries = await fs.readdir(rendersDir, { withFileTypes: true }).catch(() => []);
	const renders = await Promise.all(
		entries
			.filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".mp4"))
			.map(async (entry) => {
				const filePath = path.join(rendersDir, entry.name);
				const stat = await fs.stat(filePath).catch(() => undefined);
				const manifest = await readRenderManifest(rendersDir, entry.name);
				return {
					file: entry.name,
					path: filePath,
					bytes: stat?.size ?? 0,
					updated: (stat?.mtime ?? new Date(0)).toISOString(),
					latest: latest === entry.name,
					...(manifest ? { manifest } : {}),
				};
			}),
	);
	return renders.sort((a, b) => b.updated.localeCompare(a.updated) || a.file.localeCompare(b.file));
}

export async function removeRender(
	accountDir: string,
	id: string,
	file: string,
): Promise<{ removed: boolean; latestRemoved: boolean; nextLatest?: string }> {
	validateProjectId(id);
	if (!file || file !== path.basename(file) || !file.toLowerCase().endsWith(".mp4")) {
		throw new WorkspaceError("PROJECT_NOT_FOUND", `invalid render file: ${file}`);
	}
	const rendersDir = path.join(accountDir, "projects", id, "renders");
	const filePath = path.join(rendersDir, file);
	if (!isFile(filePath)) {
		throw new WorkspaceError("PROJECT_NOT_FOUND", `render not found: ${filePath}`);
	}
	const latest = await readLatestRender(rendersDir);
	await fs.rm(filePath, { force: true });
	await fs.rm(path.join(rendersDir, `${file}.manifest.json`), { force: true });
	const latestRemoved = latest === file;
	let nextLatest: string | undefined;
	if (latestRemoved) {
		const remaining = await listRenders(accountDir, id);
		nextLatest = remaining[0]?.file;
		if (nextLatest) {
			await writeLatestRender(rendersDir, nextLatest);
		} else {
			await fs.rm(path.join(rendersDir, "latest.json"), { force: true });
		}
	}
	return { removed: true, latestRemoved, ...(nextLatest ? { nextLatest } : {}) };
}

export async function readLatestRender(rendersDir: string): Promise<string | undefined> {
	const text = await fs.readFile(path.join(rendersDir, "latest.json"), "utf8").catch(() => undefined);
	if (!text) return undefined;
	try {
		const parsed = JSON.parse(text);
		return typeof parsed?.file === "string" ? parsed.file : undefined;
	} catch {
		return undefined;
	}
}

export async function writeLatestRender(rendersDir: string, file: string): Promise<void> {
	await fs.mkdir(rendersDir, { recursive: true });
	await fs.writeFile(
		path.join(rendersDir, "latest.json"),
		`${JSON.stringify({ file, updatedAt: new Date().toISOString() }, null, 2)}\n`,
		"utf8",
	);
}

async function readRenderManifest(
	rendersDir: string,
	file: string,
): Promise<RenderManifest | undefined> {
	const text = await fs
		.readFile(path.join(rendersDir, `${file}.manifest.json`), "utf8")
		.catch(() => undefined);
	if (!text) return undefined;
	try {
		const parsed = JSON.parse(text);
		return parsed && typeof parsed === "object" && !Array.isArray(parsed)
			? (parsed as RenderManifest)
			: undefined;
	} catch {
		return undefined;
	}
}

function updateFrontmatter(plan: string, updates: EpisodePlanUpdates): string {
	const lines = plan.replace(/\r\n/g, "\n").split("\n");
	const hasFrontmatter = lines[0]?.trim() === "---";
	const close = hasFrontmatter ? lines.findIndex((line, index) => index > 0 && line.trim() === "---") : -1;
	const head = hasFrontmatter && close > 0 ? lines.slice(1, close) : [];
	const body = hasFrontmatter && close > 0 ? lines.slice(close + 1) : lines;

	const setLine = (key: string, value: string) => {
		const index = head.findIndex((line) => new RegExp(`^${key}\\s*:`).test(line));
		if (index >= 0) {
			head[index] = `${key}: ${value}`;
		} else {
			head.push(`${key}: ${value}`);
		}
	};
	if (updates.status !== undefined) setLine("status", updates.status.trim() || "draft");
	if (updates.theme !== undefined) setLine("theme", yamlScalar(updates.theme.trim()));
	if (updates.duration !== undefined) setLine("duration", String(updates.duration));

	return ["---", ...head, "---", ...body].join("\n");
}

async function isFileAsync(value: string): Promise<boolean> {
	const stat = await fs.stat(value).catch(() => undefined);
	return stat?.isFile() ?? false;
}

async function hasRenderFile(dir: string): Promise<boolean> {
	const entries = await fs.readdir(path.join(dir, "renders"), { withFileTypes: true }).catch(() => []);
	return entries.some((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".mp4"));
}

/**
 * Copy the assets every episode needs so `hf_render` does not fail on a missing
 * system font and the agent does not spend turns re-downloading them:
 * locally embedded fonts, GSAP, the bundled SFX library and the account logo.
 */
async function copyTemplateAssets(accountDir: string, projectDir: string): Promise<void> {
	const assetsDir = path.join(projectDir, "composition", "assets");
	const packageRoot = getPackageDir();
	await copyDirIfExists(path.join(packageRoot, "assets", "fonts"), path.join(assetsDir, "fonts"));
	await copyFileIfExists(path.join(packageRoot, "assets", "gsap.min.js"), path.join(assetsDir, "gsap.min.js"));
	await copyDirIfExists(
		path.join(packageRoot, "skills", "media-use", "audio", "assets", "sfx"),
		path.join(assetsDir, "sfx"),
	);
	await copyFileIfExists(
		path.join(accountDir, "assets", "brand", "logo.svg"),
		path.join(assetsDir, "brand", "logo.svg"),
	);
}

async function copyDirIfExists(from: string, to: string): Promise<void> {
	try {
		const stat = await fs.stat(from);
		if (!stat.isDirectory()) return;
	} catch {
		return;
	}
	await fs.mkdir(path.dirname(to), { recursive: true });
	await fs.cp(from, to, { recursive: true, force: true });
}

async function copyFileIfExists(from: string, to: string): Promise<void> {
	try {
		const stat = await fs.stat(from);
		if (!stat.isFile()) return;
	} catch {
		return;
	}
	await fs.mkdir(path.dirname(to), { recursive: true });
	await fs.copyFile(from, to);
}

export function formatEpisodeLine(episode: EpisodeSummary, activeId?: string): string {
	const marker = episode.id === activeId ? "*" : " ";
	const duration = episode.duration !== undefined ? ` | ${episode.duration}s` : "";
	const theme = episode.theme.length > 60 ? `${episode.theme.slice(0, 60)}…` : episode.theme;
	return `${marker} ${episode.id} | ${episode.status} | ${theme}${duration} | ${episode.updated.slice(0, 10)}`;
}

async function readEpisodeSummary(dir: string, id: string): Promise<EpisodeSummary> {
	const planPath = path.join(dir, "plan.md");
	const [plan, stat, hasComposition, hasRender] = await Promise.all([
		fs.readFile(planPath, "utf8").catch(() => undefined),
		fs.stat(planPath).catch(() => undefined),
		isDirectoryAsync(path.join(dir, "composition")),
		hasRenderFile(dir),
	]);

	let status = "?";
	let theme = "(no plan.md)";
	let duration: number | undefined;
	if (plan) {
		try {
			const { frontmatter } = parseFrontmatter(plan);
			status = textOr(frontmatter.status, "draft");
			theme = textOr(frontmatter.theme, "(untitled)");
			const parsedDuration = Number(frontmatter.duration);
			if (Number.isFinite(parsedDuration) && parsedDuration > 0) duration = parsedDuration;
		} catch {
			status = "invalid";
			theme = "(invalid frontmatter)";
		}
	}

	return {
		id,
		status,
		theme,
		...(duration !== undefined ? { duration } : {}),
		updated: (stat?.mtime ?? new Date(0)).toISOString(),
		hasPlan: Boolean(plan),
		hasComposition,
		hasRender,
	};
}

function episodeRef(dir: string): EpisodeRef {
	return { id: path.basename(dir), dir, planPath: path.join(dir, "plan.md") };
}

function validateProjectId(id: string): void {
	if (!PROJECT_ID_PATTERN.test(id)) {
		throw new WorkspaceError(
			"PROJECT_NOT_FOUND",
			`invalid project id "${id}"; use 1-32 lowercase letters, digits or dashes`,
		);
	}
}

function resolveProjectOption(accountDir: string, raw: string): string {
	const projectsDir = path.join(accountDir, "projects");
	let dir: string;
	if (path.isAbsolute(raw)) {
		dir = path.resolve(raw);
	} else {
		const fromAccount = path.resolve(accountDir, raw);
		dir = isDirectory(fromAccount) ? fromAccount : path.resolve(projectsDir, raw);
	}
	if (!isInside(projectsDir, dir)) {
		throw new WorkspaceError("PROJECT_OUTSIDE_ACCOUNT", `project must be under ${projectsDir}: ${dir}`);
	}
	if (!isDirectory(dir)) {
		throw new WorkspaceError("PROJECT_NOT_FOUND", `project not found: ${dir}`);
	}
	return dir;
}

function findAccountAncestor(start: string, accountsRoot: string): string | undefined {
	let dir = start;
	while (true) {
		const relative = path.relative(accountsRoot, dir);
		if (relative && !relative.startsWith("..") && !path.isAbsolute(relative)) {
			const first = relative.split(path.sep).filter(Boolean)[0];
			if (first) {
				const actual = findChild(accountsRoot, first) ?? first;
				const candidate = path.join(accountsRoot, actual);
				if (isAccountDirectory(candidate)) return candidate;
			}
		}
		const parent = path.dirname(dir);
		if (parent === dir) return undefined;
		dir = parent;
	}
}

function findProjectAncestor(start: string, accountDir: string): string | undefined {
	const projectsDir = path.join(accountDir, "projects");
	const relative = path.relative(projectsDir, start);
	if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return undefined;
	const first = relative.split(path.sep).filter(Boolean)[0];
	if (!first) return undefined;
	const actual = findChild(projectsDir, first) ?? first;
	return isDirectory(path.join(projectsDir, actual)) ? actual : undefined;
}

function isAccountDirectory(dir: string): boolean {
	return (
		isDirectory(dir) &&
		(isFile(path.join(dir, "style.md")) || isDirectory(path.join(dir, "projects")))
	);
}

function looksLikeProject(dir: string): boolean {
	return isDirectory(path.join(dir, "composition")) || isFile(path.join(dir, "plan.md"));
}

function isDirectory(value: string): boolean {
	try {
		return fsSync.statSync(value).isDirectory();
	} catch {
		return false;
	}
}

function isFile(value: string): boolean {
	try {
		return fsSync.statSync(value).isFile();
	} catch {
		return false;
	}
}

async function isDirectoryAsync(value: string): Promise<boolean> {
	const stat = await fs.stat(value).catch(() => undefined);
	return stat?.isDirectory() ?? false;
}

function isInside(parent: string, child: string): boolean {
	const relative = path.relative(parent, child);
	return !relative.startsWith("..") && !path.isAbsolute(relative);
}

function canonicalPath(value: string): string {
	const resolved = path.resolve(value);
	try {
		return fsSync.realpathSync.native(resolved);
	} catch {
		return resolved;
	}
}

function pathsEqual(a: string, b: string): boolean {
	const left = path.resolve(a);
	const right = path.resolve(b);
	return process.platform === "win32" ? left.toLowerCase() === right.toLowerCase() : left === right;
}

/** Windows paths are case-insensitive; keep the on-disk spelling. */
function findChild(dir: string, name: string): string | undefined {
	if (process.platform !== "win32") return undefined;
	try {
		return fsSync
			.readdirSync(dir)
			.find((entry) => entry.toLowerCase() === name.toLowerCase());
	} catch {
		return undefined;
	}
}

function textOr(value: unknown, fallback: string): string {
	return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function yamlScalar(value: string): string {
	return JSON.stringify(value);
}
