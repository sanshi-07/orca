import type { ToolDefinition } from "../extensions/types.ts";
import { createDraftToolDefinition } from "./draft.ts";
import { createHfRenderToolDefinition, createHfVerifyToolDefinition } from "./hf.ts";
import { createMediaToolDefinition } from "./media.ts";
import { createPreviewToolDefinition } from "./preview.ts";
import { createProjectsToolDefinition } from "./projects.ts";

export const VIDEO_TOOL_NAMES = [
	"hf_verify",
	"hf_draft",
	"hf_render",
	"hf_media",
	"hf_preview",
	"orca_projects",
] as const;
export type ToolName = (typeof VIDEO_TOOL_NAMES)[number];

export function createToolDefinition(name: ToolName, cwd: string): ToolDefinition<any, any> {
	switch (name) {
		case "hf_verify":
			return createHfVerifyToolDefinition(cwd);
		case "hf_draft":
			return createDraftToolDefinition(cwd);
		case "hf_render":
			return createHfRenderToolDefinition(cwd);
		case "hf_media":
			return createMediaToolDefinition(cwd);
		case "hf_preview":
			return createPreviewToolDefinition(cwd);
		case "orca_projects":
			return createProjectsToolDefinition(cwd);
	}
}
