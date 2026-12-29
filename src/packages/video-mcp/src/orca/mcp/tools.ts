/**
 * MCP tool catalog for `orca-video-mcp`.
 *
 * The six HyperFrames/video tools are exposed over MCP. Each
 * call carries an optional `projectDir`; without it the server uses its cwd.
 */
import { realpath } from "node:fs/promises";
import path from "node:path";
import * as TypeBoxValue from "typebox/value";
import type { AgentToolResult } from "../core/extensions/types.ts";
import { createToolDefinition, type ToolName } from "../core/tools/index.ts";
import { setActiveWorkspace, tryResolveWorkspace } from "../core/workspace.ts";
import type { CallToolResult } from "../integrations/mcp/protocol/content.ts";
import type { Tool } from "../integrations/mcp/protocol/types.ts";

export const MCP_TOOL_NAMES = [
	"hf_media",
	"hf_verify",
	"hf_draft",
	"hf_render",
	"hf_preview",
	"orca_projects",
] as const;
export type McpToolName = (typeof MCP_TOOL_NAMES)[number];

const PROJECT_DIR_DESCRIPTION =
	"Episode workspace to run in. Omit to use the server's current directory. Relative paths resolve against it.";

function isMcpToolName(value: string): value is McpToolName {
	return (MCP_TOOL_NAMES as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function withProjectDir(schema: Record<string, unknown>): Record<string, unknown> {
	const properties = isRecord(schema.properties) ? schema.properties : {};
	return {
		...schema,
		properties: {
			...properties,
			projectDir: { type: "string", description: PROJECT_DIR_DESCRIPTION },
		},
	};
}

/** The tool list advertised by `tools/list`, built once from the real definitions. */
export function listMcpTools(): Tool[] {
	return MCP_TOOL_NAMES.map((name) => {
		const definition = createToolDefinition(name, process.cwd());
		return {
			name,
			title: definition.label,
			description: definition.description,
			inputSchema: withProjectDir(definition.parameters as Record<string, unknown>),
		};
	});
}

let callCounter = 0;

function textError(message: string): CallToolResult {
	return { content: [{ type: "text", text: message }], isError: true };
}

async function resolveProjectDir(value: unknown): Promise<string> {
	const input = typeof value === "string" ? value.trim() : "";
	const resolved = input ? path.resolve(input) : process.cwd();
	try {
		return await realpath(resolved);
	} catch {
		return resolved;
	}
}

function toCallToolResult(result: AgentToolResult<unknown>): CallToolResult {
	const output: CallToolResult = {
		content: result.content as CallToolResult["content"],
	};
	const structured = (result as { structuredContent?: unknown }).structuredContent;
	if (structured !== undefined) output.structuredContent = structured;
	if (result.isError) output.isError = true;
	return output;
}

export async function executeMcpTool(name: string, rawArgs: unknown): Promise<CallToolResult> {
	if (!isMcpToolName(name)) {
		throw new Error(`Unknown tool: ${name}`);
	}
	if (!isRecord(rawArgs)) {
		return textError("INVALID_ARGS: tool arguments must be an object");
	}

	const { projectDir: projectDirValue, ...args } = rawArgs;
	const projectDir = await resolveProjectDir(projectDirValue);
	const workspace = tryResolveWorkspace(projectDir);
	if (workspace) setActiveWorkspace(workspace);

	const definition = createToolDefinition(name as ToolName, projectDir);
	if (!TypeBoxValue.Check(definition.parameters, args)) {
		const errors = [...TypeBoxValue.Errors(definition.parameters, args)]
			.slice(0, 5)
			.map((error) => `${error.instancePath || "/"}: ${error.message}`)
			.join("; ");
		return textError(`INVALID_ARGS: ${errors || "arguments do not match the tool schema"}`);
	}

	callCounter += 1;
	try {
		const result = await definition.execute(
			`mcp-${callCounter}`,
			args,
			undefined,
			undefined,
			undefined as never,
		);
		return toCallToolResult(result);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return textError(message);
	}
}