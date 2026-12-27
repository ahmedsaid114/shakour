/* SHAKOUR — motion
   curtain between pages · product entrance · shop grid filtering with FLIP */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- curtain between pages ---------------- */
  var curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  var mark = document.querySelector('.bar__mark svg');
  if (mark) {
    var clone = mark.cloneNode(true);
    clone.removeAttribute('width'); clone.removeAttribute('height');
    clone.classList.add('curtain__mark');
    var svg = clone.tagName.toLowerCase() === 'svg' ? clone : clone.querySelector('svg');
    if (svg) { svg.setAttribute('width', '44'); svg.setAttribute('height', '44'); }
    curtain.appendChild(svg ? svg : clone);
  }
  document.body.appendChild(curtain);

  var cameFromTransition = false;
  try { cameFromTransition = sessionStorage.getItem('shakour-nav') === '1'; sessionStorage.removeItem('shakour-nav'); } catch (e) {}

  if (cameFromTransition && !reduce) {
    root.classList.add('is-entering');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.add('is-ready'); });
    });
    setTimeout(function () { root.classList.remove('is-entering', 'is-ready'); }, 1100);
  }

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      root.classList.remove('is-leaving', 'is-entering', 'is-ready');
      try { sessionStorage.removeItem('shakour-nav'); } catch (err) {}
    }
  });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;

    e.preventDefault();
    if (reduce) { location.href = url.href; return; }
    try { sessionStorage.setItem('shakour-nav', '1'); } catch (err) {}
    root.classList.add('is-leaving');
    setTimeout(function () { location.href = url.href; }, 330);
  });

  /* ---------------- product page entrance ---------------- */
  var product = document.querySelector('.product');
  if (product) {
    requestAnimationFrame(function () {
      setTimeout(function () { product.classList.add('is-in'); }, 60);
    });
  }

  /* ---------------- shop grid filtering ---------------- */
  var grid = document.querySelector('[data-grid]');
  var filters = [].slice.call(document.querySelectorAll('[data-filter]'));
  if (grid && filters.length) {
    var cards = [].slice.call(grid.querySelectorAll('[data-card]'));
    var countEl = document.querySelector('[data-count]');
    var active = 'all';

    function apply(cat, animate) {
      active = cat;
      filters.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter') === cat ? 'true' : 'false');
      });

      var first = [];
      if (animate && !reduce) {
        cards.forEach(function (c) {
          if (!c.classList.contains('is-hidden')) first.push([c, c.getBoundingClientRect()]);
        });
      }

      var shown = 0;
      cards.forEach(function (c) {
        var match = cat === 'all' || c.getAttribute('data-cat') === cat;
        var wasHidden = c.classList.contains('is-hidden');
        if (match) {
          c.classList.remove('is-hidden');
          shown++;
          if (wasHidden) {
            c.classList.add('is-entering');
            setTimeout(function () { c.classList.remove('is-entering'); }, 600);
          }
        } else {
          c.classList.add('is-hidden');
        }
      });

      if (countEl) {
        countEl.textContent = shown + (root.getAttribute('lang') === 'ar' ? ' قطعة' : (shown === 1 ? ' piece' : ' pieces'));
      }

      if (animate && !reduce) {
        grid.classList.add('is-filtering');
        first.forEach(function (pair) {
          var c = pair[0], r0 = pair[1];
          if (c.classList.contains('is-hidden')) return;
          var r1 = c.getBoundingClientRect();
          var dx = r0.left - r1.left, dy = r0.top - r1.top;
          if (!dx && !dy) return;
          if (c.animate) {
            c.animate(
              [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
              { duration: 520, easing: 'cubic-bezier(.22,.61,.24,1)' }
            );
          }
        });
        setTimeout(function () { grid.classList.remove('is-filtering'); }, 560);
      }

      if (history.replaceState) {
        var base = location.pathname + location.search;
        history.replaceState(null, '', cat === 'all' ? base : base + '#' + cat);
      }
    }

    filters.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-filter'), true); });
    });

    var hash = (location.hash || '').replace('#', '');
    if (hash && hash !== 'all') {
      var known = filters.some(function (b) { return b.getAttribute('data-filter') === hash; });
      if (known) apply(hash, false);
    }
  }
})();
