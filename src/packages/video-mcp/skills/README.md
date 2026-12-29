# Video skills

These three packages are the video-domain skills bundled with the orca-video MCP
pack (`src/packages/video-mcp`). This `skills/` directory is their canonical
source. orca-agent does not bundle them; a video bot gets them through its own
`skills/` directory (linked from the shared library `~/.agents/skills/<name>`)
or an agent profile's `skills`, which the host passes as `--skill <dir>`. The
skills call the pack's MCP tools: `mcp__orca_video__hf_media`,
`mcp__orca_video__hf_verify`, `mcp__orca_video__hf_render`,
`mcp__orca_video__hf_draft`, `mcp__orca_video__hf_preview` and
`mcp__orca_video__orca_projects`.

The `hyperframes` skill is NOT here: it is an Orca bundled skill owned by
`src/cli/skills/guides/hyperframes.md` (discovery stub `src/cli/skills/stubs/hyperframes.md`,
installed to `~/.agents/skills/hyperframes/SKILL.md`, full guide served by
`ORCA skills get hyperframes`). Do not recreate a package copy.

| id | Read it when | Entry |
|---|---|---|
| `hyperframes-cli` | Driving the CLI in bundled 0.9.94: `verify` (lint+check+frames) / `lint` / `check` / `preview` / `render`, JSON output, failure recovery. | `SKILL.md`, then `references/` |
| `media-use` | Local media in this workspace: `mcp__orca_video__hf_media` (tts / image / music / import / probe), frame inspection, ffmpeg prep. The HyperFrames CLI has no tts/transcribe/media-treatment commands. | `SKILL.md`, then `references/` |
| `art-styles` | Picking or applying a video art style: 85-style registry (web / PPT / infographic / app / East Asian / XHS) with preview specimens, keywords, temperature, fidelity, must/forbid and video motion/audio hints; modern web archetypes map to existing IDs. `P01–P16` remain as aliases. | `SKILL.md`, then `references/`; `scripts/style.mjs` |

Kept references: `hyperframes-cli` has `check`, `render`, `conventions`;
`media-use` has `mixing`; `art-styles` has `style-index`, `color-protocol`,
`typography`, `motion-adaptation`, `directions`, `review`, `preset-pipeline`
and the per-category tables. Its data (85-style `registry.json` + JPEG/HTML
specimens) lives in `assets/presets/`; `scripts/style.mjs` adds `shortlist`,
`compare` and `collide` for multi-direction work, plus `brief` for a per-style
type scale, beat plan and production checks.

Order for a video task: `hyperframes` (Orca bundled guide) →
`hyperframes-cli` (commands) → `media-use` (only when the video actually needs
media). Do not read all references up front; follow the tables at the bottom of
each `SKILL.md`.

Each package directory is self-contained: no skill links into another skill's
`references/`.
