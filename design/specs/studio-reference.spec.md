# Studio Reference: Abstract Design-Language Spec

> Source: a creative-studio marketing site built with Next.js and a WebGPU/WebGL `three` renderer. Its animation code uses GSAP, Lenis and a single RAF scheduler; Motion is not used, so the values below were converted into `motion` terms.
> Scope: this spec covers the **design language only**: structure, behaviour, timing and layout rules. It contains no brand names, copy, logos, models, textures or shader source.
> Values come from the shipped CSS/JS unless marked **(approx)** (read from screenshots) or **(inferred)** (reasoned from code structure).

---

## 1. Overview

**Character.** The site looks like a technical spec sheet with arcade-style energy on top. It is light grey and flat: black ink, one saturated electric-blue accent, square corners everywhere, hairline rules, and large, tightly tracked grotesk headlines. Small uppercase mono labels are used for metadata. The underlying page is quiet and very regular (16-column grid, ruled lines, diagonal hatching). A stylised, colour-graded 3D diorama and "digital glitch" micro-interactions are layered over it: stepped flickers, scramble text and mosaic curtains.

**Principles**
1. **Spec-sheet base, spectacle on top.** Typography, grid and rules carry the information. 3D and glitch effects add accent but never hold content.
2. **Stepped, not smooth, for UI reveals.** Reveals jump through discrete states (flash, then cover, then reveal) over 25–90 ms steps, like a CRT or a sprite. Smooth easing is reserved for physical things: camera, cursor, scroll.
3. **Damped physics for anything pointer-driven.** Camera, cursor label and 3D hover use frame-rate-independent exponential damping or springs.
4. **One accent colour.** Electric blue marks primary actions, active states, numbering, footnote markers and info bars. Hover inverts to a solid blue fill. There are no gradients in the UI chrome.
5. **Everything scales with the viewport.** Root font size is a function of viewport width, and every dimension is in `em`, so layouts scale proportionally and only re-flow at four breakpoints.
6. **Progressive and fail-safe 3D.** UI → low-res preview → full scene. There is an explicit "GL off" mode (flat accent fill), reduced-motion paths, and work is culled offscreen.

---

## 2. Tokens as roles

### 2.1 Colour (light-only on the reference; dark mapping inferred)

| Role | Light (hex) | Notes | Dark mapping (inferred) |
|---|---|---|---|
| `background` | `#F0F0F0` | page surface, cool light grey | `#0E0F11` |
| `foreground` | `#000000` | ink, rules, inverted blocks | `#E9EAEE` |
| `primary` | `#002CEA` | electric blue accent (in Lab ≈ 29.6/68/-112) | `#3D5BFF` (lift for contrast) |
| `primary-foreground` | `#FCFCFC` | text on blue | `#FCFCFC` |
| `secondary` | `#D9D9D9` | neutral panel | `#18191C` |
| `muted` | `#DBDBDB` | alternate section band | `#18191C` |
| `accent` | `#C7C7C7` | hover/flash grey, link highlight | `#26272B` |
| `card` / `popover` | `#FFFFFF` | elevated surfaces | `#141517` |
| `border` | `rgba(0,0,0,.05)` | faint grid hairlines | `rgba(255,255,255,.06)` |
| `rule` | `#000000` 1px | strong section rules (`border-foreground`) | `foreground` |
| `muted-foreground` | `rgba(0,0,0,.45)` | captions, column labels | `#8B8C94` |
| `input` | `#E5E5E5` | field fill | `#26272B` |
| `warning` | `#FDC010` | warning tag (yellow) | same |
| `destructive` | `#E40014` | error red | same |
| 3D backdrop | `#DFE5F0` (approx) | very pale blue-grey behind the scene | `#0A1024` |

- Overlays (menu, page transition) **invert**: a `foreground` field with `background`-coloured text. Within an overlay, muted text uses white at 45% (`oklch(1 0 0 / 45%)`).
- The reference ships one dark palette, in a dev command palette: surface `#18191C`, border `#26272B`, text `#D6D7DC`, muted `#8B8C94`, overlay scrim `rgba(0,0,0,.3)` with `color-mix(… 85%, transparent)` glass. Use it as the basis for dark mode.

### 2.2 Typography

**Families (by category)**
- **Sans (UI + headlines):** neo-grotesk with a geometric flavour, weights 400–700 (900 used for the largest titles). The open font is **Public Sans**; Inter Tight or Geist also match.
- **Mono (labels, captions, metadata):** monospace at weight 600, uppercase, tracked +0.06em. The open font is **Roboto Mono**; Geist Mono or JetBrains Mono also match.
- **Display (logo-like wordmarks only):** a heavy, condensed, stencil-ish display face. Use sparingly, and substitute any heavy display face you have a licence for (e.g. Anton, Bebas Neue).

**Scale.** All values are `em` of the fluid root. `→` gives the value at ≥1024px. At 1728px wide, 1em = 16px.

