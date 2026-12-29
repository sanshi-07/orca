/**
 * Account consistency helpers.
 *
 * One account directory holds the always-on skill, the machine-readable style,
 * the brand assets and the episode projects. The default root is
 * `~/.orca-agent/accounts`, outside the installed package; set `ORCA_AGENT_ACCOUNTS_ROOT`
 * to use a workspace-local root. The agent receives the account body inside the
 * <workspace> prompt section before each run; hf_render checks the same style
 * values before it starts a render.
 */
import fsSync from "node:fs";
import fs from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { parseFrontmatter } from "../utils/frontmatter.ts";

/** User data lives outside the installed package; ORCA_AGENT_ACCOUNTS_ROOT relocates it. */
function defaultAccountsRoot(): string {
	const override = process.env.ORCA_AGENT_ACCOUNTS_ROOT?.trim();
	return override || path.join(homedir(), ".orca-agent", "accounts");
}

// Keep the per-turn account section small; the full files stay on disk for the agent to read.
const SKILL_BODY_LIMIT = 2_000;
const STYLE_BODY_LIMIT = 600;
const EPISODE_LINE_LIMIT = 240;
const RECENT_EPISODE_LIMIT = 6;

export type AccountContext = {
	account: string;
	project?: string;
	accountDir: string;
	projectDir?: string;
};

export type AccountViolation = {
	id: string;
	message: string;
};

export type AccountCheckResult = {
	account: string;
	project?: string;
	ok: boolean;
	violations: AccountViolation[];
};

export type Canvas = { width?: number; height?: number };

export type StyleConfig = {
	canvas?: Canvas;
	/**
	 * Optional canvas whitelist. An account that ships both vertical and
	 * horizontal cuts lists both here; each episode picks one in plan.md.
	 */
	canvasOptions?: Canvas[] | string;
	colors?: Record<string, string>;
	fonts?: Record<string, string>;
	logo?: string;
	voice?: string;
	bgm?: string;
	imageStyle?: string;
};

type AccountSkill = {
	name: string;
	dir: string;
	body: string;
};

// ---------------------------------------------------------------------------
// Resolution
// ---------------------------------------------------------------------------

export function resolveAccountContext(
	cwd: string,
	accountsRoot = defaultAccountsRoot(),
): AccountContext | undefined {
	const root = realpath(accountsRoot);
	const resolvedCwd = realpath(cwd);
	if (!root || !resolvedCwd) return undefined;

	const relative = path.relative(root, resolvedCwd);
	if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return undefined;

	const parts = relative.split(path.sep).filter(Boolean);
	const account = findChild(root, parts[0]) ?? parts[0];
	if (!account) return undefined;

	const accountDir = path.join(root, account);
	if (!isDirectory(accountDir)) return undefined;

	let project: string | undefined;
	if (parts[1]?.toLowerCase() === "projects" && parts[2]) {
		const projectsDir = path.join(accountDir, "projects");
		const candidate = findChild(projectsDir, parts[2]) ?? parts[2];
		if (isDirectory(path.join(projectsDir, candidate))) project = candidate;
	}

	return {
		account,
		project,
		accountDir,
		projectDir: project ? path.join(accountDir, "projects", project) : undefined,
	};
}

function realpath(value: string): string | undefined {
	try {
		return fsSync.realpathSync(value);
	} catch {
		return undefined;
	}
}

function isDirectory(value: string): boolean {
	try {
		return fsSync.statSync(value).isDirectory();
	} catch {
		return false;
	}
}

/** Windows paths are case-insensitive; keep the on-disk spelling in prompts. */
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

// ---------------------------------------------------------------------------
// Prompt context
// ---------------------------------------------------------------------------

