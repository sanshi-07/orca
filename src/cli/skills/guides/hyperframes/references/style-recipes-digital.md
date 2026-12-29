# Style recipes — modern tool and builder

Hairline detail, one accent, monospace chips, product UI as the hero. Pick **one** row; for searchable styles use `/art-styles`. Type sizes are web tokens: convert to frame height (body ≥ 2.5%, display 4–9%).

| Anchor            | Frame                                                                                                                              | Type                                                                                | Signature frame                                                                                       | Motion / avoid                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **linear**        | warm near-black `#08090A`; panels `#16171C` / `#1E1F25`; 1 px `rgba(255,255,255,.06)` hairlines; purple `#5E6AD2` on <5% of pixels | Inter Tight 600 display, tight tracking; Inter 14–15 px body; mono shortcut chips   | floating UI panel stack; one accent state; product screenshot pinned to the bottom; keyboard chips    | 150 ms ease-out state change, 350–450 ms layout move; no glow, no bounce, radius never above 16                                |
| **vercel-mesh**   | true black `#000000`; surfaces `#0A0A0A` / `#111111`; one feathered cyan → magenta → orange mesh; white CTA                        | Geist Sans 500–600; Geist Mono for logs                                             | one full-bleed mesh; otherwise black, white and hairlines; terminal/deploy readout as a hero object   | one slow 10–20 s mesh drift; snappy 200 ms entries; never multiple meshes or saturated purple-pink                             |
| **raycast**       | charcoal `#0F0F11`; translucent white surfaces; hairline `rgba(255,255,255,.10)`; red `#FF6363`; tiny per-tile accents             | Söhne/Inter Tight 600; Inter 14–15 px at 500; SF Mono chips                         | tilted floating command-palette card; soft colourful gradient behind glass; shortcut chips everywhere | spring with mild overshoot (damping 0.7–0.85) for the palette; 150 ms elsewhere; do not flood the frame with extension colours |
| **notion-pre-ai** | white; cream `#F7F6F3`; warm ink `#37352F`; muted `#787774`; pastel block fills                                                    | friendly modern serif 500 headlines; Inter 16 px body; one emoji per section marker | block-based layout; emoji-prefixed headers; soft colour-tagged pills; hand-drawn line illustration    | gentle 200–300 ms ease-out; no harsh bounce; no dark mode, no sans headline                                                    |

## School rules

- **Modern tool**: restraint is the signal. One accent, hairline separation, real product UI. The frame should look like a product someone uses, not a landing-page hero.
- **Product UI is an asset, not a decoration**: use a real screenshot or a faithful reconstruction; a generic browser chrome with lorem text reads as a template.
- **Monospace is a supporting voice**: chips, logs, shortcuts, metadata. Do not set body copy in mono unless the row says so (Bloomberg Terminal is in the editorial file).

## Choosing

| Brief                                          | First choice              |
| ---------------------------------------------- | ------------------------- |
| Developer tool / AI tool / B2B SaaS            | `linear` or `vercel-mesh` |
| Keyboard-first launcher / productivity utility | `raycast`                 |
| Friendly product for non-engineers             | `notion-pre-ai`           |
| Platform / infra with a launch moment          | `vercel-mesh`             |

## Traps

- Purple-pink-blue gradient as the whole identity: that is the AI-default this school replaces.
- Glow on every component; if everything glows, nothing is emphasised.
- A bright accent used on body backgrounds instead of small states.
- Fake UI: rounded rectangles with invented labels. Use a real product frame or an honest placeholder.
- Radius inflation: 24 px pills on a tool that should feel precise.

> Anchors name real-world references only; do not reuse their logos, trademarks or proprietary assets. Source note: distilled from the garden-skills `web-design-engineer` recipe catalog.
