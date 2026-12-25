// Pinterest's official hover Save widget; independent of purchase links.
(() => {
  'use strict';
  if (!location.pathname.startsWith('/books/') ||
      /^\/books\/privacy-policy(?:\/|$)/.test(location.pathname) ||
      window.booksPinterestSaveLoaded) return;
  window.booksPinterestSaveLoaded = true;

  function init() {
    const images = document.querySelectorAll('img');
    if (!images.length) return;
    const canonical = document.querySelector('link[rel="canonical"]');
    const pageUrl = new URL(canonical?.href || location.href);
    pageUrl.hash = '';
    pageUrl.search = '';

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
