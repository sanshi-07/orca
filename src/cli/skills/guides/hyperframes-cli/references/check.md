> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 `mcp__orca_video__hf_media`（tts / image / music / import / probe）。

# lint / check

## lint

`lint <dir> --json` checks source shape before a browser runs. It is fast; run it after the first pass and after structural edits. Errors block `check`.

Common codes and fixes:

| Code | Fix |
| --- | --- |
| `root_missing_composition_id` | Add `data-composition-id` to the root |
| `root_missing_dimensions` | Add numeric `data-width` and `data-height` |
| `missing_timeline_registry` | Register `window.__timelines[id]` |
| `missing_gsap_script` | Load `gsap.min.js` before the animation script |
| `font_family_without_font_face` | Use a bundled family or add `@font-face` |
| `content_overlap` | Separate text or add `data-layout-allow-overlap` on the container |
| `gsap_css_transform_conflict` | Move the start value into the tween |
| `gsap_animates_clip_element` | Animate a child of the `.clip` |
| `infinite_animation` | Remove `repeat: -1`; use a finite timeline |
| `visible_markup_comment` | Use `<!-- -->`, not `/* */`, in HTML |

## check

Run `lint` after every structural edit; run one full `check` when the structure is final, not after every small edit. `check --json` is the gate. It runs lint, runtime, layout, motion, contrast, craft and audio. Read the saved report under `.hyperframes/artifacts/checks/` when the console is noisy. Sections report `ok`, `errorCount`, `warningCount` and `findings[]` with `code`, `selector`, `time`, `message` and `fixHint`.

- Fix every `severity: "error"`. Weigh warnings; do not ignore a readability or motion warning without a reason.
- If lint fails, layout and contrast still may not run. "0 samples" means nothing was checked, not that it passed.
- A finding at one sample during an entrance is usually info; a 3 s+ stretch with no visible change fails.
- `content_overlap` on an intentional effect (glitch, RGB split, stacked title) is fixed with `data-layout-allow-overlap` on the effect container, not on the scene root.
- A missing scene mount often shows as tiny unstyled content or a missing hero; check host id, `data-composition-src`, `data-start`, `data-duration` and the timeline key.

## Snapshot

`snapshot --at 2,15,40 --composition main` writes PNGs under `.hyperframes/artifacts/snapshots/`. Read them. Snapshot the midpoint of every scene. Use `--range` for a transition, `--zoom` or `--angle` for detail.

## Recovery

- Re-run with `--json` and read `code`, `message`, `fixHint`.
- A runtime error usually names the selector or timeline id; fix the script and re-check.
- Chrome missing: `browser ensure`.
- Heavy page timeout: raise `--timeout`.
- Never delete `.hyperframes`; it holds check reports and history.
