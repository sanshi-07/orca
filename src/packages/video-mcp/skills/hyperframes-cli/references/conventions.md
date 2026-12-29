> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 `mcp__orca_video__hf_media`（tts / image / music / import / probe）。

# CLI conventions for agents and CI

- Prefer `--json` for agent and CI calls. Server-mode `render`, `preview`, and `play` do not provide ordinary JSON output; `preview --selection --json` and `preview --context --json` are query-mode exceptions.
- `doctor --json` always exits zero. Gate on its payload:

  ```bash
  npx hyperframes doctor --json | jq -e '.ok' >/dev/null
  ```

- Non-TTY mode is automatic and scaffolds the centered blank. Pass `--example` only to start from a named example. Use `--non-interactive` to force flag-only mode on a TTY.
- Use one `HYPERFRAMES_RUN_ID` for all commands in the same verification loop.
- When disk is tight, delete `composition/.hyperframes/` (a rebuildable cache). Never delete `.hyperframes` outside the composition, which may hold project history; keep QC frames in a temp dir and remove only that directory.
- Use `--strict`, `--strict-all`, and `--strict-variables` when the corresponding warnings, variables, or CI conditions must gate the render.
- For `shader_unbounded_cosine_pow`, clamp the cosine to `[0, 1]` before `pow(1 - cosine, exponent)`; a lower-only `max` is insufficient. Then preview and export on the affected GPU to confirm. Lint only recognizes static shader expressions, and software rendering can miss hardware-specific invalid pixels.
- JSON paths redact the home directory as `$HOME`; do not try to reverse the redaction.
- Never render merely because checks pass. Pause at the final preview and wait for approval.