| Role | Size (mobile → lg) | Line-height | Weight | Tracking |
|---|---|---|---|---|
| `h1` | 2.6875em → 5.8125em (43 → 93px @16) | 0.96 | 700 (title variant 900) | -0.05em |
| `h2` | 2.25em → 4.5em (36 → 72) | 1.056 | 700 | -0.05em |
| `h3` | 1.875em → 3.1875em (30 → 51) | 0.94 | 700 | -0.03em |
| `h4` | 1.25em → 2.0625em (20 → 33) | 0.97 | 700 | -0.02em |
| `h5` | 1.0625em → 1.5em (17 → 24) | 1.17 → 1.0 | 700 | -0.04 → -0.03em |
| `h6` | 1em → 1.25em | 1.0 | 700 | -0.03em |
| `body` | 1.125em | 1.5em | 600 | 0 |
| `p` (dense UI text) | 1em | 1.0 | 700 | -0.02em |
| `caption` | 0.8125em (13px) | 1.23 | 400 | +0.05em |
| `caption-mono` | 0.8125em | 1.23em | 600 | +0.06em, UPPERCASE |
| `label-mono` | 1em | 1.0 | 600 | +0.06em, UPPERCASE |
| Manifesto display | approx 4.5–5em, UPPERCASE | ~1.0 | 700–900 | approx -0.05em |
| Menu items | 52/16em, UPPERCASE | 1.0 | 700 | -0.05em |

Rules:
- Headlines are tightly set (line-height < 1, negative tracking).
- Body copy is **semibold**, not regular, which keeps the look dense and printed.
- Brackets frame metadata, e.g. `[ 5 ITEMS ]`.
- Footnote markers are superscript, mono and accent-coloured: `[i]`.
- Superscript counters sit on nav items (accent colour, mono, raised 0.45em).

### 2.3 Fluid root (the key layout token)

```
--base-size: 16;
--base-viewport: 480 | 728 | 1024 | 1728 | 1920;   /* per breakpoint below */
font-size (html) = calc(var(--base-size) / var(--base-viewport) * 100vw);
```

| Viewport | `--base-viewport` | 1em at the low end → at the high end |
|---|---|---|
| < 480px | 480 | 13px at 390 |
| 480–728px | 728 | 10.5 → 16px |
| 729–1023px | 1024 | 11.4 → 16px |
| 1024–1728px | 1728 | 9.5 → 16px (13.3px at 1440) |
| ≥ 1729px | 1920 | 14.4 → 16px+ |

Write sizes as `em-[px/base]`. For example, `pt-em-[60/16]` means 60/16 = 3.75em. The **header height is the exception**: a fixed `2.5rem` (40px).

### 2.4 Spacing, radii, grid, z-index

- **Spacing unit:** Tailwind's 0.25rem base for chrome, plus em fractions for content. Common steps: 4, 8, 12, 16, 24, 28, 32, 36, 40, 60, 100, 108 (/16 em).
- **Section padding:** top 60/16em on mobile and 100/16em on lg; bottom margin 108/16em on lg.
- **Radii:** `0` everywhere in practice. A `--radius: .625rem` token exists but only appears in a dev tool. **Square corners are part of the identity.**
- **Grid:** 16 columns, `gap: 0`, outer margin `1em` (`12/16em` at ≤390px). Sections are `subgrid` children spanning `1 / -1`. Columns are separated by **1px hairlines** (`border` colour), not gutters. Common spans on lg: 16, 8+8, 5/6+…, 4+4+4+4, 2-col metadata cells.
- **Header:** 40px tall.
  - Desktop home: it sits at the **bottom of the first fold**, then sticks to the top.
  - Other pages and mobile: fixed or sticky at the top.
- **Z-index scale:** hero 1 · section 2 · scene canvas 6–10 · canvas-cover 20 · overlay 50 · header 100 · menu 150 · page transition 200 · debug 9999.
- **Breakpoints:** `md` 728px, `lg` 1024px, plus the fluid-root steps at 480, 729, 1024 and 1729.

### 2.5 Pattern backgrounds (CSS-only texture)

| Name | Recipe | Use |
|---|---|---|
| `diagonal-bg` | 1px diagonal line at 5% ink, tiled every `16px × √2`, angle -45° (or 45°). An optional half-fill colour lets you split a band diagonally | section footers, hero backdrop, empty grid cells |
| `diagonal-bg-march` | the same tile, translated by one tile width on a 1.2s linear infinite loop; paused when covered or under reduced motion | "alive" idle surfaces |
| `lined-bg` | horizontal 1px rule every `1lh` in `border` colour | table rows and lists ("notebook" paper) |
| `ruled-bg` | strong 1px rule every `1lh` in `currentColor`, plus short end ticks (0.25–0.5em long) at the left and right edges | giant manifesto text and menu items |
| Scanline flashes | repeating gradients at -45° / 90° / 0° with a 2–6px period at 8–20% alpha | glitch-reveal intermediate frames only |

---

## 3. Component library

All components are square-cornered, use 1px rules, and pick up the fluid em scale.

### `SiteHeader`
- **Purpose:** primary navigation bar that docks.
- **Anatomy:** `[BrandMark block (primary bg)] [NavLinks…] [spacer] [SoundToggle] [CTA block (foreground bg)]`. It has a 1px foreground rule above and below.
- **Props:**
  - `dockAtFold: boolean = false`: on desktop home, offset by `100svh - header` so the header sits at the bottom of the hero; `position: sticky; top: 0` keeps it at the top afterwards.
  - `links: {label, href, hint?, external?}[]`
