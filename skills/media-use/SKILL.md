---
name: media-use
description: Local media for this workspace - frame inspection and ffmpeg-based audio/video prep. Bundled HyperFrames 0.9.94 has no tts/transcribe/media-treatment/beats/normalize CLI.
---

# Media in this workspace

Bundled HyperFrames **0.9.94 has no media subcommands**: `tts`, `transcribe`, `remove-background`, `media-treatment`, `grade-compare`, `beats` and `normalize-audio` do not exist here. Use the orca-video MCP tools below; for anything else use local `ffmpeg` / `ffprobe` via bash.

## What exists

| Need | Use |
| --- | --- |
| Voiceover | `mcp__orca_video__hf_media action=tts` (free Edge TTS by default; returns real durations), or a user-provided audio file under `composition/assets/`. |
| Look at frames | `mcp__orca_video__hf_verify action=verify at=<秒>` returns frame paths; open them with the `read` tool. |
| Probe duration/dimensions | `ffprobe` via bash. |
| Trim / convert / mix | `ffmpeg` via bash; write results into `composition/assets/`. |
| Bundled SFX | `audio/assets/sfx/` — 17 Pixabay clips (click, whoosh, pop, riser…); durations in `manifest.json`. Copy the one you need into `composition/assets/`. |
| Transcript / captions | No local STT in this workspace; ask the user for a transcript or skip captions. |
| Cutout / grading / beats / loudness | Not bundled; use ffmpeg or user-provided assets. Do not claim a HyperFrames command for these. |

## Rules

- Renders never fetch media. Put every file in `composition/assets/` and reference it as `assets/...`.
- Do not silently add media; scan once for a concrete gap and offer the fix in one ask. Respect "leave it" and silent/lo-fi requests.
- Music and SFX are separate `<audio id="...">` elements, never a `<video>` wrapper. Duck music under voice with `data-automation`; keep speech intelligible.
- Captions are timed clips with `class="clip"`, `data-start` and `data-duration`; keep text inside the title-safe box.
- A film over ~15 s usually needs music and sound on visible actions unless silence was requested.
- Missing media: say so in one line; do not invent a fallback.

## Read next

| File | Read it when |
| --- | --- |
| `references/mixing.md` | Ducking music/SFX under voice with `data-automation`; verified against 0.9.94. |

Only `mixing.md` is kept from the upstream docs; the rest were archived because they describe CLI commands this build lacks. Treat any upstream snippet as background, not as the command surface.