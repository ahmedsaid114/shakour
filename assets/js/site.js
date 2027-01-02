/* SHAKOUR — site behaviour
   language switch · bar · menu · grid filter · year */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;

  /* ---------------- language ---------------- */
  function applyLang(lang, remember) {
    var isAr = lang === 'ar';
    root.setAttribute('lang', isAr ? 'ar' : 'en');
    root.setAttribute('dir', isAr ? 'rtl' : 'ltr');

    var titleEn = body.getAttribute('data-title-en');
    var titleAr = body.getAttribute('data-title-ar');
    var descEn = body.getAttribute('data-desc-en');
    var descAr = body.getAttribute('data-desc-ar');
    if (titleEn && titleAr) document.title = isAr ? titleAr : titleEn;
    var d = document.querySelector('meta[name="description"]');
    if (d && descEn && descAr) d.setAttribute('content', isAr ? descAr : descEn);

    document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
      btn.setAttribute('aria-label', isAr ? 'Switch to English' : 'التبديل إلى العربية');
      btn.setAttribute('lang', isAr ? 'en' : 'ar');
      var label = btn.querySelector('[data-lang-label]');
      if (label) label.textContent = isAr ? 'English' : 'العربية';
    });

    if (remember) {
      try { localStorage.setItem('shakour-lang', lang); } catch (e) {}
    }
    writeYear();
  }

  var stored = null;
  try { stored = localStorage.getItem('shakour-lang'); } catch (e) {}
  if (stored === 'ar' || stored === 'en') applyLang(stored, false);

  document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyLang(root.getAttribute('lang') === 'ar' ? 'en' : 'ar', true);
    });
  });

  /* ---------------- bar after the hero ---------------- */
  var bar = document.querySelector('.bar');
  var hero = document.querySelector('.hero');

  function threshold() {
    return hero ? hero.offsetHeight * 0.6 : window.innerHeight * 0.45;
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      if (bar) bar.classList.toggle('is-on', y > threshold());
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- menu ---------------- */
  var menu = document.querySelector('.menu');
  var openBtn = document.querySelector('[data-menu-open]');
  var closeBtn = document.querySelector('[data-menu-close]');

  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && closeBtn) closeBtn.focus();
    if (!open && openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener('click', function () { setMenu(true); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); });
  if (menu) {
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ---------------- shop filters: type and colour ---------------- */
  var grid = document.querySelector('[data-grid]');
  var filters = [].slice.call(document.querySelectorAll('[data-filter]'));
  var swatches = [].slice.call(document.querySelectorAll('[data-colour]'));
  if (grid && (filters.length || swatches.length)) {
    var cards = [].slice.call(grid.querySelectorAll('[data-card]'));
    var countEl = document.querySelector('[data-count]');
    var state = { cat: 'all', colour: '' };
    window.SHAKOUR_FILTERS = state;

    function paintCount(shown) {
      if (!countEl) return;
      var en = countEl.querySelector('.t-en'), arEl = countEl.querySelector('.t-ar');
      if (en) en.textContent = shown + (shown === 1 ? ' piece' : ' pieces');
      if (arEl) arEl.textContent = toAr(shown) + ' قطعة';
    }

    function apply(push) {
      filters.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter') === state.cat ? 'true' : 'false');
      });
      swatches.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-colour') === state.colour ? 'true' : 'false');
      });

      var shown = 0;
      cards.forEach(function (c) {
        var okCat = state.cat === 'all' || c.getAttribute('data-cat') === state.cat;
        var colours = (c.getAttribute('data-colours') || '').toLowerCase().split('|');
        var okColour = !state.colour || colours.indexOf(state.colour.toLowerCase()) !== -1;
        var match = okCat && okColour;
        c.classList.toggle('is-hidden', !match);
        if (match) shown++;
      });

      paintCount(shown);
      document.dispatchEvent(new CustomEvent('shakour:filter'));

      if (push !== false && history.replaceState) {
        var hash = state.cat === 'all' ? '' : '#' + state.cat;
        history.replaceState(null, '', location.pathname + location.search + hash);
      }
    }

    filters.forEach(function (b) {
      b.addEventListener('click', function () {
        state.cat = b.getAttribute('data-filter');
        apply();
      });
    });

    swatches.forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-colour');
        state.colour = state.colour === value ? '' : value;
        apply();
      });
    });

    var hash = (location.hash || '').replace('#', '');
    if (hash && hash !== 'all' && filters.some(function (b) { return b.getAttribute('data-filter') === hash; })) {
      state.cat = hash;
    }
    apply(false);
  }

  /* ---------------- year ---------------- */
  function toAr(v) {
    return String(v).replace(/[0-9]/g, function (d) {
      return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+d];
    });
  }
  function writeYear() {
    var isAr = root.getAttribute('lang') === 'ar';
    var y = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = isAr ? toAr(y) : y;
    });
  }
  writeYear();

  root.classList.remove('no-js');
})();
