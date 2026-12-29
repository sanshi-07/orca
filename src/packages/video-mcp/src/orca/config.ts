import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizePath } from "./utils/paths.ts";
import { stripBom } from "./utils/text.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function findNodePackageDir(startDir: string): string {
	let dir = startDir;
	while (dir !== dirname(dir)) {
		if (existsSync(join(dir, "package.json"))) return dir;
		dir = dirname(dir);
	}
	return startDir;
}

export function getPackageDir(): string {
	const envDir = process.env.VIDEO_MCP_PACKAGE_DIR;
	if (envDir) return normalizePath(envDir);
	return findNodePackageDir(__dirname);
}

export function getPackageJsonPath(): string {
	return join(getPackageDir(), "package.json");
}

interface PackageJson {
	name?: string;
	version?: string;
}

let pkg: PackageJson = {};
try {
	pkg = JSON.parse(stripBom(readFileSync(getPackageJsonPath(), "utf-8"))) as PackageJson;
} catch (error) {
	const err = error as NodeJS.ErrnoException;
	if (err.code !== "ENOENT") throw error;
}

export const APP_NAME: string = pkg.name || "orca-video";
export const VERSION: string = pkg.version || "0.1.0";
