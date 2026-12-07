# Portfolio

Personal portfolio based on Vue 3.

## Technologies used

[VueJS](https://vuejs.org/) + [Vite](https://vitejs.dev/) + [TailwindCSS](https://tailwindcss.com/) + [Pinia](https://pinia.vuejs.org/)

## Scripts

```bash
npm install
npm run dev        # dev server
npm run build      # type-check + production build
npm run preview    # preview the production build
npm test           # unit + SSR tests (vitest)
```

## Layout engine (`src/lib/drag-grid`)

Own zero-dependency grid with drag and drop, written for this project (replaces `vue3-drr-grid-layout`).

- `engine.ts`: pure layout logic (collisions, compaction, push-away, keyboard step). No DOM, fully tested.
- `DragGrid.vue`: the component. Card positions are CSS variables, breakpoints are generated `@media` rules and sizes use
  `cqw` units, so the first paint is correct without JS and the component is SSR-safe. Motion is `transform`-based.
- Switching a tab changes the variables and the cards glide to their new cells (staggered). Window resize is instant.
- Animation time is per card: `travelDuration(distance)` in `engine.ts` gives every card the same speed, so far cards fly
  longer than near ones. One preset (`MOTION`) and one easing curve (`--dg-ease` in `DragGrid.vue`) drive everything: tab switches, neighbours
  making room while dragging, the drop animation and the drop-slot placeholder, so they always look the same.
- Drag with the mouse (Pointer Events) or the keyboard (Space to pick up, arrows to move, Space to drop, Esc to cancel).

Card positions live in `src/layout/tiles.ts` as `layouts[breakpoint][tab] = [x, y, w, h]` (12 columns).
Grid parameters and breakpoints: `src/layout/config.ts`. A test checks that every layout is valid and compact.

## Background (`src/components/background.vue`, `src/lib/aurora-bg`)

A WebGL2 fragment shader draws a slowly flowing "aurora": domain-warped noise for the nebula, smooth glowing ribbons,
a far ribbon layer for depth and faint topographic contours. It reacts to the cursor (light + field pull) and to scroll,
and has separate light/dark palettes (`palette.ts`). On top of it: a dot grid that lights up around the cursor, film
grain and a vignette (all CSS).

- Runs at ~0.6 shader pixels per CSS pixel, capped at 30 fps; `QualityController` lowers the resolution on slow devices
  and restores it carefully when frames get fast again.
- The theme switch redraws synchronously, so the circular theme reveal always shows the new background.
- Degradation: no WebGL2 or lost context -> static CSS mesh gradient; `prefers-reduced-motion` / `saveData` -> a single
  still frame; hidden tab -> rendering paused; touch devices -> the light spot drifts on its own.
- Palette and look: `palette.ts` (colours) and `shader.ts` (shape of the field).

## Card material and UI (`src/assets/main.css`, `grid-items/grid-item-content.vue`)

Cards are frosted glass: a gradient fill, a light top edge, a coloured shadow and `backdrop-filter: blur() saturate()`.
All colours of the material (cards, tab capsule, raised "pill", tiles) are CSS tokens in `main.css`, one set per theme,
so restyling the whole interface means editing that one block.

- Instead of particles, each card has a cursor "spotlight": a soft light and a glowing border that follow the pointer
  (`src/utils/spotlight.ts` writes `--sx/--sy`, CSS draws the rest). It is idle when nobody hovers, so it costs nothing.
- Cards fade in one after another on load (`gic-in`, staggered by `--order`); disabled with `prefers-reduced-motion`.
- All text and images are non-selectable and images cannot be dragged (rules at the top of `main.css`).

## Light theme

The light theme is a "daylight aurora": a saturated sky/violet/pink shader field with white glowing ribbons and etched
white contours, so the bright frosted-glass cards stand out against it. The active tab and the theme-toggle pill use an
indigo-to-violet gradient as the accent, text uses deep indigo "ink" (`--ink-rgb`, Tailwind colour `ink`) and the name
has a gradient. Everything is scoped to the light theme: the dark theme is untouched. Colours live in
`src/lib/aurora-bg/palette.ts` (background) and the light block of `src/assets/main.css` (cards, tab, pills).

## Custom cursor (`src/components/cursor.vue`, `src/utils/cursor.ts`)

A light "cloud" (the same glow as the card spotlight, tokens `--card-spot*`) follows the mouse with inertia, and a precise
dot sits exactly under the pointer. Over links the dot becomes a ring, over draggable cards the cloud grows, while dragging
it gathers and on press it shrinks. Colours: `--cursor-dot`, `--cursor-cloud-opacity` in `main.css`.

- Mouse/trackpad only (`hover: hover` + `pointer: fine`); on touch screens there is no custom cursor and the system one stays.
- Idle cost is zero: one rAF loop runs only while the cloud catches up, movement is `transform` only.
- `prefers-reduced-motion`: no inertia. During a theme switch the cursor is a live transition element (`data-theme-live`).

## Icons (offline)

Icons are bundled locally in `src/icons-bundle.ts` (generated), so the site does not request them from
`api.iconify.design` at runtime. After adding or changing an icon name, regenerate the bundle:

```bash
npm i --no-save @iconify/utils @iconify-json/<prefix> ...   # one package per icon prefix you use
node scripts/gen-icons.mjs
```

## Deploy checklist

- Site URL is set in `index.html` (canonical, `og:url`, `og:image`, JSON-LD), `public/robots.txt` and
  `public/sitemap.xml`. When you move to a custom domain, replace the old address in all of them.
- Preview card: `public/og-image.png` (1200x630). Replace with your own design if you like.
