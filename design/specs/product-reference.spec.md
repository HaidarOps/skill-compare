# Product Reference Spec: design language (abstract)

> This spec is derived from studying a reference product/marketing site and records only its **design language**: structure, tokens, behaviour, timing, and layout rules. It holds no brand, copy, artwork, or assets. Use it to build an **original** design for Skill Compare. Values marked *(approx)* were measured from screenshots or alpha-blended by hand. Values marked *(inferred)* come from reading behaviour, not from source code. Everything else was read directly from the shipped CSS/JS.

---

## 1. Overview

**Character.** The site is quiet, editorial, and monochrome, with one signal colour. Pages are mostly pure white (light) or pure black (dark), with large tight-tracked grotesk headlines and generous whitespace. Contrast comes from scale and weight more than from colour. Neutrals lean slightly warm, and the UI chrome is thin: 1px hairlines, small radii, almost no shadow. Illustration is entirely **procedural dot-matrix (halftone) rendering on `<canvas>`**, so even photos and video show up as fields of dots that react to the pointer. Content density is low on the marketing surface. Information-dense "product proof" (cards with values, chips, counters) appears inside contained grey panels.

**Principles the system follows**
1. **Type does the heavy lifting.** Display sizes of 48–96px, weight 600, negative tracking. Body copy stays small (14–18px).
2. **One accent, used sparingly.** A saturated amber/yellow marks selection, links, progress, and the dot field. Everything else is grey-on-white.
3. **Hairline structure.** Sections are separated by 1px rules inside the content width, not by background bands.
4. **Proof over decoration.** Data appears as real-looking cards, numbers, and chips, animated so they feel live (marquees, rolling numbers, auto-advancing tabs).
5. **Motion is physical and interruptible.** Springs and exponential smoothing are used instead of long keyframes. Auto-playing things pause on hover or focus, and every motion has a reduced-motion path.
6. **Same tokens, two themes.** Light and dark share every role token. Only values flip.

---

## 2. Tokens as roles

### 2.1 Colour roles

There are two scopes. The **marketing surface** forces pure white/black page backgrounds. The **app surface** (cards, popovers, panels) uses warm off-whites and charcoals.

| Role | Light | Dark | Notes |
|---|---|---|---|
| `bg` (page, marketing) | `#FFFFFF` | `#000000` | Scoped override on the page wrapper |
| `bg-app` (app shell) | `#F7F6F3` | `#141412` | Warm off-white / warm near-black |
| `surface` (card, popover) | `#FFFFFF` | `#232320` | Cards inside panels use `bg`, not `surface` |
| `surface-muted` (panel, chip fill) | `#DDDCDA` @ 50% ≈ `#EEEDEC` *(approx)* | `#30302D` | Big tab panel, meta chips, hover fills |
| `surface-secondary` (soft pill) | `#37352F` @ 11% | `#F7F6F3` @ 12% | Filled "secondary" pill |
| `border` | `#37352F` @ 18% ≈ `#DBDBDA` *(approx)* | `#FFFFFF` @ 10% | All hairlines and card borders |
| `input` (field border/fill) | `#37352F` @ 16% | `#FFFFFF` @ 14% | Also used for outline-button hover fill at 50% |
| `ring` (focus) | `#2A2620` @ 35% | `#E8E4DF` @ 45% | Applied at 30% opacity, 2px ring |
| `text-primary` (marketing) | `#000000` | `#FFFFFF` | Headlines and emphasis |
| `text-primary` (app) | `#37352F` | `#F7F6F3` | Text inside cards/panels |
| `text-secondary` | text-primary @ 70% | same | Hero sub-copy base colour |
| `text-muted` | `#37352F` @ 65% ≈ `#7D7C78` *(approx)* | `#F7F6F3` @ 65% ≈ `#A1A09E` | Leads, nav links, footer links, chips |
| `primary` (solid button) | `#2A2620` | `#E8E4DF` | Note the inversion in dark mode |
| `on-primary` | `#F7F6F3` | `#141412` | |
| `accent` / `selection` / `link` | `#FFBE00` | `#FFBE00` | Text selection bg, link highlight, selection outlines |
| `accent-dot` (dot field) | `#F8AE00` | `#F8AE00` | Canvas fill colour |
| `accent-2` (step: build) | `#F69E00` | same | Per-step progress colour |
| `accent-3` (step: positive) | `#00C65A` | same | |
| `accent-4` (step: info) | `#3280FF` | same | |
| `positive` text / surface | `#448361` / `#DBEDDB` | `#7CB88A` / `#1E2E22` | Tone pairs: text on tinted surface |
| `warning` text / surface | `#D9730D` / `#FBF3DB` | `#E8A04B` / `#2E2410` | |
| `info` text / surface | `#456894` / `#D0DAEA` | `#7AA3D0` / `#1E2838` | |
| `neutral` text / surface | `#787774` / `#E3E2E0` | `#A8A8A5` / `#30302D` | |
| `negative` (destructive) | `#B42318` | `#F97066` | |
| `count-badge` | `#EF4444` on `#FFFFFF` | same | |

