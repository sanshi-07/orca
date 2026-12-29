/**
 * Asset provenance (`composition/assets/credits.json`).
 *
 * News photos and other imported media need a source trail. The file is a
 * simple append/upsert list keyed by the asset path; `hf_media action=import`
 * writes it, and `hf_verify` reports raster images that are not covered.
 */
import fsp from "node:fs/promises";
import path from "node:path";

export const CREDITS_RELATIVE = "assets/credits.json";

const RASTER_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);

export type CreditEntry = {
	path: string;
	sha256?: string;
	bytes?: number;
	source?: string;
	url?: string;
	license?: string;
	note?: string;
	importedAt?: string;
};

export type CreditsFile = {
	version: 1;
	assets: CreditEntry[];
};

export type CreditsCoverage = {
	total: number;
	credited: number;
	missing: string[];
};

function emptyCredits(): CreditsFile {
	return { version: 1, assets: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function creditsPath(compositionDir: string): string {
	return path.join(compositionDir, CREDITS_RELATIVE);
}

export async function readCredits(compositionDir: string): Promise<CreditsFile> {
	try {
		const parsed = JSON.parse(await fsp.readFile(creditsPath(compositionDir), "utf8")) as unknown;
		if (!isRecord(parsed) || !Array.isArray(parsed.assets)) return emptyCredits();
		const assets = parsed.assets
			.filter(isRecord)
			.filter((entry) => typeof entry.path === "string" && entry.path.trim())
			.map((entry) => ({ ...entry, path: String(entry.path) }) as CreditEntry);
		return { version: 1, assets };
	} catch {
		return emptyCredits();
	}
}

export async function writeCredits(compositionDir: string, credits: CreditsFile): Promise<void> {
	const file = creditsPath(compositionDir);
	await fsp.mkdir(path.dirname(file), { recursive: true });
	await fsp.writeFile(file, `${JSON.stringify(credits, null, 2)}\n`, "utf8");
}

export function upsertCredit(credits: CreditsFile, entry: CreditEntry): void {
	const normalized = entry.path.replace(/\\/g, "/");
	const index = credits.assets.findIndex((item) => item.path.replace(/\\/g, "/") === normalized);
	if (index >= 0) credits.assets[index] = { ...credits.assets[index], ...entry, path: normalized };
	else credits.assets.push({ ...entry, path: normalized });
}

export function normalizeAssetPath(compositionDir: string, absolute: string): string {
	return path.relative(compositionDir, absolute).split(path.sep).join("/");
}

async function listRasterImages(compositionDir: string): Promise<string[]> {
	const assetsDir = path.join(compositionDir, "assets");
	const found: string[] = [];
	const walk = async (dir: string): Promise<void> => {
		let entries;
		try {
			entries = await fsp.readdir(dir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const entry of entries) {
			const absolute = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
				await walk(absolute);
				continue;
			}
			if (!entry.isFile()) continue;
			const extension = path.extname(entry.name).toLowerCase();
			if (!RASTER_EXTENSIONS.has(extension)) continue;
			found.push(normalizeAssetPath(compositionDir, absolute));
		}
	};
	await walk(assetsDir);
	return found;
}

/**
 * Raster images that have no matching entry in `assets/credits.json`.
 * Brand marks and locally drawn SVG art are not counted; news photos are.
 */
export async function checkCreditsCoverage(compositionDir: string): Promise<CreditsCoverage> {
	const images = (await listRasterImages(compositionDir)).filter(
		(asset) => !asset.startsWith("assets/brand/"),
	);
	const credits = await readCredits(compositionDir);
	const creditedPaths = new Set(credits.assets.map((entry) => entry.path.replace(/\\/g, "/")));
	const missing = images.filter((asset) => !creditedPaths.has(asset));
	return {
		total: images.length,
		credited: images.length - missing.length,
		missing,
	};
}