export function formatAccountContext(ctx: AccountContext): string {
	const lines: string[] = [
		`account: ${ctx.account}`,
		`project: ${ctx.project ?? "(none)"}`,
		`account dir: ${ctx.accountDir}`,
	];
	if (ctx.projectDir) lines.push(`project dir: ${ctx.projectDir}`);

	lines.push("", formatAccountBody(ctx.accountDir));

	if (ctx.projectDir) {
		lines.push("", "## Current project", `- plan: ${path.join(ctx.projectDir, "plan.md")}`);
		const canvas = resolveCanvasForProject(ctx.projectDir, readStyleFile(ctx.accountDir).style);
		if (canvas) lines.push(`- canvas: ${formatCanvas(canvas)} (plan.md overrides style.md)`);
	}

	return lines.join("\n");
}

/** Style, recent episodes and skills without the account/project header. */
export function formatAccountBody(accountDir: string): string {
	const styleFile = readStyleFile(accountDir);
	const skills = readSkills(accountDir);

	const lines: string[] = ["## Style"];
	lines.push(...formatStyle(styleFile.style));
	if (styleFile.body) lines.push("", "Style notes:", truncate(styleFile.body, STYLE_BODY_LIMIT));

	lines.push("", "## Recent episodes");
	const recent = readRecentEpisodes(accountDir, RECENT_EPISODE_LIMIT);
	lines.push(...(recent.length > 0 ? recent : ["- (none)"]));

	lines.push("", "## Account skills");
	if (skills.length === 0) {
		lines.push("(missing skills/<name>/SKILL.md)");
	} else {
		for (const skill of skills) {
			lines.push(`### ${skill.name}`, `dir: ${skill.dir}`, truncate(skill.body, SKILL_BODY_LIMIT), "");
		}
	}

	return lines.join("\n");
}

function readSkills(accountDir: string): AccountSkill[] {
	const skillsDir = path.join(accountDir, "skills");
	let entries: fsSync.Dirent[];
	try {
		entries = fsSync.readdirSync(skillsDir, { withFileTypes: true });
	} catch {
		return [];
	}

	return entries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort()
		.flatMap((name) => {
			const dir = path.join(skillsDir, name);
			const file = readText(path.join(dir, "SKILL.md"));
			if (!file) return [];
			try {
				const { frontmatter, body } = parseFrontmatter(file);
				const display = textOr(frontmatter.name, name);
				return [{ name: display, dir, body: body.trim() }];
			} catch {
				return [];
			}
		});
}

function formatStyle(style: StyleConfig | undefined): string[] {
	if (!style) return ["- (style.md frontmatter missing or invalid)"];

	const lines: string[] = [];
	const width = style.canvas?.width;
	const height = style.canvas?.height;
	if (width || height) lines.push(`- canvas: ${width ?? "?"}x${height ?? "?"}`);

	const options = canvasOptions(style);
	if (options.length > 0) {
		lines.push(`- canvas options: ${options.map(formatCanvas).join("; ")}`);
	}

	const colors = Object.entries(style.colors ?? {});
	if (colors.length > 0) {
		lines.push(`- colors: ${colors.map(([key, value]) => `--${key} ${value}`).join("; ")}`);
	}

	const fonts = Object.entries(style.fonts ?? {});
	if (fonts.length > 0) {
		lines.push(`- fonts: ${fonts.map(([role, family]) => `${role} "${family}"`).join("; ")}`);
	}

	if (style.logo) lines.push(`- logo: ${style.logo}`);
	if (style.voice) lines.push(`- voice: ${style.voice}`);
	if (style.bgm) lines.push(`- bgm: ${style.bgm}`);
	if (style.imageStyle) lines.push(`- imageStyle: ${style.imageStyle}`);
	return lines.length > 0 ? lines : ["- (style.md frontmatter is empty)"];
}

const CANVAS_PATTERN = /^(\d{2,5})\s*[x×]\s*(\d{2,5})$/i;

