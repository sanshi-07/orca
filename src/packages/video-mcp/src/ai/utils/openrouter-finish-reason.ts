// OpenRouter's `native_finish_reason`: the upstream provider's own finish reason, which OpenRouter
// sends next to the OpenAI-style `finish_reason` it normalizes it into.
/** Returns OpenRouter's `native_finish_reason` from a streamed chat completion choice, when present. */
export function readOpenRouterNativeFinishReason(choice: object): string | undefined {
	// Wire input: an OpenRouter extension that the OpenAI SDK types do not declare.
	const native = (choice as { native_finish_reason?: unknown }).native_finish_reason;
	return typeof native === "string" && native.length > 0 ? native : undefined;
}
