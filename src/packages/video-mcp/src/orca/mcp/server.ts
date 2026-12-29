/**
 * Minimal MCP stdio server for the HyperFrames tools.
 *
 * stdout carries JSON-RPC only: takeOverStdout() moves every other write to
 * stderr, and protocol lines go through writeRawStdout().
 */
import { createInterface } from "node:readline";
import { APP_NAME, VERSION } from "../config.ts";
import { flushRawStdout, takeOverStdout, writeRawStdout } from "../core/output-guard.ts";
import {
	isObject,
	JSON_RPC_ERROR_CODES,
	McpError,
	type JsonRpcId,
	type JsonRpcSuccessResponse,
} from "../integrations/mcp/protocol/jsonrpc.ts";
import {
	LATEST_PROTOCOL_VERSION,
	SUPPORTED_PROTOCOL_VERSIONS,
	type InitializeResult,
	type ListToolsResult,
} from "../integrations/mcp/protocol/types.ts";
import { executeMcpTool, listMcpTools, MCP_TOOL_NAMES } from "./tools.ts";

const INSTRUCTIONS =
	"HyperFrames video tools. Run inside an episode workspace or pass projectDir on each call; " +
	"hf_verify is read-only, hf_render writes an MP4 under renders/, hf_media writes under composition/assets/.";

type ErrorResponse = {
	jsonrpc: "2.0";
	id: JsonRpcId | null;
	error: { code: number; message: string; data?: unknown };
};

function send(message: JsonRpcSuccessResponse | ErrorResponse): void {
	writeRawStdout(`${JSON.stringify(message)}\n`);
}

function isToolName(value: string): boolean {
	return (MCP_TOOL_NAMES as readonly string[]).includes(value);
}

async function initialize(params: unknown): Promise<InitializeResult> {
	const requested =
		isObject(params) && typeof params.protocolVersion === "string" ? params.protocolVersion : undefined;
	const protocolVersion =
		requested && (SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(requested)
			? requested
			: LATEST_PROTOCOL_VERSION;
	return {
		protocolVersion,
		capabilities: { tools: {} },
		serverInfo: { name: APP_NAME, version: VERSION },
		instructions: INSTRUCTIONS,
	};
}

async function dispatch(method: string, params: unknown): Promise<unknown> {
	switch (method) {
		case "initialize":
			return initialize(params);
		case "ping":
			return {};
		case "tools/list":
			return { tools: listMcpTools() } satisfies ListToolsResult;
		case "tools/call": {
			if (!isObject(params) || typeof params.name !== "string") {
				throw new McpError(JSON_RPC_ERROR_CODES.invalidParams, "tools/call requires a tool name");
			}
			if (!isToolName(params.name)) {
				throw new McpError(JSON_RPC_ERROR_CODES.invalidParams, `Unknown tool: ${params.name}`);
			}
			return executeMcpTool(params.name, params.arguments ?? {});
		}
		default:
			throw new McpError(JSON_RPC_ERROR_CODES.methodNotFound, `Method not found: ${method}`);
	}
}

function errorResponse(
	id: JsonRpcId | null,
	code: number,
	message: string,
	data?: unknown,
): ErrorResponse {
	return { jsonrpc: "2.0", id, error: { code, message, ...(data === undefined ? {} : { data }) } };
}

async function handleLine(line: string): Promise<void> {
	const trimmed = line.trim();
	if (!trimmed) return;

	let message: unknown;
	try {
		message = JSON.parse(trimmed);
	} catch {
		send(errorResponse(null, JSON_RPC_ERROR_CODES.parseError, "Parse error"));
		return;
	}

	if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
		const rawId = isObject(message) && "id" in message ? message.id : null;
		const id = typeof rawId === "string" || typeof rawId === "number" ? rawId : null;
		if (id !== null) {
			send(errorResponse(id, JSON_RPC_ERROR_CODES.invalidRequest, "Invalid Request"));
		}
		return;
	}

	// Notifications (no id) need no response: tools/call results, initialized, cancelled.
	if (!("id" in message) || message.id === undefined) return;

	const id = message.id as JsonRpcId;
	try {
		const result = await dispatch(message.method, message.params);
		send({ jsonrpc: "2.0", id, result });
	} catch (error) {
		if (error instanceof McpError) {
			send(errorResponse(id, error.code, error.message, error.data));
			return;
		}
		const messageText = error instanceof Error ? error.message : String(error);
		send(errorResponse(id, JSON_RPC_ERROR_CODES.internalError, messageText));
	}
}

/** Serve until stdin closes. */
export async function runMcpServer(): Promise<void> {
	takeOverStdout();

	const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
	let queue: Promise<void> = Promise.resolve();

	input.on("line", (line) => {
		queue = queue.then(() => handleLine(line));
	});

	await new Promise<void>((resolve) => {
		input.on("close", () => resolve());
		process.once("SIGINT", () => resolve());
		process.once("SIGTERM", () => resolve());
	});

	await queue;
	await flushRawStdout();
}