# Arab World Bizz: Option B (premium front end)

A separate, from-scratch front end for the client to compare with Option A. Astro, plain CSS, three.js (loaded only when needed). No backend, database or paid service required.

## v5 changes
- Hero: full-width headline; the ring (13 blades) moves behind it.
- Home: one pinned scroll story (src/components/Story.astro) replaces the separate "why" and services sections. Pictures in public/photos/story/.
- Travel pages have no top bar. WhatsApp is a round button at the bottom left on every page.
- PICTURE RIGHTS: confirm licences before launch. district.jpg carries another studio's name plates, skyline.jpg looks like a small stock preview, and the India-UAE picture's source is unknown.

## v4 changes (read CHECKLIST.md)
- Hero: WebGL2 glass ring (src/scripts/glass-ring.ts, settings in src/components/GlassRing.astro, static image public/brand/ring-still.png). The older three.js scenes are removed, so notes below about hero variants no longer apply.
- Services: src/components/ServiceIndex.astro. Tours & Travel: src/pages/tours-travel.astro, Coverflow.astro, TravelFooter.astro, src/scripts/travel-enter.js.
- Testimonials section removed.

## Run it

You need **Node 22.23.4 or newer** (check with `node -v`).

```
npm install
npm run dev        # http://localhost:4322
npm run build      # static site in dist/
npm run preview
```

## Pages

Home, Services, Tours & Travel, About, Contact, Cost estimator (`/estimate/`), 404.

## Colour themes

The site uses a single Blue & Gold theme.

## The cost estimator

Local rules-based engine in `src/data/estimator.js`. No API key, no network calls.

- **Every figure is synthetic demonstration data.** None are government fees, bank charges or Arab World Bizz prices.
- Results are always labelled "DEMO ESTIMATE — NOT AN OFFICIAL QUOTATION" with the required disclaimer.
- Contact details are collected only after the estimate is shown.
- To use real pricing later, edit the numbers in the `COMPUTE` section of that file, or swap it for a real service.
- `/estimate/?service=icv` opens the estimator directly on one service (service ids are in `src/data/services.js`).

## Things to confirm with the client

All in `src/data/site.js` unless noted:

- The logo: the current BIZZ version was composed from the old FIN logo (see below). Ask the client or a designer for the final vector file. The brand is spelled "Arab World Bizz" throughout.
- Email address (currently the older firm's domain) and phone numbers.
- Whether the legal name may appear. It is **left out on purpose**, as is any free-zone or licence wording. Only "Dubai, UAE" is used. There is no street address and no map.
- Tours & Travel: set `showTravel: false` to hide it everywhere. The page is a concept preview with categories marked "To be confirmed".
- "Investment planning" and "Project financing" may be regulated activities. Check the wording.
- Testimonials are **labelled samples**. Set `showSampleTestimonials: false` to remove the section.
- There are no photos yet. Placeholders are clearly labelled. See `ASSET-CHECKLIST.md`.

## Forms

Without configuration the forms validate and then show a demo-mode message, sending nothing. To send enquiries, copy `.env.example` to `.env` and set `PUBLIC_FORM_ENDPOINT` (and `PUBLIC_FORM_ACCESS_KEY` if the service needs one, for example Web3Forms or Formspree).

## Deploying

`npm run build` produces a static `dist/` folder. It works on Netlify, Vercel, Cloudflare Pages or GitHub Pages. If the site is not served at the domain root, set `base` in `astro.config.mjs`.

## Accessibility and performance

Skip link, keyboard-friendly tabs and estimator, visible focus, labelled form errors, live-region announcements. Reduced motion is respected (OS setting or the panel). 3D loads lazily, falls back to static artwork if WebGL is unavailable, and is dimmed on small screens.

## Logo, fonts and photographs

- **Logo:** `public/brand/logo.png`. Built from the supplied logo: the symbol is the original artwork and FIN is replaced by BIZZ (the B and I are taken from the original lettering, the Z is drawn to match). The old tagline "Vision Beyond Numbers" is left off because it belonged to the accounting firm. A designer should ideally supply a proper vector BIZZ logo; drop it in as `logo.png` or edit `src/components/Logo.astro`. The favicon is the symbol (`public/favicon.png`).
- **Fonts:** headlines use **Apoc Revelations** if you place a licensed file in `public/fonts/` (`ApocRevelations.woff2`, `.otf` or `.ttf`). Until then a free serif, **Fraunces**, is used as a stand-in. Body text uses **Helvetica**, falling back to Arial where Helvetica is not installed. No unlicensed font files are included.
- **Photographs:** see `ASSET-CHECKLIST.md` for exactly what is needed and where each file goes (`public/photos/` and `public/travel/`).

## Business journey and Tours & Travel

- Journey: `src/components/Journey.astro`, content from `journey` in `src/data/services.js`. Stages enter from both sides, the line draws, numbers and markers appear in sequence. Hover (desktop) or tap (touch) a stage for its card. Reduced motion skips the entrance.
- Tours & Travel button: `src/components/Header.astro`, frames from `src/data/travel-slides.js`. Photographs crossfade inside the button on hover or focus. On phones they play while the menu is open and a tap opens the page.

## Changes in v6

- Home opening: headline centred on two lines (wraps further on phones), service links in one rounded bar.
- WhatsApp circle a little larger and further from the corner. "Tours & Travel" button restyled.
- Scroll story: picture left, writing right, with a two-part switch ("Who we help" / "What we do").
- Services page: one topic per service, with a switch for the four areas.
- Removed "mainland and free zones" from the business setup text.

### To confirm with the client before launch
The added writing is general guidance, not legal or tax advice. Sources:
- https://mof.gov.ae/en/news/uae-corporate-tax-to-bolster-future-economic-sustainability/
- https://www.moet.gov.ae/en/cepa_india
- https://u.ae/-/media/Documents-2023/ICV-supplier-certification-Guidelines--MOIAT-(1).pdf

Picture rights for the three files in `public/photos/story/` are not confirmed.
To use your own picture for a service, save it as `public/photos/services/<service-id>-1.jpg`.
