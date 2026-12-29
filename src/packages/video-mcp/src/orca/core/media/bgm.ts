import fs from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "../../utils/frontmatter.ts";
import type { WorkspaceContext } from "../workspace.ts";
import { isFile, isInside } from "./project.ts";
import type { BgmConfig } from "./types.ts";
import { MediaError } from "./types.ts";

export type BgmTrack = {
	id: string;
	file: string;
	mood: string[];
	bpm?: number;
	duration?: number;
	license?: string;
};

export type BgmCatalog = {
	dir: string;
	tracks: BgmTrack[];
};

export function readBgmCatalog(workspace: WorkspaceContext, config: BgmConfig): BgmCatalog {
	const candidates = [
		config.dir,
		workspace.account ? path.join(workspace.account.dir, "assets", "bgm") : undefined,
		config.fallbackDir,
	].filter((value): value is string => Boolean(value));

	for (const dir of candidates) {
		const index = path.join(dir, "index.md");
		if (!isFile(index)) continue;
		const tracks = parseTracks(index);
		if (tracks.length > 0) return { dir, tracks };
	}
	return { dir: candidates[0] ?? config.fallbackDir, tracks: [] };
}

export function selectTrack(catalog: BgmCatalog, query: { track?: string; query?: string }): BgmTrack {
	const byId = query.track?.trim();
	if (byId) {
		const exact = catalog.tracks.find((track) => track.id === byId);
		if (!exact) {
			throw new MediaError(
				"MEDIA_BGM_NOT_FOUND",
				`track "${byId}" not found; available: ${catalog.tracks.map((track) => track.id).join(", ") || "(none)"}`,
			);
		}
		return exact;
	}

	const text = query.query?.trim().toLowerCase();
	if (!text) {
		throw new MediaError("MEDIA_INVALID_ARGS", "music requires track or query when selecting a track");
	}
	const tokens = text.split(/\s+/).filter(Boolean);
	const scored = catalog.tracks
		.map((track) => {
			const haystack = [track.id, track.file, ...track.mood].join(" ").toLowerCase();
			const score = tokens.reduce((total, token) => total + (haystack.includes(token) ? 1 : 0), 0);
			return { track, score };
		})
		.filter((entry) => entry.score > 0)
		.sort((a, b) => b.score - a.score || a.track.id.localeCompare(b.track.id));

	const best = scored[0]?.track;
	if (!best) {
		throw new MediaError(
			"MEDIA_BGM_NOT_FOUND",
			`no track matches "${query.query}"; available: ${catalog.tracks.map((track) => track.id).join(", ") || "(none)"}`,
		);
	}
	return best;
}

export function trackFile(catalog: BgmCatalog, track: BgmTrack): string {
	const file = path.resolve(catalog.dir, track.file);
	if (!isInside(catalog.dir, file) || !isFile(file)) {
		throw new MediaError("MEDIA_BGM_NOT_FOUND", `track file not found: ${track.file}`);
	}
	return file;
}

function parseTracks(index: string): BgmTrack[] {
	try {
		const { frontmatter } = parseFrontmatter(fs.readFileSync(index, "utf8"));
		const raw = Array.isArray(frontmatter.tracks) ? frontmatter.tracks : [];
		const tracks: BgmTrack[] = [];
		for (const entry of raw) {
			if (!entry || typeof entry !== "object") continue;
			const record = entry as Record<string, unknown>;
			const id = typeof record.id === "string" ? record.id.trim() : "";
			const file = typeof record.file === "string" ? record.file.trim() : "";
			if (!id || !file) continue;
			tracks.push({
				id,
				file,
				mood: Array.isArray(record.mood)
					? record.mood.filter((mood): mood is string => typeof mood === "string")
					: typeof record.mood === "string"
						? [record.mood]
						: [],
				...(Number.isFinite(Number(record.bpm)) ? { bpm: Number(record.bpm) } : {}),
				...(Number.isFinite(Number(record.duration)) ? { duration: Number(record.duration) } : {}),
				...(typeof record.license === "string" ? { license: record.license } : {}),
			});
		}
		return tracks;
	} catch {
		return [];
	}
}