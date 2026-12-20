/* Product markup shared by the build script (Node) and the browser, so the
   list rendered at build time and a list refreshed from the live catalog
   always look the same. */
(function (root) {
  'use strict';

  var MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return MAP[c]; });
  }

  var PLUS = '<svg class="icon icon--plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var CHECK = '<svg class="icon icon--check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  function addButton(name, category) {
    return '<button type="button" class="addq" data-add-quote="' + esc(name) + '" data-cat="' + esc(category) +
      '" aria-pressed="false" aria-label="Add ' + esc(name) + ' to quote list">' + PLUS + CHECK +
      '<span class="addq__off">Add to quote</span><span class="addq__on">Added</span></button>';
  }

  // Only same-site paths and http(s) URLs are accepted for catalog images.
  function safeImage(src) {
    return typeof src === 'string' && !/[\s"'<>\\]/.test(src) &&
      (/^https?:\/\//i.test(src) || (/^\/(?!\/)/.test(src)) || /^assets\//.test(src));
  }

  function product(p, categoryName) {
    var name = String(p.name || '').trim();
    var flags = (p.isNew ? '<span class="flag">New</span>' : '') + (p.onSale ? '<span class="flag">On sale</span>' : '');
    var text = esc([name, p.sku, p.description].join(' ').toLowerCase());
    var sku = p.sku ? '<span class="prod__meta">SKU ' + esc(p.sku) + '</span>' : '';
    var hasImage = safeImage(p.image);

    if (hasImage || p.description) {
      return '<li class="prod prod--rich" data-filter-item data-text="' + text + '">' +
        (hasImage ? '<img src="' + esc(p.image) + '" alt="' + esc(p.alt || name) + '" loading="lazy">' : '') +
        '<div><span class="prod__name">' + esc(name) + flags + '</span>' + sku + '</div>' +
        (p.description ? '<p class="prod__desc">' + esc(p.description) + '</p>' : '') +
        '<div class="prod__row"><span class="prod__meta">' + esc(p.tag || categoryName) + '</span>' + addButton(name, categoryName) + '</div>' +
        '</li>';
    }
    return '<li class="prod" data-filter-item data-text="' + text + '"><span><span class="prod__name">' + esc(name) + flags +
      '</span>' + sku + '</span>' + addButton(name, categoryName) + '</li>';
  }

  root.BOCSRender = { esc: esc, addButton: addButton, product: product };
})(typeof window !== 'undefined' ? window : globalThis);
