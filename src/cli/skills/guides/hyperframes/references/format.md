> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 ffmpeg / HyperFrames CLI（orca-video MCP 用 `mcp__orca_video__hf_media`：tts / image / music / import / probe）。

# Composition format (compact)

## Root

```html
<div
  id="root"
  data-composition-id="main"
  data-start="0"
  data-duration="12"
  data-width="1920"
  data-height="1080"
>
```

- `data-composition-id` is the timeline key. `data-duration` is the video length.
- Variables: declare `data-composition-variables` JSON; bind with `data-var-text`, `data-var-src`, `var(--id)`.
- Timed root children are laid out full-frame; an untimed full-bleed background needs `position:absolute;inset:0`.

## Scene files

A scene file keeps style, markup and script inside `<template>`, styles its root as `#root`, and registers `window.__timelines[id]` after its tweens. Host it from the root:

```html
<div
  id="intro"
  data-composition-id="intro"
  data-composition-src="compositions/intro.html"
  data-start="0"
  data-duration="4"
  data-track-index="1"
  data-track-kind="graphics"
></div>
```

Keep the host id, scene root id and timeline key identical. A scene's clock starts at 0 at its host's `data-start`. Never `add()` a scene timeline to the root timeline; the runtime seeks each scene itself.

## Clips and timing

```html
<h1 id="title" class="clip" data-start="0.4" data-duration="3">…</h1>
```

- A clip shows over `[start, start + duration)`; land the end state just before its end.
- `data-track-index` is a Studio lane only; paint order is `z-index`. Clips that never overlap share a lane.
- A clip nested inside another timed element counts `data-start` from the composition, not from its parent, and shows only while the parent shows.
- `data-start="intro + 0.5"` starts relative to another clip's end. A typo or cycle resolves to 0.
- `data-end` is generated from `data-duration`; do not author it.
- Media without `data-duration`: `<video>`/`<audio>` play their full length; `<img>` lasts 3 s.

## Media

```html
<video
  id="v1"
  class="clip"
  data-start="0"
  data-duration="8"
  src="assets/clip.mp4"
  playsinline
  muted
></video>
<audio id="music" data-start="0" src="assets/music.mp3" data-volume="1"></audio>
```

- Video with its own sound: `data-has-audio="true"`; silent footage: `muted playsinline`.
- Audio clips need an `id` to enter the mix. `data-volume`, `data-fade-in`, `data-fade-out`, `data-automation` shape it.
- `data-media-start` trims a source; `data-playback-rate` is 0.1–10; `data-hidden` hides it.
- `data-link` + `data-sync-origin` edit a video and its audio as one; all members share start/duration/media-start/rate.
- Never call `play()`, `pause()` or set `currentTime`; time media with attributes.
- No `crossorigin` on media.

## Fonts

Bundled families resolve by name (list in `SKILL.md`). Other families need `@font-face` with a file in `assets/fonts/`; local-only faces lint-warn.

## Layout markers

- `data-layout-allow-overlap` / `data-layout-allow-overflow` on the text or a container inside the scene.
- `data-layout-ignore` on decoration nobody needs to read.
- Content stays inside the 90% action-safe box; captions and key text inside 80% title-safe.

## Common lint codes

| Code                                                      | Fix                                                              |
| --------------------------------------------------------- | ---------------------------------------------------------------- |
| `root_missing_composition_id` / `root_missing_dimensions` | Add id, width, height to the root                                |
| `missing_timeline_registry`                               | Register `window.__timelines[id] = gsap.timeline({paused:true})` |
| `missing_gsap_script`                                     | Load GSAP before the script that uses it                         |
| `font_family_without_font_face`                           | Use a bundled font or add `@font-face`                           |
| `gsap_css_transform_conflict`                             | Set the start inside the tween                                   |
| `gsap_animates_clip_element`                              | Animate a child of the clip                                      |