- **States:** nav item hover → instant fill swap to `muted`/black text. The active item shows a muted-foreground label. External links get a small ↗ glyph sized 0.65em and raised 0.35em. `hint` renders as an accent superscript counter.
- **Responsive:** below lg the links collapse into `MenuButton` (a 40px square hamburger, inverted when open), and the header background goes transparent.
- **A11y:** use a `<nav>` landmark. Set `scroll-padding-top: var(--header-h)`. Give every focusable element a 2px `primary` focus outline at offset 2px.

### `MenuOverlay` (mobile)
- **Anatomy:**
  - A full-screen `Curtain` (mosaic boxes, see `curtainCover`).
  - Centred stack of huge uppercase items using `ruled-bg` with ticks.
  - A full-width `primary` CTA bar pinned to the bottom.
- **Behaviour:**
  - Locks smooth scroll while open.
  - Items enter with `flickerIn` and leave with `fadeUpOut`.
  - The current route's item is muted. An optional decorative sprite plays behind the active item.
- **A11y:** dialog semantics, focus trap, `aria-label` toggles between Open and Close menu, and Escape closes it.

### `HeroMasthead`
- **Anatomy:**
  - Top row: a huge wordmark on the left (inline SVG) and a right-aligned 3-line statement at `h3`/`h4` scale with a footnote marker.
  - Below it, an `InfoTicker` bar.
  - The 3D canvas fills the rest of the `100svh` sticky section.
- **Props:** `glFallback: "accent-fill"`. When GL is off the hero background becomes `primary` with `primary-foreground` text.

### `InfoTicker`
- **Purpose:** a thin accent bar of 4 evenly spaced metadata items (contact, coordinates, slogan, year).
- **Anatomy:** `primary` background, `h6`/`h5` bold text in `primary-foreground`, items aligned to grid columns 1/5/9/13. Bracketed items are allowed.
- **Behaviour:** static, not a marquee. It reappears at the top of the footer, which bookends the page.
- **Responsive:** shows 2 items on mobile.

### `SectionTitle`
- **Purpose:** section opener.
- **Anatomy:**
  - A full-bleed coloured **bar** (`--st-bar`, default `primary`).
  - A **knockout** heading block (background-coloured box with `h1` black text) sits at the bar's top-left.
  - An optional **bracket badge** in `caption-mono` (e.g. `[ 12 ITEMS ]`) is pinned to the heading's top-right corner with a 1.5px shadow that welds it to the box.
- **Props:**
  - `variant: "primary"|"foreground"|"muted"|"secondary"|"ghost"|"plain"|"bare" = "primary"`
  - `size: "lg"|"md"|"sm" = "lg"`: heading `h1/900`, `h3` or `h5`; bar top padding 44px, 36/16em or 24/16em.
  - `layout: "bleed"|"inline" = "bleed"`
  - `mobileLayout: "stacked"|"inline" = "stacked"`: when stacked, the badge goes above the heading.
  - `animated?: boolean`: defaults to true for bar variants.
  - `subtitle?: string`
- **Behaviour:** `glitchBarReveal` runs once when the element enters the viewport (rootMargin `0 0 -15% 0`).
- **A11y:** the heading level comes from the `as` prop. The glitch layer is `aria-hidden`.

### `SectionMarker`
- **Purpose:** an index stamp in a section's bottom-left or bottom-right corner, e.g. `S-3 ↘`.
- **Anatomy:** `label-mono`. Variants: `surface` (muted text on the background) and `surface-inverse` (black chip with white text).
- **Note:** sits on a `diagonal-bg` footer band 60–120px tall.

### `IndexTable` / `ProjectRow`
- **Purpose:** a dense, spreadsheet-like list of items.
- **Anatomy:**
  - Header row of `caption-mono` muted column labels.
  - Each row has: a numbered **index chip** (a square in `primary` with a white number, same height as the title), a title in `h4`, a 16:9 media thumbnail, a description in `p`, tags and a year.
  - Rows are separated by `lined-bg` and 1px column hairlines.
- **Props:**
  - `items[]`
  - `featuredCount: number = 2`: the first N render as large two-up `FeaturedCard`s spanning 8 columns each.
  - `columns = [title 2, media 4, description 4, type 2, year 2]` (approx, on lg).
- **States:**
  - The whole row is a link (no separate hover animation; the cursor changes).
  - Before it is revealed, each text cell and the media show a black **tape** cover (see `tapeReveal`).
- **Responsive:** below lg the table becomes stacked cards; the column labels and `lined-bg` are hidden.

### `FeaturedCard`
- **Anatomy:** index chip + title row, then full-width media at a 16:9–4:3 ratio, then a 3-column metadata row (description, tags, year).
- **Behaviour:** `tapeReveal` runs on the whole card group.

### `Tag` / `Badge`
- **Props:**
  - `variant: "default"(black)|"primary"|"accent"|"muted"|"destructive"|"warning"|"surface"|"surface-inverse" = "default"`
  - `size: "sm"(p)|"md"(h6)|"lg"(h5) = "sm"`
