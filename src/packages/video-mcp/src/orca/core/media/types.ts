/** Shared media types. */
export type MediaAction = "tts" | "image" | "music" | "probe";

export type MediaErrorCode =
	| "MEDIA_INVALID_ARGS"
	| "MEDIA_NO_PROJECT"
	| "MEDIA_PATH_UNSAFE"
	| "MEDIA_CONFIG_MISSING"
	| "MEDIA_UNSUPPORTED_PROVIDER"
	| "MEDIA_TTS_FAILED"
	| "MEDIA_TTS_EMPTY"
	| "MEDIA_IMAGE_FAILED"
	| "MEDIA_IMPORT_FAILED"
	| "MEDIA_BGM_NOT_FOUND"
	| "MEDIA_FFMPEG_MISSING"
	| "MEDIA_PROBE_FAILED"
	| "MEDIA_LOOP_FAILED";

export class MediaError extends Error {
	readonly code: MediaErrorCode;

	constructor(code: MediaErrorCode, message: string) {
		super(`${code}: ${message}`);
		this.name = "MediaError";
		this.code = code;
	}
}

export type TtsConfig = {
	provider: "edge" | "openai";
	voice: string;
	baseUrl?: string;
	apiKey?: string;
	model?: string;
	proxy?: string;
	timeoutMs: number;
};

export type ImageConfig = {
	provider: "openrouter";
	baseUrl: string;
	apiKey?: string;
	model: string;
	size?: string;
	timeoutMs: number;
};

export type BgmConfig = {
	dir?: string;
	fallbackDir: string;
};

export type MediaConfig = {
	tts: TtsConfig;
	image: ImageConfig;
	bgm: BgmConfig;
};

export type VoiceManifestEntry = {
	path: string;
	hash: string;
	duration: number;
	voice: string;
	speed: number;
	textChars: number;
};

export type ImageManifestEntry = {
	path: string;
	hash: string;
	model: string;
	aspectRatio?: string;
	width?: number;
	height?: number;
};

export type BgmManifestEntry = {
	path: string;
	track: string;
	duration: number;
	hash: string;
};

export type MediaManifest = {
	version: 1;
	voice?: Record<string, VoiceManifestEntry>;
	images?: Record<string, ImageManifestEntry>;
	bgm?: BgmManifestEntry;
};

export type ProbeResult = {
	path: string;
	duration?: number;
	hasAudio: boolean;
	codec?: string;
	sampleRate?: number;
	channels?: number;
	width?: number;
	height?: number;
};

export type MediaFailure = {
	id: string;
	code: string;
	message: string;
};