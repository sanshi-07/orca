> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 `mcp__orca_video__hf_media`（tts / image / music / import / probe）。

# Mixing (compact)

Preview and render share one Web Audio graph; put mixing on the `<audio>`/`<video>` attributes.

## Level and fades

| Attribute | Meaning |
| --- | --- |
| `data-volume` | Track gain, 1 = 0 dB |
| `data-fade-in`, `data-fade-out` | Edge fades in seconds |
| `data-playback-rate` | Constant speed 0.1–10, pitch preserved; pair a video and its linked audio |

A crossfade is two clips on different tracks that overlap, each with a fade.

## Automation envelopes

```html
<audio id="music"
  data-automation='{"version":1,"lanes":[{"target":"volume","points":[{"t":0,"v":1},{"t":2.5,"v":0.35}]}]}'
  src="assets/music.mp3"></audio>
```

- `target` is `volume`, `rate` (speed ramp, overrides `data-playback-rate`) or `fx.<nodeId>.<param>`.
- `t` is seconds from the clip start, not the composition. `v` uses the parameter unit: 0..1 volume, dB gain, Hz frequency.
- A volume lane multiplies `data-volume`; write the level in one place.
- A lane holds its first value back to the clip start and its last to the end; a bed starting before voice needs an explicit full-level point at `t:0`.
- `curve` (-1..1) bends the segment. At most 512 points per lane.
- Do not also tween `volume` with GSAP on a track that has a volume lane; lint flags it.

## Effects chain

```json
{"version":1,"nodes":[
  {"type":"highpass","id":"n1","params":{"frequency":80}},
  {"type":"peaking","id":"n2","params":{"frequency":3000,"gain":2.5,"q":1}},
  {"type":"limiter","id":"n3","params":{"limit":-1}}
]}
```

- Write it as a double-quoted attribute with JSON quotes escaped (`&quot;`).
- Order is signal order. `id` is the automation target (`fx.n2.gain`); `enabled:false` bypasses.
- Effects: gain, highpass, lowpass, peaking, lowshelf, highshelf, compressor, limiter, gate, saturate, delay, reverb, chorus, phaser, bitcrush.
- Compressor, limiter, gate and bitcrush cannot be automated; automate a gain before them instead.
- Reverb/delay can make the rendered track longer than its source; that is expected.

## Music under a voice

Duck music with a volume lane: full level at `t:0`, 0.25–0.35 while speech plays, back up between lines. Keep speech intelligible; do not compete with it.

## Common fixes

| It sounds like | Reach for |
| --- | --- |
| Hum, rumble, handling noise | `highpass` at 80 Hz |
| Boomy, too close | `peaking` 200 Hz, −4 dB |
| Muddy | `peaking` 300–500 Hz, −2 to −4 dB |
| Dull | `highshelf` 6–10 kHz, +1 to +3 dB |
| Peaks clip | `limiter` at −1 dB |
