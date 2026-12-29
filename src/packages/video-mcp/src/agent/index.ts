export type ToolExecutionMode = "sequential" | "parallel";

export interface AgentToolResult<T = unknown> {
	content: Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }>;
	details?: T;
	structuredContent?: unknown;
	isError?: boolean;
	terminate?: boolean;
}

export type AgentToolUpdateCallback<T = any> = (partialResult: AgentToolResult<T>) => void;

export interface AgentTool<TParameters extends object = object, TDetails = any> {
	name: string;
	label: string;
	description: string;
	parameters: TParameters;
	prepareArguments?: (args: unknown) => any;
	outputSchema?: object;
	constrainedSampling?: unknown;
	executionMode?: ToolExecutionMode;
	execute: (
		toolCallId: string,
		params: any,
		signal?: AbortSignal,
		onUpdate?: AgentToolUpdateCallback<TDetails>,
	) => Promise<AgentToolResult<TDetails>>;
}
