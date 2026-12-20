/* BOCS Medical Distribution — site behaviour.
   Search, quote list, catalog filtering, forms and small UI touches.
   Everything degrades gracefully: without JavaScript the pages still read
   top to bottom and every link works. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var DATA = window.BOCS_DATA || { categories: {}, icons: {}, catalog: {}, search: [] };
  var R = window.BOCSRender;
  var page = root.getAttribute('data-page') || 'index';
  var PORTAL = 'https://order.bocsmed.com';
  // Local previews never talk to the live inquiry or content endpoints.
  var PREVIEW = !/(^|\.)bocsmed\.com$/.test(location.hostname);
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function esc(v) { return R.esc(v); }
  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (DATA.icons[name] || '') + '</svg>';
  }
  function param(name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; }
  }

  /* ------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------ */
  $$('[data-theme-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('bocs-theme', next); } catch (e) { /* private mode */ }
    });
  });

  /* ------------------------------------------------------------------
     Header
     ------------------------------------------------------------------ */
  var hdr = $('#hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('is-stuck', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  $$('[data-kbd]').forEach(function (el) { el.textContent = isMac ? '⌘K' : 'Ctrl K'; });

  // Products menu: opens on hover (mouse) or click/keyboard.
  $$('.has-menu').forEach(function (item) {
    var trigger = $('.nav__link', item);
    var timer;
    function set(open) {
      clearTimeout(timer);
      item.classList.toggle('open', open);
      trigger.setAttribute('aria-expanded', String(open));
    }
    trigger.addEventListener('click', function () { set(!item.classList.contains('open')); });
    item.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') set(true); });
    item.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') timer = setTimeout(function () { set(false); }, 160);
    });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) set(false); });
    doc.addEventListener('click', function (e) { if (!item.contains(e.target)) set(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && item.classList.contains('open')) { set(false); trigger.focus(); }
    });
  });

  /* ------------------------------------------------------------------
     Dialogs (search, quote list, mobile menu)
     ------------------------------------------------------------------ */
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    $$('dialog[open]').forEach(function (d) { d.close(); });
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    root.classList.add('has-modal');
  }
  $$('dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', function () { if (!$('dialog[open]')) root.classList.remove('has-modal'); });
    $$('[data-close]', dialog).forEach(function (b) { b.addEventListener('click', function () { dialog.close(); }); });
  });
  var mnav = $('#mnav');
  $$('[data-open-menu]').forEach(function (b) { b.addEventListener('click', function () { openDialog(mnav); }); });

  /* ------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------ */
  var toastEl = $('#toast');
  var toastTimer;
  function toast(message, actionLabel, action) {
    if (!toastEl) return;
    toastEl.innerHTML = icon('check') + '<span>' + esc(message) + '</span>' + (actionLabel ? '<button type="button">' + esc(actionLabel) + '</button>' : '');
    var button = $('button', toastEl);
    if (button) button.addEventListener('click', function () { toastEl.classList.remove('is-on'); action(); });
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 4200);
  }

  /* ------------------------------------------------------------------
     Scroll reveal, card spotlight, count-up
     ------------------------------------------------------------------ */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !REDUCED) {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); revealer.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { revealer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  doc.addEventListener('pointermove', function (e) {
    var el = e.target.closest ? e.target.closest('.spot') : null;
    if (!el) return;
    var r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  $$('[data-count]').forEach(function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (!target || REDUCED || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var start = performance.now();
      (function tick(now) {
        var t = Math.min(1, (now - start) / 1400);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased).toLocaleString('en-US');
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    });
    io.observe(el);
  });

  /* ------------------------------------------------------------------
     Search engine (shared by the search dialog and the Products page)
     ------------------------------------------------------------------ */
  // Buyers' shorthand that does not literally appear in product names.
  var SYNONYMS = {
    cgm: ['sensor', 'glucose monitoring'],
    ppe: ['glove', 'mask', 'gown', 'respirator'],
    glucometer: ['glucose meter'],
    bandage: ['bandage', 'dressing', 'gauze'],
    swab: ['applicator', 'swab'],
    needle: ['needle'],
    sharps: ['sharps', 'needle', 'lancet'],
    wipe: ['wipe', 'prep pad'],
    scrub: ['gown', 'apparel'],
    libre: ['freestyle libre'],
    pump: ['pump', 'pod', 'infusion', 'cartridge']
  };
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function stem(w) { return w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; }
  function words(s) { var n = norm(s); return n ? n.split(' ').map(stem) : []; }
  function near(a, b) { // true when a and b differ by one edit
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return edits + (la - i) + (lb - j) <= 1;
  }
  function index(entry) {
    entry._title = words(entry.t);
    entry._more = words((entry.k || '') + ' ' + (entry.s || ''));
    entry._flat = ' ' + entry._title.join(' ') + ' ';
    return entry;
  }
  function scoreToken(entry, token) {
    var best = 0, i, w;
    for (i = 0; i < entry._title.length; i++) {
      w = entry._title[i];
      if (w === token) best = Math.max(best, 10);
      else if (w.indexOf(token) === 0) best = Math.max(best, 7);
      else if (token.length > 2 && w.indexOf(token) > 0) best = Math.max(best, 4);
      else if (token.length > 4 && near(w, token)) best = Math.max(best, 3);
    }
    if (best < 3) {
      for (i = 0; i < entry._more.length; i++) {
        w = entry._more[i];
        if (w === token) best = Math.max(best, 3);
        else if (token.length > 1 && w.indexOf(token) === 0) best = Math.max(best, 2);
      }
    }
    return best;
  }
  function score(entry, tokens) {
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];
      var best = scoreToken(entry, token);
      var alt = SYNONYMS[token];
      if (alt) {
        for (var a = 0; a < alt.length; a++) {
          var parts = words(alt[a]);
          var sum = 0, ok = true;
          for (var p = 0; p < parts.length; p++) {
            var sc = scoreToken(entry, parts[p]);
            if (!sc) { ok = false; break; }
            sum += sc;
          }
          if (ok) best = Math.max(best, Math.min(6, sum / parts.length));
        }
      }
      if (!best) return 0;
      total += best;
    }
    if (tokens.length > 1 && entry._flat.indexOf(' ' + tokens.join(' ')) !== -1) total += 6;
    return total;
  }
  function highlight(text, tokens) {
    var out = esc(text);
    tokens.forEach(function (t) {
      if (t.length < 2) return;
      out = out.replace(new RegExp('(^|[^a-z0-9&;])(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '$1<mark>$2</mark>');
    });
    return out;
  }

  var staticEntries = DATA.search.map(index);
  var productEntries = [];
  function buildProductEntries() {
    productEntries = [];
    Object.keys(DATA.categories).forEach(function (key) {
      var cat = DATA.categories[key];
      (DATA.catalog[key] || []).forEach(function (p) {
        if (!p || !p.active || !p.name) return;
        productEntries.push(index({
          g: 'Products', t: String(p.name).trim(), s: cat.name, k: [p.sku, p.description].join(' '),
          u: cat.file + '?q=' + encodeURIComponent(String(p.name).trim()) + '#browse', i: cat.icon, cat: key, p: p
        }));
      });
    });
  }
  buildProductEntries();

  function find(query) {
    var tokens = words(query);
    if (!tokens.length) return { tokens: tokens, hits: [] };
    var hits = [];
    productEntries.concat(staticEntries).forEach(function (entry) {
      var sc = score(entry, tokens);
      if (sc) hits.push({ entry: entry, score: sc + (entry.g === 'Products' ? 1 : 0) });
    });
    hits.sort(function (a, b) { return b.score - a.score || a.entry.t.length - b.entry.t.length; });
    return { tokens: tokens, hits: hits };
  }

  /* ------------------------------------------------------------------
     Search dialog
     ------------------------------------------------------------------ */
  var palette = $('#palette');
  var pInput = $('#palette-input');
  var pList = $('#palette-list');
  var pSelected = -1;
  var GROUP_ORDER = ['Products', 'Product groups', 'Categories', 'Quick actions', 'Pages', 'FAQ'];
  var GROUP_LIMIT = { 'Products': 7, 'Product groups': 4, 'Categories': 4, 'Quick actions': 3, 'Pages': 3, 'FAQ': 3 };

  function optionHtml(entry, tokens) {
    var ext = /^https?:/.test(entry.u);
    return '<a class="palette__item" role="option" aria-selected="false" href="' + esc(entry.u) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
      (entry.p && entry.p.image ? '<img class="palette__thumb" src="' + esc(entry.p.image) + '" alt="" loading="lazy">' : '<span class="ico">' + icon(entry.i || 'search') + '</span>') +
      '<span><b>' + (tokens ? highlight(entry.t, tokens) : esc(entry.t)) + '</b><small>' + esc(entry.s || '') + '</small></span>' +
      icon(ext ? 'out' : 'arrow') + '</a>';
  }
  function renderPalette() {
    var query = pInput.value.trim();
    var html = '';
    if (!query) {
      ['Categories', 'Quick actions'].forEach(function (group) {
        html += '<div class="palette__group">' + (group === 'Categories' ? 'Browse categories' : group) + '</div>';
        staticEntries.filter(function (e) { return e.g === group; }).slice(0, 4).forEach(function (e) { html += optionHtml(e); });
      });
    } else {
      var res = find(query);
      var byGroup = {};
      res.hits.forEach(function (h) { (byGroup[h.entry.g] = byGroup[h.entry.g] || []).push(h.entry); });
      var productCount = (byGroup['Products'] || []).length;
      GROUP_ORDER.forEach(function (group) {
        var list = byGroup[group];
        if (!list) return;
        html += '<div class="palette__group">' + group + (group === 'Products' && list.length > GROUP_LIMIT[group] ? ' · ' + list.length + ' matches' : '') + '</div>';
        list.slice(0, GROUP_LIMIT[group]).forEach(function (e) { html += optionHtml(e, res.tokens); });
      });
      if (!res.hits.length) {
        html += '<div class="palette__empty"><span class="ico">' + icon('search') + '</span><p>No listed products match “' + esc(query) + '”.<br>Our supplier network covers over 6,000 SKUs — ask us about it.</p></div>';
      }
      html += '<div class="palette__group">More</div>';
      if (productCount) {
        html += optionHtml({ t: 'See all product results for “' + query + '”', s: productCount + ' matching products', u: 'products.html?q=' + encodeURIComponent(query) + '#search', i: 'search' });
      }
      html += optionHtml({ t: 'Request a quote for “' + query + '”', s: 'Send this to the BOCS team for pricing and availability', u: 'contact.html?inquiry=quote&product=' + encodeURIComponent(query), i: 'tag' });
    }
    pList.innerHTML = html;
    pList.scrollTop = 0;
    selectOption(query ? 0 : -1);
  }
  function selectOption(i) {
    var options = $$('.palette__item', pList);
    if (!options.length) { pSelected = -1; return; }
    pSelected = i < 0 ? -1 : (i + options.length) % options.length;
    options.forEach(function (o, n) { o.setAttribute('aria-selected', String(n === pSelected)); });
    if (pSelected >= 0) options[pSelected].scrollIntoView({ block: 'nearest' });
  }
  function openSearch(prefill) {
    if (!palette) return;
    openDialog(palette);
    pInput.value = prefill || '';
    renderPalette();
    pInput.focus();
  }
  if (palette) {
    pInput.addEventListener('input', renderPalette);
    pInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); selectOption(pSelected + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selectOption(pSelected < 0 ? -1 : pSelected - 1); }
      else if (e.key === 'Enter') {
        var options = $$('.palette__item', pList);
        var chosen = options[pSelected < 0 ? 0 : pSelected];
        if (chosen) { e.preventDefault(); chosen.click(); }
      }
    });
    pList.addEventListener('pointermove', function (e) {
      var option = e.target.closest('.palette__item');
      if (!option) return;
      var n = $$('.palette__item', pList).indexOf(option);
      if (n !== pSelected) { pSelected = n; $$('.palette__item', pList).forEach(function (o, k) { o.setAttribute('aria-selected', String(k === n)); }); }
    });
    pList.addEventListener('click', function (e) {
      var option = e.target.closest('.palette__item');
      if (option) setTimeout(function () { if (palette.open) palette.close(); }, 60);
    });
    $$('[data-open-search]').forEach(function (b) { b.addEventListener('click', function () { openSearch(''); }); });
    doc.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (palette.open) palette.close(); else openSearch(''); }
      else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openSearch(''); }
    });
  }

  /* ------------------------------------------------------------------
     Quote list (kept in this browser only)
     ------------------------------------------------------------------ */
  var QUOTE_KEY = 'bocs-quote';
  var quote = [];
  function loadQuote() {
    try {
      var raw = JSON.parse(localStorage.getItem(QUOTE_KEY) || '[]');
      quote = Array.isArray(raw) ? raw.filter(function (q) { return q && typeof q.name === 'string'; }).slice(0, 200) : [];
    } catch (e) { quote = []; }
  }
  function saveQuote() { try { localStorage.setItem(QUOTE_KEY, JSON.stringify(quote)); } catch (e) { /* storage unavailable */ } }
  function inQuote(name) { return quote.some(function (q) { return q.name === name; }); }
  function quoteText() {
    return quote.map(function (q) { return '- ' + q.name + (q.cat ? ' (' + q.cat + ')' : '') + (q.note ? ' — ' + q.note : ''); }).join('\n');
  }

  var drawer = $('#quote');
  var drawerBody = $('#quote-body');
  var drawerFoot = $('#quote-foot');
  function renderDrawer() {
    if (!drawerBody) return;
    $('#quote-title').textContent = 'Quote list' + (quote.length ? ' · ' + quote.length + (quote.length === 1 ? ' item' : ' items') : '');
    drawerFoot.hidden = !quote.length;
    if (!quote.length) {
      drawerBody.innerHTML = '<div class="drawer__empty"><span class="ico">' + icon('list') + '</span><p><b style="color:var(--text)">Your quote list is empty</b><br>Add products from any category, then send one request for pricing and availability.</p><a class="btn btn--ghost btn--sm" href="products.html#search">Browse products' + icon('arrow', 'icon--go') + '</a></div>';
      return;
    }
    drawerBody.innerHTML = quote.map(function (q, i) {
      return '<div class="qitem"><div><b>' + esc(q.name) + '</b><small>' + esc(q.cat || '') + '</small></div>' +
        '<button type="button" data-quote-remove="' + i + '" aria-label="Remove ' + esc(q.name) + '">' + icon('trash') + '</button>' +
        '<input type="text" data-quote-note="' + i + '" value="' + esc(q.note || '') + '" placeholder="Quantity, brand or notes (optional)" aria-label="Quantity or notes for ' + esc(q.name) + '" maxlength="140"></div>';
    }).join('');
  }
  function syncQuote(skipDrawer) {
    $$('[data-quote-count]').forEach(function (el) { el.textContent = quote.length; el.hidden = !quote.length; });
    $$('[data-add-quote]').forEach(function (b) {
      var on = inQuote(b.getAttribute('data-add-quote'));
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (!skipDrawer) renderDrawer();
    renderQuoteSummary();
  }
  function renderQuoteSummary() {
    var box = $('[data-quote-summary]');
    if (!box) return;
    box.hidden = !quote.length;
    if (!quote.length) return;
    $('[data-quote-summary-title]', box).textContent = 'Included with this inquiry · ' + quote.length + (quote.length === 1 ? ' item' : ' items') + ' from your quote list';
    $('[data-quote-summary-items]', box).innerHTML = quote.map(function (q) {
      return '<li class="chip">' + esc(q.name) + (q.note ? ' — ' + esc(q.note) : '') + '</li>';
    }).join('');
  }

  doc.addEventListener('click', function (e) {
    var add = e.target.closest ? e.target.closest('[data-add-quote]') : null;
    if (add) {
      var name = add.getAttribute('data-add-quote');
      if (inQuote(name)) {
        quote = quote.filter(function (q) { return q.name !== name; });
        saveQuote(); syncQuote();
        toast('Removed from your quote list');
      } else {
        quote.push({ name: name, cat: add.getAttribute('data-cat') || '', note: '' });
        saveQuote(); syncQuote();
        toast('Added to your quote list', 'View list (' + quote.length + ')', function () { openDialog(drawer); });
      }
      return;
    }
    var opener = e.target.closest ? e.target.closest('[data-open-quote]') : null;
    if (opener) { renderDrawer(); openDialog(drawer); return; }
    var remove = e.target.closest ? e.target.closest('[data-quote-remove]') : null;
    if (remove) { quote.splice(parseInt(remove.getAttribute('data-quote-remove'), 10), 1); saveQuote(); syncQuote(); return; }
    if (e.target.closest && e.target.closest('[data-quote-clear]')) { quote = []; saveQuote(); syncQuote(); }
  });
  if (drawerBody) {
    drawerBody.addEventListener('input', function (e) {
      var i = e.target.getAttribute && e.target.getAttribute('data-quote-note');
      if (i === null || i === undefined || !quote[i]) return;
      quote[i].note = e.target.value.trim();
      saveQuote(); syncQuote(true);
    });
  }
  window.addEventListener('storage', function (e) { if (e.key === QUOTE_KEY) { loadQuote(); syncQuote(); } });
  loadQuote();

  /* ------------------------------------------------------------------
     Category pages: filter within the category
     ------------------------------------------------------------------ */
  var filterInput = $('#product-search');
  function applyFilter() {
    if (!filterInput) return;
    var tokens = words(filterInput.value);
    var items = $$('[data-filter-item]');
    var shown = 0, shownProducts = 0, shownGroups = 0;
    items.forEach(function (el) {
      var text = ' ' + words(el.getAttribute('data-text')).join(' ') + ' ';
      var ok = tokens.every(function (t) { return text.indexOf(t) !== -1; });
      el.hidden = !ok;
      if (ok) { shown++; if (el.classList.contains('prod')) shownProducts++; else shownGroups++; }
    });
    var groups = $('[data-groups]');
    var head = $('[data-products-head]');
    var list = $('[data-products]');
    if (groups) groups.hidden = !shownGroups;
    var gh = $('[data-groups-head]'); if (gh) gh.hidden = !shownGroups;
    if (head) head.hidden = !shownProducts;
    if (list) list.hidden = !shownProducts;
    var empty = $('[data-filter-empty]');
    if (empty) empty.hidden = shown > 0;
    $$('[data-filter-clear]').forEach(function (b) { if (b.classList.contains('finder__clear')) b.hidden = !filterInput.value; });
    var count = $('[data-filter-count]');
    if (count) count.textContent = tokens.length ? shown + (shown === 1 ? ' match' : ' matches') + ' of ' + items.length : $$('.prod[data-filter-item]').length + ' products';
  }
  if (filterInput) {
    filterInput.addEventListener('input', applyFilter);
    $$('[data-filter-clear]').forEach(function (b) {
      b.addEventListener('click', function () { filterInput.value = ''; applyFilter(); filterInput.focus(); });
    });
    if (param('q')) filterInput.value = param('q');
    applyFilter();
  }

  /* ------------------------------------------------------------------
     Products page: search across every category
     ------------------------------------------------------------------ */
  var catalogInput = $('#catalog-search');
  var catalogResults = $('[data-catalog-results]');
  var catalogBrowse = $('[data-catalog-browse]');
  var catalogCount = $('[data-catalog-count]');
  var catalogCountDefault = catalogCount ? catalogCount.textContent : '';
  function renderCatalogSearch() {
    if (!catalogInput) return;
    var query = catalogInput.value.trim();
    $$('[data-catalog-clear]').forEach(function (b) { b.hidden = !query; });
    try {
      var url = new URL(location.href);
      if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
      history.replaceState(null, '', url);
    } catch (e) { /* file:// in some browsers */ }
    if (!query) {
      catalogResults.hidden = true; catalogResults.innerHTML = '';
      catalogBrowse.hidden = false;
      catalogCount.textContent = catalogCountDefault;
      return;
    }
    var res = find(query);
    var perCat = {};
    var total = 0;
    res.hits.forEach(function (h) {
      var e = h.entry;
      var key = e.cat;
      if (!key && e.g === 'Product groups') {
        key = Object.keys(DATA.categories).filter(function (k) { return e.u.indexOf(DATA.categories[k].file) === 0; })[0];
      }
      if (!key || e.g !== 'Products') return;
      (perCat[key] = perCat[key] || []).push(e);
      total++;
    });
    var html = '';
    Object.keys(DATA.categories).forEach(function (key) {
      var list = perCat[key];
      if (!list) return;
      var cat = DATA.categories[key];
      html += '<div class="sub"><h3>' + esc(cat.name) + '</h3><span>' + list.length + (list.length === 1 ? ' match' : ' matches') +
        ' · <a href="' + cat.file + '?q=' + encodeURIComponent(query) + '#browse">Open category</a></span></div><ul class="prods">';
      list.forEach(function (e) {
        if (e.g === 'Products') html += R.product(e.p, cat.name);
        else {
          html += '<li class="prod prod--group"><span><span class="prod__name">' + esc(e.t) + '</span><span class="prod__meta">Product group</span></span>' + R.addButton(e.t, cat.name) + '</li>';
        }
      });
      html += '</ul>';
    });
    if (!total) {
      html = '<div class="empty" style="margin-top:26px"><span class="ico">' + icon('search') + '</span>' +
        '<p>No listed products match “' + esc(query) + '”.<br>Our supplier network covers over 6,000 SKUs, so we may still be able to source it.</p>' +
        '<div class="actions"><a class="btn btn--primary btn--sm" href="contact.html?inquiry=quote&amp;product=' + encodeURIComponent(query) + '">Request a quote for “' + esc(query) + '”' + icon('arrow', 'icon--go') + '</a>' +
        '<a class="btn btn--ghost btn--sm" href="' + PORTAL + '" target="_blank" rel="noopener noreferrer">Customer Portal' + icon('out', 'icon--out') + '</a></div></div>';
    } else {
      html += '<p class="fine" style="margin-top:22px">Don’t see the exact item? <a class="link" style="font-size:inherit" href="contact.html?inquiry=quote&amp;product=' + encodeURIComponent(query) + '">Request a quote for “' + esc(query) + '”</a></p>';
    }
    catalogResults.innerHTML = html;
    catalogResults.hidden = false;
    catalogBrowse.hidden = true;
    catalogCount.textContent = total + (total === 1 ? ' result' : ' results') + ' for “' + query + '”';
    syncQuote(true);
  }
  if (catalogInput) {
    catalogInput.addEventListener('input', renderCatalogSearch);
    $$('[data-catalog-clear]').forEach(function (b) {
      b.addEventListener('click', function () { catalogInput.value = ''; renderCatalogSearch(); catalogInput.focus(); });
    });
    $$('[data-suggest]').forEach(function (b) {
      b.addEventListener('click', function () { catalogInput.value = b.getAttribute('data-suggest'); renderCatalogSearch(); });
    });
    if (param('q')) { catalogInput.value = param('q'); renderCatalogSearch(); }
  }

  /* ------------------------------------------------------------------
     Catalog data: render "new" / "on sale" lists and, on the live site,
     refresh from the content service so published changes show up.
     ------------------------------------------------------------------ */
  function renderCatalogLists() {
    var list = $('[data-products]');
    if (list) {
      var key = list.getAttribute('data-products');
      var cat = DATA.categories[key];
      var items = (DATA.catalog[key] || []).filter(function (p) { return p && p.active; });
      list.innerHTML = items.map(function (p) { return R.product(p, cat ? cat.name : ''); }).join('');
      applyFilter();
    }
    var updates = $('[data-updates]');
    if (updates) {
      var sale = updates.getAttribute('data-updates') === 'On sale';
      var html = '';
      Object.keys(DATA.categories).forEach(function (k) {
        (DATA.catalog[k] || []).forEach(function (p) {
          if (p && p.active && (sale ? p.onSale : p.isNew)) html += R.product(p, DATA.categories[k].name);
        });
      });
      updates.innerHTML = html;
      updates.hidden = !html;
      var empty = $('[data-updates-empty]');
      if (empty) empty.hidden = !!html;
    }
  }
  if ($('[data-updates]')) renderCatalogLists();

  if (!PREVIEW && ($('[data-products]') || $('[data-updates]') || catalogInput)) {
    fetch('/api/cms?action=content&page=' + encodeURIComponent(page), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (docs) {
        var live = docs && docs.catalog && docs.catalog.content;
        if (!live || typeof live !== 'object') return;
        // Keep the built-in representative photo for items the content service has no image for.
        var photos = {};
        Object.keys(DATA.catalog).forEach(function (k) { (DATA.catalog[k] || []).forEach(function (p) { if (p.image) photos[p.id] = p.image; }); });
        Object.keys(live).forEach(function (k) { (live[k] || []).forEach(function (p) { if (p && !p.image && photos[p.id]) p.image = photos[p.id]; }); });
        DATA.catalog = live;
        buildProductEntries();
        renderCatalogLists();
        if (catalogInput && catalogInput.value) renderCatalogSearch();
        syncQuote(true);
      })
      .catch(function () { /* keep the built-in snapshot */ });
  }

  /* ------------------------------------------------------------------
     FAQ page: search, topics, deep links
     ------------------------------------------------------------------ */
  var faqInput = $('#faq-search');
  var faqTopic = 'all';
  function applyFaq() {
    var tokens = faqInput ? words(faqInput.value) : [];
    var any = false;
    $$('[data-faq-group]').forEach(function (group) {
      var topicOk = faqTopic === 'all' || group.getAttribute('data-faq-group') === faqTopic;
      var visible = 0;
      $$('[data-faq]', group).forEach(function (item) {
        var text = ' ' + words(item.textContent).join(' ') + ' ';
        var ok = topicOk && tokens.every(function (t) { return text.indexOf(t) !== -1; });
        item.hidden = !ok;
        if (ok) visible++;
      });
      group.hidden = !visible;
      if (visible) any = true;
    });
    var empty = $('[data-faq-empty]');
    if (empty) empty.hidden = any;
    $$('.finder__clear[data-faq-clear]').forEach(function (b) { b.hidden = !(faqInput && faqInput.value); });
  }
  if (faqInput) {
    faqInput.addEventListener('input', applyFaq);
    $$('[data-faq-clear]').forEach(function (b) {
      b.addEventListener('click', function () { faqInput.value = ''; applyFaq(); faqInput.focus(); });
    });
    $$('[data-faq-topic]').forEach(function (b) {
      b.addEventListener('click', function () {
        faqTopic = b.getAttribute('data-faq-topic');
        $$('[data-faq-topic]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        applyFaq();
      });
    });
  }
  function openHashTarget() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var target = doc.getElementById(id);
    if (target && target.tagName === 'DETAILS') {
      target.open = true;
      target.scrollIntoView({ block: 'center' });
    }
  }
  window.addEventListener('hashchange', openHashTarget);
  openHashTarget();

  /* ------------------------------------------------------------------
     Forms
     ------------------------------------------------------------------ */
  var MAX_BYTES = 2 * 1024 * 1024;
  var ALLOWED = /\.(csv|xlsx|xls|pdf|doc|docx|txt|jpg|jpeg|png|heic|heif)$/i;
  function fmtSize(bytes) { return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1024 / 1024).toFixed(1) + ' MB'; }
  function selectedFiles(form) {
    var out = [];
    $$('input[type="file"]', form).forEach(function (input) {
      Array.prototype.forEach.call(input.files || [], function (file) { out.push({ file: file, field: input.name, input: input }); });
    });
    return out;
  }
  function renderFiles(form) {
    $$('[data-files]', form).forEach(function (list) {
      var name = list.getAttribute('data-files');
      var input = $$('input[type="file"]', form).filter(function (i) { return i.name === name; })[0];
      var files = Array.prototype.slice.call((input && input.files) || []);
      list.innerHTML = files.map(function (f, i) {
        return '<li><span>' + esc(f.name) + '</span><small>' + fmtSize(f.size) + '</small><button type="button" data-file-remove="' + i + '" data-file-field="' + esc(name) + '" aria-label="Remove ' + esc(f.name) + '" style="display:grid;place-items:center;width:26px;height:26px;border-radius:50%;color:var(--dim)">' + icon('x') + '</button></li>';
      }).join('');
    });
    var meter = $('[data-meter]', form);
    if (meter) {
      var total = selectedFiles(form).reduce(function (sum, x) { return sum + x.file.size; }, 0);
      meter.classList.toggle('is-over', total > MAX_BYTES);
      $('[data-meter-text]', meter).textContent = (total / 1024 / 1024).toFixed(1) + ' MB of 2 MB' + (total > MAX_BYTES ? ' — over the limit' : '');
      $('i b', meter).style.width = Math.min(100, (total / MAX_BYTES) * 100) + '%';
    }
  }
  function setStatus(form, state, message) {
    var status = $('[data-form-status]', form);
    if (!status) return;
    status.setAttribute('data-state', state);
    status.textContent = message;
  }
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result).split(',')[1]); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  $$('form[data-direct-form]').forEach(function (form) {
    form.addEventListener('change', function (e) { if (e.target.type === 'file') renderFiles(form); });
    form.addEventListener('click', function (e) {
      var remove = e.target.closest('[data-file-remove]');
      if (!remove || typeof DataTransfer === 'undefined') return;
      e.preventDefault();
      var input = $$('input[type="file"]', form).filter(function (i) { return i.name === remove.getAttribute('data-file-field'); })[0];
      if (!input) return;
      var keep = new DataTransfer();
      Array.prototype.forEach.call(input.files, function (f, i) { if (i !== parseInt(remove.getAttribute('data-file-remove'), 10)) keep.items.add(f); });
      input.files = keep.files;
      renderFiles(form);
    });
    $$('[data-drop]', form).forEach(function (drop) {
      ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.add('is-over'); }); });
      ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      var button = $('button[type="submit"]', form);
      var type = form.getAttribute('data-direct-form');
      var fields = {};
      new FormData(form).forEach(function (value, key) { if (!(value instanceof File)) fields[key] = String(value).trim(); });

      var files = selectedFiles(form);
      if (type === 'sell' && !fields.Message && !files.some(function (x) { return x.field === 'Inventory list'; })) {
        setStatus(form, 'error', 'Please describe your inventory or attach a product list.');
        $('[name="Message"]', form).focus();
        return;
      }
      var total = files.reduce(function (sum, x) { return sum + x.file.size; }, 0);
      if (files.length > 5 || files.filter(function (x) { return x.field === 'Photos'; }).length > 4 || total > MAX_BYTES) {
        setStatus(form, 'error', 'Please attach at most one inventory list and four photos, with a combined size under 2 MB.');
        return;
      }
      if (files.some(function (x) { return !ALLOWED.test(x.file.name); })) {
        setStatus(form, 'error', 'One or more file types are unsupported.');
        return;
      }

      // Items picked from the catalog travel with the message.
      var includeQuote = type === 'contact' && quote.length;
      if (includeQuote) {
        fields.Message = 'Quote list:\n' + quoteText() + (fields.Message ? '\n\n' + fields.Message : '');
        if (!fields.Product) fields.Product = 'Quote list (' + quote.length + (quote.length === 1 ? ' item)' : ' items)');
      }

      function done() {
        setStatus(form, 'ok', PREVIEW ? 'Preview mode: nothing was sent. On the live site this goes straight to the BOCS team.' : 'Thank you. Your inquiry has been submitted successfully.');
        form.reset();
        renderFiles(form);
        if (includeQuote) { quote = []; saveQuote(); syncQuote(); }
      }

      if (button) button.disabled = true;
      setStatus(form, 'sending', 'Sending your inquiry…');
      Promise.all(files.map(function (x) {
        return readFile(x.file).then(function (content) { return { field: x.field, filename: x.file.name, content: content }; });
      })).then(function (encoded) {
        if (PREVIEW) return new Promise(function (resolve) { setTimeout(resolve, 600); });
        return fetch('/api/inquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formType: type, fields: fields, files: encoded, website: '' })
        }).then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (result) {
            if (!response.ok || !result.ok) throw new Error(result.error || 'Unable to send your inquiry. Please try again later.');
          });
        });
      }).then(done).catch(function (error) {
        setStatus(form, 'error', (error && error.message) || 'Submission failed. Please try again later.');
      }).then(function () { if (button) button.disabled = false; });
    });
  });

  // Deep links into the contact form.
  if (param('inquiry') === 'quote') {
    var typeSelect = $('select[name="Inquiry type"]');
    if (typeSelect) {
      Array.prototype.forEach.call(typeSelect.options, function (o) { if (/custom pricing/i.test(o.textContent)) typeSelect.value = o.value; });
    }
  }
  if (param('product')) {
    var interest = $('#interest');
    if (interest) interest.value = param('product');
  }

  // Home: category index swaps its preview image on hover/focus.
  $$('[data-cat-row]').forEach(function (row) {
    function on() {
      var n = row.getAttribute('data-cat-row');
      $$('[data-cat-row]').forEach(function (r) { r.classList.toggle('is-on', r === row); });
      $$('.catlist__view img').forEach(function (img, i) { img.classList.toggle('is-on', String(i) === n); });
    }
    row.addEventListener('pointerenter', on);
    row.addEventListener('focus', on);
  });

  // Hero search: type out real catalog terms as a prompt.
  var typed = $('[data-typed]');
  if (typed && !REDUCED) {
    var terms = ['nitrile gloves', 'surgical masks', 'gauze pads', 'test strips', 'sterilization pouches', 'surgical gowns'];
    var ti = 0, ci = 0, deleting = false;
    (function type() {
      var term = terms[ti];
      ci += deleting ? -1 : 1;
      typed.textContent = term.slice(0, ci);
      var wait = deleting ? 35 : 75;
      if (!deleting && ci === term.length) { deleting = true; wait = 1700; }
      else if (deleting && ci === 0) { deleting = false; ti = (ti + 1) % terms.length; wait = 350; }
      setTimeout(type, wait);
    })();
  }

  // Statement headline lights up word by word as it scrolls into view.
  $$('[data-scrolltext]').forEach(function (el) {
    if (REDUCED) return;
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part.trim()) { frag.appendChild(doc.createTextNode(part)); return; }
            var w = doc.createElement('span'); w.className = 'w'; w.textContent = part; frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) split(child);
      });
    })(el);
    var ws = $$('.w', el);
    function update() {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh * 0.9 - r.top) / (vh * 0.5)));
      var lit = Math.round(p * ws.length);
      ws.forEach(function (w, i) { w.classList.toggle('is-lit', i < lit); });
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  });

  // Anywhere other than the real domain, label the page as a design preview.
  if (PREVIEW) {
    var tag = doc.createElement('div');
    tag.className = 'preview-tag';
    tag.textContent = 'Design preview — not the live site';
    doc.body.appendChild(tag);
  }

  syncQuote();
})();
