#!/usr/bin/env node
/**
 * hfx — run the bundled HyperFrames CLI from a video project root.
 *
 * HyperFrames expects the directory that contains index.html. video projects keep
 * it in composition/, so for project commands this wrapper resolves that
 * directory automatically. All other commands and flags pass through unchanged.
 */
import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HYPERFRAMES_DIR = process.env.ORCA_HYPERFRAMES_DIR?.trim();
const BIN =
	process.env.VIDEO_OPS_HYPERFRAMES_BIN?.trim() ||
	(HYPERFRAMES_DIR
		? path.join(HYPERFRAMES_DIR, "bin", "hyperframes.mjs")
		: path.join(HERE, "..", "..", "hyperframes", "bin", "hyperframes.mjs"));

const PROJECT_COMMANDS = new Set(["preview", "render", "lint", "check", "validate", "timeline"]);
const VALUE_FLAGS = new Set([
	"-c",
	"--composition",
	"-o",
	"--output",
	"-f",
	"--fps",
	"-q",
	"--quality",
	"-w",
	"--workers",
	"--port",
	"--format",
	"--start",
	"--end",
	"--skill",
	"--crf",
	"--video-bitrate",
	"--keyframe-interval",
	"--max-bitrate",
	"--buffer-size",
	"--prores-profile",
	"--vp9-cpu-used",
	"--chroma-subsampling",
	"--hls-segment-seconds",
	"--video-frame-format",
	"--page-motion-blur",
	"--gif-loop",
]);

function isDirectory(value) {
	try {
		return existsSync(value) && statSync(value).isDirectory();
	} catch {
		return false;
	}
}

/** A directory with index.html is a composition root; a project root gets composition/. */
function resolveProjectDir(dir) {
	const absolute = path.resolve(dir);
	if (!existsSync(path.join(absolute, "index.html"))) {
		const composition = path.join(absolute, "composition");
		if (existsSync(path.join(composition, "index.html"))) return composition;
	}
	return absolute;
}

function positionalIndex(args) {
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg === "--") return i + 1 < args.length ? i + 1 : -1;
		if (arg.startsWith("-")) {
			if (!arg.includes("=") && VALUE_FLAGS.has(arg)) i++;
			continue;
		}
		if (arg === "." || isDirectory(arg)) return i;
	}
	return -1;
}

const argv = process.argv.slice(2);
const command = argv[0];
const forwarded = [...argv];

if (PROJECT_COMMANDS.has(command)) {
	const args = argv.slice(1);
	const index = positionalIndex(args);
	if (index >= 0) {
		args[index] = resolveProjectDir(args[index]);
	} else {
		const projectDir = resolveProjectDir(process.cwd());
		if (projectDir !== path.resolve(process.cwd())) args.push(projectDir);
	}
	forwarded.splice(1, forwarded.length - 1, ...args);
}

if (!existsSync(BIN)) {
	console.error(`hfx: HYPERFRAMES_UNAVAILABLE: missing ${BIN}; set VIDEO_OPS_HYPERFRAMES_BIN`);
	process.exit(1);
}

const child = spawn(process.execPath, [BIN, ...forwarded], {
	cwd: process.cwd(),
	env: process.env,
	stdio: "inherit",
});

child.on("error", (error) => {
	console.error(`hfx: failed to start HyperFrames: ${error.message}`);
	process.exitCode = 1;
});

child.on("exit", (code, signal) => {
	if (signal) {
		process.kill(process.pid, signal);
		return;
	}
	process.exitCode = code ?? 1;
});