# Design calibration (frames and time)

Read before tokens or a scene. For the searchable 85-style library use `/art-styles`; this file is art direction, not lookup.

## Design read

Write one compact block. Infer when the brief is clear; ask one question only when two readings would produce materially different films.

```yaml
Design read:
  artifact:
    [launch film / explainer / product demo / data story / recap / title sequence / social cut]
  audience: [who must understand, trust or act]
  visual-language: [specific family, not "modern / clean"]
  mode: [greenfield / extension / preserve / overhaul]
  constraints: [brand, canvas, duration, assets, language]
```

## Five dials

Whole numbers 1–10. Each must change a visible decision; delete any score you cannot point to.

| Dial                | 1–3                           | 4–6                                  | 7–8                                        | 9–10                                    |
| ------------------- | ----------------------------- | ------------------------------------ | ------------------------------------------ | --------------------------------------- |
| Visual variance     | stable grid                   | one or two off-grid moves            | strong art direction, multiple layouts     | experimental composition                |
| Motion intensity    | static frames, hard cuts      | entries/exits, one transition family | camera moves, masks, 3–5 transitions       | kinetic type, 3D, generative set-pieces |
| Information density | one idea per shot, long holds | one idea + one support line          | analytical, comparison-heavy               | cockpit; needs grouping + reveals       |
| Asset dependence    | type and data carry it        | a few key visuals                    | real brand/product imagery is the argument | film fails without high-fidelity assets |
| Brand fidelity      | new identity                  | adapt recognizable cues              | preserve assets, tokens, voice             | extension-level; new frames look native |

Presets (starting points, not rules):

| Film                | Variance | Motion | Density | Assets | Fidelity |
| ------------------- | -------: | -----: | ------: | -----: | -------: |
| Launch / brand film |        8 |      7 |       3 |      8 |        4 |
| Product demo        |        6 |      5 |       5 |      7 |        7 |
| Explainer           |        5 |      4 |       5 |      4 |        5 |
| Data story          |        4 |      3 |       8 |      3 |        6 |
| Social vertical     |        7 |      6 |       5 |      5 |        5 |
| Title sequence      |        8 |      8 |       2 |      3 |        3 |

## Four questions per scene

Before tokens, answer per scene: **role** (hook / setup / evidence / turn / payoff / close), **distance** (phone 30 cm / laptop 60 cm / room 3 m), **temperature** (quiet / energized / authoritative / warm / somber / playful), **capacity** (thumbnail sketch: fits, overflows, too sparse?).

## Declare the system

Before writing HTML:

```markdown
Design decisions:

- Read + dials: [...]
- Anchor / recipe: [style-recipes-*.md row or custom]
- Palette: [ground / surface / ink / accent + share of pixels]
- Type: [display / body / mono, sizes as % of frame height]
- Grid: [columns, margins, action-safe 90%, title-safe 80%]
- Radius / shadow / texture: [none / small / soft; grain or halation, baked in]
- Motion: [easing family, durations, transition family]
```

## Resolve conflicts

- High variance + high density: keep a stable grid spine; experiment in one layer.
- High motion + high density: animate transitions and focus, not every element.
- High assets + low fidelity: establish a visual bible before sourcing or generating.
- High assets + high fidelity: official assets first; generation may extend, never replace identity.
- Readability overrides scores: reduce motion, raise contrast, shorten lines.
- One film, one recipe; a remix needs an explicit reason.

## Image-first branch

Only for a visually-led greenfield film. Define a visual bible (palette, type character, texture, image treatment, forbidden drift), generate only what resolves uncertainty, and treat supplied assets/code as higher authority than generated pixels. Never hide a missing asset with CSS shapes; ask or use an honest placeholder.

## Completion test

Point from every dial to a consequence in the film. If changing a score would not change a frame, move, asset or cut, remove it.

> Source note: distilled from garden-skills `web-design-engineer` / `beautiful-article`; interaction/scroll recipes were dropped because a film is a deterministic sequence of frames.
