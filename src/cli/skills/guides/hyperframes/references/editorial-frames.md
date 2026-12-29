# Editorial frames (long-form video)

For explainers, recaps, essays, docs and visual essays. Three decisions stay independent: **theme** (aesthetic), **density** (how much of the source survives), **layout** (column width and safe area). A theme does not imply a density.

## Theme systems

Pick one; read its row as frame grammar, not a skin.

| Theme        | Frame character                                     | Forbidden                                |
| ------------ | --------------------------------------------------- | ---------------------------------------- |
| **tufte**    | warm paper, hairlines, data-ink                     | cards, shadow, decorative colour, pie/3D |
| **press**    | book-like, warm, one oxidized red                   | cards, gradient, marketing hero          |
| **vignelli** | cool neutral, visible grid, one Swiss red           | italic, colour decoration, heavy weight  |
| **bayer**    | warm paper; red/blue/yellow as structure            | yellow as text, rounded cards            |
| **bodoni**   | white/black broadsheet, Didone display              | colour except red, rounded UI            |
| **knuth**    | arXiv preprint, numbered sections                   | cards, glow, dark IDE code               |
| **shannon**  | warm graphite dark, amber signal, no neon           | pure black, `#0D1117`, glow              |
| **freddie**  | white, warm ink, Mailchimp yellow as highlighter    | yellow as text, big soft cards           |
| **fuller**   | blueprint navy, cyan hairlines, grid paper          | cyberpunk neon, rounded panels           |
| **sottsass** | cream, Memphis clashing colour, hard offset shadows | pastel small text, soft blur shadow      |
| **andy**     | warm cream, pumpkin orange, rounded forms           | pure black, sharp corners, cold palette  |

## Density

Content retention, not runtime. Pick how much source survives, then set cuts per idea.

| Retention | Use for                     | Cut / idea | Text per frame               | Visual share |
| --------- | --------------------------- | ---------- | ---------------------------- | ------------ |
| 100%      | archive, long explainer     | 6–12 s     | 2–4 lines + caption          | low          |
| 80–90%    | tutorial, report, explainer | 4–8 s      | 1–2 lines + one visual       | medium       |
| 60–70%    | review, essay               | 3–6 s      | one claim or number          | medium-high  |
| ~50%      | briefing                    | 2–5 s      | conclusion first, one number | high         |
| 40%       | visual essay                | 1.5–4 s    | one short line               | highest      |
| 20%       | teaser / cover              | 1–3 s      | one hook                     | almost all   |

Do not put a 40% script on a 100% timeline; the film will feel padded. Do not compress a 100% argument to 40% and call it edited.

## Layout

Width is separate from theme.

| Mode    | Column (1920)  | Use                            |
| ------- | -------------- | ------------------------------ |
| narrow  | ~700 px (36%)  | essay, one-line beats          |
| regular | ~1000 px (52%) | longform, explainer            |
| wide    | ~1300 px (68%) | tables, code, data             |
| full    | 90% safe area  | visual essay, full-bleed media |

Keep text inside the 80% title-safe box; bleed only intended backgrounds. Portrait 1080×1920: one column, 24–36 px padding, type ×1.3–1.4.

## Cover / first frame

The first frame is cover and thumbnail: it must work as a still, without motion.

- **Book-cover rule**: one visual subject + one text layer. Pure text fails; a pure image with no title also fails.
- **Faithful**: the visual states the film's subject, not a generic decoration.
- **Templates**: A title above / image below; B type over image; C split band; D full-bleed collage; E minimal frame with one anchor. Pick one.
- **Thumbnail test**: at 240 px wide, can you read the title and guess the subject?
- **No remote images**; use local assets with credits.

## Scene rhythm

- One scene = one section = one idea; do not pack two arguments.
- Alternate density: after a dense evidence frame, give a quiet hold or a single line. Do not stack three dense frames.
- A section may run 3–20 s; a visual essay may cut every 1.5–4 s.
- Use a chapter card or a large numeral in place of a persistent TOC; a navigation rail has no frame equivalent.
- End on a held close, not a new idea.

## Review

Before delivery run `critique.md`: direction, hierarchy, craft, function, originality, sequence, readability.

> Source note: distilled from the garden-skills `beautiful-article` skill. Web-only components (TOC sidebar, responsive breakpoints, print/PDF layout) were dropped; their frame equivalents are above.
