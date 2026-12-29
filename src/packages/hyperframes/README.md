# hyperframes

Standalone, vendored **HyperFrames 0.9.94** CLI pack for HTML→video compositions. It is a regular pnpm workspace package with its own `package.json` and dependency closure, so any agent or script (Claude Code, Codex, ACP clients, shell jobs) can run it without Orca or the repository's node_modules.

## Entry points

| Layout | CLI path |
|---|---|
| Development (this package) | `src/packages/hyperframes/bin/hyperframes.mjs` |
| Built standalone pack (`pnpm run build:hyperframes`) | `out/agents/hyperframes/bin/hyperframes.mjs` |
| Packaged Orca (Windows/macOS/Linux) | `<resources>/agents/hyperframes/bin/hyperframes.mjs` |
| Orca video MCP wrapper | `src/packages/video-mcp/scripts/hfx.mjs` (installed as `hfx` / `hyperframes`) |

The built and packaged packs include the complete `node_modules` dependency closure; copy `out/agents/hyperframes` anywhere and run it with plain Node (>=22.19). No parent repository `node_modules` is consulted.

## Usage

```bash
node /path/to/hyperframes/bin/hyperframes.mjs --help

# from a composition directory (contains index.html)
node /path/to/hyperframes/bin/hyperframes.mjs lint . --json
node /path/to/hyperframes/bin/hyperframes.mjs check --json
node /path/to/hyperframes/bin/hyperframes.mjs preview --background
node /path/to/hyperframes/bin/hyperframes.mjs render -c ./index.html -o renders/out.mp4 --quality looks
```

For other agents:

- Call the CLI by absolute path with `node <pack>/bin/hyperframes.mjs <command>`; every command supports `--help` and most support `--json`.
- Or expose a `hyperframes` shim on `PATH`: `cd src/packages/hyperframes && npm link` (development layout), or symlink `out/agents/hyperframes/bin/hyperframes.mjs` into a bin directory.
- In an orca-agent project (`composition/index.html`), `hfx <command>` wraps the CLI and resolves the project's `composition/` directory automatically.

Environment overrides:

- `VIDEO_OPS_HYPERFRAMES_BIN` — absolute path to `bin/hyperframes.mjs` (used by Orca's `hf_*` tools and the `hfx` wrapper).
- `ORCA_HYPERFRAMES_DIR` — directory containing `bin/hyperframes.mjs` (used by Orca's `hf_*` tools and the `hfx` wrapper).
- `HYPERFRAMES_BROWSER_PATH` / `VIDEO_OPS_BROWSER_PATH` — Chrome/Chromium executable for preview/render/check.
- `HYPERFRAMES_PLUGIN_CWD` — initial project directory when launched through a plugin host.

Requirements: Node >= 22.19, Chrome/Chromium for preview/render/check/validate, ffmpeg/ffprobe for render and audio checks.

## Commands

Kept commands: `preview`, `render`, `lint`, `check`, `validate` (deprecated), `timeline` (including `move|trim|split|delete|set|duplicate|ids|apply|undo`), and `doctor`. `check --json --at <t,…> --snapshots` renders stills when needed. Other upstream commands are removed from the CLI surface.

## Build and patches

```bash
pnpm run build:hyperframes   # -> out/agents/hyperframes (bin, dist, package.json, node_modules closure)
cd src/packages/hyperframes && npm run patch:hyperframes
```

`patch:hyperframes` is idempotent and runs `patches/apply-cli-profile.mjs` → `apply-runtime-fallbacks.mjs` → `apply-studio-profile.mjs` → `apply-studio-cn.mjs`; re-run it after replacing `dist/`. See `VENDOR.md` for the vendored upstream changes.