- **Anatomy:** padding 2/16em × 4/16em. No radius, no border.

### `UltraLink` (big inline CTA)
- **Anatomy:** an optional leading → arrow and `h3` bold text, underlined with offset 0.12em and thickness 0.075em. The resting background is `accent` grey.
- **States:** hover → `primary` fill, white text, no underline. The swap is **instant, with no transition**. Active state: no underline.

### `InlineLink` (small)
- **States:** underlined (thickness 0.05em). Hover → `primary` background, white text, decoration transparent.
- **A11y:** minimum 24px hit area via a pseudo-element.

### `CTAButton` (header)
- **Anatomy:** a solid `foreground` block, white bold `p` text with a trailing ↗, full header height, width about 190px.
- **States:** hover → `primary`.

### `FootnoteRef` + `NotePopover`
- **Anatomy:** an accent `[i]` superscript button that opens a small white card (note body in semibold sans, with an optional progress row).
- **Behaviour:** `noteFlicker` on open and close.
- **A11y:** a `button` with `aria-expanded`. The popover is a dialog or tooltip with focus return.

### `CursorFollowerLabel`
- **Purpose:** a small `Tag` that trails the pointer, used when hovering 3D hotspots (or any element that has a label).
- **Props (global store):** `content`, `tone` (Tag variant), `align?: "left"|"right"`, `external?: boolean`, `priority?: number`. The highest-priority entry wins.
- **Behaviour:** `cursorFollow`. It hides when the store is empty. It is never focusable (`aria-hidden`), so the hovered target must have its own accessible name.

### `SoundToggle`
- **Anatomy:** a tiny animated mono "sound-wave" glyph (stacked dots/bars in accent) plus a `label-mono` state label (ON/OFF).
- **Behaviour:** controls a Web Audio master gain for UI sounds. The audio context is primed on the first gesture.

### `ManifestoBlock`
- **Anatomy:**
  - Full-width, centred, UPPERCASE display text at about 4.5em.
  - Each line sits on a `ruled-bg` strip with 1px end ticks that stick out past the text margins.
  - A pseudo-3D object (`ImageSequence`) floats over the text centre.
- **Behaviour:** the sequence frame is scrubbed by scroll (see 3D pattern F).

### `CapabilityGrid`
- **Anatomy:** 3 columns (lg). Each has a `h2`/`h3` heading, a `caption-mono` muted sub-label, and a `p` paragraph on `lined-bg`, separated by vertical hairlines.
- **Variant:** a "spotlight" cell holding a framed 3D or turntable object with a window-like title bar (mono label plus a square close "X").

### `Footer`
- **Anatomy:**
  - An `InfoTicker` on top.
  - Split layout: the left 9 columns hold an interactive 3D scene on `diagonal-bg`; the right 7 columns hold an accent colour block, then a contact heading with `UltraLink`, then two link columns with `caption-mono` labels, then socials and copyright.
  - A `SectionMarker` sits in the corner.
- **Responsive:** stacks, and the 3D area becomes a ~60svh band.

### `SceneHost` (DOM slot for 3D)
- **Purpose:** an element whose rect the global renderer tracks and draws into.
- **Props:** `clip?: Element` (scissor to an ancestor), `clipPadding = 0.25` (when clipped), `onRectChange`, `onViewportLeave`.
- **Contains:** `WaitingTag` (a scrambled loading label centred in the host) and `MotionPermission` (on iOS, a full-area "enable motion" warning Tag button for gyro; it shows a `role=status` message if unavailable).

### `Curtain`
- **Anatomy:** an absolutely positioned container of `rows × cols` (default 4 × 3) `foreground` boxes, all `aria-hidden`. It is shared by `pageTransition` and `MenuOverlay`.

---

## 4. Motion library

Conventions:
- `dt` is in seconds.
- `damp(k)` means `x += (target - x) * (1 - exp(-k * dt))` with `dt` clamped to 0.1s.
- A **stepped** motion uses zero-duration sets at the given offsets, with no interpolation.

