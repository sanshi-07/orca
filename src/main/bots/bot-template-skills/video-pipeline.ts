export const SKILL = `---
name: video-pipeline
description: How to turn an episode brief into a verified vertical video with HyperFrames.
---

# Producing a video episode

Read the episode's \`plan.md\` and your bot home's \`style.md\` before writing anything. The plan says what the episode is; the style file says what it must look and sound like.

## Build the pieces first

1. Generate the voiceover and any images with \`mcp__orca_video__hf_media\`. Use the real returned duration; never guess it.
2. Write the timeline from those real durations. Keep every audio, image and text cue aligned with the composition's total length.
3. Put local fonts and assets under \`composition/\`; do not rely on the network at render time.

## Composition

- Build \`composition/index.html\`: one root, clips that match the timeline, local fonts and GSAP.
- Keep the canvas from \`style.md\`; keep text inside its safe area.
- Make the first frame readable without motion, and do not let a clip outlive its audio.

## Verify, then render

1. Run \`mcp__orca_video__hf_verify\` and fix real errors. Explain any warning you choose to keep.
2. Run \`mcp__orca_video__hf_render\` only after verify passes.
3. Report the MP4 path, the probed duration, the canvas and the verify result. Do not call a render done without a real file.

## Limits

- Work only inside the current episode workspace.
- Never write API keys, tokens or account data into the workspace, chat or memory.
`
