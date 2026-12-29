> 兼容性（bundled HyperFrames 0.9.94）：本文件来自较新的上游 CLI。`snapshot`、`info`、`compositions`、`docs`、`media-treatment`、`tts`、`transcribe`、`grade-compare`、`normalize-audio`、`beats`、`browser ensure`、`clean` 在本仓库不存在；`timeline` 及其 move/trim/split/delete/set/duplicate/ids/apply/undo 子命令可用。抽帧用 `check --at <秒> --snapshots`，媒体用 ffmpeg / HyperFrames CLI（orca-video MCP 用 `mcp__orca_video__hf_media`：tts / image / music / import / probe）。

# Captions

## Words and timings

- Build from a word-level transcript: `[{ "id": "w0", "text": "Hello", "start": 0.0, "end": 0.5 }, …]`. There is no local STT here; ask the person for a transcript or skip captions.
- One word per timed entry. Match transcript words to caption words by position, not text, or a repeated word takes the wrong time.
- Unspaced scripts (Chinese, Japanese): split each segment into short phrases and spread its time across them by character count; check the characters against what is said.
- Drop non-word tokens (`♪`, ``, an invented "Thank you." over silence) before grouping, and read the transcript first: nonsense means it is unusable.

## Structure

- One sub-composition host with `data-track-kind="captions"` holds every caption group, so Studio shows them on one captions track.

## Groups

- 2–3 words for high energy, 3–5 conversational, 4–6 calm. Break at a sentence end, a pause of 150 ms or more, or the word limit.
- One group visible at a time. A group opens at or before its first word's start and closes at or after its last word's end. A caption at exactly 0 s looks pre-existing: start 0.1–0.3 s in.
- Every group ends with a hard kill after its exit, or a stale group can stay on screen:

```js
tl.to(group, { opacity: 0, duration: 0.12, ease: 'power2.in' }, end - 0.12)
tl.set(group, { opacity: 0, visibility: 'hidden' }, end)
```

`tl.set` is an instant flip, so setting `visibility` on the group is fine; never tween it on a `.clip`.

## Fit and place

- Size each group to fit: `window.__hyperframes.fitTextFontSize(text, { fontFamily, fontWeight, maxWidth })` returns `{ fontSize }`. Defaults: `maxWidth` 1600 landscape, 900 portrait; base 78, minimum 42, step 2. When a word scales up for emphasis, divide `maxWidth` by that scale.
- A full-width absolute container, centred with text alignment. Never `left: 50%; transform: translateX(-50%)`, which clips at the frame edges. Use `overflow: visible`, not `hidden`, which cuts off scaled words and glows.
- Landscape: 80–120 px from the bottom. Portrait (1080×1920): the bottom edge of the caption at least 672 px from the bottom (y 1248). Never over the speaker's face; inside the 80% title-safe box.
- Position each group absolutely. In a flex column a group hidden with `visibility: hidden` still takes space, so the next one lands lower.
- Fade the group or its words, not both: the opacities multiply and read as a pop. A gradient or `background-clip: text` fill goes on the inner text span, not the transformed container.
- Over footage, choose the blend by the brightness (0–255) behind the text: under 60 `screen`, 60–180 `overlay`, over 180 `normal` with opaque colour. Plain subtitles above brightness 60 get a scrim sized to the text (30–40%), never a full-width bar.
- Footage may already carry burned-in subtitles only mid-clip: scan a 1 fps contact sheet before placing captions.

## Text behind the speaker

- Stack the video, then the captions, then a cutout of the person, ordered by `z-index`; shake or punch in the video and the cutout together in one wrapper.
- `check` treats a `<video>` as opaque across its whole box, so a cutout fails every caption behind it with `text_occluded`: put `data-layout-allow-occlusion` on the cutout and judge from a rendered frame.
- A big word behind the head reads best 30–55% covered; under about 15% it floats, over about 65% it is eaten. Re-lay out when a content word is 80% covered, or two adjacent words 50% each.