| # | Name | Trigger | Properties & values | Timing / easing | Reduced motion |
|---|---|---|---|---|---|
| 1 | `curtainCover` (page transition, phase 1) | internal link click to a different route | Each of 12 boxes appears at a **random rect** (70% wide bars: w 18–65%, h 2.5–12%; 20% blocks: w 12–30%, h 10–26%; 10% tall slivers: w 2.5–10%, h 18–55%). It re-rolls to new random rects at each "snap", then **locks** into a jittered mosaic tile (row and column sizes are random, 1 ± 0.7 normalised) scaled ×1.02 to hide seams. When fully covered, navigation runs. | Spawn spread 0.10s (power2.out over the index). 5 snaps. Total open time 0.40s; gaps decay geometrically ×0.8. Lock schedule ramp exponent 2, so most boxes lock late. All changes are **stepped**. `transform-origin: 0 0`. | Navigate immediately, with no overlay. |
| 2 | `curtainReveal` (phase 2) | new route painted (after one frame), with a 4s safety timeout | Each box: `scaleY → 0.04` (collapses to a line), then hidden 0.08s later | Hold 0.15s, then stagger 0.02s per box, stepped | n/a |
| 3 | `menuOpen` | menu button | Runs `curtainCover` on the menu's curtain. Then, for each item starting at coverDuration + 0.07s with a 0.055s stagger: set opacity 0.55, y 8px → set opacity 0.2 at +0.05s → tween to opacity 1, y 0 | Item tween 0.25s `power3.out` ≈ `cubic-bezier(.215,.61,.355,1)`. CTA: 0.3s, same ease, after the last item. | Show the final state instantly. |
| 4 | `menuClose` | close or route change | Items: opacity 0, y -10px. Then `curtainReveal` on the boxes starting at 0.08s. | 0.15s `power2.in` ≈ `cubic-bezier(.55,.085,.68,.53)`, stagger 0.02s | Hide instantly. |
| 5 | `glitchBarReveal` (SectionTitle) | enters viewport, once | The bar background and an overlay layer cycle through: accent + 60% -45° scanlines (hold 0.06s), secondary (0.09s), muted + 50% vertical scanlines (0.07s), secondary (0.05s), bar/muted mix + 40% horizontal blue scanlines (0.04s), secondary (0.025s), then the final bar colour with the scanline overlay at 30%, which fades to 0 | Stepped holds (≈0.34s total), then a 0.15s `power2.out` fade | Show the final state. |
| 6 | `tapeReveal` | group enters viewport (rootMargin bottom -20%), once | Each `.tape` element has a full-cover pseudo-element. Its colour goes **gray flash → foreground → transparent**, and child media opacity goes 0 → 1 on the last step. Order is shuffled. | Spread 0.5s across elements, steps of 0.06s, stepped | Show uncovered. |
| 7 | `boxReveal` (text) | as above | The text's own background is gray (text transparent), then foreground, then transparent (text = foreground). Shuffled. | Spread 0.3s, steps of 0.04s | Show uncovered. |
| 8 | `textScramble` | loading label every 1s while waiting; optionally on hover | A wave 3 characters wide sweeps left to right. About 35% of the non-space characters are substituted with block or katakana glyphs inside the wave, then restored. | 0.8s, linear | Skip. |
| 9 | `noteFlicker` | popover open / close | Open: opacity 0→1→0→1 in 3 equal steps. Close: 1→0 at half-time. | Open 120ms `step-end`; close 80ms `step-end` | No animation. |
| 10 | `cursorFollow` | pointermove (fine pointer) | Label position lerps to the pointer: per-frame factor `1 - exp(-0.03 * dtMs)` (≈0.39 at 60fps). Tilt `rotate = clamp((target.y - pos.y) * 0.3, -7°, 7°)`, mirrored by side. The label sits one em-gap to the right of the cursor and **flips left** near the viewport edge. Its transform-origin follows the side, and it trails on the opposite side of horizontal motion. | Continuous (RAF) | Snap to the pointer, no tilt. |
| 11 | `hoverInvert` | hover on links, CTAs, nav | Background → `primary` (or `muted`), text → white (or black), underline removed | **0ms** (instant). Tailwind default 150ms `cubic-bezier(.4,0,.2,1)` only on small controls. | Same. |
| 12 | `diagonalMarch` | idle | `diagonal-bg` tile translates X by one tile | 1.2s linear infinite; paused when hero is covered | `animation: none` |
| 13 | `smoothScroll` | wheel / anchors | Lenis-style inertial scroll, `lerp ≈ 0.1` (library default, **inferred**). The wheel multiplier is 1 and touch is native. It is driven by the app's single RAF and stops while overlays are open. Anchor jumps use `scrollTo(target)`. | n/a | Use `immediate` jumps. |
| 14 | `stickyHeroCover` | scroll | The hero is `position: sticky; top: 0; min-height: 100svh` with `margin-bottom: -100svh`. The next section (`z-canvas-cover`, opaque background) slides **over** it. Hero scroll progress (0→1) feeds the 3D camera. | Driven by scroll position | Same layout, with the camera fixed. |
| 15 | `headerDock` | scroll (desktop home only) | The header starts at the bottom of the fold and scrolls with the content until it reaches the top, then sticks. This is pure CSS sticky with `margin-top: calc(100svh - header)`. | n/a | Same. |
| 16 | `heroPointerOrbit` | pointermove over the page | Pointer normalised to [-1, 1] and shaped by `sign(x)·|x|^2.5` (a dead-zone-like curve). Camera orbits around a pivot by `x · 1°` yaw (pitch 0°). | `damp(5)` | Disabled; camera at rest. |
| 17 | `heroScrollDolly` | hero scroll progress | Camera distance × `(1 - 0.45·p)`. Camera height lerps toward 85% of subject height and look-at toward 98%, so it pushes in and tilts up to the top of the subject as it is covered. | `damp(6)` | Use p = 0. |
| 18 | `sceneReveal` | full-quality scene has compiled | The low-res preview is composited over the final render through a curtain mask (`out = scene·(1-a) + preview`), which then opens. Separately, a "paint" material dissolves in over a noise threshold. | Dissolve 5s (approx), curtain matches `curtainCover` timing (inferred) | Cut straight to final. |
| 19 | `springHover3D` | raycast hover on 3D hotspots | The hotspot swings or spins on a spring, with lift 0.55, small orbit 0.3, rise 0.45, push 0.05 and cursor-driven rotation of up to 7°. Non-hovered items desaturate to 20% and their outline goes grey. The hovered outline goes accent. | swing rate 13.5, return rate 22, overshoot 0.63, return delay 0.05s, spin rate 6.8; generic spring rate 10, overshoot 0.15 | No spin or swing; colour change only. |
| 20 | `gyroTilt` | device orientation (mobile, after permission) | Device quaternion relative to a calibrated baseline drives the camera orbit, max ±20° | `damp` (inferred ≈5) | Off. |
| 21 | `imageSequenceScrub` | scroll through a section (start "top 70%", end "bottom 30%") | Frame index from scroll progress (≈70 frames at 30fps), or a stepped index that changes every 10% of progress | Frame-exact | Show the poster frame. |