**Theme behaviour.** Theme follows the system by default. A three-way segmented control (system / light / dark) sits in the footer, and a `.dark` class on `<html>` switches it. Canvases listen for the class change and redraw: one idle "marker" dot switches between black and white. Logos and monochrome icons use `dark:invert`. Photographic halftones turn **light dots on black** in dark mode: the luminance mapping inverts, so the dark theme looks much denser and more dramatic.

### 2.2 Typography

- **Sans:** neutral grotesk with variable weight 100–900 (e.g. *Geist* or *Inter*). Used for everything.
- **Mono:** matching monospace (e.g. *Geist Mono*, *JetBrains Mono*) for code, IDs, and log/terminal panels.
- **Numbers:** `tabular-nums` on every price, count, and stat.
- **Wrapping:** `text-pretty` on headings and paragraphs, `text-balance` on centred CTA headlines.

| Role | Size (mobile → desktop) | Line height | Weight | Tracking |
|---|---|---|---|---|
| `display-hero` | 72px → 96px (≥1024) | 1.0 | 600 | −0.05em |
| `display-cta` | 72px *(clamp down on mobile, see §5)* | 1.05 | 600 | −0.025em |
| `display-split` (split-hero headline) | 56px → 64px (≥640) | 1.1 | 600 | −0.025em |
| `statement` (big sentence) | 48px | 1.1 | 500 (spans at 400) | −0.025em |
| `h2` section title | 48px | 1.1 | 600 | −0.025em |
| `stat-value` | 48px | 1.0 | 600 | −0.025em |
| `lead` (section intro) | 24px | 1.5 | 400, muted | 0 |
| `h3` step / panel title | 20px → 24px | 1.375 | 600 | −0.025em |
| `hero-sub` | 18px | 1.5 | 400 (emphasis 500) | 0 |
| `card-title` | 16px → 18px | 1.4 | 500 | −0.025em |
| `card-value` | 16px → 18px | 1.4 | 600, tabular | −0.025em |
| `body` | 16px | 1.5 | 400 | 0 |
| `ui` (buttons, nav, tabs) | 14px | 1.625 | 500 | 0 |
| `small` (chips, footer links) | 14px | 1.43 | 400–500 | 0 |
| `caption` (tooltip pill) | 12px | 1.33 | 500 | 0 |
| `micro` (count badge) | 10px | 1.0 | 600 | 0 |

Hierarchy inside a sentence: the **statement** pattern sets most words in `text-muted` and a few key phrases in `text-primary`. The hero sub-copy does the same at 70% and 100% foreground with weight 500. This is a signature device; reuse it.

### 2.3 Spacing

The base unit is **4px** (`--spacing: 0.25rem`). Steps in use: 2, 4, 6, 8, 10, 12, 14, 16, 24, 32, 40, 48, 64, 80, 128.

- Inline gaps: 6px (icon↔label), 8–12px (chip rows, button groups), 16px (cards in a marquee row).
- Stack gaps: 8px (title↔desc), 24px (block↔block), 32px (lead↔CTA), 64px (section header↔body), 80px (statement↔visual).
- Section rhythm: **128px** above and below each divider rule (`py-32`). The first section after the hero uses 32px/64px top/bottom on mobile and 64px/128px on desktop.
- Page gutter: 16px (<640px), 48px (≥640px).

### 2.4 Radii

Base `--radius` is 10px. Scale: `xs` 2px · `sm` 6px · `md` 8px · `lg` 10px · `xl` 14px · `2xl` 18px · `full`. Icon tiles inside cards use a 10px radius on a 40px square. Demo stages clip with a 16px radius.

| Use | Radius |
|---|---|
| Buttons (default size), nav triggers | `lg` 10px |
| Buttons (large), accordion container, chips | `md` 8px |
| Progress bars, inline link highlight | `sm` 6px / `xs` |
| Cards, tab panel | `xl` 14px |
| Demo stage / modal-like shells | `2xl` 18px |
| Source pills, tooltip pill, avatars | `full` |

### 2.5 Elevation, borders, effects

- **Flat by default.** Cards have a 1px `border` and no shadow. Popovers also have no shadow (`shadow-none`) and rely on the border.
- The one exception is the **primary hero CTA**, which gets `shadow-lg` (`0 10px 15px -3px rgb(0 0 0/.1), 0 4px 6px -4px rgb(0 0 0/.1)`).
- Overlays use a backdrop of `black/80` with a 4px blur.
- Edge fades use **masks, not gradients over content**:
  - marquee rows: `mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent)`
  - hero canvas: vertical mask, opaque to 70%, then fading out
  - scroll areas: 24px fade at the overflowing edge
- Sticky header gets a bottom border only after the page scrolls (see `navBorderOnScroll`).

### 2.6 Grid & breakpoints

