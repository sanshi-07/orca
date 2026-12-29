# Style recipes — information architecture

Type-led, grid-led and data-led systems. Pick **one** row and commit; do not mix two recipes in one film. For searchable styles use `/art-styles`; these are art-direction systems. Type sizes are web tokens: convert to frame height (body ≥ 2.5%, display 4–9%).

| Anchor                       | Frame                                                                        | Type                                                               | Signature frame                                                                                             | Motion / avoid                                           |
| ---------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **pentagram**                | ink on ground; one flat accent (black/white, cobalt/cream, brick/bone)       | one grotesque at massive scale, breaking margins; same family body | type as image; huge word bleeds past the column; flat block with an oversized numeral; 1 px rule            | typographic moves only; baseline slide; no photo lead    |
| **vignelli-swiss-helvetica** | black/white + one accent (red / yellow / blue / orange); cool gray `#8A8A8A` | Helvetica only, 400/500/700; hierarchy by size                     | visible 12-column grid; accent bar carries a white header; oversized chapter numeral top-left; tabular sets | instant or signage rotate; no italic, gradient or shadow |
| **bloomberg-terminal**       | deep navy `#0A0E1A`; amber `#FFA02F`; green/red deltas; hairline dividers    | mono 11–14 px; tabular numerals                                    | 4–9 panes; ticker bar; dense tables; shortcut chips                                                         | linear ticker, instant flips, 50–80 ms flash; no easing  |
| **tufte-dataink**            | warm paper `#FBFAF6`; ink `#1B1B1A`; two data colors; faint rules `#D8D2C2`  | old-style serif 400; humanist sans axis labels 10–11 px            | the chart is the frame; sparkline inside a sentence; side notes; direct end labels; small multiples         | static; no motion; no chart junk, pie or 3D              |
| **nyt-the-daily**            | white; ink `#121212`; gray `#666666`; red only for breaking                  | Cheltenham/Sentinel display 700; Imperial/Georgia body 18–20 px    | kicker → serif headline → italic standfirst; byline block; ruled pull quote; multi-column                   | minimal; slow 8–15 s hero zoom; no sans headline         |

## School rules

- **Hierarchy by size and grid**, not by weight or colour. A Swiss frame with five bold weights has no hierarchy.
- **Colour encodes meaning**: one accent, data up/down, a risk state. If a colour cannot answer "what does it mean here?", remove it.
- **The frame is a page or a spread**, not a product dashboard, unless the row says terminal. Do not add cards or chrome to fill space.
- **Density is earned**: data-ink and tabular layouts can be dense, but every rule, label and series must carry information.

## Choosing

| Brief                                        | First choice               |
| -------------------------------------------- | -------------------------- |
| Bold institutional statement / type-as-image | `pentagram`                |
| Transit, wayfinding, ordered information     | `vignelli-swiss-helvetica` |
| Finance, trading, monitoring                 | `bloomberg-terminal`       |
| Data story, analytical explainer             | `tufte-dataink`            |
| News, investigation, narrative authority     | `nyt-the-daily`            |

## Traps

- Type as image without strong, short copy. Pentagram needs 3–6 words, not a paragraph.
- Colour for decoration: a second accent, a gradient, or a colour that encodes nothing.
- Chart junk: gridlines darker than the reference rule, 3D, legends when direct labels work, pie charts.
- Terminal density with dummy data: `Lorem 1,234` makes the whole frame read as broken.
- Using a broadsheet serif for a dashboard, or a dashboard sans for a broadsheet. Match the row to the content.
- Adding shadows, rounded corners or cards to a system that forbids them. The restriction is the recipe.

> Shared anti-patterns (AI gradients, emoji, fake assets) are in `style-recipes-editorial.md`. Anchors name real-world references only; do not reuse their logos, trademarks or proprietary assets. Source note: distilled from the garden-skills `web-design-engineer` recipe catalog.
