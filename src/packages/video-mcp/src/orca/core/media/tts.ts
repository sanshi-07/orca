import fs from "node:fs/promises";
import path from "node:path";
import { MediaError, type TtsConfig } from "./types.ts";

export function speedToRate(speed: number): string {
	const percent = Math.round((speed - 1) * 100);
	if (percent === 0) return "+0%";
	return percent > 0 ? `+${percent}%` : `${percent}%`;
}

export type TtsInput = {
	text: string;
	voice: string;
	speed: number;
	out: string;
	timeoutMs?: number;
};

export async function synthesizeSpeech(config: TtsConfig, input: TtsInput): Promise<void> {
	if (config.provider === "edge") {
		await synthesizeEdge(config, input);
		return;
	}
	if (config.provider === "openai") {
		await synthesizeOpenAI(config, input);
		return;
	}
	throw new MediaError("MEDIA_UNSUPPORTED_PROVIDER", `unsupported TTS provider: ${String(config.provider)}`);
}

async function synthesizeEdge(config: TtsConfig, input: TtsInput): Promise<void> {
	const timeoutMs = input.timeoutMs ?? config.timeoutMs;
	const temp = tempMp3(input.out);
	await fs.mkdir(path.dirname(input.out), { recursive: true });

	let lastError: unknown;
	for (let attempt = 0; attempt < 3; attempt++) {
		if (attempt > 0) await delay(attempt === 1 ? 1_000 : 2_000);
		try {
			const { EdgeTTS } = await import("./edge-tts.ts");
			const tts = new EdgeTTS({
				voice: input.voice,
				rate: speedToRate(input.speed),
				outputFormat: "audio-24khz-48kbitrate-mono-mp3",
				timeout: timeoutMs,
				...(config.proxy ? { proxy: config.proxy } : {}),
			});
			await tts.ttsPromise(input.text, temp);
			await promote(temp, input.out);
			return;
		} catch (error) {
			lastError = error;
			await fs.rm(temp, { force: true }).catch(() => undefined);
		}
	}
	throw new MediaError(
		"MEDIA_TTS_FAILED",
		`Edge TTS failed after 3 attempts: ${errorText(lastError)}`,
	);
}

async function synthesizeOpenAI(config: TtsConfig, input: TtsInput): Promise<void> {
	if (!config.baseUrl || !config.apiKey) {
		throw new MediaError(
			"MEDIA_CONFIG_MISSING",
			"openai TTS requires media.tts.baseUrl and media.tts.apiKey (or VIDEO_OPS_TTS_* env vars)",
		);
	}
	const url = `${config.baseUrl.replace(/\/+$/, "")}/audio/speech`;
	const body = {
		model: config.model ?? "tts-1",
		input: input.text,
		voice: input.voice,
		response_format: "mp3",
		speed: input.speed,
	};

	const temp = tempMp3(input.out);
	await fs.mkdir(path.dirname(input.out), { recursive: true });
	let lastError: unknown;
	for (let attempt = 0; attempt < 3; attempt++) {
		if (attempt > 0) await delay(attempt === 1 ? 1_000 : 2_000);
		try {
			const response = await fetch(url, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${config.apiKey}`,
				},
				body: JSON.stringify(body),
				signal: AbortSignal.timeout(input.timeoutMs ?? config.timeoutMs),
			});
			if (!response.ok) {
				const detail = await response.text().catch(() => "");
				lastError = new Error(`${response.status} ${truncate(detail, 200)}`.trim());
				if (response.status !== 429 && response.status < 500) break;
				continue;
			}
			const bytes = Buffer.from(await response.arrayBuffer());
			if (bytes.length === 0) throw new MediaError("MEDIA_TTS_EMPTY", "TTS provider returned 0 bytes");
			await fs.writeFile(temp, bytes);
			await promote(temp, input.out);
			return;
		} catch (error) {
			lastError = error;
			await fs.rm(temp, { force: true }).catch(() => undefined);
		}
	}
	throw new MediaError("MEDIA_TTS_FAILED", `OpenAI TTS failed: ${errorText(lastError)}`);
}

async function promote(temp: string, target: string): Promise<void> {
	const stat = await fs.stat(temp).catch(() => undefined);
	if (!stat?.isFile() || stat.size === 0) {
		await fs.rm(temp, { force: true }).catch(() => undefined);
		throw new MediaError("MEDIA_TTS_EMPTY", "TTS provider returned 0 bytes");
	}
	await fs.rename(temp, target);
}

function tempMp3(target: string): string {
	return path.join(path.dirname(target), `.${path.basename(target)}.tmp-${process.pid}-${Date.now()}.mp3`);
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorText(error: unknown): string {
	return truncate(error instanceof Error ? error.message : String(error), 200);
}

function truncate(value: string, limit: number): string {
	const text = value.trim();
	return text.length > limit ? `${text.slice(0, limit)}…` : text;
}