**Easing vocabulary**

| Name | Value | Use |
|---|---|---|
| `easeOutQuint` | `cubic-bezier(.23, 1, .32, 1)` | the site's custom CSS ease, for UI slides |
| `easeOut` | `cubic-bezier(0, 0, .2, 1)` | |
| `standard` | `cubic-bezier(.4, 0, .2, 1)` | default 150ms transitions |
| `power2.out` | ≈ `cubic-bezier(.25, .46, .45, .94)` | |
| `power3.out` | ≈ `cubic-bezier(.215, .61, .355, 1)` | |
| `power2.in` | ≈ `cubic-bezier(.55, .085, .68, .53)` | |
| `expo` | | scroll-trigger scrub smoothing only |
| `linear` | | scramble and march |

**Duration vocabulary:** 0.025–0.09s (glitch steps), 0.12–0.15s (exits and flickers), 0.25–0.3s (entries), 0.4s (curtain), 0.8s (scramble), 1.2s (loops).

---

## 5. 3D / WebGL patterns (abstract archetypes)

### Global architecture (applies to all scenes)
- **One renderer for the whole site** (a global singleton promise):
  - Use WebGPU when available, with a forced WebGL2 fallback.
  - Settings: `alpha: true`, `antialias: true`, `powerPreference: "high-performance"`, no tone mapping (grading is done by LUT), sRGB output, shadows on, transparent clear.
- **DOM-tracked views:** each `SceneHost` element registers `{scene, camera, host, clip, pipeline, onFrame}`. The renderer measures each host's rect every frame and renders only views that **intersect the viewport and whose document is visible**, using viewport and scissor rects.
- The canvas is `aria-hidden` and sits at z 6, between the hero background and the content that covers the hero.
- **Pixel ratio capped at 2.**
- **One RAF scheduler** with ordered tasks (input → GSAP/UI → render). Smooth scroll, GSAP and GL all tick from it, so nothing drifts.
- **Failure modes:**
  - On device loss or no GL, set `html[data-gl="off"]`. CSS then swaps the hero to a flat accent fill and hides the loaders.
  - If assets fail, render without grading instead of failing.
- **Offscreen culling:** sections set `contain: layout paint`. Once a section has been measured offscreen it also gets `content-visibility: auto` with `contain-intrinsic-size: auto <measured>px`. Animated CSS backgrounds pause when they are covered.
- **Asset strategy:** a tiny "preview" model first, then the full model and HDR environment loaded in parallel. Pipelines are compiled with `compileAsync` before the first frame is shown.

### Pattern A: "Hero diorama" (sticky full-bleed scene)
- **Geometry:** one hero subject (a tall, chunky, hand-painted prop) with ground clutter. Large background copies of the same silhouette (up to 12, each further away and taller by a fixed step, scaled ×1.35 per copy, alternate copies mirrored) give depth cheaply.
- **Material feel:** hand-painted / stylised PBR with low metalness and moderate roughness (~0.45). Graffiti-like decals. Lit mostly by an HDR **environment** (intensity about 3) plus a hemisphere ambient light (white sky, cool slate-blue ground). The direct key light is off by default.
- **Post-processing:** 3D-LUT colour grading at 100%, which gives warm highlights and cool blue shadows. Optional: depth-of-field, depth-aware vignette (navy tint), and height/distance fog that also **desaturates** (≈66%).
- **Camera:**
  - Authored presets (`hero`, `closeup`) with small offset overrides.
  - "Home framing" auto-fits the subject so it clears the masthead height in pixels.
  - FOV is recomputed per aspect so the horizontal coverage holds.
- **Interaction:** pointer orbit (yaw ±1°, curve exponent 2.5, damping 5); scroll dolly (−45% distance, rise to the top of the subject, damping 6); mobile gyro (±20°, permission-gated).
- **Time:** idle skeletal animation (one character clip) and slow sky drift. Animation `dt` is clamped to 0.1s.
- **DOM composition:** the scene sits behind the masthead text (the text is in DOM on top). The masthead and ticker cover the top. The following opaque sections slide over the sticky hero.