/** Accept `{ width, height }` or the compact `"1080x1920"` form. */
export function parseCanvas(value: unknown): Canvas | undefined {
	if (typeof value === "string") {
		const match = CANVAS_PATTERN.exec(value.trim());
		if (!match) return undefined;
		return { width: Number(match[1]), height: Number(match[2]) };
	}
	if (!value || typeof value !== "object") return undefined;

	const record = value as Record<string, unknown>;
	const width = Number(record.width);
	const height = Number(record.height);
	const canvas: Canvas = {};
	if (Number.isFinite(width) && width > 0) canvas.width = Math.round(width);
	if (Number.isFinite(height) && height > 0) canvas.height = Math.round(height);
	return canvas.width || canvas.height ? canvas : undefined;
}

/** Canvas whitelist from `<account>/style.md`. */
function canvasOptions(style: StyleConfig | undefined): Canvas[] {
	const raw = style?.canvasOptions;
	const values = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/[;,]/) : [];
	const parsed = values
		.map((value) => parseCanvas(value))
		.filter((value): value is Canvas => value !== undefined);
	return parsed.length > 0 ? parsed : style?.canvas ? [style.canvas] : [];
}

/** Canvas explicitly chosen by `<project>/plan.md`. */
export function readPlanCanvas(projectDir: string): Canvas | undefined {
	const raw = readText(path.join(projectDir, "plan.md"));
	if (!raw) return undefined;
	try {
		return parseCanvas(parseFrontmatter(raw).frontmatter.canvas);
	} catch {
		return undefined;
	}
}

/**
 * Effective canvas for an episode: plan.md override first, then the account
 * whitelist, then the singular account canvas.
 */
export function resolveCanvasForProject(
	projectDir: string,
	style?: StyleConfig,
): Canvas | undefined {
	return readPlanCanvas(projectDir) ?? canvasOptions(style)[0];
}

export function formatCanvas(canvas: Canvas | undefined): string {
	if (!canvas?.width && !canvas?.height) return "(unset)";
	return `${canvas.width ?? "?"}x${canvas.height ?? "?"}`;
}

/** A missing dimension on the allowed canvas means "either". */
function canvasMatches(allowed: Canvas, actual: { width?: number; height?: number }): boolean {
	return (
		(!allowed.width || allowed.width === actual.width) &&
		(!allowed.height || allowed.height === actual.height)
	);
}

function readRecentEpisodes(accountDir: string, limit: number): string[] {
	const projectsDir = path.join(accountDir, "projects");
	let entries: fsSync.Dirent[];
	try {
		entries = fsSync.readdirSync(projectsDir, { withFileTypes: true });
	} catch {
		return [];
	}

	const names = entries
		.filter((entry) => entry.isDirectory())
		.map((entry) => ({
			name: entry.name,
			updated: fileMtime(path.join(projectsDir, entry.name, "plan.md")),
		}))
		.sort((a, b) => b.updated - a.updated || b.name.localeCompare(a.name))
		.slice(0, limit)
		.map((entry) => entry.name);

	return names.map((name) => {
		const plan = readText(path.join(projectsDir, name, "plan.md"));
		if (!plan) return `- ${name} | (no plan.md)`;
		try {
			const { frontmatter } = parseFrontmatter(plan);
			const status = textOr(frontmatter.status, "?");
			const theme = textOr(frontmatter.theme, "?");
			const facts = factsText(frontmatter.facts);
			const line = `- ${name} | ${status} | ${theme}${facts ? ` | ${facts}` : ""}`;
			return truncate(line, EPISODE_LINE_LIMIT);
		} catch {
			return `- ${name} | (invalid frontmatter)`;
		}
	});
}

function fileMtime(file: string): number {
	try {
		return fsSync.statSync(file).mtimeMs;
	} catch {
		return 0;
	}
}

function textOr(value: unknown, fallback: string): string {
	return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function factsText(value: unknown): string {
	if (Array.isArray(value)) {
		return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).join("; ");
	}
	return typeof value === "string" ? value.trim() : "";
}

function truncate(value: string, limit: number): string {
	return value.length <= limit ? value : `${value.slice(0, limit).trimEnd()}…`;
}

