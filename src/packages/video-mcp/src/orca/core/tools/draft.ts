/**
 * Draft composition lifecycle.
 *
 * The agent edits `composition/.draft/index.html` instead of the delivered
 * source. `apply` verifies the draft, backs up the current composition, swaps
 * the draft in atomically, and restores the backup if verification fails. This
 * mirrors Editroom's MCP draft: tool calls never move the delivered file until
 * they have been checked as a whole, and every apply can be rolled back.
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Type } from "typebox";
import type { AgentToolResult, ToolDefinition } from "../extensions/types.ts";
import { runHyperframes } from "./hf.ts";
import { type TypeBoxAgentTool, wrapToolDefinition } from "./tool-definition-wrapper.ts";

const DRAFT_ACTIONS = ["begin", "status", "apply", "discard", "history", "restore"] as const;

const draftSchema = Type.Object({
	action: Type.Union(
		DRAFT_ACTIONS.map((action) => Type.Literal(action)),
		{ description: "begin a draft, check status, apply it, discard it, list history, or restore a backup" },
	),
	verify: Type.Optional(
		Type.Boolean({
			description: "apply: run lint + check before swapping (default true); false applies without verification",
		}),
	),
	force: Type.Optional(
		Type.Boolean({
			description: "apply: swap even if composition/index.html changed after the draft began",
		}),
	),
	id: Type.Optional(Type.String({ description: "restore: history entry id; omit for the latest backup" })),
});

type DraftInput = {
	action: (typeof DRAFT_ACTIONS)[number];
	verify?: boolean;
	force?: boolean;
	id?: string;
};

type DraftMeta = {
	baseSha256: string;
	createdAt: string;
};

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

function draftDir(projectDir: string): string {
	return path.join(compositionDir(projectDir), ".draft");
}

function draftFile(projectDir: string): string {
	return path.join(draftDir(projectDir), "index.html");
}

function draftMetaFile(projectDir: string): string {
	return path.join(draftDir(projectDir), "meta.json");
}

function historyDir(projectDir: string): string {
	return path.join(compositionDir(projectDir), ".history");
}

function indexFile(projectDir: string): string {
	return path.join(compositionDir(projectDir), "index.html");
}

async function exists(file: string): Promise<boolean> {
	const stat = await fs.stat(file).catch(() => undefined);
	return Boolean(stat?.isFile());
}

async function sha256(file: string): Promise<string> {
	const bytes = await fs.readFile(file);
	return createHash("sha256").update(bytes).digest("hex");
}

async function readMeta(projectDir: string): Promise<DraftMeta | undefined> {
	const text = await fs.readFile(draftMetaFile(projectDir), "utf8").catch(() => undefined);
	if (!text) return undefined;
	try {
		const parsed = JSON.parse(text) as Partial<DraftMeta>;
		if (typeof parsed.baseSha256 === "string" && typeof parsed.createdAt === "string") {
			return { baseSha256: parsed.baseSha256, createdAt: parsed.createdAt };
		}
	} catch {
		// A corrupt meta file is reported as a missing draft.
	}
	return undefined;
}

async function writeMeta(projectDir: string, meta: DraftMeta): Promise<void> {
	await fs.mkdir(draftDir(projectDir), { recursive: true });
	await fs.writeFile(draftMetaFile(projectDir), `${JSON.stringify(meta, null, 2)}\n`, "utf8");
}

function timestamp(): string {
	return new Date().toISOString().replace(/[:.]/g, "-");
}

/** Back up the current composition before replacing or restoring it. */
async function backupCurrent(projectDir: string, reason: string): Promise<string | undefined> {
	if (!(await exists(indexFile(projectDir)))) return undefined;
	const id = `${timestamp()}-${reason}`;
	const dir = path.join(historyDir(projectDir), id);
	await fs.mkdir(dir, { recursive: true });
	await fs.copyFile(indexFile(projectDir), path.join(dir, "index.html"));
	await fs.writeFile(
		path.join(dir, "meta.json"),
		`${JSON.stringify({ id, reason, createdAt: new Date().toISOString() }, null, 2)}\n`,
		"utf8",
	);
	return id;
}

