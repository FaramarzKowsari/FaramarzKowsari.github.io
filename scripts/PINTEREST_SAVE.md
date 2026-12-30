# Pinterest Save / original Pin integration — draft review

**Do not merge or deploy.** The current registry is a preview of exact image
matches, not a release-ready list of independently verified original Pins.

## Implementation

Shared `books/pinterest-save.js` is loaded through `books/analytics.js`.
Apply `data-pin-id` before the official Pinterest widget initializes, using the
exact CDN image path scoped to its book and ignoring only the CDN size variant.
The separate keyboard/touch-accessible button calls the documented
`PinUtils.repin(id)` helper. If unavailable, it opens the existing Pin, never
creates a new Pin as a fallback. Normal hover Save remains available for
unmapped images and may create a new Pin. No purchase anchors, canonical
URLs, analytics or SEO markup are rewritten. A repin retains the original
Pin's existing outbound destination; the site cannot change that destination.

## Review inventory (2026-12-30)

Base: `40778f2a02263dbd4ccd1a7265ef7b23fd59b16c`.
Inspected 210 primary `books/<slug>/index.html` files including privacy policy;
catalog root and translated aliases are outside this count. 45 primary book
pages contained Pinterest CDN images.

- 2,365 image occurrences in total: 792 Pinterest CDN occurrences (783 distinct
  trailing CDN keys), 1,538 Google Books image occurrences, 28 Medium images,
  5 ChartWhisperer images and 2 other assets.
- 177 distinct exact-image draft mappings across 19 book pages: 32 from the
  previous draft, plus 145 account-card/image pairs directly observed while
  browsing the author's Pinterest Pins and board grids.
- 615 Pinterest occurrences left without a selected ID: 592 no candidate
  observed, 18 shared across book pages, 4 conflicting candidate IDs, 1
  ownership unconfirmed.
- 1,573 non-Pinterest-CDN occurrences need independent image/Pin evidence
  (including repeat Google Books covers/references); no ID guessed for them.
- Neither current outbound destination nor first publication/originality was
  independently verified for every candidate. Account-owned card observation
  is evidence of association, not proof of original publication.
  Previous Options mappings come from the exact PIN_IDS import order in
  `scripts/import_options_trading_from_zero_pinterest_pins.py`, pending live
  verification. The account grid exposed a limited subset of total Pins.

The complete per-occurrence review is in `pinterest-image-audit.csv`;
`pinterest-image-audit-summary.json` provides per-book counts. IDs are exact
decimal strings; CDN hashes, titles, positions and numeric ID guesses must
never be substituted for evidence. No credentials, metrics or account
modifications are included.

## Complete remaining matches without guessing

Provide a complete authorized Pinterest account export as CSV or JSON,
with string `pin_id` (or `id`), `image_url`, `destination_url` (or `link`),
and `owner` username (or API `board_owner.username`). JSON may be an array
or an object of the form `{"items":[...]}`; API media.images is also accepted.
Use the user's export, not a token/password. The read-only helper:

```sh
python scripts/reconcile_pinterest_export.py authorized_export.json > proposed-matches.csv
```

It requires exact image key, account owner and correct GitHub Books destination;
it reports conflicting or insufficient evidence without changing registry,
GitHub or Pinterest. Resolve same-image duplicates using original Pin provenance
rather than selecting by popularity alone. Independently match non-CDN assets
if they have an original Pin. A missing Pin is not an invitation to create one.

## Tests

```sh
node --check books/pinterest-save.js
node scripts/test_pinterest_save.cjs
```

The harness verifies all 177 registry keys against their real base-commit HTML
pages, exact string repin arguments, CDN size normalization, book scoping,
unchanged purchase anchors, invalid/excluded IDs, fallback, widget singleton,
gallery cell placement and privacy page. It also checks all 792 audited
Pinterest CDN occurrences and confirms the 615 unresolved cases have no ID.
The export helper has been exercised against synthetic exact matches,
other owners, incorrect destinations, ambiguous Pins, and numeric IDs.

Remaining release gate: inspect each original Pin's real outbound destination,
resolve missing/conflicting IDs with an authorized full export, and perform
desktop/mobile browser preview with Pinterest's live network script and
cancelled Save dialogs. Verify actual image links still open Google Books.
No real saves, production deployment or merge are authorized by this draft.

Official docs: https://developers.pinterest.com/docs/web-features/buttons/
and https://developers.pinterest.com/docs/web-features/add-ons-overview/.
