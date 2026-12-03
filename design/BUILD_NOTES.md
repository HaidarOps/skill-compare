# Build notes: Skill Compare redesign

The redesign uses `product-reference.spec.md` as the base and takes accents from `studio-reference.spec.md`. All logic in `lib/` and `app/api/` is unchanged. Pages keep their behaviour: streaming, Stop, history, rerun/edit, prefill from a run, cache and mock badges, and the Suspense wrappers.

## Palette and why

The palette is our own. No spec accent hex values are reused.

| Role | Light | Dark | Notes |
|---|---|---|---|
| Neutrals (`bg`, `surface`, `surface-muted`, `fg`, `muted-fg`) | `#FAFAF7` / `#FFF` / `#F0F0EA` / `#16171A` / `#5F6159` | `#0E0F0D` / `#171815` / `#21221E` / `#F1F2EC` / `#A2A49B` | Warm-grey "paper", following the product spec's monochrome-plus-one-signal principle |
| Accent: **verdict lime** | fill `#C8F04A`, lines/text `#4A7212` | `#C8F04A` | A highlighter that marks the winner. It is used for the winner highlight, progress, done states, the selection outline, the primary CTA and `::selection` |
| Skill A: **indigo** | text `#3B4CC0`, soft `#E8EBFB`, line `#6574DC` | `#9DA8F7` / `#23284A` / `#7D8AF0` | |
| Skill B: **persimmon** | text `#B4471A`, soft `#FBEADF`, line `#E0783F` | `#F29B6E` / `#3A2418` / `#E6814D` | Blue against orange stays distinct for the common colour-vision deficiencies |
| Tones (good / bad / warn) | `#2A6E43` / `#B4233A` / `#9A5B00` on soft surfaces | lifted for dark | Always paired with an icon or label, never colour alone |

**Contrast.** Every text pair was checked numerically and passes WCAG AA (≥4.5:1) in both themes. Examples: muted text on the page is 6.0 (light) and 7.6 (dark), A text 6.7 / 8.6, B text 5.2 / 8.9, and tone text on its tone surface is between 4.6 and 7.6. Lime is never used as text on a light background. Lines and text use `accent-strong` (6.8:1) instead.

**Themes.** Theme follows `prefers-color-scheme`. Role tokens are flipped on `:root` and exposed through `@theme inline` in `app/globals.css`. The 3D scene reads the same CSS variables and redraws when the scheme changes.

## Components (`app/ui/`) → spec mapping

| File | Spec component |
|---|---|
| `button.tsx` (`Button`, `ButtonLink`, `LabelSwap`, `Spinner`) | product §3.2 Button: primary/accent/outline/ghost/danger variants, sizes, `pressNudge`, loading via `labelSwap` |
| `badge.tsx` (`SideBadge`, `SideDot`, `ToneBadge`, `MetaChip`, `MonoLabel`, `IndexChip`) | product §3.15 Pill/Badge/Chip; studio bracketed mono labels (`[ 15 TESTS ]`) |
| `section-header.tsx` (`SectionHeader`, `Divider`) | product §3.4 (split-start / split-center / stacked) plus §3.3. Mono index ("01 / Why") and bracket count come from the studio `SectionTitle` badge |
| `reveal.tsx` (`Stagger`, `StaggerItem`, `RevealUp`) | `staggerIn` / `revealUp` |
| `animated-number.tsx` | §3.9 AnimatedNumber (`@number-flow/react`, starts in view, sr-only final value) |
| `accordion.tsx` | §3.19 Accordion (`accordionExpand` grid-rows, icon swap, `role=region`) |
| `segmented-control.tsx` | §3.22 SegmentedControl, reused as the evidence filter |
| `stage-reveal.tsx` | §3.24 `demoStageReveal`, used as the verdict reveal |
| `stepper.tsx` (`Stepper`, `StatusIcon`, `ProgressBar`) | live progress stepper: `successPop`, `progressUnderline`, `progressIndeterminate`, `labelSwap` |
| `win-bar.tsx` | head-to-head bar (A wins / ties / B wins), grows on view |
| `scramble.tsx` | studio §4 #8 `textScramble` |
| `nav.tsx` | §3.1 Nav: sticky, `navBorderOnScroll` through `useSyncExternalStore`, anchored during page transitions |
| `page-transition.tsx` | page transition (see Motion) |
| `scene-stage.tsx` + `three/skill-scene.tsx` | studio `SceneHost`, Pattern E (progressive boot), `CursorFollowerLabel` |
| `motion.ts`, `icons.tsx`, `providers.tsx` | shared springs and easings, inline icons, `MotionConfig reducedMotion="user"` |

