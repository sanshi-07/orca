---
name: hyperframes
description: >-
  Make, edit, animate, check and render HyperFrames videos: composition root
  attributes, scenes, clips, timing, fonts, deterministic rules, static-frame
  art direction, style recipes, editorial frames and review checklists. Use
  when a project contains a HyperFrames composition or the user asks for a
  HyperFrames video, storyboard, motion piece or rendered MP4.
---

# HyperFrames

HyperFrames renders HTML to video by seeking a paused timeline frame by frame, so every render is deterministic. Use the standalone HyperFrames CLI: `node <hyperframes>/bin/hyperframes.mjs <command>`, where `<hyperframes>` is the package directory (`src/packages/hyperframes` in this repo, `out/agents/hyperframes` after `build:hyperframes`, or `<resources>/agents/hyperframes` in a packaged app; `hfx` in the `orca-video` MCP pack wraps it for video projects). Set `VIDEO_OPS_HYPERFRAMES_BIN` or `ORCA_HYPERFRAMES_DIR` to override discovery, or put `hyperframes` on `PATH` (`npm link` in `src/packages/hyperframes`). Otherwise `npx hyperframes` is the upstream fallback. Agents that have the built-in `orca-video` MCP server can instead call `mcp__orca_video__hf_media`, `mcp__orca_video__hf_verify`, `mcp__orca_video__hf_render`, `mcp__orca_video__hf_draft`, `mcp__orca_video__hf_preview` and `mcp__orca_video__orca_projects`. This skill is the authoring contract and art direction, not a substitute for the CLI's runtime checks.

## Composition root

`index.html` is the root composition. Its root element must declare:

```html
<div id="root" data-composition-id="main" data-width="1080" data-height="1920" data-duration="180">
```

- `data-duration` is the video length; overrun is cut, an early end holds the last frame.
- Register a paused timeline after its tweens: `window.__timelines["main"] = gsap.timeline({ paused: true });`. CSS animations are seek-driven too; never call `play()`.
- Scene files put style, markup and script inside `<template>` and style their root as `#root`.

## Deterministic contract

1. Every timed element has `class="clip"`, `data-start` and `data-duration` (seconds), and shows over `[start, start + duration)`. Put the end state just before the end.
2. Only the root timeline is paused. Do not add a scene timeline to the root timeline.
3. No `Date.now()`, unseeded `Math.random()`, fetches, timers, or `repeat: -1`. Everything visible must be a function of timeline time.
4. Never tween `display`, `visibility` or `autoAlpha` on a `.clip`; animate a child.
5. Do not put CSS `transform` on a target GSAP transforms; animate transforms, not `left`/`top`/`width`/`height`.
6. Never play, pause or seek `<video>`/`<audio>` from script. A `<video>` with sound needs `data-has-audio="true"`, otherwise `muted`. Every `<audio>` needs an `id`.
7. Asset paths are `assets/...`, never leading `/`. Bundled fonts resolve by name; other families need `@font-face` to a file in `assets/fonts/`.
8. Intended overlap or overflow: `data-layout-allow-overlap` / `data-layout-allow-overflow` on the text or a container. Unread decorative text can use `data-layout-ignore`.
9. Bake grades, grain, blur and vignettes into the asset with ffmpeg, never CSS filters.

## Fonts

Bundled: Inter, Montserrat, Outfit, Nunito, Oswald, League Gothic, Archivo Black, Space Mono, IBM Plex Mono, JetBrains Mono, EB Garamond, Playfair Display, Source Code Pro, Noto Sans JP, Roboto, Open Sans, Lato, Poppins. System fonts are aliased. Other families need `@font-face` to a file in `assets/fonts/`; `src: local(...)` renders only on a machine that has the font and lint warns.

## Work loop

1. `lint` while writing; `check --json` is the gate (lint + runtime + layout + motion + contrast). Fix every error.
2. `check --json --at <seconds> --snapshots`, then read the PNG under `.hyperframes/artifacts/snapshots/`. A pass is not proof the frame reads.
3. `preview` when a person should edit or approve; otherwise render when they ask for the file.
4. `render -c ./index.html -o out.mp4 --quality looks` (`draft` while iterating). Verify the file is non-empty and `ffprobe` reports the expected duration and dimensions.

Maintain `composition/index.html` directly; it is the only render source. Assets live in `composition/assets/`.

## Read next

Load one reference at a time; do not read the whole catalog.

```text
ORCA skills get hyperframes --references
ORCA skills get hyperframes --reference references/format.md
```

- Runtime contract: `format`, `motion`, `runtimes`.
- Art direction: `design-calibration`, `style-recipes-editorial`, `style-recipes-information`, `style-recipes-digital`, `style-recipes-expressive`, `style-recipes-humanist`, `editorial-frames`.
- Review: `critique`, `review-checklist`.
- Media: `captions`, `sound`, `overlays`.

Static-frame rule: if a signature move only exists on hover, scroll, a responsive breakpoint or pointer input, it cannot be reproduced honestly in a deterministic video frame. Keep the composition and type system; drop the interaction.
