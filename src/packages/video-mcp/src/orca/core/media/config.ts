import fs from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type { ImageConfig, MediaConfig, TtsConfig } from "./types.ts";

type RawMediaConfig = {
	tts?: {
		provider?: string;
		voice?: string;
		baseUrl?: string;
		apiKey?: string;
		model?: string;
		proxy?: string;
		timeoutMs?: number;
	};
	image?: {
		provider?: string;
		baseUrl?: string;
		apiKey?: string;
		model?: string;
		size?: string;
		timeoutMs?: number;
	};
	bgm?: { dir?: string };
};

type RawConfig = { media?: RawMediaConfig };

export function getOrcaAgentHome(): string {
	return path.resolve(process.env.ORCA_AGENT_HOME?.trim() || path.join(homedir(), ".orca-agent"));
}

export function getVideoConfigPath(): string {
	return path.join(getOrcaAgentHome(), "config.json");
}

export function getMediaConfig(home = getOrcaAgentHome()): MediaConfig {
	const raw = readConfig(path.join(home, "config.json")).media ?? {};
	const ttsRaw = raw.tts ?? {};
	const imageRaw = raw.image ?? {};

	const provider = env("VIDEO_OPS_TTS_PROVIDER") ?? ttsRaw.provider ?? "edge";
	const tts: TtsConfig = {
		provider: provider === "openai" ? "openai" : "edge",
		voice:
			env("VIDEO_OPS_TTS_VOICE") ??
			ttsRaw.voice ??
			"zh-CN-XiaoxiaoNeural",
		baseUrl: env("VIDEO_OPS_TTS_BASE_URL") ?? ttsRaw.baseUrl,
		apiKey: env("VIDEO_OPS_TTS_API_KEY") ?? ttsRaw.apiKey,
		model: env("VIDEO_OPS_TTS_MODEL") ?? ttsRaw.model,
		proxy:
			env("VIDEO_OPS_TTS_PROXY") ??
			ttsRaw.proxy ??
			env("HTTPS_PROXY") ??
			env("HTTP_PROXY"),
		timeoutMs: positive(ttsRaw.timeoutMs) ?? 120_000,
	};

	const imageProvider = env("VIDEO_OPS_IMAGE_PROVIDER") ?? imageRaw.provider ?? "openrouter";
	const image: ImageConfig = {
		provider: imageProvider === "openrouter" ? "openrouter" : (imageProvider as "openrouter"),
		baseUrl: env("VIDEO_OPS_IMAGE_BASE_URL") ?? imageRaw.baseUrl ?? "https://openrouter.ai/api",
		apiKey: env("VIDEO_OPS_IMAGE_API_KEY") ?? imageRaw.apiKey,
		model: env("VIDEO_OPS_IMAGE_MODEL") ?? imageRaw.model ?? "bytedance-seed/seedream-4.5",
		size: env("VIDEO_OPS_IMAGE_SIZE") ?? imageRaw.size,
		timeoutMs: positive(imageRaw.timeoutMs) ?? 180_000,
	};

	return {
		tts,
		image,
		bgm: {
			dir: raw.bgm?.dir ? path.resolve(raw.bgm.dir) : undefined,
			fallbackDir: path.join(home, "media", "bgm"),
		},
	};
}

function readConfig(file: string): RawConfig {
	try {
		const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as RawConfig;
		return parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}

function env(name: string): string | undefined {
	const value = process.env[name]?.trim();
	return value || undefined;
}

function positive(value: unknown): number | undefined {
	const number = Number(value);
	return Number.isFinite(number) && number > 0 ? number : undefined;
}