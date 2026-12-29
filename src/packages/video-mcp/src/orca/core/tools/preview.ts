/**
 * hf_preview: Studio lifecycle and the human-selection bridge.
 *
 * This is not a review workflow. It starts/stops the local HyperFrames Studio
 * for the active composition and lets the agent read what the person selected
 * in the browser, so "make this bigger" does not require a pasted DOM block.
 */
import { Type } from "typebox";
import type { AgentToolResult, ToolDefinition } from "../extensions/types.ts";
import { assertComposition, assertProjectScope, hyperframesAvailability, parseHyperframesJson, runHyperframes } from "./hf.ts";

const PREVIEW_ACTIONS = ["start", "status", "context", "selection", "list", "stop", "kill-all"] as const;

const previewSchema = Type.Object({
	action: Type.Union(PREVIEW_ACTIONS.map((action) => Type.Literal(action))),
	open: Type.Optional(
		Type.Boolean({ description: "start: open the browser (default true)" }),
	),
	port: Type.Optional(
		Type.Integer({ minimum: 1, maximum: 65535, description: "start: preferred port; the CLI picks the next free one" }),
	),
	confirm: Type.Optional(
		Type.Boolean({ description: "kill-all: required to stop every preview server on the machine" }),
	),
});

export type PreviewInput = {
	action: (typeof PREVIEW_ACTIONS)[number];
	open?: boolean;
	port?: number;
	confirm?: boolean;
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
	return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function result(summary: string, data: unknown, isError = false): AgentToolResult<unknown> {
	return {
		content: [{ type: "text", text: summary }],
		details: data,
		structuredContent: data as never,
		...(isError ? { isError: true } : {}),
	};
}

function errorFrom(output: string): string {
	const parsed = parseHyperframesJson(output);
	if (parsed && isRecord(parsed.error)) {
		const message = typeof parsed.error.message === "string" ? parsed.error.message : JSON.stringify(parsed.error);
		const code = typeof parsed.error.code === "string" ? parsed.error.code : "PREVIEW_FAILED";
		return `${code}: ${message}`;
	}
	return output.trim().slice(0, 500) || "preview command failed";
}

function selectionLines(value: unknown): string[] {
	if (!isRecord(value)) return [];
	const selection = isRecord(value.selection) ? value.selection : value;
	const fields: Array<[string, unknown]> = [
		["selector", selection.selector],
		["tag", selection.tag],
		["file", selection.file],
		["line", selection.line],
		["position", selection.position],
		["size", selection.size],
		["animation", selection.animation],
		["text", selection.text],
	];
	const lines = fields
		.filter(([, field]) => field !== undefined && field !== null && field !== "")
		.map(([label, field]) => `${label}: ${typeof field === "string" ? field : JSON.stringify(field)}`);
	return lines.length > 0 ? lines : [JSON.stringify(value).slice(0, 800)];
}

export function createPreviewToolDefinition(projectDir: string): ToolDefinition<typeof previewSchema, unknown> {
	return {
		name: "hf_preview",
		label: "HyperFrames preview",
		description:
			"Start, inspect or stop the HyperFrames Studio preview for the active composition, and read the element the person selected in Studio. start returns the Studio URL; context/selection turn a browser selection into an editable target.",
		promptSnippet: "Open Studio and read the human's selection",
		promptGuidelines: [
			"When the user asks for Studio/preview, use hf_preview action=start; return the studioUrl.",
			"After the user selects an element in Studio, use action=context instead of asking them to paste Element/File/Position.",
			"Use action=stop for the current project; action=kill-all requires confirm=true and stops every preview server.",
			"Studio hot-reloads index.html; it is a live view, not a render gate.",
		],
		parameters: previewSchema,
		async execute(_toolCallId, params: PreviewInput) {
			const globalAction = params.action === "list" || params.action === "kill-all";
			if (!globalAction) assertProjectScope(projectDir);
			const cwd = globalAction ? projectDir : await assertComposition(projectDir);

			if (params.action === "kill-all" && params.confirm !== true) {
				return result(
					"kill-all requires confirm=true; it stops every preview server on this machine",
					{ ok: false, code: "PREVIEW_CONFIRM_REQUIRED" },
					true,
				);
			}
			const available = hyperframesAvailability();
			if (!available.ok) {
				return result(
					available.message,
					{ ok: false, code: "HYPERFRAMES_UNAVAILABLE", action: params.action, path: available.bin },
					true,
				);
			}

			const args = globalAction ? ["preview"] : ["preview", cwd];
			let timeoutMs = 20_000;
			if (params.action === "start") {
				args.push("--background", "--json");
				if (params.open === false) args.push("--no-open");
				if (params.port !== undefined) args.push("--port", String(params.port));
				timeoutMs = 60_000;
			} else if (params.action === "status") {
				args.push("--status", "--json");
			} else if (params.action === "context") {
				args.push("--context", "--json");
			} else if (params.action === "selection") {
				args.push("--selection", "--json");
			} else if (params.action === "list") {
				args.push("--list", "--json");
			} else if (params.action === "stop") {
				args.push("--stop", "--json");
			} else if (params.action === "kill-all") {
				args.push("--kill-all", "--json");
			}

			const command = await runHyperframes(args, cwd, timeoutMs);
			const parsed = parseHyperframesJson(command.stdout);
			const ok = command.code === 0 && (!parsed || parsed.ok !== false);
			if (!ok) {
				const detail = errorFrom(command.stderr || command.stdout);
				const hint =
					params.action === "context" || params.action === "selection"
						? "\nOpen the Studio URL and select an element first."
						: "";
				return result(
					`preview ${params.action} failed: ${detail}${hint}`,
					{ ok: false, action: params.action },
					true,
				);
			}

			const payload = isRecord(parsed?.result) ? parsed.result : (parsed ?? {});
			if (params.action === "list") {
				const sessions = Array.isArray(payload.sessions) ? payload.sessions.filter(isRecord) : [];
				const lines = sessions.map((session) => {
					const url = typeof session.studioUrl === "string" ? session.studioUrl : String(session.serverUrl ?? "");
					return `${url} pid=${session.pid ?? "?"} ${session.projectDir ?? ""}`.trim();
				});
				return result(
					lines.length > 0 ? lines.join("\n") : "no active preview servers",
					{ ok: true, action: "list", sessions },
				);
			}

			if (params.action === "context" || params.action === "selection") {
				const lines = parsed ? selectionLines(parsed) : [command.stdout.trim().slice(0, 1000) || "(no selection)"];
				return result(lines.join("\n"), { ok: true, action: params.action, selection: parsed ?? command.stdout.trim() });
			}

			if (params.action === "start") {
				const url = typeof payload.studioUrl === "string" ? payload.studioUrl : String(payload.serverUrl ?? "");
				const port = payload.port;
				const pid = payload.pid;
				return result(
					`Studio started: ${url}${port !== undefined ? ` (port ${port}${pid !== undefined ? `, pid ${pid}` : ""})` : ""}`,
					{ ok: true, action: "start", ...payload },
				);
			}

			const state = typeof payload.state === "string" ? payload.state : "ok";
			return result(`preview ${params.action}: ${state}`, { ok: true, action: params.action, ...payload });
		},
	};
}