The developer view (`app/components/stage-cards.tsx`, `stages.tsx`, `ui.tsx`) keeps the same exports and stays dense. It now uses the tokens, the `Accordion` and `StatusIcon`, mono table headers and a lime "cached" badge.

## Where things are used

- **Home (`/`)**
  - Split hero (product §5.3, visual first on mobile). The headline uses the statement emphasis pattern (muted text with key phrases in `fg`). The accent CTA has the spec's hero shadow.
  - 3D stage in a contained panel with mono corner labels.
  - `StatGroup` with number rolls: comparisons, clear verdicts, amount spent.
  - History list of ListingCard-style rows with `staggerIn`, tone verdict pill, mini WinBar and cost chip.
- **`/new`, setup**
  - Three numbered steps separated by hairlines.
  - Skill cards in A/B identity colours with a drag-over overlay.
  - "Suggest" button with `labelSwap`. A suggested job flashes the field (`fieldFlash`).
  - Preset radio cards with `selectionOutline`, and an Accordion for advanced settings.
  - A sticky "Ready to run" summary holds the Run button.
- **`/new`, progress**
  - Header with a live elapsed/calls/cost/cache chip row and an overall progress bar.
  - Stepper, plus a live score callout that uses `labelSwap`.
  - Stop (danger) and live details.
  - The 3D accent in "progress" mode, with a scrambled current-step label.
- **`/runs/[id]`**
  - Verdict card revealed with `demoStageReveal`. The winner's name gets a lime highlighter that wipes in.
  - Score panel: the gap rolls with `numberRoll` (2000ms, `cubic-bezier(.2,0,0,1)`), followed by the 95% CI, a WinBar and rolling win counts.
  - Actions, then an editor that slides in.
  - "Why" insight cards (`staggerIn`, with test-ID chips that open the matching evidence row), then per-skill fixes.
  - Evidence Accordion with a SegmentedControl filter, per-run score bars and side-by-side answer panes.
  - Developer view toggle.

## Motion → spec names

| Motion | Spec name | Values |
|---|---|---|
| List and card entrances | `staggerIn` | springSoft (324/31), 0.05s × index, y 16 → 0, scale .97 → 1, once in view |
| Header and hero copy | `revealUp` | springSoft, y 6 → 0, small staggered delays |
| Verdict card | `demoStageReveal` | clip-path inset 46% → 0 round 18px on springSoft, accent cover fades over 300ms after an 80ms delay |
| Score gap, stats, win counts | `numberRoll` | NumberFlow 2000ms (1400ms for counts), digit opacity 450ms |
| Winner highlight | `progressUnderline` (applied to a highlight) | background-size 0 → 100%, 550ms ease-out-strong |
| Step done / error | `successPop` | springSnappy (676/45), scale .6 → 1 |
| Running step | `progressIndeterminate` | 1.3s linear |
| Overall progress | `progressUnderline` | scaleX, 550ms ease-out-strong |
| Changing labels (Suggest, Save, step details, live score) | `labelSwap` | springSnappy, y ±10 |
| Preset selection | `selectionOutline` | springSoft, scale .98 → 1 |
| Filter pill | SegmentedControl plus a shared layout pill | springSnappy |
| Accordion | `accordionExpand` | grid-rows 0fr → 1fr, 200ms ease-out-strong |
| Nav border | `navBorderOnScroll` | 200ms |
| Buttons | `pressNudge` and 150ms colour | |
| Suggested job | `fieldFlash` | single 0.9s flash in the accent |
| Skeletons | `skeletonPulse` | 2s |
| Current-step label on the progress stage | studio `textScramble` | 0.8s wave every 2.4s |
| Hero hover label | studio `cursorFollow` | lerp `1 − e^(−0.03·dt)`, tilt ±7°, flips near the edge, fine pointers only |
| Page transition | studio `curtainCover/Reveal` (simplified) + product `slideInSide` | See below |

**Page transition.** This uses React `<ViewTransition>` per page, following the Next 16 view-transitions guide. Links carry `transitionTypes` (`nav-forward` / `nav-back`), and so does `router.push` after a run and on rerun. The old page leaves in 150ms with the power2.in curve. The new page is uncovered top to bottom in 4 stepped bands (studio "stepped, not smooth, for UI reveals") with a 24px directional slide on ease-out-strong. The header is anchored throughout.

