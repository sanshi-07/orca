import type { ClientIdentity } from "./utils/identity.ts";

export type ImageApi = "openrouter-images" | (string & {});
export type ProviderId = string;
export type ModelInputModality = "text" | "image";
export type ProviderHeaders = Record<string, string | null>;
export type FetchFunction = typeof globalThis.fetch;

export interface ProviderResponse {
	status: number;
	headers: Record<string, string>;
}

export interface ProviderRequestOptions<TModel = unknown> {
	signal?: AbortSignal;
	apiKey?: string;
	fetch?: FetchFunction;
	onPayload?: (payload: unknown, model: TModel) => unknown | undefined | Promise<unknown | undefined>;
	onResponse?: (response: ProviderResponse, model: TModel) => void | Promise<void>;
	headers?: ProviderHeaders;
	identity?: ClientIdentity;
	timeoutMs?: number;
	maxRetries?: number;
	maxRetryDelayMs?: number;
}

export type TextContent = { type: "text"; text: string };
export type ImageContent = { type: "image"; mimeType: string; data: string };
export type ImagesInputContent = TextContent | ImageContent;
export type ImagesOutputContent = TextContent | ImageContent;

export interface ImagesContext {
	input: ImagesInputContent[];
}

export type ImagesStopReason = "stop" | "error" | "aborted";

export interface Usage {
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	cacheWrite1h?: number;
	reasoning?: number;
	imageOutput?: number;
	totalTokens: number;
	cost: {
		input: number;
		output: number;
		cacheRead: number;
		cacheWrite: number;
		total: number;
		totalFromProvider?: boolean;
	};
}

export interface AssistantImages {
	api: ImageApi;
	provider: ProviderId;
	model: string;
	output: ImagesOutputContent[];
	responseId?: string;
	usage?: Usage;
	stopReason: ImagesStopReason;
	errorMessage?: string;
	timestamp: number;
}

export interface ModelCostRates {
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
}

export interface ModelCostTier extends ModelCostRates {
	inputTokensAbove: number;
}

export interface ModelCost extends ModelCostRates {
	imageOutput?: number;
	tiers?: ModelCostTier[];
}

export interface BaseModel<TApi extends string> {
	id: string;
	name: string;
	api: TApi;
	provider: ProviderId;
	baseUrl: string;
	input: ModelInputModality[];
	cost: ModelCost;
	headers?: Record<string, string>;
}

export interface ImageModel<TApi extends ImageApi> extends BaseModel<TApi> {
	type: "image";
	output: ("text" | "image")[];
}

export interface ImagesOptions extends ProviderRequestOptions<ImageModel<ImageApi>> {
	aspectRatio?: string;
	size?: string;
	metadata?: Record<string, unknown>;
}

export type ImagesFunction<TOptions extends ImagesOptions = ImagesOptions> = (
	model: ImageModel<ImageApi>,
	context: ImagesContext,
	options?: TOptions,
) => Promise<AssistantImages>;

export type ProviderImagesOptions = ImagesOptions & Record<string, unknown>;
