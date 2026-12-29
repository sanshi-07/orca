#!/usr/bin/env node
/**
 * Headless episode creation for Orca and bots.
 *
 * The agent tool `orca_projects` exists in account mode; this entry lets a bot
 * Home session create an episode before adopting it into an Orca workspace.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { createEpisode, getAccountsRoot, WorkspaceError } from "./core/workspace.ts";

type Flags = {
	account?: string;
	id?: string;
	theme?: string;
	duration?: number;
	json: boolean;
	help: boolean;
};

const USAGE = `Usage: orca-video-mcp projects create --id <episode> --theme <title> [options]

  create --id <episode> --theme <title> [--duration <seconds>] [--account <name|dir>] [--json]

Creates an episode under the account's projects/ directory with template assets.

Account resolution: --account accepts a name under ORCA_AGENT_ACCOUNTS_ROOT
(default ~/.orca-agent/accounts), or an absolute account directory. With one account
under the root, --account may be omitted.`;

function parseFlags(argv: string[]): Flags {
	const flags: Flags = { json: false, help: false };
	if (argv[0] === "--help" || argv[0] === "-h") {
		flags.help = true;
		return flags;
	}
	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		const next = () => {
			const value = argv[++i];
			if (value === undefined) throw new Error(`Missing value for ${arg}`);
			return value;
		};
		switch (arg) {
			case "--account":
				flags.account = next();
				break;
			case "--id":
				flags.id = next();
				break;
			case "--theme":
				flags.theme = next();
				break;
			case "--duration": {
				const value = Number(next());
				if (!Number.isFinite(value) || value <= 0) throw new Error("--duration must be a positive number");
				flags.duration = value;
				break;
			}
			case "--json":
				flags.json = true;
				break;
			case "--help":
			case "-h":
				flags.help = true;
				break;
			default:
				throw new Error(`Unknown option: ${arg}`);
		}
	}
	return flags;
}

async function isDirectory(value: string): Promise<boolean> {
	try {
		return (await fs.stat(value)).isDirectory();
	} catch {
		return false;
	}
}

async function resolveAccountDir(flags: Flags): Promise<{ account: string; dir: string }> {
	const root = path.resolve(getAccountsRoot());
	const requested = flags.account?.trim();
	if (requested) {
		const dir =
			path.isAbsolute(requested) || /[\\/]/.test(requested)
				? path.resolve(requested)
				: path.join(root, requested);
		if (!(await isDirectory(dir))) {
			throw new WorkspaceError("ACCOUNT_NOT_FOUND", `account not found: ${dir}`);
		}
		return { account: path.basename(dir), dir };
	}
	const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
	const accounts = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
	if (accounts.length === 1) {
		return { account: accounts[0], dir: path.join(root, accounts[0]) };
	}
	if (accounts.length === 0) {
		throw new WorkspaceError("ACCOUNT_NOT_FOUND", `no accounts under ${root}`);
	}
	throw new WorkspaceError(
		"ACCOUNT_REQUIRED",
		`multiple accounts under ${root}; pass --account (${accounts.join(", ")})`,
	);
}

function describeError(error: unknown): { code: string; message: string } {
	if (error instanceof WorkspaceError) {
		return { code: error.code, message: error.message.slice(error.code.length + 2) };
	}
	return { code: "ERROR", message: error instanceof Error ? error.message : String(error) };
}

export async function runCli(argv: string[] = process.argv.slice(2)): Promise<number> {
	try {
		return await main(argv);
	} catch (error: unknown) {
		const { code, message } = describeError(error);
		process.stderr.write(`${code}: ${message}\n`);
		if (argv.includes("--json")) {
			process.stdout.write(`${JSON.stringify({ ok: false, code, message })}\n`);
		}
		return 2;
	}
}

async function main(argv: string[]): Promise<number> {
	if (argv[0] === "create") {
		const flags = parseFlags(argv.slice(1));
		if (flags.help) {
			process.stdout.write(`${USAGE}\n`);
			return 0;
		}
		if (!flags.id?.trim()) throw new Error("--id is required");
		if (!flags.theme?.trim()) throw new Error("--theme is required");
		const { account, dir } = await resolveAccountDir(flags);
		const episode = await createEpisode(dir, {
			id: flags.id.trim(),
			theme: flags.theme,
			...(flags.duration !== undefined ? { duration: flags.duration } : {}),
		});
		if (flags.json) {
			process.stdout.write(
				`${JSON.stringify({ ok: true, action: "create", account, project: { ...episode, created: true } }, null, 2)}\n`,
			);
		} else {
			process.stdout.write(
				`created ${path.basename(episode.dir)} at ${episode.dir}\nnext: cd ${episode.dir} && orca-video-mcp\n`,
			);
		}
		return 0;
	}
	if (argv[0] === "--help" || argv[0] === "-h" || argv.length === 0) {
		process.stdout.write(`${USAGE}\n`);
		return argv.length === 0 ? 2 : 0;
	}
	throw new Error(`Unknown projects command: ${argv[0]} (supported: create)`);
}
