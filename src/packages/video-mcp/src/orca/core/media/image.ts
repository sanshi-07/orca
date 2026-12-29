import { generateImages } from "../../../ai/images.ts";
import type { ImageApi, ImageModel } from "../../../ai/types.ts";
import { MediaError, type ImageConfig } from "./types.ts";

export type GeneratedImage = {
	data: Buffer;
	mimeType: string;
	extension: string;
};

export async function generateImage(
	config: ImageConfig,
	prompt: string,
	options: { aspectRatio?: string; size?: string; timeoutMs?: number },
): Promise<GeneratedImage> {
	if (config.provider !== "openrouter") {
		throw new MediaError("MEDIA_UNSUPPORTED_PROVIDER", `unsupported image provider: ${String(config.provider)}`);
	}
	if (!config.apiKey) {
		throw new MediaError(
			"MEDIA_CONFIG_MISSING",
			"image generation requires media.image.apiKey (or VIDEO_OPS_IMAGE_API_KEY)",
		);
	}

	const model: ImageModel<ImageApi> = {
		type: "image",
		id: config.model,
		name: config.model,
		api: "openrouter-images",
		provider: "openrouter",
		baseUrl: config.baseUrl,
		input: ["text", "image"],
		output: ["image"],
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
	};

	const result = await generateImages(
		model,
		{ input: [{ type: "text", text: prompt }] },
		{
			apiKey: config.apiKey,
			aspectRatio: options.aspectRatio,
			size: options.size ?? config.size,
			timeoutMs: options.timeoutMs ?? config.timeoutMs,
		},
	);
	if (result.stopReason !== "stop") {
		throw new MediaError("MEDIA_IMAGE_FAILED", truncate(result.errorMessage ?? "image generation failed", 200));
	}
	const image = result.output.find((item) => item.type === "image");
	if (!image) {
		throw new MediaError("MEDIA_IMAGE_FAILED", "provider returned no image");
	}
	const extension = extensionForMime(image.mimeType);
	if (!extension) {
		throw new MediaError("MEDIA_IMAGE_FAILED", `unsupported image mime type: ${image.mimeType}`);
	}
	return { data: Buffer.from(image.data, "base64"), mimeType: image.mimeType, extension };
}

export function extensionForMime(mimeType: string): string | undefined {
	const normalized = mimeType.toLowerCase().split(";")[0].trim();
	if (normalized === "image/png") return ".png";
	if (normalized === "image/jpeg" || normalized === "image/jpg") return ".jpg";
	if (normalized === "image/webp") return ".webp";
	return undefined;
}

export function appendImageStyle(prompt: string, imageStyle: string | undefined): string {
	const style = imageStyle?.trim();
	return style ? `${prompt}\n\nStyle: ${style}` : prompt;
}

function truncate(value: string, limit: number): string {
	const text = value.trim();
	return text.length > limit ? `${text.slice(0, limit)}…` : text;
}