## 3D

- **Scene.** `app/ui/three/skill-scene.tsx` uses only procedural geometry: `RoundedBoxGeometry` pages with `EdgesGeometry` ink lines and quad "text lines", a torus "verdict" ring with a faceted icosahedron core, and a `Points` dot-grid floor. There are no downloaded models, textures or HDRIs. Lighting is a hemisphere light plus two directional lights. Materials are `MeshStandardMaterial` with roughness 0.45 and metalness 0, following Pattern G's values. Rendering is `flat` so the colours match the CSS tokens. There is no postprocessing.
- **Studio patterns.**
  - `heroPointerOrbit`: the pointer is shaped by `sign(x)|x|^2.5`, with yaw ±9° and pitch ±4°, damped at k = 5.
  - `heroScrollDolly`: the camera pushes in up to 30% as the hero scrolls away, k = 6.
  - `springHover3D` (lite): the hovered stack lifts 0.16 and turns toward the camera, and the other stack desaturates to 20% (swing rate 13.5, return 22). The cursor label shows "Skill A" or "Skill B".
  - Edges stand in for Pattern C's ink outline.
  - Progress mode: the stacks drift together as steps complete, and the ring spins while running and settles when done.
- **Host (`scene-stage.tsx`).**
  - Loaded with `next/dynamic(..., { ssr: false })` from a client component.
  - `dpr={[1, 2]}`.
  - `frameloop` switches to `"never"` when the host is offscreen (IntersectionObserver) or the tab is hidden.
  - A static SVG drawing of the same composition is server-rendered first and stays as the fallback (Pattern E). It is used when WebGL is unavailable, on `webglcontextlost`, or when reduced motion is on.
  - The live canvas fades in over 500ms (`mediaReadyFade`).
  - `data-gl="off" | "boot" | "live"` is set on the host.

## Reduced motion

- `MotionConfig reducedMotion="user"` turns off transforms in every motion component.
- Components whose motion isn't a transform branch on `useReducedMotion()`: the clip-path reveal renders open, staggers render instantly, scramble is off, the highlight is static, and the cursor label is off.
- CSS keyframes are neutralised in a global `prefers-reduced-motion` block. The indeterminate bar becomes a static partial bar.
- View transitions run with zero duration.
- The 3D scene is replaced by the static drawing.
- NumberFlow respects the preference and jumps to the final value.

## Deviations from the specs

- **Hero copy timing.** `heroCopyFadeIn` (a 2s fade after a 2s delay) was replaced by a fast `revealUp` stagger. This is a working tool, and a 4-second wait to read the headline hurts readability.
- **Hero layout.** The hero is a split layout with a contained 3D panel, not the product's full-viewport centred hero or the studio's sticky full-bleed diorama. That keeps it original and keeps the history list above the fold on desktop.
- **Theme.** There is no theme SegmentedControl or `.dark` class. The theme follows the OS, as the brief asked.
- **Square corners and fluid root.** The studio's square corners and fluid `em` root were not adopted. Product radii and fixed rem type read better for dense data.
- **Halftone visuals.** The product spec's dot-matrix canvases (`HalftoneMedia`, `InteractiveDotGrid`) and `Marquee` were not built. The dot-grid floor in the 3D scene nods to the halftone idea, and a marquee would not earn its place in a tool.
- **Insights layout.** Insights are a card grid, not the suggested VerticalTabs, because 5–8 short findings read faster side by side.
- **Evidence filter.** The evidence filter (All / A won / B won / Ties / Not judged) is a small presentational addition. Clicking an insight's test chip resets it to "All" so the row is always visible.

## Known gaps and caveats

- **Headless screenshots.** With Chrome's `--virtual-time-budget`, motion's in-view animations don't advance, so lists below the fold look blank in those shots. Verification screenshots were taken through a small CDP script that waits in real time and scrolls the page first. Real browsers are unaffected.
- **Dev console warning.** R3F logs a `THREE.Clock` deprecation warning in the console with three r187. It is harmless.
- **NumberFlow measurement.** At 390px, NumberFlow's shadow-DOM mask can add a phantom few pixels to `scrollWidth` while digits roll. `overflow-x: clip` on `body` prevents any horizontal scroll.
- **Untested interactions.** Drag-and-drop upload and the "Suggest" call were restyled but not exercised end to end. Uploading writes to the shared `skills/` folder, which was not touched during testing.