- **Container:** `max-width: 1280px` (`max-w-7xl`), centred, with a 16/48px gutter. Narrower inner measures: hero copy 768px (`max-w-3xl`), hero sub 512px (`max-w-lg`), CTA headline 896px (`max-w-4xl`), panel description 672px (`max-w-2xl`).
- **Columns:** layouts are simple two-column splits (`lg:grid-cols-2`, gap 32px → 64px) rather than a 12-column grid. Footer: 2 columns → 4 at ≥640px.
- **Breakpoints** (min-width): `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280 · `2xl` 1536.
  - `md`: desktop nav appears, the vertical tab list appears, and step cards go to 2 columns.
  - `lg`: split sections go to 2 columns, the hero headline steps up to 96px, and nav labels expand.
- Media queries also gate on `(hover:hover)` for hover styles and `(pointer:coarse)` for wrapping, and use `prefers-reduced-motion` throughout.

---

## 3. Component library

Props are given as `name: type = default`. All interactive components show a 2px `ring` at 30% for `focus-visible`. Disabled state is `opacity .5` with `pointer-events:none`.

### 3.1 `Nav` (sticky header)
- **Purpose:** global navigation and auth CTAs.
- **Anatomy:** wordmark (32px tall) · primary menu (dropdown triggers + plain links, one with an external ↗ icon) · right cluster (ghost "sign in" + small primary "sign up") · mobile menu icon button.
- **Props:** `items: NavItem[]`, `cta?: {primary, secondary}`, `sticky: boolean = true`.
- **Layout:** 72px tall (`h-18`), sticky at top, `z-50`, `bg` fill. Menu items are 36px tall, 12px horizontal padding, 4px apart.
- **States:** links are `text-muted` and go to `text-primary` with a `surface-muted` fill on hover or focus. An open dropdown trigger has a 50% `surface-muted` fill and its chevron rotates 180°. Pressed elements move down 1px.
- **Behaviour:** the bottom border fades in once `scrollY > 8` (§4 `navBorderOnScroll`). Dropdowns are popovers with a hairline border and no shadow.
- **Responsive:** below 768px the menu collapses into a 40px icon button that opens a sheet. Below 1024px some labels shorten (two label variants per item).
- **A11y:** `<nav aria-label="Primary">`, menu triggers are `<button>` with `aria-expanded`, and the logo link has an `aria-label`.

### 3.2 `Button`
- **Variants:**
  - `primary`: `primary` fill, `on-primary` text; hover takes the fill to 80% opacity.
  - `outline`: 1px `border`, `surface` fill; hover fill is `input` at 50%. In dark mode the fill is `input` at 30% and hover switches to the secondary fill.
  - `outline-solid`: like outline, but the hover fill is `color-mix(surface, text 5%)`.
  - `ghost`: transparent and `text-muted`; hover adds a `surface-muted` fill and `text-primary`.
  - `icon`: square ghost button, 40px.
- **Sizes:** `default` is 36px tall, 12px padding, radius 10px, gap 6px. `lg` is 40px tall, 16px padding, radius 8px, gap 8px. A trailing icon cuts the padding on that side to 12px (lg) or 8px (default).
- **Props:** `variant`, `size = "default"`, `iconEnd?: Icon` (usually →), `iconStart?`, `asChild/render` (link), `loading?: boolean`.
- **States:** hover changes colour in 150ms. Active moves the button down 1px (`translate-y-px`). Focus shows a ring. Disabled is 50% opacity. `aria-invalid` gives a destructive border and ring. Loading *(inferred)*: swap the label with `labelSwap` and show a spinner.
- **Behaviour:** icons are 16px and non-interactive.

### 3.3 `SectionDivider`
A 1px `border-t` in `border` colour, inside the content container, with 128px of space above and below. This is the only separator between landing sections.

### 3.4 `SectionHeader`
- **Anatomy:** `h2` (48px) · optional `lead` (24px muted) · optional CTA (outline lg button with →) · optional trailing icon stack.
- **Variants:**
  - `split-start`: 2 columns at ≥1024px, `h2` on the left, lead + CTA stacked on the right, top-aligned, gap 32px.
  - `split-center`: `h2` on the left and the CTA right-aligned on the same row.
  - `stacked`: `h2` only, full width (FAQ).
- **Responsive:** single column below 1024px, with the CTA under the lead.
- **A11y:** `h2` gets `scroll-margin-top: 96px` so anchor links clear the sticky header.

### 3.5 `HalftoneMedia` (procedural illustration)
- **Purpose:** turns any image or video into an animated dot-matrix field. This is the site's only illustration style.
- **Anatomy:** a hidden source (`<video>`/`<img>` at 1×1px, opacity 0) plus a full-size `<canvas>` that draws circles on a square grid.
- **Props:** `src`, `size: number = 20` (cell pitch, px), `maxDiameter = 10`, `minDiameter = 0`, `playbackRate = 1`, `loop = true`, `interactive = false`, `playOnHover = false`, `tint?: color`, `sampleColor = false`, `invert = false`.
- **Rendering:** each cell samples source luminance and maps it to a diameter between min and max. With `sampleColor` the dot takes the source pixel colour; otherwise it takes `tint`. Tint changes ease with exponential smoothing (rate 8/s). Typical settings are a 10px pitch with 1–10px dots for step visuals, and 8px pitch/8px max for the footer band.
- **Behaviour:** fades in (`mediaReadyFade`) once the first frame decodes. With `interactive`, the pointer applies a lens that enlarges dots (`dotLens`). With `playOnHover`, video plays only while the parent item is hovered or active.
- **A11y:** `aria-hidden`. A static first frame or poster is the reduced-motion fallback.

### 3.6 `InteractiveDotGrid`
- **Purpose:** a large decorative-but-data-flavoured field of uniform dots (one category per dot), with a floating label.
- **Anatomy:** canvas, plus one `FloatingLabelPill` (tooltip) anchored above the focused dot.
- **Props:** `labels: string[]`, `pitch = 14`, `dotRadius = 5`, `color = accent-dot`, `aspect = "3/2" (mobile) | "1280/400" (≥768)`.
- **Behaviour:**
  - Dots sit on a 14px grid with 5px radius. The canvas bleeds 24px past its box so magnified edge dots aren't clipped.
  - The pointer applies `dotLens`. The top-left dot stays in `text-primary` as an "idle marker".
  - When at least 35% of the grid is in view and no pointer is present, `dotAutoFocus` picks a random dot every 2s and shows a random label.
- **Responsive:** grid recomputes on resize (debounced 100ms) and respects devicePixelRatio.
- **A11y:** `aria-hidden`. The meaning must also be stated in text nearby.

### 3.7 `FloatingLabelPill`
A small (12px, weight 500) pill with `text-primary` as its fill and `bg` as its text colour, 10px × 4px padding, full radius, 1px border. It sits 10px above its anchor, centred, and is clamped inside the container. Width animates to fit the new label. Motion is described under `floatingLabelFollow`.

### 3.8 `StatementWithCounter`
- **Purpose:** one oversized sentence that frames the problem, with a live number in it.
- **Anatomy:** `statement` text with muted runs, `text-primary` emphasis runs, an inline `AnimatedNumber`, and an optional **definition term**: a muted word with a wavy accent underline (offset 0.2em, `cursor: help`) that opens a tooltip.
- **Layout:** full container width, then 80px gap, then a visual (`InteractiveDotGrid`).
- **A11y:** the number has an `aria-label` with its final value. The tooltip trigger is focusable.

### 3.9 `AnimatedNumber` (number roll)
- **Props:** `value: number`, `prefix?`, `suffix?`, `format?: Intl.NumberFormatOptions`, `trend = +1`, `timing = {duration: 900ms}` (stats use 2000ms), `startOnView = true`.
- **Behaviour:** each digit is its own vertical reel that rolls from the old value to the new one. Starts when in view (once, 40% visible).
- **A11y:** a visible `aria-hidden` animated copy, plus an `sr-only` formatted final value.

### 3.10 `StatGroup`
A centred `<dl>` of stats with 64px horizontal and 32px vertical gaps. Each stat stacks `stat-value` (48px, 600) above a 16–18px muted label, and the column is reversed so the `dt` stays first in DOM order. Values use `AnimatedNumber` with 2000ms `cubic-bezier(.2,0,0,1)`.

### 3.11 `VerticalTabs` (auto-advancing showcase)
- **Purpose:** cycles through 3–5 categories, each with a rich panel.
- **Anatomy:** tab list (176px wide, vertical, 32px items, 6px gap) on the left, a tab panel on the right (`surface-muted`, radius 14px, fixed height ≈ 600–620px), and a 1px progress hairline under the active tab.
- **Props:** `tabs: {id,title,panel}[]`, `intervalMs = 8000`, `autoPlay = true`.
- **States:** inactive tabs are `text-muted` and become `text-primary` on hover; the active tab is `text-primary`. Hovering or focusing inside the panel **pauses** both auto-advance and the progress bar.
- **Behaviour:** `tabAutoAdvance` and `tabPanelSwap`.
- **Responsive:** below 768px the list becomes a pager: ‹ · current title with progress hairline · ›. Previous and next are 32px icon buttons, and the title area is `role="status" aria-live="polite"`.
- **A11y:** `role=tablist/tab/tabpanel`, ids linked, roving focus *(inferred)*. Auto-advance stops completely under reduced motion.

### 3.12 `TabPanel` content
Padding is 16/24/32px by breakpoint. The panel holds a title (`h3`, 20→24px), a description (14→16px muted, max 672px), and a "sources" row: a bold 16px label, several `SourcePill`s, a muted "or", and a `SecondaryPill`. The `Marquee` fills the remaining height, vertically centred.

### 3.13 `Marquee`
- **Purpose:** continuous horizontal streams of example cards, so the data feels abundant and live.
- **Props:** `items`, `rows = 2`, `speeds = [42, 34]` (px/s), `directions = ["right","left"]`, `startOffsetRatios = [0, .35]`, `paused = false`.
- **Behaviour:** items are distributed round-robin across rows and each row's list is duplicated (minimum 6) so it loops seamlessly. The rows move in opposite directions at different speeds. Edges fade out with a mask. A `paused` change eases the speed (`marqueeLoop`) instead of stopping dead.
- **A11y:** decorative duplicates are `aria-hidden`. Under reduced motion the rows sit still at their start offset.

### 3.14 `ListingCard` (data row card)
- **Anatomy:** 40px icon tile (radius 10px) · title (truncate) · right-aligned value (tabular, 600) · a row of `MetaChip`s.
- **Size:** 288px wide (mobile) → 416px (≥640px). Padding 16×14 → 20×16. Radius 14px, 1px border, `bg` fill.
- **States** (in interactive demos): non-matching cards dim to 40–50% opacity over 300ms. A selected card gets a 2px `accent` outline overlay that scales from 0.98 to 1.

### 3.15 `Pill / Badge / Chip`
- `SourcePill`: full radius, 1px border, `bg` fill, 14×6px padding, holds a 16px monochrome logo or label.
- `SecondaryPill`: full radius, `surface-secondary` fill, 14px weight 600, tight tracking. Used for an alternative action.
- `MetaChip`: radius 8px, `surface-muted` fill, 10×4px padding, 14px weight 500 `text-muted`. Used for counts and attributes.
- `ToneBadge`: tone text on tone surface (positive / warning / info / neutral). Use it for status.
- `CountBadge`: 10px, weight 600, red.

### 3.16 `IconStack`
Overlapping 24px circular icons, each in a `bg` circle with 3px padding and a 0.5px ring, overlapping by −8px with descending z-index. Sits after a CTA to show supported sources.

### 3.17 `StepCards` (how-it-works)
- **Anatomy:** an ordered list of 2 steps (2 columns at ≥768px, 48px gap mobile, 32px desktop). Each step has a 4px progress track (`border` at 50%, radius 6px) with a coloured fill, an `h3` with a number prefix, a 16px muted description, and a square `HalftoneMedia` pinned to the bottom (`mt-auto`).
- **Props:** `steps: {key,title,body,media,accent}[]`, `durationMs = 5000`.
- **Behaviour:** `stepProgress` auto-advances through the steps. Hovering a step with a mouse (or tapping it on touch) selects it and plays its media (`playOnHover`). The progress track is a focusable button labelled "Step n: <title>".
- **Responsive:** the progress track is hidden on mobile, where the steps simply stack.

### 3.18 `CTABand`
Centred, with 128px of space around it (64px on mobile). Contains a `display-cta` headline (balanced, max 896px) and below it, 40px down, a centred pair of buttons: primary lg and outline-solid lg, 12px apart. No background band; it relies on whitespace.

### 3.19 `Accordion` (FAQ)
- **Anatomy:** one container with a 1px border and radius 8px. Items are separated by `border-b` (except the last). Each trigger is a full-width row: question at 18–20px weight 500 *(approx)* with a chevron on the right. The panel holds prose (16px) with 24px of bottom padding.
- **States:** hover underlines the question. An open item gets a `surface-muted` 50% background and a chevron-up icon (icon swap, not rotation).
- **Behaviour:** `accordionExpand`. Several items can be open at once *(inferred)*.
- **A11y:** the trigger sits inside an `h3` with `aria-expanded`, and the panel is `role=region` linked by id.

### 3.20 `InlineLink` (prose)
No underline. Instead a `link` highlight at 15% opacity (rising to 30% on hover over 150ms), 4px horizontal padding, radius 6px, `box-decoration-break: clone`, weight 500, and a trailing ↗ icon tinted with the accent.

### 3.21 `Footer`
- **Anatomy:** a `border-t` row with 48px (mobile) or 64px of top padding. A link grid of 2 columns, or 4 at ≥640px (24px column gap, 40px row gap). Each column has a 14px weight-500 heading, then a list of 14px muted links (10px gap; external links get ↗). A social column holds 20px icons. A bottom row (3 columns at ≥1024px) has an attribution link on the left, a centred back-to-top mark button, and a theme `SegmentedControl` on the right. A full-bleed `HalftoneMedia` band (aspect ≈ 3.13:1) closes the page.
- **Hover:** links go from `text-muted` to `text-primary`.

### 3.22 `SegmentedControl` (theme switch)
A 1px border with 1px internal padding and radius 8px. Holds 3 icon buttons (16px icons). The selected segment gets a `surface-muted` fill and `text-primary`; the others are `text-primary` at 60%. It uses `role=tablist`.

### 3.23 `Tooltip`
`surface` fill, a 1px border, radius 8–10px, 12–14px text. It opens on hover or focus with `fadeScaleIn` and closes faster.

### 3.24 `DemoStage` (product demo shell)
- **Purpose:** a scripted, looping mini-product UI that proves a workflow (search → select → result).
- **Anatomy:** a 896px (`default`) or 1152px (`wide`) shell. Inside it, a card with radius 18px, 1px border, `surface` fill, and 14px relaxed text. A full-cover `accent` overlay flashes away as the stage opens. Optionally, a dark log/terminal pane on the right (`neutral-950` fill, `white/10` borders, monospace).
- **Props:** `label: string` (an `aria-label` that describes the scripted scene), `size`, `scenes: Scene[]`, `holdOnHover = true`.
- **Behaviour:** `demoStageReveal` runs on first view. Scenes advance on a timer and loop. Pointer-entering an action "holds" that scene. Elements inside use `staggerIn`, `successPop`, `labelSwap`, and `pressScale`.
- **A11y:** the stage container carries a sentence-long `aria-label` describing what the demo shows. Under reduced motion it renders the open, final state.

---

## 4. Motion library

Global defaults: colour, background, and opacity transitions run **150ms** on `cubic-bezier(.4,0,.2,1)`. The named easings are:

- `ease-out-strong` = `cubic-bezier(.23,1,.32,1)`
- `ease-in-out-strong` = `cubic-bezier(.77,0,.175,1)`
- `ease-drawer` = `cubic-bezier(.32,.72,0,1)`
- `ease-decel` = `cubic-bezier(.2,0,0,1)`

There are two shared springs:

- **`springSnappy`**: `{type:"spring", stiffness:676, damping:45}`. For small UI swaps.
- **`springSoft`**: `{type:"spring", stiffness:324, damping:31}`. For entrances and reveals.

The stagger unit is **0.05s**. "In view" means `useInView(ref, {once:true, amount:0.4})` unless stated otherwise.

| Name | Trigger | Properties: from → to | Duration / easing | Stagger | Reduced-motion fallback |
|---|---|---|---|---|---|
| `heroCopyFadeIn` | page load | opacity 0 → 1 (fill-mode both) | 2s, `ease`, **2s delay** (copy appears after the visual settles) | none | shown immediately |
| `mediaReadyFade` | first media frame decoded | opacity 0 → 1 | 500ms ease-out | none | no transition |
| `dotLens` | pointer moves over a dot canvas | per dot within an 84px radius: scale up to 3.2× at the centre, ring dots `1 + .35·(1−d)²`, radial push `11·(1−d²)` px (d = dist/84) | exponential smoothing per frame: rate **30/s when growing**, **6/s when shrinking**; snaps when within 0.02 | spatial (falls off with distance) | disabled; static grid |
| `dotAutoFocus` | grid ≥35% in view, no pointer | applies `dotLens` at a random dot plus a random label | every **2000ms**; pauses on pointer and resumes on leave | none | off |
| `floatingLabelFollow` | focus dot changes | left/top track the dot; width fits the label; enters opacity 0→1, scale .92→1; exits to opacity 0, scale .92 | position: spring **stiffness 420, damping 38, mass 0.6**; width 60ms easeInOut; opacity/scale 300ms. The label text re-enters y −8→0, opacity .2→1 over 60ms. Hides 500ms after focus clears | none | instant (`duration:0`) |
| `numberRoll` | value change or in-view | per-digit vertical spin plus opacity | default 900ms (a spring-like `linear()` curve); stats use **2000ms `cubic-bezier(.2,0,0,1)`**; digit opacity 450ms ease-out | digits move together | jumps to the final value |
| `navBorderOnScroll` | `scrollY > 8` | bottom border transparent → `border` | 200ms default ease | none | same (colour only) |
| `navChevron` | dropdown open | chevron rotate 0 → 180° | 200ms `ease-out-strong` | none | same |
| `pressNudge` | `:active` on buttons and nav | translateY 0 → 1px | 150ms | none | disabled |
| `tabAutoAdvance` | timer while the tab section is mounted | active index → next; progress hairline scaleX 0 → 1 (origin left) | **8000ms linear**; paused via `animation-play-state` on panel hover or focus | none | auto-advance off; hairline hidden |
| `tabPanelSwap` | tab change | entering panel: y 100% → 0, opacity 0 → 1; exiting panel: y 0 → −100%, opacity → 0 (`popLayout`, so they overlap) | ~300ms *(motion default)*, ease `circInOut` | none | opacity crossfade only |
| `marqueeLoop` | mount (rAF) | translateX wraps modulo half the track width | constant 42px/s and 34px/s in opposite directions; velocity eases toward its target with time constant **0.55s**, so pause and resume glide | rows start offset by 0 and .35 of the width | static |
| `stepProgress` | step active | fill scaleX 0 → 1 in the step's accent colour | **5000ms linear**, then advances to the next step | none | the active step shows a full static bar |
| `accordionExpand` | toggle | `grid-template-rows` 0fr → 1fr (content height) | 200ms `ease-out-strong` | none | instant |
| `fadeScaleIn` (popover, tooltip, menu) | open/close | opacity 0 → 1 (+ optional scale .95 → 1 and a small translate) | 150–200ms, `ease-drawer` for sheets and popovers | none | opacity only |
| `sheetOverlay` | sheet open | backdrop opacity 0 → 1 | 150ms `ease-out-strong` | none | same |
| `demoStageReveal` | stage ≥40% in view (once) | clip-path `inset(48% 48% 48% 48% round 16px)` → `inset(0 round 16px)`; accent overlay opacity 1 → 0 | clip: `springSoft`; overlay 300ms with 80ms delay | none | rendered open, no overlay |
| `staggerIn` | parent becomes active | each item opacity 0 → 1, y 11–16px → 0, scale .97 → 1 | `springSoft` | **0.05s × index** (0.1s for sparse lists) | shown instantly |
| `slideInSide` | panel becomes active | opacity 0 → 1, x 16px → 0 | `springSoft` | none | instant |
| `revealUp` | text line shown | opacity 0 → 1, y 6px → 0 | `springSoft` | per line as the script advances | instant |
| `labelSwap` | button or label text changes | old: y 0 → −10, opacity → 0; new: y 10 → 0, opacity 0 → 1 (`popLayout`) | `springSnappy` | none | instant swap |
| `successPop` | async step completes | spinner fades out; check icon opacity 0 → 1, scale .6 → 1 | `springSnappy` | none | instant |
| `pressScale` | simulated or real press | scale 1 → .97 → 1 | `springSnappy` | none | none |
| `selectionOutline` | item selected | 2px accent outline opacity 0 → 1, scale .98 → 1; siblings dim to 40–50% | `springSoft`; dimming 300ms | none | outline shown, no scale |
| `progressUnderline` | step reached | 4px accent bar scaleX 0 → 1 | 550ms `ease-out-strong` | none | full bar |
| `tintEase` | halftone tint changes | dot colour RGB lerp | exponential rate 8/s | none | instant |
| `skeletonPulse` | loading | opacity 1 → .5 → 1 | 2s `cubic-bezier(.4,0,.6,1)`, infinite | none | static |
| `progressIndeterminate` | unknown-duration task | bar translateX −120% → 320% | ~1–1.5s *(approx)* linear, infinite | none | static partial bar |
| `fieldFlash` | value auto-filled or changed | background `orange/15%` plus a 1px `orange/50%` ring, pulsing at 50% | ~0.4s ease-out | none | single flash |

**Rive / illustrative animation.** The homepage loads **no Rive runtime**. All illustration is procedural: short looping clips or stills are sampled into the `HalftoneMedia` dot renderer. The clips are simple 3D-ish objects such as stacked blocks, a spinning currency glyph, and terrain-like dunes. Playback is 1.5–2× and only on hover for step visuals. The hero plays a full-bleed looping halftone scene behind the headline. A blurred duplicate of the headline (same glyphs, transparent text, page-colour fill, 40px blur) sits between the canvas and the real text, so dots "clear away" around the words. For Skill Compare, depict **your own** subjects (for example two documents converging, or a scale balancing) in the same dot-matrix treatment. Don't reuse their scenes.

---

## 5. Page & section patterns

**Page skeleton.** Sticky nav → hero (100svh) → statement + data visual → divider → split feature → divider → tabbed showcase → divider → estimator/teaser with visual → divider → how-it-works steps → CTA band → FAQ → footer with a halftone band. Every section lives in `container(max 1280) + gutter(16/48)`.

1. **Full-viewport hero (centred).** `section: relative; height: 100svh; overflow: hidden`.
   - Layer 0 is the halftone canvas filling the section, masked to fade from 70% height.
   - Layer 1 is the copy column: centred, top margin 128px on mobile and 56px on desktop, max 768px, 24px gaps. It holds the `display-hero` headline, then the `hero-sub` (max 512px, mixed emphasis), then a CTA group.
   - The CTA group is **stacked vertically and centred** with a 12px gap: the primary button with a shadow, then outline-solid below it.
   - Copy fades in after the visual (`heroCopyFadeIn`).
2. **Statement + visual.** The `statement` sentence sits full width, 80px above a full-width `InteractiveDotGrid` (aspect 1280:400, or 3:2 on mobile). Top/bottom padding is 64/128 on desktop and 32/64 on mobile.
3. **Split feature (text | visual).** `grid lg:grid-cols-2 gap-10 lg:gap-16 items-center`. Text side: `display-split` headline plus a button pair (primary + outline). Visual side: a square `HalftoneMedia`. **On mobile the visual comes first** (`order-1` and `order-2`, reversed on desktop).
4. **Section header + showcase.** `SectionHeader split-start`, then 64px, then a row with the `VerticalTabs` list (176px) and the panel (`flex-1`, fixed height). Data-heavy proof lives *inside* the grey panel as marquee rows of `ListingCard`s.
5. **Teaser + wide visual.** `SectionHeader split-start` (with `IconStack` after the CTA), then 64px, then a full-width `HalftoneMedia` at aspect ≈ 720:290 showing a big halftone glyph and number pair.
6. **Steps.** `SectionHeader split-center` (CTA right-aligned), then 64px, then `StepCards` in 2 columns with square visuals pinned to the bottom so the columns stay even.
7. **CTA band.** See §3.18. Note there's an extra 128px top margin before it.
8. **FAQ.** `h2` (stacked), then 64px, then the `Accordion` at full container width.
9. **Footer.** See §3.21.

**Rhythm rules.** Use only one divider style. The gap between sections is always 128 + 1px + 128 on desktop. Within a section the header-to-content gap is 64px. Never put two filled backgrounds next to each other; the grey panel is the only filled block in a viewport.

**How data-heavy content is presented.**
- Numbers are large, tabular, and right-aligned in rows.
- Attributes are small muted chips, never table columns.
- Volume is implied with motion (marquee) rather than pagination.
- A big number appears inside running prose (`StatementWithCounter`) for narrative emphasis.
- Real tables or logs go in a dark monospace pane inside a `DemoStage`.
- Category coverage is shown as a uniform dot field with hover labels.

**Mapping hints for Skill Compare** (non-binding):
- **Verdict:** use the hero or `CTABand` scale (`display-cta`) with a `ToneBadge` and an `AnimatedNumber` score.
- **Insights:** use the `VerticalTabs` panel, one tab per insight category.
- **Test evidence:** use `ListingCard` rows (test name · pass/fail value · meta chips) or a `DemoStage` log pane.
- **Side-by-side:** use the split-feature grid with 2 columns, `lg` and up.
- Run `demoStageReveal` and `staggerIn` when results arrive.

**Mobile.** Everything collapses to one column. Vertical tabs become a pager. Steps lose their progress bars. Display sizes should clamp: use `clamp(40px, 11vw, 72px)` for `display-cta` and `display-hero` below 640px *(recommendation; the reference ships 72px, which nearly fills a 390px viewport)*. The nav becomes logo plus menu icon.

---

## 6. Implementation hints (Tailwind v4 + `motion`)

**Tokens.** Declare the roles under `@theme` and flip them with a `.dark` class:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));
@theme {
  --font-sans: "Geist", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, monospace;
  --radius: 0.625rem;
  --color-bg: var(--bg); --color-fg: var(--fg); --color-muted: var(--muted);
  --color-muted-fg: var(--muted-fg); --color-border: var(--border);
  --color-primary: var(--primary); --color-on-primary: var(--on-primary);
  --color-accent: #ffbe00;
  --ease-out-strong: cubic-bezier(.23,1,.32,1);
  --ease-drawer: cubic-bezier(.32,.72,0,1);
  --text-display: 6rem; --text-display--line-height: 1; --text-display--letter-spacing: -0.05em;
}
:root { --bg:#fff; --fg:#000; --muted:#dddcda80; --muted-fg:#37352fa6; --border:#37352f2e; --primary:#2a2620; --on-primary:#f7f6f3; }
.dark { --bg:#000; --fg:#fff; --muted:#30302d; --muted-fg:#f7f6f3a6; --border:#ffffff1a; --primary:#e8e4df; --on-primary:#141412; }
::selection { background: var(--color-accent); color: #141412; }
```