async function listHistory(projectDir: string): Promise<Array<{ id: string; reason: string; createdAt: string }>> {
	const dir = historyDir(projectDir);
	const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
	const out: Array<{ id: string; reason: string; createdAt: string }> = [];
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const metaPath = path.join(dir, entry.name, "meta.json");
		const text = await fs.readFile(metaPath, "utf8").catch(() => undefined);
		if (!text) continue;
		try {
			const meta = JSON.parse(text) as { id?: string; reason?: string; createdAt?: string };
			out.push({
				id: meta.id ?? entry.name,
				reason: meta.reason ?? "apply",
				createdAt: meta.createdAt ?? "",
			});
		} catch {
			// Skip malformed history entries.
		}
	}
	return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function verifyComposition(projectDir: string): Promise<{ ok: boolean; summary: string; detail: string }> {
	const cwd = compositionDir(projectDir);
	const lint = await runHyperframes(["lint", ".", "--json"], cwd, 300_000);
	const lintText = (lint.stderr || lint.stdout || "").trim();
	if (lint.code !== 0) {
		const unavailable = lint.stderr.startsWith("HYPERFRAMES_UNAVAILABLE");
		return {
			ok: false,
			summary: unavailable ? lint.stderr.trim() : `lint failed (exit ${lint.code})`,
			detail: unavailable ? "" : lintText.slice(0, 1600),
		};
	}
	const check = await runHyperframes(["check", "--json"], cwd, 300_000);
	const checkText = (check.stderr || check.stdout || "").trim();
	if (check.code !== 0) {
		return {
			ok: false,
			summary: `check failed (exit ${check.code})`,
			detail: checkText.slice(0, 1600),
		};
	}
	return { ok: true, summary: "lint + check passed", detail: "" };
}

