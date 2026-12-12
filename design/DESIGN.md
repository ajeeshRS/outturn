# Field — design language

A site-agnostic system distilled from an editorial fintech marketing site's
production CSS (palette, type scale, radii, easing, component patterns), then
re-expressed as neutral tokens so it can carry any product. Tokens live in
[`tokens.json`](./tokens.json) (DTCG format) and are implemented in
[`src/app/globals.css`](../src/app/globals.css) as Tailwind v4 theme variables
and `type-*` utilities.

## Principles

1. **Ink, not black.** Surfaces are near-black with a green cast (`ink`), lifted
   by tone (`ink-raised`, `ink-overlay`) rather than shadow.
2. **One accent.** `lime` marks the primary action, live data and selection.
   Everything else is sage neutrals. `sun` is reserved for thresholds and
   caution, `clay` for loss.
3. **Two voices.** A neo-grotesk display face at 520–560 weight for headings and
   figures; a mono face for every label, button and number in a table.
   Eyebrows are mono, uppercase, tracked at 0.12em.
4. **Hairlines and small radii.** 1px borders at 10–16% foreground; radii from
   2px (tags) to 12px (panels). No drop shadows on resting surfaces.
5. **Colour blocking.** Long pages alternate dark ink sections with light
   `sage-50` sections (`.surface-light` flips every semantic token locally).
6. **Fluid type.** Each role interpolates between a mobile and a desktop size
   across 480–1280px viewports, so hierarchy holds at every width without
   breakpoint jumps.

## Signature patterns

| Pattern | Rule |
| --- | --- |
| Bracketed eyebrow | `[ Section ]` in mono caps; brackets at 42% foreground. Opens a section or card. |
| Settling button | Fill sits on a `::before` layer that scales to 0.98 on hover (325ms, ease-out) and 0.96 on press (100ms). The label never moves. |
| Arrow-swap link | On hover the arrow exits right and a fresh one enters from the left (250ms, strong ease-out). Icons only, never text arrows. |
| Solid tag | `sand` fill, ink text, 2px radius, mono 11px caps. `lime`/`sun` variants carry status, always with an icon. |
| Dashed connector | 1px line, 2.5px dash/gap, at the strong border colour. The only decorative line; never used for chart grids. |
| Rolling figures | Key numbers change by digit roll (520ms, strong ease-out) and stop animating while the user scrubs a control. |
| Live dot | A lime dot with a single expanding ring; disabled under reduced motion. |

## Motion

- Hover and colour: `standard`/`out` easing, 150–325ms.
- Entrances and value changes: `out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`).
- Morphs that stay on screen (chart paths): `in-out-strong`, 450ms.
- Transform, opacity and `clip-path` only. Bars grow via `scaleX`/`clip-path`,
  markers move via `translate`.
- Direct manipulation (dragging a slider) never animates the thing being
  dragged; it tracks 1:1.
- `prefers-reduced-motion`: keyframe loops collapse, Motion drops transforms and
  keeps fades.

## Data visualisation

- Categorical order on ink: `#7dad28`, `#00929f`, `#d46a34` (validated for
  lightness band, chroma floor, colour-blind separation and contrast).
- 2px lines, 8px+ markers with a 2px surface ring, 2px surface gaps between
  stacked segments, hairline solid grids, text in text tokens never series
  colours.
