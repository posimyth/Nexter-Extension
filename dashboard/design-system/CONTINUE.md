# Nexter Design System — continuation notes

Goal: make the Nexter design system **pixel-identical to boardui.com**, changing
only colour (BoardUI blue → Nexter `#1717cc`). Everything else — geometry,
elevation, typography, motion, box model — matches theirs exactly.

Branch: `UIUX` in `Nexter-Extension`. Commits so far: `f16ea6f` → `5d3b1a6`.

Live at `/wp-content/plugins/nexter-extension/dashboard/design-system/index.html`
(local WP server: `/Users/kishan/nexter-local/start.sh`, port 8765).

---

## Decisions already made (do not re-litigate)

| Question | Decision |
|---|---|
| Button box model | Restructure markup — icon is a **sibling** of `<span class="nx-btn__label">`, not inside it |
| Placeholder contrast | **Match BoardUI exactly** (`#a1a1a1`, 2.52:1). Accessibility deliberately not prioritised here |
| Scope | Fix the **existing 33 components** first; add new ones later per requirement |
| Dark mode | **Keep it** — BoardUI has one (toggle in their header) |

---

## Done and verified

Foundation, button, icon button, input / select / textarea, light + dark themes.

### Button — verified identical
padding `8px` · height `36px` · gap `2px` · radius `10px` · border `0px`
label span padding `0 4px` · text inset `12px` · icon inset `8px`

Filled variants are a **180deg two-stop gradient**. Hover is a *second* gradient
cross-faded on a `::before` (`opacity 0→1`), **not** a background swap — that is
the only reason it can animate. Active swaps the base gradient and hides the
overlay; disabled swaps it and removes the overlay entirely.

```
default  500 → 600      hover     400 → 500
active   600 → 700      disabled  n200 → n300   (dark: n700 → n800)
```

Press motion, copied verbatim:
```css
transition: background-color .15s ease, border-color .15s ease,
            box-shadow .15s ease, color .15s ease,
            transform .42s cubic-bezier(.4,0,.2,1);
/* :active */ transition-duration: .15s,.15s,.15s,.15s,.22s; transform: scale(.98);
/* reduced motion */ transition: none; transform: none;
```

Focus is `ring-2` **plus** `ring-offset-2` — a 2px surface-coloured gap, then the
2px brand ring. Not a single flat ring.

### Input — verified identical
A **filled field with no border**: `background: neutral-200`, `border: 0`,
radius `10px`, padding `8px`. Focus is a **2px inset ring**
(`inset 0 0 0 2px brand-500`), not an outer glow. Hover darkens the fill to
neutral-300; disabled drops to neutral-100.

---

## Still to do — 18 components

checkbox · radio · switch · slider · segmented · badge · chip · avatar · card ·
table · tabs · breadcrumb · pagination · tooltip · menu · modal · toast · alert ·
progress · skeleton

These inherit the correct tokens, so they are *consistent* — but none has been
measured against BoardUI. Button and input each turned up a structural surprise,
so expect more.

**Known lead:** BoardUI defines `--shadow-checkbox-selected` as
`inset 0 2px 0 0 #ffffff40, inset 0 0 0 1px <accent-500>` — an inner highlight
the current checkbox does not have.

---

## Extracted BoardUI reference values

Everything below was read off their shipped CSS / computed styles. Trust these
rather than re-deriving.

### Elevation
```
2xs      0 1px #0000000d
xs       0 1px 2px 0 #0000000d
sm       0 1px 2px 0 #0000000f, 0 1px 3px 0 #0000001a
md       0 2px 4px -1px #0000000f, 0 4px 6px -1px #0000001a
lg       0 4px 6px -2px #0000000d, 0 10px 15px -3px #0000001a
xl       0 10px 10px -5px #0000000a, 0 20px 25px -5px #0000001a
card     0 1px 1px 0 #0000000d
dropdown 0 1px 1px 0 #0000000a, 0 4px 4px 0 #00000005
```
Dark (different alphas, not a recolour):
```
2xs 0 1px #00000029 · xs 0 1px 2px 0 #0000002e
sm  0 1px 2px 0 #0000001f, 0 1px 3px 0 #00000029
md  0 2px 4px -1px #0000001f, 0 4px 6px -1px #0000002e
lg  0 4px 6px -2px #0000001a, 0 10px 15px -3px #0000002e
xl  0 10px 10px -5px #00000014, 0 20px 25px -5px #0003
card 0 1px 1px 0 #00000024 · dropdown 0 1px 1px 0 #00000024, 0 4px 4px 0 #0000001a
```

