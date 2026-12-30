// Pinterest's official Save widget; independent of book purchase links.
// IDs are strings: Pinterest IDs exceed JavaScript's safe integer range.
(() => {
  'use strict';
  if (!location.pathname.startsWith('/books/') ||
      /^\/books\/privacy-policy(?:\/|$)/.test(location.pathname) ||
      window.booksPinterestSaveLoaded) return;
  window.booksPinterestSaveLoaded = true;

  // Exact CDN image paths, scoped to the corresponding book.
  // See scripts/PINTEREST_SAVE.md for the source and verification procedure.
  const pinIdsByBook = {
    "xauusd-scalping": {
      "4a/2a/32/4a2a32ccf3d54d02308e5a8115870fa5.jpg": "729512839688840320",
      "98/ec/9f/98ec9f063009a68af3c0479774290818.jpg": "729512839688840324",
      "d3/a2/b0/d3a2b0d675e2eaa59873c30cc134c550.jpg": "729512839688840339",
      "6e/a5/e5/6ea5e57cd6e0a8f4dc2d9997792fa8e2.jpg": "729512839688840350",
      "b9/5f/c9/b95fc9fa747babee0c702dfeecec41ee.jpg": "729512839688840358",
      "cd/eb/1f/cdeb1feb13d18f8ea1c44d55d4654d87.jpg": "729512839688840372",
      "d0/e5/c1/d0e5c1f6ba72a3a663f1ef0c388dccfa.jpg": "729512839688840393",
      "93/5f/88/935f889fd62674ba0c7dc93db1cb84af.jpg": "729512839688840401",
      "50/43/20/504320e3112afa8776aeb3bb477dfa32.jpg": "729512839688840408",
      "dc/cc/8b/dccc8bdcf633f8e1c096c4f5d51ec747.jpg": "729512839688840411",
      "f2/09/91/f209915625e1ae86b56d7e5bd8b2bedf.jpg": "729512839688840415",
      "08/09/e1/0809e18ed9844f9788d7a8bf5b0db053.jpg": "729512839688840419",
      "03/b5/24/03b524f81a8091b583563345440d9a55.jpg": "729512839688840421",
      "88/44/40/884440783f56d09287fd4435137073ff.jpg": "729512839688840431",
      "ab/e9/cd/abe9cd64853df387ec4a0308a5f2a518.jpg": "729512839688840434",
      "43/b9/04/43b904322e7e97895c1820ac389f79e5.jpg": "729512839688840438"
    },
    "inverse-fair-value-gaps-ifvg": {
      "78/ed/6c/78ed6ccb296cd5358e53c1d63716dc8e.jpg": "729512839688833212",
      "67/eb/13/67eb13d4692420b3b31b8ee03cd12537.jpg": "729512839688833202",
      "5b/80/6e/5b806ebd4ac07752331024027ffff7d4.jpg": "729512839688833229",
      "a8/e8/97/a8e897d22f4769f44df662136dd53955.jpg": "729512839688833195",
      "74/d5/75/74d575042d738e7c86651e10ae994be9.jpg": "729512839688833223"
    },
    "options-trading-from-zero": {
      "90/c0/30/90c0302cbf9717acb1b205a23b759b25.jpg": "729512839687766327",
      "bf/d1/f8/bfd1f85c0bd33dd0898bdb2fcee9346b.jpg": "729512839687766329",
      "6f/02/23/6f02239b801d96328c1384bf40454bc8.jpg": "729512839687766332",
      "7d/27/c3/7d27c3da86a175b4445ad5fe55ae0601.jpg": "729512839687766337",
      "ce/d6/94/ced694bceb3753829dca376caec69f27.jpg": "729512839687766339",
      "11/f2/4a/11f24a7a0b819d655b4b8747154efd7b.jpg": "729512839687766341",
      "3a/02/33/3a02333803db1509ca3a099cafb36230.jpg": "729512839687766345",
      "ca/f1/08/caf108798e131cff526cb0d16a57777d.jpg": "729512839687766346",
      "c3/c8/ff/c3c8ff3c719a39f2b2e95c27fa143a9a.jpg": "729512839687766350",
      "ce/44/8f/ce448fbcf70e96b2082fbc6bfdc4a0b9.jpg": "729512839687766351",
      "20/dc/a8/20dca86641bf4a65e3eded54e2d39269.jpg": "729512839687766354"
    }
  };

  function imageKey(image) {
    try {
      const url = new URL(image.currentSrc || image.src, location.href);
      if (url.protocol !== 'https:' || url.hostname !== 'i.pinimg.com') return '';
      const match = url.pathname.match(/^\/(?:\d+x(?:\d+)?|originals)\/([a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]{32}\.(?:jpe?g|png|webp))$/i);
      return match ? match[1].toLowerCase() : '';
    } catch (_) { return ''; }
  }

  function validId(value) {
    return typeof value === 'string' && /^\d{1,25}$/.test(value);
  }

  // A separate, keyboard-accessible action for mobile (hover is not supported).
  // The existing image link is never replaced or redirected.
  function addOriginalSaveButton(image, link, pinId) {
    const anchor = link || image;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'books-pinterest-save-button';
    button.textContent = 'Save on Pinterest';
    button.setAttribute('aria-label', 'Save original Pin on Pinterest' +
      (image.alt.trim() ? ': ' + image.alt.trim() : ''));
    button.addEventListener('click', () => {
      // Pinterest's documented repin helper, not pinOne (which creates a new Pin).
      if (typeof window.PinUtils?.repin === 'function') {
        try { window.PinUtils.repin(pinId); return; }
        catch (_) { /* The original Pin is a safe fallback. */ }
      }
      // If the widget is blocked/unavailable, let the visitor open the original
      // Pin and save it manually; never create a duplicate as a fallback.
      window.open('https://www.pinterest.com/pin/' + pinId + '/', '_blank', 'noopener,noreferrer');
    });

    // The older gallery uses image anchors as grid items. Wrap only those
    // anchors so the added button stays in the same cell, rather than making
    // the button a new grid item. Keep the anchor and its attributes intact.
    if (link?.classList.contains('book-image-gallery-link') &&
        link.parentElement?.classList.contains('book-image-gallery-grid')) {
      const cell = document.createElement('div');
      cell.className = 'books-pinterest-gallery-cell';
      link.before(cell);
      cell.append(link, button);
    } else {
      anchor.after(button);
    }
  }

  function init() {
    const images = document.querySelectorAll('img');
    if (!images.length) return;
    const canonical = document.querySelector('link[rel="canonical"]');
    const pageUrl = new URL(canonical?.href || location.href);
    pageUrl.hash = '';
    pageUrl.search = '';
    const bookSlug = location.pathname.match(/^\/books\/([^/]+)\/(?:index\.html)?$/)?.[1] ||
      location.pathname.match(/^\/books\/([^/]+)$/)?.[1];
    const knownPins = Object.hasOwn(pinIdsByBook, bookSlug) ? pinIdsByBook[bookSlug] : {};

    for (const image of images) {
      if (image.hasAttribute('data-pin-nopin') || image.hasAttribute('data-nopin')) continue;
      // Catalog covers should lead back to their individual book pages.
      // On book pages, retain a link back to the book rather than its media CDN.
      let destination = pageUrl.href;
      const link = image.closest('a[href]');
      if (link) {
        try {
          const target = new URL(link.href);
          if (target.origin === location.origin &&
              target.pathname.startsWith('/books/') &&
              target.pathname !== '/books/' &&
              target.pathname !== pageUrl.pathname &&
              !/\.(?:png|jpe?g|gif|webp|svg|pdf)$/i.test(target.pathname)) {
            target.hash = '';
            target.search = '';
            destination = target.href;
          }
        } catch (_) { /* Keep the current page as the destination. */ }
      }
      if (!image.hasAttribute('data-pin-url')) image.setAttribute('data-pin-url', destination);
      if (!image.hasAttribute('data-pin-description') && image.alt.trim()) {
        image.setAttribute('data-pin-description', image.alt.trim());
      }

      // Never infer a Pinterest ID from a CDN file name or image position.
      // Preserve explicitly curated IDs; assign only exact, scoped matches.
      const key = imageKey(image);
      const mappedId = Object.hasOwn(knownPins, key) ? knownPins[key] : '';
      const existingId = image.getAttribute('data-pin-id');
      if (existingId && (!validId(existingId) || (mappedId && existingId !== mappedId))) {
        // Conflicting/malformed data must be reviewed; do not repin it.
        image.removeAttribute('data-pin-id');
        continue;
      }
      const pinId = existingId || mappedId;
      if (validId(pinId)) {
        image.setAttribute('data-pin-id', pinId);
        addOriginalSaveButton(image, link, pinId);
      }
    }

    if (document.querySelector('script[src*="assets.pinterest.com/js/pinit.js"]')) return;
    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-pin-hover', 'true');
    script.setAttribute('data-pin-sticky', 'true');
    script.src = 'https://assets.pinterest.com/js/pinit.js';
    document.body.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