**Utilities.**
- Container: `mx-auto w-full max-w-7xl px-4 sm:px-12`.
- Divider: `py-32 > border-t border-border`.
- Section header: `grid gap-8 lg:grid-cols-2 lg:gap-16`.
- Masks: Tailwind v4's `mask-y-from-70%`, or an arbitrary `[mask-image:linear-gradient(...)]`.
- Accordion: animate with `grid-rows-[0fr] data-open:grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-(--ease-out-strong)`.

**Motion.** Centralise the presets:

```ts
export const springSnappy = { type: "spring", stiffness: 676, damping: 45 } as const;
export const springSoft   = { type: "spring", stiffness: 324, damping: 31 } as const;
export const STAGGER = 0.05;
// reveal on view
const ref = useRef(null); const inView = useInView(ref, { once: true, amount: 0.4 });
<motion.li initial={{ opacity: 0, y: 16, scale: .97 }}
  animate={inView ? { opacity: 1, y: 0, scale: 1 } : undefined}
  transition={{ ...springSoft, delay: i * STAGGER }} />
// tab panel swap
<AnimatePresence mode="popLayout" initial={false}>
  <motion.div key={tab} initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }}
    exit={{ y: "-100%", opacity: 0 }} transition={{ ease: "circInOut" }} />
</AnimatePresence>
```

