# Never steal focus

- Run tests and agent-launched apps with `ORCA_BACKGROUND_LAUNCH=1`. Never show, focus or activate windows on the user's desktop; use CDP screenshots of hidden renderers.

# Checks

For end-to-end branch review and PR submission, use [review-and-submit](docs/agents-md-refs/review-and-submit/SKILL.md).

CI runs everything on every push, and this machine is shared with other agents. Local checks only catch what you'd be embarrassed to push.

- **Your own scripts count too.** Fuzzers, simulators, benchmarks and before/after comparisons use at most 2 workers and the smallest sample that answers the question. Never one worker per core.
- `/tmp` is RAM on many Linux machines. Put checkouts, builds, installs and captures in `~/.cache/<task>`, and delete them when you finish.
- Run them under `timeout`, not detached (`nohup`, `setsid`), and stop every app, emulator, container and server you started before you finish.
- In a comparison loop, close any database a case opened for itself in `finally` with `db.close()`. Even `:memory:` databases hold native memory, and test teardown runs after the whole loop.
- In `mobile/`, `pnpm android:check <AVD> -- <command>` runs a foreground command on a temporary headless emulator and closes it afterward. [Several checks can share one boot](mobile/README.md#run-checks-on-a-temporary-android-emulator).

- Run `pnpm check:changed` once, right before pushing. Never `--no-verify`. It queues behind other agents' runs, so give it time and don't wrap it in your own lock.
- `pnpm test:targets <source-file>` lists direct tests before you edit. Omit the path to preview preflight's selection for the current diff. Neither command starts test workers.
- While iterating, run only what you touched: `pnpm test <file> --maxWorkers=2`, `pnpm tc:node|tc:web|tc:cli`, `oxlint --threads=2`/`oxfmt --threads=2` on your files. Never run the full suite or tests for code you didn't change. That's CI's job ([details](.github/CONTRIBUTING.md#targeting-local-tests)).
- If a check fails, fix the cause before re-running. If it fails twice, stop and report.
- **Never run raw `tsc`** (`tsc`, `npx tsc`, `node_modules/.bin/tsc`, `pnpm exec tsc`). Use `pnpm tc:node|tc:web|tc:cli` (or `node config/scripts/typecheck/project-execution/run-typecheck-projects-in-parallel.mjs --project=...` when avoiding `pnpm`), which runs incremental `bun check`.
- **Never run raw `vitest`** (`npx vitest`, `node_modules/.bin/vitest`, `node node_modules/vitest/vitest.mjs`, `pnpm exec vitest`): it skips the shared transform cache and costs twice the CPU, so the config refuses it. Use `pnpm test <file>` (or `node config/scripts/test-runtime/execution-policy/run-vitest.mjs run --config config/vitest.config.ts <file>` when avoiding `pnpm`), which uses the pinned Bun and the transform cache.

# Architecture

[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) maps the processes, what each owns, and where new code goes.

# Slim fork / upstream sync

This repo is a **slimmed fork of upstream Orca** (`upstream` remote = `stablyai/orca`). Local `main` is parented on an upstream baseline commit so 3-way merges stay usable; never rebase/squash away that parentage.

- **Merge in what we have not deleted.** Regularly pull upstream: `git fetch upstream && git merge upstream/main`. Any upstream feature that was not deliberately removed locally should land, not be dropped to avoid conflicts.
- **Never resurrect local deletions.** Features deleted here (speech-to-text/ASR/dictation, removed mobile voice packages, crash-report/misc slimming, dropped locales, docs/site stubs, trimmed tests, etc.) stay deleted. If upstream modifies a file we deleted, resolve modify/delete in favor of deletion (`git rm`); do not restore the file just to make the merge quiet.
- **Retained local integrations stay.** Agent-browser helper, bots and local build/runtime wiring must survive every merge; if upstream touches those files, take upstream's change and re-apply our edits.
- **Shared files:** for `package.json`, `electron-builder`, build plugins/scripts, runtime data paths and config baselines, take upstream where it is not feature-removal, then re-check local wiring (deleted scripts/deps must not be reintroduced).
- **Trim in place, do not relocate** upstream files so future merges stay mechanical; prefer small local diffs over reformatting or moving code.
- **Tests stay trimmed.** Upstream merge may add or expand test suites: keep only high-value tests per the Repo Rules below, and drop low-value/duplicative tests (especially UI wiring/mock/copy tests) instead of letting suites regrow.
- After each merge, sanity-check that removed features stay absent and retained integrations still compile/wire up; verify with the targeted checks below rather than whole-suite runs.
- **Scope:** only the areas under [Maintenance scope](#maintenance-scope-personal-slim-fork) are maintained locally; everything else belongs to upstream.

## Upstream merge playbook

- Commit local WIP first; keep the worktree clean before merging.
- `git fetch upstream` (partial clone may be slow); `git merge upstream/main` preserving parentage — never rebase/squash away the upstream baseline.
- Conflicts:
  - modify/delete of deleted files -> `git rm`; `video/**` -> never resurrect (video stack moved to sibling `../orca-video/`)
  - audio/speech/voice deletions (dictation, speech, mobile `/voice-settings`, voice settings UI) -> stay deleted
  - `mobile/**` -> take upstream, then re-trim locally deleted routes/screens
  - `package.json`/electron-builder -> take upstream, then recheck local wiring and re-apply deletions (agent-pack resources and `build:video-mcp`/`build:hyperframes` stay out)
- Post-merge fallout: when upstream adds/modifies tests or configs referencing locally deleted helpers/modules (`bot.test-fixture`, `persistence-test-harness`, `@testing-library/react`, speech/onboarding/google-pdf/star-nag, etc.), trim/delete those tests and remove stale route/grant declarations or local wiring — never restore the deleted feature/helper/dependency just to satisfy upstream tests.
- After removing skills, regenerate generated skill outputs via the bundle generators so they stay in sync.
- Verify with targeted checks only (never the full suite).

# Maintenance scope (personal slim fork)

We do **not** fork for features. Maintain only what is listed here; everything else is upstream's to own and update.

## Mobile — official app only

- **Use the official upstream Orca Mobile app.** **NEVER** build, sign, release or maintain native mobile packages here (iOS/Android/Expo/EAS/app stores), and do not add native mobile dependencies or packages locally.
- Keep `mobile/**` native source upstream-aligned for merges (no refactoring or reorganizing there); on mobile conflicts take upstream unless it resurrects a locally deleted feature.
- Local mobile work is limited to mobile **web-served pages/shell** (`mobile/web-entry`, web-rendered `mobile/src` UI → `out/mobile-web`, bundled by the desktop build) when genuinely needed. Keep the desktop pairing/relay/signed remote-page backend intact for the official app.

## Locally maintained (know these)

- `AGENTS.md` rules (no STT/ASR/dictation, no compat/backups, keep upstream structure, slim-fork workflow, trimmed tests).
- Video stack: sibling `../orca-video/` workspace (`video-mcp/`, `hyperframes/`, video skills under `video-mcp/skills`); only the local MCP wiring in `src/shared/mcp-servers/builtin-mcp-servers.ts`, `src/main/mcp-servers/builtin-mcp-server.ts`, video bot template, and the video/hyperframes/skills verify scripts stay in this repo.
- Build/packaging speed and binary slimming: `package.json` build:* extras, `config/scripts/build-windows.mjs` + desktop stage scripts, local hooks in `config/electron-builder.config.cjs` (electronDist reuse, afterPack cleanup, binary-slim), `config/packaged-binary-slim.cjs`, minify/mobile verify fast paths, and data-path unification (dev + prod share `%APPDATA%\orca`).
- Video MCP override (no Electron rebuild): `ORCA_VIDEO_MCP_DIR=<dir|mcp.mjs>` (e.g. the sibling `video-mcp` dir under `../orca-video/`) or external `<userData>/video` folder's `video-mcp/mcp.mjs` wins over the dev sibling fallback `../orca-video/video-mcp/mcp.mjs` (see `src/main/mcp-servers/builtin-mcp-server.ts`).
- Deleted-feature trim list and upstream conflict policy: never merge removed features back, keep deleted files deleted, take upstream for retained features, restore the upstream file when a local fix would needlessly complicate it.
- User runtime config outside git (Claude Code bots, automations, `~/.orca/bots`, `%APPDATA%\orca` profile) — not repo code.

## Video stack (sibling `../orca-video/`)

- The entire video MCP / HyperFrames / skills stack lives in the sibling `../orca-video/` workspace (outside this repo); build and test it there with its own scripts. Orca does not build or package the video agent packs.
- Point Orca at the sibling workspace via `ORCA_VIDEO_MCP_DIR` (or `<userData>/video/video-mcp/mcp.mjs`); in dev Orca also falls back to `../orca-video/video-mcp/mcp.mjs` when no override is set.
- Keep it off upstream-owned paths; do not relocate it back into `src/packages` (upstream does not own it).

## Deleted features — never resurrect

- Local removals: speech-to-text/ASR/dictation, mobile voice packages, crash-report/misc slimming, dropped locales, docs/site stubs, trimmed tests, and telemetry startup disable.
- Merges keep them deleted and never add compat/backups for them.

### Never merge back (local deletions)

- **Video MCP / HyperFrames pack + video skills**: `video/**` removed from repo (canonical stack is sibling `../orca-video/`). Never re-add `skills/{art-styles,hyperframes,hyperframes-cli,media-use}`, `src/cli/skills/guides/{art-styles,hyperframes,hyperframes-cli,media-use}*`, `src/cli/skills/stubs/hyperframes.md`, `bundled-skill-video-pack.ts`, `config/scripts/agent-packs/**`, `verify-packaged-video-mcp.cjs`, `verify-packaged-hyperframes.cjs`, `package.json` `build:video-mcp`/`build:hyperframes`, or `agentPackResources` in electron-builder.
- **Speech-to-text/ASR/dictation & voice**: desktop dictation/speech modules, mobile web `/voice-settings` route/screen mapping, voice settings UI.
- **Other local removals**: crash-report/feedback/telemetry that local removed or disabled, dropped locales, docs/site stubs, trimmed tests/test fixtures.

## Do not delete (upstream core)

- `mobile/**` native app (keep upstream-aligned), CLI, bots core, relay, providers/integrations, browser/connectors.
- Future slimming only touches local-owned features — deletions add merge cost.

## Do not maintain locally

- Upstream core: sidebar, threads, agent loader/start/start page, mobile relay, bots core, CLI, WSL, security fixes — take upstream updates.
- Unused providers/integrations unless a maintained feature requires them; tests beyond the high-value trimmed set; unrelated features or refactors.

## Simplicity rule

Prefer restoring an upstream file or dropping a local trim over a long refactor. Keep diffs small and localized — every local edit is a merge cost.

# MVP First

- **No historical/backward compatibility and no backups.** Never add or keep compat/legacy/shim paths, dual-read branches, migrations, fallbacks or version adaptations for old data; replace, reset or drop old/mismatched data, settings, configs, caches, sessions and generated artifacts directly in place.
- **Do not create backup copies, snapshots, stashes or archives** before edits, deletions, resets, migrations or data rewrites; modify/delete/replace directly and never preserve old code, data or files "just in case".
- **Keep upstream structure for mergeability.** Do not move, rename or reorganize existing upstream directories/files; trim in place with local deletions/edits only so the fork stays mergeable with upstream.
- **No speech-to-text (ASR)/transcription/dictation features.** Never add or keep local or cloud speech-to-text, ASR, transcription, dictation models/downloads, STT workers, or transcription UIs; the only allowed voice modality is sending user audio directly as audio input to a multimodal LLM, never converting speech to text as an intermediate step. Delete old or mismatched speech/dictation code and data in place; do not migrate them.

# Repo Rules

- **Do not add tests by default, including for bug fixes.** Prove the change by running it (app via CDP screenshot, CLI, script).
  - Write one only if you can name the data loss, security hole, race, wire/parser break or cross-platform path bug it catches. Can't name it? Don't write it.
  - Add a case to the existing test that owns the behavior before creating a file. Call real code with minimal mocks, hardcode expectations, and make sure it fails if the fix is reverted.
  - To check a regression, replay the relevant case (`-t <name>`) on the actual pre-fix code under an external process timeout. A stuck promise loop can starve Vitest’s own timer.
  - Never create a `.test.tsx`. Never test UI, wiring/IPC glue, mock calls, copy, constants or timing. Critical user flows go in `tests/e2e/golden-journeys`.
  - Delete low-value tests you touch instead of updating them. Read the [checklist](./docs/agents-md-refs/test-antipatterns.md) before adding any test; [perf contracts](./docs/agents-md-refs/test-antipatterns.md#perf-contracts) go only in `*.performance.test.*`.

# React update loops

- Keep render pure, including memo factories. Derive values directly, update state in the owning event, and use `CollapsePresence` from `@/components/ui/collapse` to retain content while closing. A fresh object can defeat a conditional setter on every retry (#89180).
- Measure an independent container or hidden sizing row. If a layout choice affects its own inputs, bound the number of synchronous retries. Preserve snapshot identity for unchanged store data.
- `pnpm check:render-write-ratchet` rejects `if (value !== last) setLast(value)` in render when `value` is a new object each time. Compare an id or revision instead; don't move the loop into an effect.

# Renderer store

Use `useAppStoreKey`, `useAppStoreEntry` or `useAppStoreFields` from `@/store/use-app-store-keys` for reactive reads and `appStoreActions` for commands. See [store guidance](src/renderer/src/store/AGENTS.md) when editing a store reader or writer, including in components.

# Design System

All UI work — layout, color, typography, spacing, component selection, UX behavior — must follow [`docs/STYLEGUIDE.md`](./docs/STYLEGUIDE.md). Use the tokens defined in `src/renderer/src/assets/main.css` (the canonical source) and the shadcn primitives in `src/renderer/src/components/ui/`. Don't invent new color values, font sizes, or shadow tiers when a documented one already covers the role.

# Electron UI Validation

- Always run tests and agent-launched apps in the background with `ORCA_BACKGROUND_LAUNCH=1`.
- Never steal monitor focus or reveal test windows: no `show()`, `showInactive()`, `bringToFront()`, `app.focus()`, or OS activation. Use CDP screenshots of hidden renderers.
- Keep native-focus and visible-window tests paused on the user's desktop; run them on an isolated display or CI.
- Rebuild modified launch-policy code before running an app (stale build wrappers are not safe).
- Use the `$electron` skill and Playwright CDP for rendered Orca UI checks. Do not use computer-use for Orca UI validation.
- Rendered UI E2E checks need an explicit, reproducible viewport and state.
- Screenshot presentational components without Electron: `pnpm fixtures:shot <id>` ([fixtures](docs/agents-md-refs/component-fixtures.md)).
- Screenshots/GIFs: dev build with seeded data, fixtures or mockups only; never real data.

# Code Style

## Avoid Comments

- Only use when code does not describe
- BE CONCISE. 1 LINE if possible (why not how)

# First Class Citizens

Every change must consider these areas:

1. Cross-Platform Support (mac/linux/windows)
   - Guard platform-specific behavior at runtime; use platform-aware shortcuts, paths, and existing process wrappers. Before changing platform-specific code, processes, shells, shortcuts, paths, or native modules, read [`docs/agents-md-refs/cross-platform-support.md`](./docs/agents-md-refs/cross-platform-support.md).
2. Remote hosts
   - Features should work locally and on remote hosts
3. Mobile
4. Folder Workspaces
   - Don't assume every workspace is a git worktree.

# Footguns

## Git / GitHub

If changing code around `git`, `gh`, source-control, or review behavior read [`docs/agents-md-refs/git-workflow.md`](./docs/agents-md-refs/git-workflow.md).

In a shared clone, fetch just the ref you need with `git fetch --no-tags origin <ref>`. A fetch with `--depth` can cut off history and slow down pushes in every worktree. Use a separate clone for shallow history.

To find lines matching any of several literal names in one commit, search once with `git grep -nF -e parsePaneKey -e getWorkspaceSession HEAD -- src/main/`. For a longer list, `git grep -nF -f - HEAD -- src/main/` reads one name per line from stdin.

To list files whose contents match a pattern across local commits, try `git rev-list --max-count=6 HEAD | pnpm -s history:grep 'runtime-electron-ratchet' config/scripts`. It reads one full commit ID per line and prints one JSON result per commit, reusing matches in unchanged files.
