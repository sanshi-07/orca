/**
 * Account project tool.
 *
 * Episodes are siblings under one account. A single session stays pinned to its
 * active episode, but the agent can still list and inspect the other videos in
 * the account without loading their compositions into the prompt.
 */
import { Type } from "typebox";
import type { AgentToolResult, ToolDefinition } from "../extensions/types.ts";
import {
	createEpisode,
	formatEpisodeLine,
	listEpisodes,
	readEpisodeInfo,
	resolveWorkspaceForCwd,
	WorkspaceError,
} from "../workspace.ts";

const ACTIONS = ["list", "info", "create"] as const;

const projectsSchema = Type.Object({
	action: Type.Union(ACTIONS.map((action) => Type.Literal(action))),
	id: Type.Optional(Type.String({ description: "Project id, e.g. ep-0001", maxLength: 64 })),
	theme: Type.Optional(Type.String({ description: "Theme/title for a new project", maxLength: 200 })),
	duration: Type.Optional(Type.Number({ description: "Target duration in seconds", minimum: 1, maximum: 3600 })),
	detail: Type.Optional(
		Type.Union([Type.Literal("summary"), Type.Literal("plan")], {
			description: "info detail: summary (default) or full plan.md",
		}),
	),
});

export type ProjectsInput = {
	action: (typeof ACTIONS)[number];
	id?: string;
	theme?: string;
	duration?: number;
	detail?: "summary" | "plan";
};

function result(summary: string, data: unknown, isError = false): AgentToolResult<unknown> {
	return {
		content: [{ type: "text", text: summary }],
		details: data,
		structuredContent: data as never,
		...(isError ? { isError: true } : {}),
	};
}

function errorResult(error: unknown): AgentToolResult<unknown> {
	if (error instanceof WorkspaceError) {
		return result(`${error.code}: ${error.message.slice(error.code.length + 2)}`, { ok: false, code: error.code }, true);
	}
	const message = error instanceof Error ? error.message : String(error);
	return result(message, { ok: false }, true);
}

export function createProjectsToolDefinition(cwd: string): ToolDefinition<typeof projectsSchema, unknown> {
	return {
		name: "orca_projects",
		label: "orca-video projects",
		description:
			"List, inspect or create the episode projects under the current account. Other episodes are read-only; this session stays pinned to its active project.",
		promptSnippet: "List or inspect the account's video projects",
		promptGuidelines: [
			"Use orca_projects list to see all episodes in the account and their status/theme.",
			"Use orca_projects info id=<ep> to read another episode's plan without loading its composition.",
			"Use orca_projects create id=<ep> theme=<title> only when the user asks for a new video.",
			"Creating a project does not switch this session; start project mode with --project <id> or cd into it.",
		],
		parameters: projectsSchema,
		async execute(_toolCallId, params: ProjectsInput) {
			try {
				const workspace = resolveWorkspaceForCwd(cwd);
				const account = workspace.account;
				if (!account) {
					return result("NO_ACCOUNT: this directory is not inside an account", { ok: false, code: "NO_ACCOUNT" }, true);
				}

				if (params.action === "list") {
					const episodes = await listEpisodes(account.dir);
					const lines = episodes.map((episode) => formatEpisodeLine(episode, workspace.activeEpisode?.id));
					const text = lines.length > 0 ? lines.join("\n") : "(no projects)";
					return result(
						`${episodes.length} project${episodes.length === 1 ? "" : "s"}${workspace.activeEpisode ? ` · active ${workspace.activeEpisode.id}` : ""}\n${text}`,
						{ ok: true, action: "list", active: workspace.activeEpisode?.id, projects: episodes },
					);
				}

				if (params.action === "info") {
					if (!params.id?.trim()) return result("id is required for info", { ok: false }, true);
					const info = await readEpisodeInfo(account.dir, params.id.trim(), params.detail ?? "summary");
					const lines = [
						`${info.id} | ${info.status} | ${info.theme}${info.duration !== undefined ? ` | ${info.duration}s` : ""}`,
						`dir: ${info.dir}`,
						`plan: ${info.planPath}`,
						`composition: ${info.hasComposition ? "yes" : "no"} · renders: ${info.hasRender ? "yes" : "no"}`,
					];
					if (info.body) lines.push("", info.body);
					return result(lines.join("\n"), { ok: true, action: "info", project: info });
				}

				if (!params.id?.trim()) return result("id is required for create", { ok: false }, true);
				if (!params.theme?.trim()) return result("theme is required for create", { ok: false }, true);
				const episode = await createEpisode(account.dir, {
					id: params.id.trim(),
					theme: params.theme,
					...(params.duration !== undefined ? { duration: params.duration } : {}),
				});
				return result(
					`created ${episode.id} at ${episode.dir}\nnext: cd ${episode.dir} && orca-video-mcp`,
					{ ok: true, action: "create", project: episode },
				);
			} catch (error) {
				return errorResult(error);
			}
		},
	};
}