- Wrap the app in `<MotionConfig reducedMotion="user">` and branch on `useReducedMotion()` for the auto-play features: the marquee, the tab timer, and the dot autofocus.
- Use CSS keyframes, not JS, for progress hairlines: `@keyframes progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }` with `origin-left` and `animation-play-state` for pause. Advance the index on `onAnimationEnd`.
- Marquee: drive `translate3d` from `requestAnimationFrame` with velocity smoothing `v += (target − v)·(1 − e^(−dt/0.55))` and modulo wrap at half the track width. Don't use the CSS `animation` shorthand, because it can't ease its own pause.
- Dot canvases: a single `<canvas>` sized to `devicePixelRatio`, one `fill()` per frame, per-dot targets with exponential smoothing (`k = 1 − e^(−rate·dt)`), and rAF only while something is still settling. Gate auto-play with an `IntersectionObserver` at 35% visibility and redraw when the theme class changes.
- Number roll: `@number-flow/react` (an open library) with `transformTiming={{ duration: 2000, easing: "cubic-bezier(.2,0,0,1)" }}`, value set to 0 until in view, plus an `sr-only` final value.
- Nav border: `useSyncExternalStore` on a passive `scroll` listener, returning `scrollY <= 8`. Toggle `border-transparent` and `border-border` with `transition-[border-color] duration-200`.

---

### Could not determine
- Exact duration and curve for the indeterminate progress bar, and the hover/scale specifics of popovers and tooltips (not exercised).
- Whether the accordion allows multiple open items.
- The exact source of the statement's number-roll trigger (in view vs. timed).
- No Rive files were found on the homepage; any Rive use is presumably on other routes.
