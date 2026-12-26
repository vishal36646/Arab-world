# Redesign brief: status (v4)

## A1. The 20 patterns
| # | Pattern | Status |
|---|---|---|
|1|Arrows on buttons|Done: removed|
|2|Dots between words|Done: removed|
|3|Eyebrow / tiny uppercase labels|Done: removed|
|4|Cream backgrounds|Done: white and grey|
|5|Random italics|Done: none|
|6|Sparkles, decorative symbols|Done: removed|
|7|Everything in cards|Done: lists, rows and bands (the estimator's selectable options are still boxes, as form controls)|
|8|"Quiet"|Done: not used|
|9|Numbered sections|Done. Numbers remain only where order matters: the six-stage journey and estimator steps|
|10|Pulsing green dots|Done: none|
|11|Blurry hero glows|Done: removed (the journey's active marker still has a small highlight)|
|12|Instrument Serif|Done: not used|
|13|Coloured left borders|Done: removed|
|14|Rows of three icon cards|Done: removed|
|15|Pills/badges above headings|Done. The required "DEMO ESTIMATE" label stays|
|16|"Real"|Done: not used in page copy|
|17|Invented statistics|Done: stat blocks and sample testimonials removed|
|18|Two-word sentences|Partly: the brand tagline "One Partner. Complete Solutions." is kept in the footer and page title. Ask the client|
|19|Generic fade-ins|Done: replaced by directional assembly, row wipes and step slides|
|20|Dithering / pixel noise|Done: no dithering; only a faint still paper and concrete texture|

## Part A
| Item | Status |
|---|---|
|A2 colours, both themes|Done|
|A2 fonts|Partly: Apoc Revelations needs your licensed file in public/fonts/ (Fraunces stands in). Body uses Helvetica with system fallbacks|
|A2 layout and texture|Done|
|A3 interactions|Done|
|A4 Tours & Travel button, same-tab transition, own site, own URL, mobile|Done (photos are placeholders)|
|A5 authenticity, Dubai only|Done|
|A6 desktop, mobile, tap, keyboard, reduced motion, no scroll hijack|Done in Chromium. Not tested: Safari, Firefox, physical phones, screen readers, speed on low-end devices. A formal contrast audit was not run|

## Part B choices
- Used: interactive service list with previews (Tigranz idea, brand colours), elements assembling from different directions on scroll (Anubi idea; in browsers without scroll-driven animation they simply sit still), picture-in-button and expanding transition (13G idea), stage-by-stage consultation, direction-aware calculator, glass ring (hero only), perspective gallery (travel only).
- Skipped: video (no footage yet), GSAP (plain CSS/JS was enough), forced smooth scrolling (would hijack scroll).
- The reference sites were not viewed visually, and the Tigranz screenshot did not arrive, so these follow your written descriptions.

## Removed on purpose
Skyline, globe and metal 3D scenes (and three.js), the hero-visual switch, service tabs, stat counters, sample testimonials.

## Before launch
- Confirm the licence for the glass ring (adapted from the Originkit "Corolla Gleam" source you supplied).
- Add photos: public/photos/services/<id>-1..3.jpg, public/photos/, public/travel/.
- Confirm travel services, email address, legal name and regulated-activity wording.
- Turn off the design panel (showDesignPanel in src/data/site.js).
