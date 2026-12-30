# Pinterest Save / original Pin integration — review notes

## Scope

The existing shared `books/pinterest-save.js` already loads Pinterest's official
hover Save widget via `books/analytics.js`. This change augments that shared
script rather than rewriting individual HTML pages or changing purchase links.

- For a known book and exact Pinterest CDN path, apply `data-pin-id` to the image
  before `pinit.js` initializes. The image's CDN size variant may differ.
- Provide a keyboard/touch-accessible, separate Save button for images with a
  verified ID, using the documented `PinUtils.repin(id)` helper. If the widget
  is unavailable, the button opens the existing Pin instead, where users can
  save manually. No automatic saves, API tokens or Pinterest account changes.
- Keep the existing `data-pin-url`/description behavior and normal hover widget
  for unmapped images. A normal Save may create a new Pin; the integration
  does not pretend to know its original ID.
- A repin preserves the destination configured on the original Pinterest Pin.
  The site cannot rewrite that destination using the repin helper. Ensure
  original Pins link to the matching GitHub Books page.
- Do not use image position, title similarity, the CDN hash itself as a Pin ID,
  or a numeric JavaScript value as a Pin ID. All IDs are strings.
- Keep purchase links, canonical URLs, GA4 behavior, and SEO metadata unchanged.

## Initial mapping inventory

| Book | CDN images on current page | Original IDs linked |
| --- | ---: | ---: |
| XAUUSD Scalping | 25 | 16 |
| Inverse Fair Value Gaps (iFVG) | 7 | 5 |
| Options Trading From Zero | 11 | 11 |
| Smart Money Concepts | 11 | 0 |
| **Total inspected** | **54** | **32** |

The XAUUSD and iFVG pairs were directly observed under the author's Pinterest
profile Pins grid on 2026-12-30; each link and image matched the exact CDN path
in the corresponding current book page. The Options pairs come from the
exact PIN_IDS order in scripts/import_options_trading_from_zero_pinterest_pins.py,
whose importer writes resolved images in that same order to the gallery config;
the current gallery page contains all 11 images in the same order.
These repository-derived mappings should be live-verified before broad rollout.
The sampled SMC board did not establish exact matches with the current 11
images; no ID is assigned to them. Other book pages remain unmapped until their
matching original Pins can be confirmed.

## Adding a match

1. Open the original author's Pin and copy its numeric ID from the URL.
2. Confirm its actual image CDN path matches the image on the corresponding
   GitHub Books page, ignoring only the CDN size prefix; confirm the original
   Pin's outbound destination is the expected book page.
3. Add the string ID keyed by the trailing CDN path under the book's slug in
   `pinIdsByBook`. If several Pins share the image, confirm which is the
   original before selecting one.
4. Run the tests. Review the diff. Do not merge/deploy until approved.

Docs: https://developers.pinterest.com/docs/web-features/buttons/
(see Best practices: data-pin-id and PinUtils.repin); https://developers.pinterest.com/docs/web-features/add-ons-overview/.

## Testing

`node scripts/test_pinterest_save.cjs` exercises the real shared script in a
small DOM test harness, including exact matching across CDN sizes, scope,
unchanged Google Play Books anchor, opt-out, manual IDs, conflicts, gallery
cell placement, no duplicate official widget, keyboard-accessible button and
fallback. It does not simulate Pinterest's network or Save dialog.

Before merge, use a preview/staging deployment or local browser test with
Pinterest's official network script: confirm the hover and explicit button
open the intended original Pin (cancel the save dialog), verify mobile and
desktop layout, and verify clicking the infographic still opens Google Play
Books. No production deploy or actual save is part of this draft.
