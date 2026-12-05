# Balance — Roshdieh, Tabriz

An installable English and Persian café demo with browser-local orders and a fashion collection. No CRM or loyalty scheme.

**Live:** https://ilyatabrizi.github.io/balance-cafe/
**Local:** `python3 serve.py` → http://localhost:8091

---

## What it does

| Screen | What a customer can do |
| --- | --- |
| **Home** | See the room, whether it is open, this week's drinks, hours, directions, Instagram |
| **Cafe** | Six sections, 31 items, sticky section rail. Tap anything to open its order sheet — size, milk, strength, a note for the bar, quantity |
| **Fashion** | Browse two garments, turn either piece, view embroidery and fit, and save a preferred size to Profile |
| **Profile** | Local profile, order history, milk preference and install prompt |
| **Bag and order** | Customize and save a demo order for a table or pickup, view its code and reorder |

No orders reach the café. No payment is taken. Menu items and prices are illustrative.

## Design

- **Monochrome interface, colour photography.** Every pixel of chrome is black,
  white or grey. The food is the only colour in the product, and interiors are
  converted to high-contrast black and white so they read as atmosphere rather
  than merchandise. That treatment is baked into the exported files by
  `scripts/build_assets.py`, not applied by CSS filters.
- **The wordmark is traced vector**, walked out of the client's PNG by
  `scripts/trace_logo.py` as seven separate letter paths. The tilted L is pulled
  out on its own as `mark.svg` and reused as the app icon, the garment insignia,
  and the empty-state mark.
- **The mark writes itself.** The tracer also measures the centreline a pen
  would travel along that letter and its stroke weight. `js/markdraw.js` clips a
  deliberately over-thick line to the real letterform and sweeps it — so the
  letter is drawn, not faded, and at 100% it is pixel-identical to the filled
  path. The opening takes two seconds, including its exit.
- **The opening sequence:** the L writes itself alone and large, then settles
  into its place in the word while the other six letters arrive from behind it
  and travel outward. The wordmark is inlined into `index.html` at build time so
  the first frame costs no round trip.
- **Type:** Device-installed IRANYekanX or bundled Vazirmatn for Persian, Satoshi for the interface, Fraunces (variable, optical sizing) for
  display and dish names — an echo of the serif on their Instagram cards. The
  wide-tracked uppercase label is the logo's own voice used as a system element.
- **Motion** is spring-based (`js/motion.js`), described as damping ratio and
  response rather than duration, so every gesture is interruptible and carries
  the finger's velocity into the animation. The sheet tracks 1:1, rubber-bands
  at the top, and projects a flick's momentum before deciding to dismiss.
- Respects `prefers-reduced-motion`, `prefers-reduced-transparency` and
  `prefers-contrast`.

## Layout

```
index.html              shell + meta + boot screen
manifest.webmanifest    name, icons, shortcuts
sw.js                   offline: network-first HTML, cache-first media
css/app.css             the entire design system
js/
  app.js                boot, app bar, glass tab bar, order dock
  router.js             hash routing, per-route scroll memory
  store.js              observable state, persisted to localStorage
  data.js               THE MENU — edit this one file
  config.js             hours, address, tables
  locale.js             English and Persian rendering, language preference
  motion.js             springs, momentum projection, rubber-band
  ui.js                 sheet, toasts, opening hours, primitives
  util.js  icons.js  install.js
  views/                home · menu · item · fashion · bag · order · account
assets/
  brand/                logo.svg, mark.svg, og.jpg, logo-source.png
  photos/               processed client photography (webp + jpg, 1x + 2x)
  icons/                the full PWA icon set
  fonts/                Satoshi + Fraunces, self-hosted
scripts/
  trace_logo.py         PNG wordmark → SVG
  build_assets.py       photos, icons, share card
  src-*.jpg             the client's original files
  shots/                e2e screenshots
e2e.py                  browser checks
serve.py                local preview
```

## Editing the menu

Everything lives in `js/data.js`. An item is:

```js
{ id: "flat-white", cat: "espresso", name: "Flat White", price: 105000,
  desc: "Double ristretto under thin microfoam.",
  photo: "sky-smoothie",        // optional, basename in assets/photos
  tags: ["V", "GF"],            // V vegan · VG vegetarian · GF gluten free
  featured: true,               // shows on the home rail
  options: [MILK, SHOT, CUP] }
```

Prices are Toman, written in full. Categories are `CATEGORIES` at the top of the
same file. Hours, address, tables and pick-up lead time are in `js/config.js`.

Adding a photo: drop the file in `scripts/` as `src-<name>.jpg`, add a line to
`PLATES` in `scripts/build_assets.py` with its crop box and treatment, run
`python3 scripts/build_assets.py`, then reference `<name>` as the item's `photo`.

## Fashion

The catalog at `#/fashion` links to `#/fashion/hoodie` and `#/fashion/tee`.
Each uses generated studio views, a shared embroidery macro and a chrome fit image.
Scroll, tap the five chapter controls or drag the first three views to turn.
Sizes are illustrative preferences in local profile storage. No stock or apparel checkout.
Legacy menu, account and check-in links redirect to Cafe, Profile and Fashion.

## Tests

```bash
python3 serve.py &
python3 e2e.py                                            # local
python3 e2e.py https://ilyatabrizi.github.io/balance-cafe/   # deployed
```

Browser checks cover the opening, fashion chapters in both directions, Persian, ordering, offline registration, accessibility,
corrupt-localStorage recovery, 320px and desktop layouts, console errors.
Screenshots land in `scripts/shots/`.

## Deploying

`main` is served by GitHub Pages from the repository root.

```bash
git add -A && git commit -m "…" && git push
```

Bump `VERSION` in `sw.js` whenever assets change, or returning visitors keep the
old cache for one extra load.

## Open items

- Real menu and prices from the client — the current card is a placeholder with
  the right shape.
- Phone number for the café (`BUSINESS.phone` in `js/config.js`).
- Exact address and map pin; the pin currently points at Roshdieh generally.
