---
name: hyperframes-cli
description: HyperFrames CLI for this workspace. Covers verify (lint+check+frames), lint, check, preview, render, timeline inspection, JSON output and failure recovery; read after the hyperframes contract.
---

# HyperFrames CLI

Run the standalone CLI from the project: `node <hyperframes>/bin/hyperframes.mjs <command>`, where `<hyperframes>` is the HyperFrames package directory (`src/packages/hyperframes` in this repo, `out/agents/hyperframes` after `build:hyperframes`, or `<resources>/agents/hyperframes` in a packaged app). It ships its own dependency closure and works for any agent/script with Node >= 22.19; `hfx <command>` wraps it for orca-agent projects (auto-locates `composition/`), and `hyperframes` works when that package is on `PATH` (`npm link`). Set `VIDEO_OPS_HYPERFRAMES_BIN` (bin path) or `ORCA_HYPERFRAMES_DIR` (package directory) to override discovery. `npx hyperframes` is the upstream fallback. Every command supports `--help`; most support `--json`. Failures print `✗ …`, a `Fix:` line and exit non-zero.

> **Bundled build is 0.9.94.** It ships `preview`, `render`, `lint`, `check`, `validate` (deprecated), `timeline` (including `move|trim|split|delete|set|duplicate|ids|apply|undo`), and `doctor`. The upstream commands `info`, `compositions`, `docs`, `snapshot`, `media-treatment`, `tts`, `browser ensure` and `clean` do **not** exist here. For stills use `check --json --at <t,…> --snapshots` (PNGs land under `.hyperframes/artifacts/snapshots/`); `mcp__orca_video__hf_verify action=verify at=…` wraps lint + check + frames in one call.

## Commands by job

| Job | Command |
| --- | --- |
| Inspect | `timeline --json` |
| Check | `lint` while editing; `check --json` as the gate (lint, runtime, layout, motion, contrast) |
| Look | `check --json --at <t,…> --snapshots`, then read the PNGs under `.hyperframes/artifacts/snapshots/` |
| Edit | `timeline move|trim|split|delete|set|duplicate|apply` for clip timing; write/edit `composition/index.html` for anything else |
| Preview | `preview --background`, then open the printed URL |
| Render | `render -c ./index.html -o out.mp4 --quality looks` (`draft` while iterating) |
| Media | `mcp__orca_video__hf_media` (tts / image / music / import / probe) + the `media-use` skill |
| Diagnose | `doctor --json` |

## The loop

1. Write, then `lint` after the first pass and after structural changes.
2. `check --json`; fix every error. When a lint error remains, layout and contrast audits do not run and "0 samples" means nothing was checked.
3. `check --json --at <times> --snapshots` and read the PNGs under `.hyperframes/artifacts/snapshots/`. Sample a midpoint of every scene. Tiny unstyled content or a missing hero is a mount defect.
4. `preview --background` and check the URL answers 200 when the person should review or edit.
5. Render after approval or an explicit file request. `draft` for iteration, `looks` for delivery. Verify with `ffprobe` that duration and dimensions match the root, then look at decoded frames.

A 30 s film renders in a minute or two; detach only renders longer than the tool timeout and wait on the log for `Render complete` / `Render failed`. Never poll with `pgrep -f`, which matches its own loop.

## Timeline edits

`timeline --json` lists clips with absolute `absStart`/`absEnd`, owning `file` and the `#id` ref the edit commands take. `timeline ids` stamps missing ids. An edit is refused when a clip would overlap a neighbour (`--overwrite` or move it first) or end past its composition; raise the root's `data-duration` first. No command changes `data-duration`.

## When a command fails

| Symptom | Fix |
| --- | --- |
| Chrome missing or won't start | run `doctor --json` and install the browser it reports as missing |
| Heavy page not ready | Raise `--timeout` on `check` |
| Render slow / software GPU | The slow path; reduce resolution or duration for a draft |
| Frame looks wrong | Read the PNG; compare with `timeline --json` expectations |
| Disk tight | delete `composition/.hyperframes/` (rebuildable cache) |
| JSON parse failure | Re-run with `--json`, read `code` and `Fix:`; do not guess |

## Read next

- `references/check.md` — lint/check finding codes and fixes.
- `references/render.md` — render flags, verification and recovery.
- `references/conventions.md` — exit codes, JSON paths, strict flags.
- `hyperframes` skill — composition attributes and clips (`ORCA skills get hyperframes --reference references/format.md`).