### Pattern B: "Painted sky dome"
- **Geometry:** a large inverted sphere (radius ~1000 units) with a two-colour vertical gradient (zenith dusk-blue to horizon peach; horizon band height ~0.09, softness ~0.21). On top of it are **cloud cards**: textured quads placed on the dome by azimuth and elevation (5–60°), angular sizes of 20–36° × 4–11°, in **three depth layers** (opacity 0.65 / 0.45 / 0.25).
- **Motion:** each layer rotates around Y at its own speed (0.25 / 0.35 / 0.45 °/s), giving parallax. Occasionally a card **glitches**: about 2 bursts per minute, speed 19, i.e. brief UV/position jitter (technique only).
- **Colouring:** clouds use 3-stop gradient maps (shadow / midtone / highlight with a movable midpoint), so one greyscale atlas can be re-themed.
- **Follows the camera position** so the dome never parallaxes against the subject.

### Pattern C: "Sketch outline / boiling ink"
- An **inverted-hull** outline: the mesh is drawn a second time with back faces, pushed out along the normals.
- **Look:**
  - Thickness ≈ 0.015–0.033 of reference depth, normalised to the hero camera distance.
  - Noise-modulated width (noise 0.55, frequency 6) and random breakup gaps (alpha-test on a noise threshold ≈0.12).
  - Darker "spots" (15%, amount 0.9).
  - The noise seed is **re-rolled at about 10 Hz** ("boil"), so lines shimmer like hand-drawn animation.
- **Colour:** accent blue when hovered or active, near-black grey when muted.
- Works for skinned meshes too.

### Pattern D: "Fisheye hotspot sculpture" (interactive footer)
- **Geometry:** one central post with several protruding "arms" or panels. Each panel is a 3D link with its own href and label.
- **Lens:** a wide FOV (~104–120°) with a **vertex-level fisheye remap** (amount 1, wrap 1), which bulges the composition toward the viewer. Pointer picking applies the inverse lens via a bisection solve, so hover stays accurate.
- **Interaction:**
  - Raycast hover → `springHover3D` (swing or spin, with cooldown).
  - The cursor label shows the link name.
  - A click navigates (via the page transition for internal links).
  - DOM links that duplicate the sign names can also drive the 3D hover ("linked hover").
  - On touch or coarse pointers, 3D hover is disabled and the DOM links are used.
- **Idle:** an ambient hotspot animates when no pointer is present. Non-hovered panels desaturate to 20%.
- **Composition:** fills a 9-column cell over `diagonal-bg`, with a transparent clear. Initialisation is deferred until the hero has settled.

### Pattern E: "Progressive scene boot"
1. A server-rendered DOM shows a centred `Tag` with a scrambling label (`textScramble` every 1s). It is clipped to the hero area via a CSS variable `clip-path`.
2. Once GL is ready, a **low-res preview** of the subject renders (the host gets `data-gl-live`) and the waiting label hides.
3. When the full scene has compiled, `sceneReveal` composites the preview away. The host gets `data-hero-settled`, which unlocks secondary scenes (footer) and other heavy work.
4. On error or no GL, the hero shows the `data-gl="off"` flat fallback.

### Pattern F: "Pre-rendered turntable" (pseudo-3D, cheap)
- An `<img>`/canvas **image sequence** (≈70 frames, 30 fps source) of a rendered object, with modes `scrub` (frame from scroll progress) or `autoplay`. Neighbouring frames are preloaded in the scroll direction, and a poster image is required.
- Used to float objects over typography (the manifesto) and inside framed "window" cards. This gives a 3D feel with zero GL cost.

### Pattern G: "Paint-dissolve material"
- A PBR material (roughness 0.45, metalness 0, environment intensity 1, user-rotatable environment) whose opacity is **noise-thresholded** over time (≈5s) for a spray-paint "splat" build-up or dissolve. Use it for intros or state changes.

---

## 6. Page and section patterns

1. **Home rhythm** (top to bottom):
   1. Sticky 3D hero (100svh) with masthead and info ticker; the header is docked at the fold.
   2. `SectionTitle` (blue bar), intro paragraph at `h4`, 2 featured cards, then an index table, then a `diagonal-bg` marker band.
   3. A full-bleed 3D strip, then a split section: a 2-column mono capability list on the left and a large `h3` statement on the right.
   4. Ruled manifesto with a floating turntable object.
   5. `SectionTitle` (black bar variant), then a framed spotlight object and capability columns on a `muted` band.
   6. Footer: ticker, 3D sculpture, contact and links.