function readText(file: string): string | undefined {
	try {
		return fsSync.readFileSync(file, "utf8");
	} catch {
		return undefined;
	}
}

// ---------------------------------------------------------------------------
// Style check
// ---------------------------------------------------------------------------

export async function checkAccount(
	projectDir: string,
	accountsRoot?: string,
	accountDir?: string,
): Promise<AccountCheckResult | undefined> {
	const ctx = accountDir
		? contextFromAccountDir(projectDir, accountDir)
		: resolveAccountContext(projectDir, accountsRoot);
	if (!ctx?.projectDir) return undefined;

	const style = readStyleFile(ctx.accountDir).style;
	if (!style) return undefined;

	const html = await fs
		.readFile(path.join(ctx.projectDir, "composition", "index.html"), "utf8")
		.catch(() => undefined);
	if (html === undefined) return undefined;

	const violations: AccountViolation[] = [];
	checkCanvas(html, style, ctx.projectDir, violations);
	checkColors(html, style.colors, violations);
	checkFonts(html, style.fonts, violations);
	await checkLogo(html, style.logo, ctx.projectDir, violations);

	return {
		account: ctx.account,
		project: ctx.project,
		ok: violations.length === 0,
		violations,
	};
}

/** Build a context for an account path that is outside ORCA_AGENT_ACCOUNTS_ROOT. */
function contextFromAccountDir(projectDir: string, accountDir: string): AccountContext | undefined {
	const account = path.resolve(accountDir);
	const project = path.resolve(projectDir);
	const relative = path.relative(account, project);
	if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return undefined;
	const parts = relative.split(path.sep).filter(Boolean);
	const projectsIndex = parts.findIndex((part) => part.toLowerCase() === "projects");
	const projectName = projectsIndex >= 0 ? parts[projectsIndex + 1] : parts[parts.length - 1];
	if (!projectName) return undefined;
	return {
		account: path.basename(account),
		project: projectName,
		accountDir: account,
		projectDir: project,
	};
}

function checkCanvas(
	html: string,
	style: StyleConfig,
	projectDir: string,
	violations: AccountViolation[],
): void {
	const allowed = canvasOptions(style);
	const projectCanvas = readPlanCanvas(projectDir);
	if (allowed.length === 0 && !projectCanvas) return;

	const allowedText = allowed.map(formatCanvas).join(" / ");
	if (projectCanvas && allowed.length > 0 && !allowed.some((option) => canvasMatches(option, projectCanvas))) {
		violations.push({
			id: "canvas",
			message: `plan.md canvas ${formatCanvas(projectCanvas)} is not allowed; use ${allowedText}`,
		});
	}

	const rootTag = /<[^>]*\bid\s*=\s*["']root["'][^>]*>/i.exec(html)?.[0];
	if (!rootTag) {
		violations.push({ id: "canvas", message: "#root with data-width/data-height not found" });
		return;
	}

	const width = Number(attribute(rootTag, "data-width"));
	const height = Number(attribute(rootTag, "data-height"));
	const actual: Canvas = {
		...(Number.isFinite(width) && width > 0 ? { width } : {}),
		...(Number.isFinite(height) && height > 0 ? { height } : {}),
	};
	if (!actual.width && !actual.height) {
		violations.push({ id: "canvas", message: "#root is missing data-width/data-height" });
		return;
	}

	const expected = projectCanvas ? [projectCanvas] : allowed;
	if (!expected.some((option) => canvasMatches(option, actual))) {
		const hint = expected.length > 1 ? `one of ${allowedText}` : formatCanvas(expected[0]);
		violations.push({
			id: "canvas",
			message: `expected ${hint}, found ${formatCanvas(actual)}`,
		});
	}
}

function attribute(tag: string, name: string): string | undefined {
	return new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(tag)?.[1];
}

function checkColors(
	html: string,
	colors: StyleConfig["colors"],
	violations: AccountViolation[],
): void {
	const expected = Object.entries(colors ?? {});
	if (expected.length === 0) return;

	const rootBlocks = [...html.matchAll(/:root\s*\{([\s\S]*?)\}/gi)].map((match) => match[1]);
	const declarations = rootBlocks.length > 0 ? rootBlocks.join("\n") : html;
	const variables = new Map<string, string>();
	for (const match of declarations.matchAll(/(--[A-Za-z0-9_-]+)\s*:\s*([^;}\n]+)/g)) {
		variables.set(match[1], match[2].trim());
	}

	for (const [key, expectedValue] of expected) {
		const variable = `--${key}`;
		const actualValue = variables.get(variable);
		if (!actualValue) {
			violations.push({ id: `color.${key}`, message: `missing CSS variable ${variable}` });
			continue;
		}
		const actual = normalizeHex(actualValue) ?? actualValue.trim().toLowerCase();
		const wanted = normalizeHex(expectedValue) ?? expectedValue.trim().toLowerCase();
		if (actual !== wanted) {
			violations.push({ id: `color.${key}`, message: `expected ${wanted}, found ${actual}` });
		}
	}
}