### Radius
`xs 2 · sm 4 · md 6 · lg 8 · 2lg 10 · xl 12 · 2xl 16 · 2-5xl 20 · 3xl 24`
Controls use **2lg (10px)**.

### Type scale (Inter) — size / line-height / letter-spacing, weights 400·500·600·700
```
caption-2  11/15  .2px      caption-1  12/16  .15px
body-2     13/18  0         body       14/20  0
headline   16/22  0         title-3    18/26  0  (regular 18/24)
title-2    20/26  0         title-1    24/34  0
display-4  32/44  0         display-3  40/54  0
display-2  48/64  0         display-1  56/72  0
large-title 64/80 0
```

### Motion
`duration .15s` · `cubic-bezier(.4, 0, .2, 1)`
`ease-in cubic-bezier(.4,0,1,1)` · `ease-out cubic-bezier(0,0,.2,1)`

### Neutrals (identical in both themes)
```
50 #fafafa · 100 #f7f7f7 · 200 #ebebeb · 300 #d4d4d4 · 400 #a1a1a1 · 500 #737373
600 #525252 · 700 #404040 · 800 #262626 · 900 #171717 · 950 #0a0a0a
```

### Semantic — light
```
bg #ffffff · surface #ffffff · secondary #f7f7f7 · tertiary(input) #ebebeb
text #0a0a0a · secondary #737373 · tertiary/placeholder #a1a1a1 · disabled #d4d4d4
border-button #ebebeb · hover #d4d4d4 · active #a1a1a1
```

### Semantic — dark  (surfaces sit ABOVE the page, i.e. lighter)
```
page #121212 · surface #262626 · secondary #171717 · tertiary(input) #262626
surface-hover #3f3f3f · text #fafafa · secondary #737373 · tertiary #525252
placeholder #a1a1a1 · disabled #262626 · border #404040 · border-hover #737373
ghost bg blue-900 / fg blue-300 / hover blue-800   → Nexter: brand-900/300/800
input-disabled #242424 · primary-disabled-fg #737373
```

### Their blue ramp (what we replace with the Nexter brand)
`300 #8ec5ff · 400 #3392ff · 500 #2b7fff · 600 #155dfc · 700 #1447e6 · 800 #193cb8 · 900 #1c398e`

---

## How to verify a component (the method that worked)

1. Open `https://www.boardui.com/components/<name>`.
2. Read computed styles off the **real element**, not a screenshot — screenshots
   proved unreliable (Aside captured page-top regardless of the element; the
   built-in Browser pane cannot screenshot at all while hidden).
3. For hover/active, drive a real pointer — `locator.hover()` in Aside. Reading
   `:hover` from CSS rules alone misses the `::before` mechanism entirely.
4. Compare against the same element in our showroom, then fix and re-measure.

Their colours are `lab()`, which `getComputedStyle` returns verbatim. To get hex,
paint to a 1×1 canvas and read the pixel back:

```js
const cv = document.createElement('canvas'); cv.width = cv.height = 1;
const ctx = cv.getContext('2d');
const d = document.createElement('div'); document.body.appendChild(d);
const hex = (v) => { d.style.backgroundColor = ''; d.style.backgroundColor = v;
  ctx.fillStyle = getComputedStyle(d).backgroundColor; ctx.fillRect(0,0,1,1);
  const [r,g,b] = ctx.getImageData(0,0,1,1).data;
  return '#' + [r,g,b].map(n => n.toString(16).padStart(2,'0')).join(''); };
```

Their whole stylesheet is public and greppable:
`https://www.boardui.com/_next/static/immutable/chunks/2qdja7c93qqii.css` (301 KB)

---

## File map

```
tokens.css      primitives (OKLCH ramps) → semantic layer → dark theme
components.css  every rule reads semantic tokens only, never a raw ramp step
specs.js        33 component specs as DATA { id, label, group, title, desc, meta, blocks }
index.html      showroom shell: sidebar, hash-routed pages, overview
showroom.css    showroom chrome — NOT part of the design system
gallery.html    the earlier single-page gallery, still linked from the sidebar
```

Adding a component = one entry in `specs.js`. The sidebar, its page and the
overview all derive from that array, so they cannot drift apart.

## Caveats

- `npm run build` in Nexter-Blocks points at a hardcoded `/Users/apple/...` path
  that does not exist on this machine.
