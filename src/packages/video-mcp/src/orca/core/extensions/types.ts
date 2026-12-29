import type { AgentToolResult, AgentToolUpdateCallback, ToolExecutionMode } from "../../../agent/index.ts";
import type { Static, TSchema } from "typebox";

export type { AgentToolResult } from "../../../agent/index.ts";
export type { ToolExecutionMode } from "../../../agent/index.ts";

export type ExtensionToolContext = unknown;

export interface ToolDefinition<TParams extends TSchema = TSchema, TDetails = unknown> {
	name: string;
	label: string;
	description: string;
	promptSnippet?: string;
	promptGuidelines?: string[];
	parameters: TParams;
	constrainedSampling?: false | unknown;
	prepareArguments?: (args: unknown) => Static<TParams>;
	outputSchema?: TSchema;
	executionMode?: ToolExecutionMode;
	execute(
		toolCallId: string,
		params: Static<TParams>,
		signal: AbortSignal | undefined,
		onUpdate: AgentToolUpdateCallback<TDetails> | undefined,
		ctx: ExtensionToolContext,
	): Promise<AgentToolResult<TDetails>>;
}
