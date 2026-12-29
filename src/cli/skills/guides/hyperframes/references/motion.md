> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 ffmpeg / HyperFrames CLI（orca-video MCP 用 `mcp__orca_video__hf_media`：tts / image / music / import / probe）。

# Motion (compact)

## Defaults that read professional

- **Moves**: 0.3–0.6 s, one tween per move. Fast 2D movers can opt into `data-motion-blur="on"` on the root.
- **Arrive slow, leave clean**: long-tail ease-outs (`expo.out`, `power4.out`) on arrivals; exits are 40–50% shorter. A camera move or colour flood eases both ways (`power2.inOut`); a zoom-through or exit accelerates (`power3.in`).
- **Springs** by damping: 1.0 no bounce, 0.7–0.85 premium, 0.4–0.6 playful, under 0.3 cartoon. Position and size may bounce; opacity and colour never do.
- **Overlap and stagger**: start the next element when the previous is 30–50% done. Letters a frame apart, words 60–120 ms, list items 40–80 ms.
- **Beat grid**: frames per beat = fps × 60 / BPM; compute each beat from its index and round once.
- **Titles**: land them dead still. Vary entrances: per-word blur-in 0.13 s, per-word grey→ink, whole-line blur 0.13–0.2 s, per-letter name, or one word rolling like a slot machine. Title size 4–9% of frame height; one accent word.
- **Holds**: 0.5 s + 0.3 s per word; final line at least 2 s. Exit with a 0.13–0.25 s blur/fade or the scene's move.
- **Rhythm**: shots average 1.8–3 s with motion inside; hold 0.3–0.75 s before the payoff.

Avoid: breathing/floating/pulsing loops as fake motion, titles still sliding after landing, slow creeping scale, bounce on UI, every scene entering the same way, every element fading and sliding up.

## Transitions with a cause

Use 3–5 kinds in a film; each is caused by something on screen. Hard cuts belong inside a scene; at most a third of seams are hard cuts.

| Transition               | Build                                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Zoom through a button    | Track to the button with blur (0.6 s); scale it to ~250% in 0.35 s ease-in; its fill becomes the next frame           |
| Object becomes the world | Grow a card past the frame in 0.65 s ease-in-out; blur and fade its surroundings; new content fades in while it grows |
| Morph                    | Widen one container into the next in 0.2 s `power3.out`, horizontal blur 12→0                                         |
| Carry across             | Shrink the result 1→0.6 with blur peaking at 6 px; land it in the next layout                                         |
| Colour flood             | Keep the hero object; change the ground colour in ~0.4 s `power2.inOut`                                               |
| Whip                     | 0.13–0.3 s smear; arriving element lands blurred and sharpens in ~0.13 s                                              |
| Blur swap                | Out: opacity→0 with 8 px blur in 0.13–0.2 s; in: blur→0 in 0.13 s; ground never cuts                                  |

## The right mechanism

| Request                        | Mechanism                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| Punch-in, zoom, pan, Ken Burns | Tween `scale`/`x`/`y` on a wrapper inside the clip, never on the timed media element |
| Crop or mask reveal            | Tween `clip-path` or a mask on an inner wrapper; source time untouched               |
| Constant speed change          | `data-playback-rate` on media, 0.1–10                                                |
| Speed ramp                     | `data-automation` rate lane (clip seconds → 0.1–10)                                  |
| Hold or freeze                 | Hold a final frame or place an exported still as its own clip                        |

## Seeing motion

`check --json --at <seconds> --snapshots` renders frames; read the PNGs under `.hyperframes/artifacts/snapshots/`. `.motion.json` next to the composition asserts intent: `appearsBy`, `before`, `staysInFrame`, `keepsMoving`.

## Common faults

| Symptom             | Usual cause                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Blank/frozen scene  | Timeline registered before async build; `visibility` tweened on a `.clip`; host id differs from timeline key |
| Stutter/drift       | Layout measured in `onUpdate`; `requestAnimationFrame`/clock time; two timelines on one property             |
| Jump at a cut       | Outgoing and incoming states differ at the seam; check a frame just before and after                         |
| Ease off at handoff | Speeds don't match; mirror the ease across the seam                                                          |