function checkFonts(
	html: string,
	fonts: StyleConfig["fonts"],
	violations: AccountViolation[],
): void {
	const expected = Object.entries(fonts ?? {});
	if (expected.length === 0) return;

	const declared = new Set<string>();
	for (const match of html.matchAll(/font-family\s*:\s*([^;}\n]+)/gi)) {
		for (const family of match[1].split(",")) {
			const normalized = normalizeFamily(family);
			if (normalized) declared.add(normalized);
		}
	}

	for (const [role, family] of expected) {
		const wanted = normalizeFamily(family);
		if (wanted && !declared.has(wanted)) {
			violations.push({ id: `font.${role}`, message: `font-family "${family}" not found` });
		}
	}
}

async function checkLogo(
	html: string,
	logo: string | undefined,
	projectDir: string,
	violations: AccountViolation[],
): Promise<void> {
	if (!logo) return;

	const wanted = normalizeAssetPath(logo);
	const sources = [...html.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)].map((match) =>
		normalizeAssetPath(match[1]),
	);
	if (!sources.includes(wanted)) {
		violations.push({ id: "logo", message: `logo ${wanted} is not referenced by <img src>` });
	}

	const file = path.resolve(projectDir, "composition", wanted);
	const exists = await fs
		.stat(file)
		.then((stat) => stat.isFile())
		.catch(() => false);
	if (!exists) violations.push({ id: "logo", message: `missing ${wanted} under composition/` });
}

function normalizeHex(value: string): string | undefined {
	const trimmed = value.trim().replace(/!important\s*$/i, "").trim().toLowerCase();
	if (!trimmed.startsWith("#")) return undefined;
	const hex = trimmed.slice(1);
	if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(hex)) return undefined;
	return `#${hex.length === 3 ? hex.split("").map((char) => char + char).join("") : hex}`;
}

function normalizeFamily(value: string): string {
	return value.replace(/!important\s*$/i, "").replace(/["']/g, "").trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeAssetPath(value: string): string {
	return value.trim().replace(/\\/g, "/").replace(/^\.\//, "");
}

/** Read the account style frontmatter for media defaults. */
export function readAccountStyle(accountDir: string): StyleConfig | undefined {
	return readStyleFile(accountDir).style;
}

function readStyleFile(accountDir: string): { style?: StyleConfig; body: string } {
	const raw = readText(path.join(accountDir, "style.md"));
	if (!raw) return { body: "" };
	try {
		const { frontmatter, body } = parseFrontmatter(raw);
		const style = frontmatter as StyleConfig;
		const hasStyle =
			!!style.canvas ||
			!!style.canvasOptions ||
			!!style.colors ||
			!!style.fonts ||
			!!style.logo ||
			!!style.voice ||
			!!style.bgm ||
			!!style.imageStyle;
		return { style: hasStyle ? style : undefined, body: body.trim() };
	} catch {
		return { body: "" };
	}
}