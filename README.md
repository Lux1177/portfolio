# Umarjon Alimdjanov · Web Developer Portfolio

I’m a web developer from Tashkent. I built this portfolio around a grid you can rearrange. Open the Work tab to explore six projects, or pick up a card and see how its neighbours make room.

**[Explore the portfolio](https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/)** · [CV (PDF)](public/CV.pdf) · [LinkedIn](https://www.linkedin.com/in/lux1177)

[![Umarjon Alimdjanov’s portfolio cover](public/portfolio-preview.jpg)](https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/)

## Selected projects

| Project | What’s inside |
| --- | --- |
| [CRM System](https://github.com/Lux1177/crm-system-nuxt) | A solo CRM project built with Nuxt, Pinia and Appwrite. |
| [E-Book](https://github.com/Lux1177/book-front) | A team project pairing a Vue frontend with a Symfony backend. |
| [Symfony Starter Kit](https://github.com/Lux1177/api-starter-kit) | A starting point for APIs with API Platform, JWT authentication, MySQL and Docker. |

## Inside the portfolio

- **A grid built for this site.** Switching tabs moves the cards into a new arrangement. On desktop, focus a card and use **Space → arrow keys → Space** to move it, or **Esc** to cancel. Touch layouts keep scrolling available. [Grid engine](src/lib/drag-grid/engine.ts) · [Card layouts](src/layout/tiles.ts)
- **An aurora drawn in real time.** A WebGL2 shader responds to the pointer and scroll position. It adapts its resolution on slower devices, renders a still frame for reduced motion and falls back to a CSS gradient when WebGL2 is unavailable. [Background renderer](src/lib/aurora-bg/renderer.ts)
- **Two themes for the same cards.** Switch themes to see the glass tint, highlights and aurora change together. [Card styles](src/assets/main.css) · [Aurora palettes](src/lib/aurora-bg/palette.ts)

## Run locally

Use Node.js 22.22.3+, 24.15.0+ (LTS), or 26+.

The site uses Nuxt 4 (statically prerendered with `nuxt generate`, then hydrated; the WebGL background and custom cursor start only in the browser), Vue 3, TypeScript, Nuxt Image and Tailwind CSS. Montserrat is served locally. Image variants are generated alongside the static site so a production image server is unnecessary.

```sh
git clone https://github.com/Lux1177/portfolio.git
cd portfolio
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest unit and server-rendering tests |
| `npm run build` | Check TypeScript types and build for production |
| `npm run preview` | Serve the production build locally |
| `npm run test:browser` | Test the static build in Chromium |
| `npm run benchmark:mobile` | Compare mobile cold loads with the WebGL and CSS backgrounds |

For browser checks, run `npm run build` and `npx playwright install chromium` first.
You can also point `CHROME_PATH` to an installed Chrome executable. The mobile benchmark
runs three cold loads per background at 390 × 844, DPR 2, 4× CPU slowdown, 100 ms
latency and 1.6 Mbit/s download. It reports median LCP, transferred bytes and main-thread
task time over the first six seconds. CI runs the functional tests on pushes and pull requests.

<details>
<summary>Implementation and maintenance notes</summary>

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

- Runs at 0.45 shader pixels per CSS pixel (0.4 on touch pointers, up to 430,000 pixels per frame), capped at 30 fps; `QualityController` lowers the resolution on slow devices
  and restores it carefully when frames get fast again.
- Theme changes blend the shader palette over 180 ms on the existing render loop.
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
- `prefers-reduced-motion`: no inertia.

## Icons (offline)

Icons are bundled locally in `src/icons-bundle.ts` (generated), so the site does not request them from
`api.iconify.design` at runtime. After adding or changing an icon name, regenerate the bundle:

```bash
npm i --no-save @iconify/utils @iconify-json/<prefix> ...   # one package per icon prefix you use
node scripts/gen-icons.mjs
```

## Deploy checklist

- Deploy the static files from `.output/public/` after running `npm run build`.
- Set `SITE_URL` before building to change the canonical origin, social previews, JSON-LD, robots.txt and sitemap.xml together.
- Social preview card: `public/portfolio-preview.jpg` (1200x630). Replace with your own design if you like.

</details>
