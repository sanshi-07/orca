# Review checklist

Use before delivering a film and after each scene. The full scoring rubric is in `critique.md`; this file is the pass/fail gate.

## How to review

- **Per scene**: inline, while the context is warm. Return pass or a short fix list; do not write a review file.
- **Whole film**: after `check --json` and the key-frame snapshots. Read the rendered stills, not the source only.
- **Fix first, then report**: a review that lists failures without fixing them is not done.
- Be specific: name the frame, the value, the ratio or the principle. No vague praise.

## Per-scene gate

### Direction and frame

- [ ] One recipe or declared system; no silent drift, no two-recipe remix.
- [ ] The scene has one narrative role and one idea.
- [ ] Squint test passes; the eye lands on the intended element first.
- [ ] Title / body ratio ≥ 2.5×; title 4–9% of frame height.
- [ ] Grid, margins and alignment follow one ladder; edges align.

### Type and colour

- [ ] Colours ≤ 4 with clear roles; one accent; no rogue hue.
- [ ] Fonts ≤ 2 (+ mono); the display face is not an AI-default unless the recipe names it.
- [ ] Body text stays above the legibility floor for the viewing distance.
- [ ] Contrast survives the grade and the background; no text lost in a bright or busy area.
- [ ] Text inside the 80% title-safe box; unintended overflow is absent.

### Time and motion

- [ ] Text holds 0.5 s + 0.3 s per word; the final line holds at least 2 s.
- [ ] One tween per move; the end state lands before the clip ends.
- [ ] No `repeat: -1`, no fake breathing/floating loop, no title still sliding after landing.
- [ ] Each cut has a cause; no stale frame over ~3 s without a deliberate hold.
- [ ] Motion blurred frames are intentional, not a seek artifact.

### Content and assets

- [ ] Every element passes the deletion test; no filler, no invented data.
- [ ] Real product/brand assets where the recipe requires them; no CSS silhouette.
- [ ] Captions match the spoken words by position, not by repeated text.
- [ ] Images and footage have credits; no remote or missing local asset.
- [ ] Sound is planned when the film is over ~15 s and tells something.

### Determinism

- [ ] No `Date.now()`, unseeded `Math.random()`, fetch, timer or clock-driven state.
- [ ] Timeline is registered after its tweens; scene host id matches its timeline key.
- [ ] Media is timed by attributes, never by `play()`, `pause()` or `currentTime`.
- [ ] `check --json` reports no errors; warnings are understood and accepted.

## Whole-film gate

- [ ] The opening frame works as a thumbnail: subject + title, no motion needed.
- [ ] The film keeps one visual language from first frame to last.
- [ ] Density alternates; it does not stack three dense frames or three empty ones.
- [ ] The payoff is held; the close is a close, not a new idea.
- [ ] Every scene earns its runtime; no scene repeats the previous one.
- [ ] The film still reads if the sound is muted (or the script says it is sound-led).
- [ ] The rendered file has the expected duration, dimensions and audio.

## Output

```markdown
## Review

**Result:** pass / fail

### Fix (sorted by severity)

**1. [Issue]** — Critical / Important / Polish

- Frame / timecode: [...]
- Evidence: [what is on screen]
- Fix: [concrete change]

### Accepted warnings

- [warning + why it is acceptable]
```

## Review anti-patterns

- "Looks great" with no specifics.
- One critical hierarchy bug mixed into a list of polish tweaks.
- More than seven fixes; group related items.
- Reviewing the source HTML without looking at the rendered frame.
- Fixing a frame in isolation without checking the seam before and after.
- Treating a passing `check` as proof of readability.
