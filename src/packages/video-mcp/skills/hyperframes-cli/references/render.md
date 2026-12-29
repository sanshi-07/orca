> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 `mcp__orca_video__hf_media`（tts / image / music / import / probe）。

# preview / render

## preview

`preview --background` prints a URL. Check it answers 200, then give the person the URL to review or edit. Use `preview --stop` when done. A passing check is not a reason to render; render after approval, an explicit file request, or a no-stops instruction.

## render

```bash
node <hyperframes>/bin/hyperframes.mjs render \
  -c ./index.html -o renders/out.mp4 --quality looks
```

`<hyperframes>` is the standalone package directory: `src/packages/hyperframes` in this repo, `out/agents/hyperframes` after `build:hyperframes`, or `<resources>/agents/hyperframes` in a packaged app; override with `VIDEO_OPS_HYPERFRAMES_BIN` (bin path) or `ORCA_HYPERFRAMES_DIR` (package directory), or use the `hfx render` wrapper in an orca-agent project.

- `--quality draft` while iterating; `looks` for review; `delivery` for the final file.
- Render from the project directory so `assets/...` resolves.
- A 30 s film takes a minute or two. Detach only when it exceeds the tool timeout; write output to a log and wait for `Render complete` or `Render failed`. Do not poll with `pgrep -f`.
- The file is written next to the `-o` path; the `renders/` directory is created if missing.

## Verify

```bash
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate \
  -of json renders/out.mp4
```

The duration must match the root `data-duration` (within a frame), and width/height must match `data-width`/`data-height`. Confirm the file is non-empty, then decode a few frames and look at them. A successful render command is not proof the video is correct.

## Common failures

| Symptom | Fix |
| --- | --- |
| `root_missing_dimensions` | Add `data-width` and `data-height` |
| `missing_timeline_registry` | Register `window.__timelines[id]` |
| Empty or very short file | Check `data-duration`, timeline duration and FFmpeg errors |
| Wrong dimensions | Fix the root attributes; do not scale the output |
| Black frames | Check the root background and that the first clip starts at 0 |
| Render hangs | Look at the temp log; Chrome, FFmpeg or a page error is usually named |
| Permission/file lock | Close the preview, stop Chrome for that project, retry |

Keep the source `index.html` as the delivery artifact; the MP4 is a build output.