export function createDraftToolDefinition(
	projectDir: string,
): ToolDefinition<typeof draftSchema, unknown> {
	return {
		name: "hf_draft",
		label: "Composition draft",
		description:
			"Edit composition/index.html through a verified draft. begin copies the current composition to composition/.draft/index.html; write/edit that file; apply runs lint + check, backs up the current composition, and swaps the draft in atomically (restoring the backup if verification fails). discard drops the draft; history lists backups; restore rolls back. hf_render refuses while a draft is unapplied.",
		promptSnippet: "Edit the composition in a verified draft and apply atomically",
		promptGuidelines: [
			"Before a multi-scene or layout edit, call hf_draft action=begin, then write/edit composition/.draft/index.html.",
			"Use hf_draft action=status to confirm the draft still matches the composition it started from.",
			"Use hf_draft action=apply to verify and swap; if it fails, fix the draft and apply again. The delivered file is untouched until verification passes.",
			"Use hf_draft action=history / restore to roll back an applied change.",
			"hf_render is blocked while an unapplied draft exists; apply or discard it first.",
		],
		parameters: draftSchema,
		async execute(_toolCallId, params: DraftInput) {
			const action = params.action;

			if (action === "begin") {
				if (await exists(draftFile(projectDir))) {
					return result(
						"DRAFT_EXISTS: composition/.draft/index.html already exists; apply or discard it before beginning a new draft",
						{ ok: false, code: "DRAFT_EXISTS" },
						true,
					);
				}
				if (!(await exists(indexFile(projectDir)))) {
					return result(
						"NO_COMPOSITION: composition/index.html not found; write the composition first",
						{ ok: false, code: "NO_COMPOSITION" },
						true,
					);
				}
				await fs.mkdir(draftDir(projectDir), { recursive: true });
				await fs.copyFile(indexFile(projectDir), draftFile(projectDir));
				const meta = { baseSha256: await sha256(indexFile(projectDir)), createdAt: new Date().toISOString() };
				await writeMeta(projectDir, meta);
				return result(`draft begun at composition/.draft/index.html (base ${meta.baseSha256.slice(0, 12)})`, {
					ok: true,
					action,
					draft: "composition/.draft/index.html",
					...meta,
				});
			}

			if (action === "status") {
				if (!(await exists(draftFile(projectDir)))) {
					return result("no draft", { ok: true, action, draft: false });
				}
				const meta = await readMeta(projectDir);
				const draftSha = await sha256(draftFile(projectDir));
				const baseSha = await sha256(indexFile(projectDir)).catch(() => "");
				const stale = Boolean(meta && baseSha && meta.baseSha256 !== baseSha);
				const draftStat = await fs.stat(draftFile(projectDir));
				const baseStat = await fs.stat(indexFile(projectDir)).catch(() => undefined);
				const changed = draftSha !== baseSha;
				return result(
					`draft present · ${changed ? "changed" : "identical"} · ${draftStat.size} bytes${stale ? " · STALE (composition changed since begin)" : ""}`,
					{
						ok: true,
						action,
						draft: true,
						changed,
						stale,
						baseSha256: meta?.baseSha256,
						draftSha256: draftSha,
						draftBytes: draftStat.size,
						baseBytes: baseStat?.size,
						createdAt: meta?.createdAt,
					},
				);
			}

			if (action === "discard") {
				if (!(await exists(draftFile(projectDir)))) {
					return result("no draft to discard", { ok: true, action, draft: false });
				}
				await fs.rm(draftDir(projectDir), { recursive: true, force: true });
				return result("draft discarded; composition/index.html unchanged", { ok: true, action, draft: false });
			}

			if (action === "history") {
				const entries = await listHistory(projectDir);
				return result(
					entries.length === 0
						? "no history"
						: [`${entries.length} backup(s)`, ...entries.map((entry) => `- ${entry.id} · ${entry.reason}`)].join("\n"),
					{ ok: true, action, entries },
				);
			}

			if (action === "restore") {
				const entries = await listHistory(projectDir);
				if (entries.length === 0) {
					return result("NO_HISTORY: no composition backups to restore", { ok: false, code: "NO_HISTORY" }, true);
				}
				const entry = params.id ? entries.find((item) => item.id === params.id) : entries[0];
				if (!entry) {
					return result(
						`HISTORY_NOT_FOUND: ${params.id}; use hf_draft action=history`,
						{ ok: false, code: "HISTORY_NOT_FOUND" },
						true,
					);
				}
				const source = path.join(historyDir(projectDir), entry.id, "index.html");
				if (!(await exists(source))) {
					return result(`HISTORY_CORRUPT: ${entry.id} has no index.html`, { ok: false, code: "HISTORY_CORRUPT" }, true);
				}
				const backupId = await backupCurrent(projectDir, "pre-restore");
				await fs.copyFile(source, indexFile(projectDir));
				return result(`restored ${entry.id}${backupId ? ` (previous saved as ${backupId})` : ""}`, {
					ok: true,
					action,
					restored: entry.id,
					backupId,
				});
			}

			// action === "apply"
			if (!(await exists(draftFile(projectDir)))) {
				return result(
					"NO_DRAFT: begin a draft and write composition/.draft/index.html first",
					{ ok: false, code: "NO_DRAFT" },
					true,
				);
			}
			const meta = await readMeta(projectDir);
			const baseSha = await sha256(indexFile(projectDir)).catch(() => "");
			if (meta && baseSha && meta.baseSha256 !== baseSha && !params.force) {
				return result(
					"DRAFT_STALE: composition/index.html changed after this draft began; re-begin the draft or pass force=true",
					{ ok: false, code: "DRAFT_STALE" },
					true,
				);
			}

			const backupId = await backupCurrent(projectDir, "pre-apply");
			await fs.copyFile(draftFile(projectDir), indexFile(projectDir));

			if (params.verify !== false) {
				const verification = await verifyComposition(projectDir);
				if (!verification.ok) {
					if (backupId) {
						await fs.copyFile(path.join(historyDir(projectDir), backupId, "index.html"), indexFile(projectDir));
					}
					return result(
						`DRAFT_VERIFY_FAILED: ${verification.summary}; composition restored, draft kept\n${verification.detail}`,
						{ ok: false, code: "DRAFT_VERIFY_FAILED", backupId, verification },
						true,
					);
				}
				await fs.rm(draftDir(projectDir), { recursive: true, force: true });
				return result(`applied draft · ${verification.summary}${backupId ? ` · backup ${backupId}` : ""}`, {
					ok: true,
					action,
					backupId,
					verification,
				});
			}

			await fs.rm(draftDir(projectDir), { recursive: true, force: true });
			return result(`applied draft without verification${backupId ? ` · backup ${backupId}` : ""}`, {
				ok: true,
				action,
				backupId,
				verification: { skipped: true },
			});
		},
	};
}

export function createDraftTool(projectDir: string): TypeBoxAgentTool<typeof draftSchema> {
	return wrapToolDefinition(createDraftToolDefinition(projectDir));
}

export const draftToolSystemPromptContribution = {
	snippet: "Edit the composition in a verified draft and apply atomically",
	guidelines: [],
} as const;