- Nothing here is wired into the dashboard build yet — it stands alone.
- The four repos' `UIUX` branches are **local only**, never pushed.

---

## Continuation on UIUX (29 September 2026)

Updated **existing entries only**; registry remains 33 entries. No new component was added.
Files changed: `components.css`, `tokens.css`, `specs.js`, `index.html`.

Measured BoardUI's live examples and adjusted checkbox/radio (16px, gradient selected fill, inset highlight), switch (42×24 medium / 28×16 small), slider (6px track, 20px thumb and live value fill), segmented track, OTP (six 48×48 cells), upload (265×164 dropzone, 2px dash, 16px radius, 40px icon), button group, social button, table, tabs, breadcrumb, pagination, dropdown and notification geometry. Added missing CSS for the existing Badge, Chip, Avatar, Dot and Kbd examples, which had rendered unstyled. Corrected the existing Tooltip to BoardUI's light surface and semantic text/border instead of the old black fill, with an optional medium size. Updated spec measurements accordingly.

Verified in the live localhost showroom: checkbox 16×16 with selected gradient and inset highlight, switch 42×24 with 18px thumb, OTP six 48×48 Inter cells, upload 265×164 with 2px dashed border and 40px icon, Badge 18px high / 4px radius / 12px semibold, dark-theme upload colors, and 33 sidebar entries. `node --check specs.js`, inline script syntax and `git diff --check` passed.

**Not yet pixel-verified:** all hover/active/focus/disabled states and the remaining existing Card/Stat, Skeleton, Stepper, Accordion, Alert, Progress, Empty State, Tooltip, Modal, Popover/Drawer examples. Several have no one-to-one BoardUI component page (generic Card, Skeleton, Stepper, Accordion, Alert, Empty State, Popover/Drawer); map to a specific BoardUI block before claiming exact parity. The live BoardUI Settings Modal and Agent Progress are materially different composites from our generic modal and simple progress bar, so do not blindly copy their outer dimensions. Badge semantic tones and checkbox tick motion are improved but not yet proven pixel-identical.

The unrelated untracked `CLAUDE.md` in the repo was left untouched. Do not include it in a design-system commit by accident.

---

## Button — re-ported 1:1 from BoardUI source (29 Sep 2026, awaiting user review)

Source of truth: BoardUI "Manual" install tab (`components/base/buttons/button.tsx`) + their CSSOM.
Verified against live boardui.com/components/button by computed style, light AND dark (dark via a `.dark`
scoped clone), plus real pointer hover, real mouse-down (:active) and keyboard :focus-visible.
Result: every property identical except colour (blue → brand, Tailwind red → Nexter danger).

Fixes made vs the previous "verified" state:
- UA `background-color: buttonface` (#efefef) was leaking under the gradient → now `transparent` (Tailwind preflight).
- Sizes are BoardUI's: medium 36 / small 32 (px8 py6 r8, label px2, icon 18) / xs 24 (px8 r4, 12/16/600 +.15px, icon 14).
  Icon-only: medium content-sized 36 (secondary 38×36, as theirs), small 32² p0, xs 24² p0 (`.nx-btn--icon`).
- Secondary now changes BACKGROUND too: hover bg n100 + border n300, active bg n200 + border n400,
  disabled bg n100 / border n200 / text n400. Dark: bg n800, hover `#40404099` + n500, active n800 + n600,
  disabled text n600. Hover rules sit in `@media (hover:hover)` like Tailwind's.
- Danger disabled text = danger-300 (dark danger-400), not neutral.
- Focus ring is ALWAYS brand-500 (also on danger) with a #fff 2px offset in BOTH themes (BoardUI never
  overrides `--tw-ring-offset-color`). box-shadow uses Tailwind's 5-layer stack so the ring animates identically.
- Dark quirk copied: disabled primary/secondary/danger KEEP shadow-xs in dark (their unlayered `.dark .shadow-xs`
  beats layered `disabled:shadow-none`).
- font-kerning normal + font-variant-ligatures contextual (BoardUI html/body), appearance: button, tap highlight off.
- Icons are Remix (`RI.add`, `RI.arrowRight` in specs.js), fill currentColor, sized by CSS.
- Button page now mirrors BoardUI's page: Variants, Sizes, Icons, Disabled (+ simulated States rows), 12px row gap.
- success / soft / plain / link / lg / loading / block are NOT BoardUI; kept in CSS only as "legacy" for old markup,
  removed from the Button page. Pending user decision on deleting them.
