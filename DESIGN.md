# Design

The look comes from one source: `reference/poster.jpeg`. Open it before designing anything.

## The lane

**Comic-book bubble pop.** A spinning blue sunburst with halftone dots, fat bubble lettering with a hard navy extrusion, marker-pen captions and doodles, puffy cloud bubbles, thick navy outlines and hard drop shadows (never soft grey ones). It should feel like a sticker sheet that moves.

Colour strategy: **drenched**. The page is blue. Sections alternate between four blue "worlds". Sunshine yellow (`--pop`) is the single accent and stays under about 5% of any view: one main button, a price sticker, sparks.

## Tokens (all in `src/styles/global.css`)

| Role | Token | Notes |
|---|---|---|
| Ink, outlines, hard shadows | `--navy` | every outline is navy, 3px (`--line`) |
| Sunburst rays | `--blue-deep`, `--blue-mid` | |
| Brand blue ("Quick") | `--blue` | |
| Light twin ("Link") | `--blue-soft` | |
| Poster panel | `--sky` | |
| Cloud white | `--cloud`, `--white` | |
| Accent | `--pop` | yellow; navy text on it |
| Body text on light | `--ink-soft` | navy-tinted, never grey |

Inside a world use `var(--bg)`, `var(--fg)`, `var(--fg-soft)`, `var(--accent)`.

**Worlds:** `.world-burst` (blue + `.sunburst` child), `.world-sky`, `.world-cloud`, `.world-navy`.

**Type**

- `--font-bubble` Bagel Fat One: headings, buttons, numbers. Classes `.title`, `.title--xl`, `.title--s`, `.extrude` (white fill, navy stroke and extrusion; use on burst/navy worlds).
- `--font-marker` Shantell Sans: short hand-lettered caps, like "PERSONALISED KEYCHAIN" on the poster. Class `.marker`. A voice, not a label system: use it where a person would have scribbled something, not above every heading.
- `--font-body` Fredoka: everything else. `.lede` for intros, `.prose` for paragraphs (max 62ch).
- Scale: `--step--1` … `--step-4`.

**Shape:** radii `--r-s/m/l/xl/pill`; shadows `--drop` (straight down) and `--drop-side` (down-right), both hard navy.

## Primitives (`src/components/`)

| Component | What it is |
|---|---|
| `Keychain.astro` | The product, illustrated. `face="nfc"` (the contactless symbol: four arcs) or `face="logo"` (the logo image), `discOnly`. Hooks: `.kc__swing`, `.kc__disc`, `.kc__face`, `.kc__waves path`. Recolour with `--kc-body`, `--kc-print` (`--kc-print` doesn't recolour the logo face). |
| `Wordmark.astro` | The team's real logo (`src/assets/brand/`). `inline` for the nav, `halo` for the white-outlined sticker version on blue. One image: animate the root. Never redraw the logo in a font. |
| `Cloud.astro` | Puffy cloud bubble with slot content. |
| `Burst.astro` | Starburst sticker with slot content. |
| `Doodle.astro` | Marker doodles: sparks, arrow, arrow-right, swoosh, link, zap, star, squiggle, waves (the four-arc contactless symbol), heart. |
| `Seam.astro` | Cloud / wave / drip join between sections. Placed by the page, not by sections. |

CSS helpers: `.btn` (+ `--pop`, `--white`, `--navy`, `--l`), `.sticker`, `.chip`, `.bubble`, `.float`, `.wiggle`, `.halftone`, `.wrap`, `.section`.

All components forward `class` and scoped-style attributes, so a parent can size them: `<Keychain class="hero-kc" />` + `.hero-kc { width: 240px }`.

## Motion

Bubbly is the brief, so springs and overshoot are the brand here. They still need craft.

| Move | Use | How |
|---|---|---|
| **Pop** | things arriving | scale from ~0.6 with slight rotation, `EASE.pop` / `--ease-pop`, 0.5–0.7s |
| **Jelly** | things being pressed | squash and stretch, `jelly(el)` |
| **Swing** | the keychain | pendulum from the ring; it should react to the visitor |
| **Draw** | doodles | strokes ink themselves in (`data-draw`) |
| **Float** | idle bubbles and stickers | slow bob (`.float`), never more than a few per view |
| **Sparks / ripple** | taps | `sparks(x, y)`, `ripple(el)` |

Everything is in `src/scripts/motion.ts` (GSAP + ScrollTrigger + DrawSVG + SplitText, eases, helpers, and declarative `data-pop`, `data-pop-group`, `data-draw`, `data-letters`, `data-magnet`, `data-parallax`).

Rules:

1. **Content is visible by default.** JS adds motion on top. Never hide content in CSS waiting for a class.
2. **Reduced motion** (`reduced` from motion.ts, plus the CSS media query): no loops, no scrubbing, no travel. State changes still happen, instantly or with a fade.
3. Animate transform and opacity. Clip-path, masks and filters only on small, contained elements.
4. Each section gets its own choreography that fits what it shows. Do not paste the same fade-up onto everything.
5. Idle loops stop when their section is off screen.
6. Nothing blocks input. A visitor can click through any animation.

## Don't

- Gradient text, glass blur cards, soft grey shadows, side-stripe borders.
- Rows of identical icon + heading + text cards.
- Small uppercase tracked labels above headings.
- Emoji as icons. Draw SVG icons in the poster's style: navy rounded strokes, 3–5px, slightly wobbly.
- Invented facts: prices, names, statistics, testimonials, guarantees. Copy comes from `src/data/site.ts`.
- Text that overflows at 360px wide.