2. **Band alternation:** `background` (#F0F0F0) → `muted` (#DBDBDB) → `background`. Every band is closed by a **60–120px diagonal-hatched strip** carrying a `SectionMarker`. Bands are separated by 1px black rules.
3. **Title bars are colour-coded:** blue for primary sections, black for "database" or profile sections, transparent with hatching (ghost) for minor ones.
4. **Density:** text blocks are compact (line-height ≤ 1.0 for headings, 1.0–1.5 for body), with generous empty grid cells. Whitespace comes from **empty columns**, not padding.
5. **Every grid cell is visible:** column hairlines run through empty space, so the 16-column structure always reads.
6. **Mobile:**
   - The header becomes a brand block plus a menu square.
   - The ticker shows 2 items.
   - The hero subject is framed taller.
   - Tables become cards.
   - Footer: the 3D band comes first, then the links.
   - The fluid root keeps proportions identical within each breakpoint band.

**Applying this to a comparison product (suggested, not from the reference):**
- Use `SectionTitle` bars to separate Verdict / Insights / Evidence.
- Use the index-chip + `IndexTable` style for side-by-side test evidence, with `tapeReveal` when results stream in.
- Use `textScramble` on scores while computing.
- Use the curtain transition between the input and result routes.
- Keep a single small 3D accent in the hero (Pattern A or D at reduced scale). Keep data views flat.

---

## 7. Implementation hints

**Tailwind v4**
```css
@theme {
  --color-background: #f0f0f0; --color-foreground: #000; --color-primary: #002cea;
  --color-primary-foreground: #fcfcfc; --color-muted: #dbdbdb; --color-secondary: #d9d9d9;
  --color-accent: #c7c7c7; --color-border: rgb(0 0 0 / .05);
  --font-sans: "Public Sans", ui-sans-serif; --font-mono: "Roboto Mono", ui-monospace;
  --spacing-header: 2.5rem; --breakpoint-md: 728px; --breakpoint-lg: 1024px;
  --ease-out-quint: cubic-bezier(.23,1,.32,1);
}
:root { --base-viewport: 480; font-size: calc(16 / var(--base-viewport) * 100vw); }
@media (min-width:480px){:root{--base-viewport:728}} /* …729→1024, 1024→1728, 1729→1920 */
@utility grid-16 { display:grid; grid-template-columns:repeat(16,minmax(0,1fr)); gap:0; }
@utility text-caption-mono { font: 600 .8125em/1.23 var(--font-mono); letter-spacing:.06em; text-transform:uppercase; }
```
- Write em sizes as arbitrary values such as `px-[calc(16em/16)]`, or add an `em-*` functional utility.
- Implement the hatch, lined and ruled backgrounds as `@utility` classes with CSS variables for angle, ink and tile size.
- Add `@custom-variant gl-off (html[data-gl=off] &)`.

**`motion` (React)**
- **Stepped sequences** (glitch, tape, curtain snaps): use `useAnimate` with `animate([[el, {…}, { duration: 0, at: t }], …])`. Alternatively, keyframes with `times` and `ease: "steps(1)"`-style `steps(1, "end")`.
- **Shuffled stagger:** pre-shuffle the element array, then `delay: stagger(spread / n)`.
- **Entries:** `{ duration: .25, ease: [.215,.61,.355,1] }`. **Exits:** `{ duration: .15, ease: [.55,.085,.68,.53] }`.
- **Viewport-once reveals:** `useInView(ref, { once: true, margin: "0px 0px -20% 0px" })`.
- **Cursor follower:** `useMotionValue` and a `useAnimationFrame` loop applying `1 - Math.exp(-0.03 * dtMs)`. Or use `useSpring(x, { stiffness: 400, damping: 40 })` (approx equivalent).
- **3D hover springs:** rate-based springs map roughly to `{ stiffness: rate², damping: 2·rate·(1 - overshoot) }` (inferred).
- **Page transition:** wrap the router push in a context. Run the cover sequence, then `router.push`, then run the reveal after the next paint (`requestAnimationFrame` ×2), with a 4s fail-safe.
- Respect `useReducedMotion()` everywhere: skip to the end state.

**`three` + `@react-three/fiber`**
- Use a single `<Canvas>` fixed behind the content (`eventSource={document.body}`, `eventPrefix="client"`), `dpr={[1, 2]}`, `gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}`, `flat` (no tone mapping) or `NoToneMapping` plus a LUT.
- Use drei `<View track={ref}>` per `SceneHost` to get DOM-tracked scissor views. Set `frameloop="demand"` and invalidate only while visible; pause on `visibilitychange`.
- Damping: `maath/easing.damp(obj, "x", target, 1/5, dt)` for pointer orbit, `1/6` for scroll dolly. Shape the pointer with `Math.sign(x) * Math.abs(x) ** 2.5`.
- Scroll progress: `useScroll` from `motion` on the hero element. Pass `scrollYProgress.get()` into `useFrame`.
- Outlines: drei `<Outlines>` (inverted hull). Add boil by re-seeding a noise uniform at 10 Hz.
- Fisheye: drei `<Fisheye>`. Grading: `@react-three/postprocessing` `<LUT>`. Optional `<DepthOfField>` and `<Vignette>`.
- Environment: drei `<Environment files=… environmentIntensity={3}>` plus `<hemisphereLight>`.
- Loading: drei `useGLTF` with a small preview model in `<Suspense>`, then swap in the full model. Gate secondary scenes on a "hero settled" flag.
- Fallback: detect a context-loss or WebGL failure, then set `document.documentElement.dataset.gl = "off"` and render the flat accent hero.
- Keep the 3D scope small for a product UI: one hero accent scene, at most one interactive scene, and image sequences for everything else.

---

### Not determinable / caveats
- Exact smooth-scroll options. The library is constructed with defaults; `lerp 0.1` is inferred.
- Exact easing of the GL preview-to-final curtain and the dissolve curve. Only durations and structure were visible.
- The gyro damping constant.
- Hover visuals that need real pointer interaction (most UI hovers are instant colour swaps, per the CSS).
- Sound design specifics: which interactions trigger sounds, and their volumes.
- The reference has no dark theme. The dark mapping above is a proposal.
