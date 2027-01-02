/* ============================================================
   SHAKOUR — the rail
   Garments hang from a gold rod. Drag along the rod, use the arrows
   or the keyboard: the piece in front comes forward full size, its
   neighbours stand behind it, and the details follow.
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.SHAKOUR || {};
  var AR_DIGITS = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  var HANGER = '<svg viewBox="0 0 100 40" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M50 6c0-3 6-3 6 1 0 3-3 3.6-6 5"/><path d="M50 12v8"/>' +
    '<path d="M18 31 50 19l32 12"/><path d="M18 31v5"/><path d="M82 31v5"/></svg>';
  var CLIP = '<svg viewBox="0 0 40 44" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M20 2v8"/><path d="M20 10a5 5 0 0 0-5 5v2h10v-2a5 5 0 0 0-5-5z"/>' +
    '<rect x="12" y="17" width="16" height="13" rx="1.5"/><path d="M14 30v6M26 30v6"/></svg>';

  function ar() { return document.documentElement.getAttribute('lang') === 'ar'; }
  function rtl() { return document.documentElement.getAttribute('dir') === 'rtl'; }
  function arNum(v) { return String(v).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; }); }
  function num(v) { return ar() ? arNum(v) : String(v); }
  function pad(v) { return (v < 10 ? '0' : '') + v; }
  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }
  function bi(cls, en, arText) {
    var n = el('span', cls);
    var a = el('span', 't-en'); a.textContent = en; n.appendChild(a);
    var b = el('span', 't-ar'); b.textContent = arText; n.appendChild(b);
    return n;
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the shop's filter bar narrows the rail without touching its behaviour */
  function activeFilter() {
    return window.SHAKOUR_FILTERS || { cat: 'all', colour: '' };
  }
  function passes(p) {
    var f = activeFilter();
    if (f.cat && f.cat !== 'all' && p.cat !== f.cat) return false;
    if (f.colour) {
      var want = String(f.colour).toLowerCase();
      var hit = (p.colors || []).some(function (c) {
        return String(c.en || '').toLowerCase() === want || String(c.hex || '').toLowerCase() === want;
      });
      if (!hit) return false;
    }
    return true;
  }

  /* which pieces a rail shows */
  function select(set, root) {
    var pieces = (DATA.pieces || []).filter(passes);
    var looks = (DATA.looks || []).slice();
    if (set === 'looks') return looks;
    if (set && set.indexOf('related:') === 0) {
      var bits = set.split(':');
      var cat = bits[1], slug = bits[2];
      var same = pieces.filter(function (p) { return p.cat === cat && p.slug !== slug; });
      var rest = pieces.filter(function (p) { return p.cat !== cat; });
      return same.concat(rest).slice(0, 14);
    }
    if (set === 'selection') {
      var picks = [0, 4, 9, 13, 16, 20, 25, 28, 30, 34, 38, 42];
      return picks.map(function (i) { return pieces[i]; }).filter(Boolean);
    }
    if (set === 'tees' || set === 'hoodies' || set === 'trousers') {
      return pieces.filter(function (p) { return p.cat === set; });
    }
    return pieces;
  }

  function buildRail(root) {
    var set = root.getAttribute('data-rail') || 'all';
    var base = root.getAttribute('data-root') || '';
    var items = [];

    var stage = root.querySelector('[data-rail-stage]');
    var track = root.querySelector('[data-rail-track]');
    var panel = root.querySelector('[data-rail-panel]');
    var countEl = root.querySelector('[data-rail-count]');
    var progress = root.querySelector('[data-rail-progress]');
    var prevBtn = root.querySelector('[data-rail-prev]');
    var nextBtn = root.querySelector('[data-rail-next]');
    if (!stage || !track) return;

    var nodes = [];
    var index = 0;

    function build() {
      items = select(set, base);
      nodes.length = 0;
      track.innerHTML = '';
      if (panel) panel.innerHTML = '';
      index = 0;
      if (!items.length) {
        if (countEl) countEl.textContent = '0 / 0';
        if (progress) progress.style.width = '0%';
        return;
      }
      items.forEach(function (item, i) {
      var b = el('button', 'rail__piece');
      b.type = 'button';
      b.setAttribute('data-i', i);
      b.setAttribute('aria-label', item.nameEn + ' — ' + item.nameAr);

      var isPrint = item.kind === 'look';
      if (isPrint) b.classList.add('rail__piece--print');
      var hanger = el('span', 'rail__hanger');
      hanger.innerHTML = isPrint ? CLIP : HANGER;
      b.appendChild(hanger);

      var fig = el('span', 'rail__figure');
      var img = document.createElement('img');
      img.src = base + item.image;
      img.alt = item.nameEn;
      img.loading = i < 4 ? 'eager' : 'lazy';
      img.draggable = false;
      img.decoding = 'async';
      fig.appendChild(img);
      b.appendChild(fig);

      b.addEventListener('click', function () {
        if (i === index) {
          if (item.href) location.href = base + item.href;
          return;
        }
        go(i);
      });
      track.appendChild(b);
      nodes.push(b);
      });
    }

    build();

    function step() {
      var pw = nodes[0] ? nodes[0].offsetWidth : 240;
      var factor = window.innerWidth <= 900 ? 0.68 : 0.66;
      return Math.max(80, pw * factor);
    }

    function paint(animate) {
      if (!nodes.length) return;
      var s = step();
      stage.style.setProperty('--step', s + 'px');
      var max = nodes.length - 1;
      nodes.forEach(function (node, i) {
        var x = i - index;
        var ax = Math.abs(x);
        var sc = 1 / (1 + 0.38 * ax);
        var op = Math.max(0, 1 / (1 + 1.5 * ax));
        node.style.setProperty('--x', x.toFixed(3));
        node.style.setProperty('--sc', sc.toFixed(3));
        node.style.setProperty('--op', op.toFixed(3));
        node.style.setProperty('--z', String(100 - Math.round(ax * 10)));
        node.classList.toggle('is-front', x === 0);
        node.setAttribute('aria-current', x === 0 ? 'true' : 'false');
        node.tabIndex = x === 0 ? 0 : -1;
      });
      if (countEl) countEl.textContent = num(pad(index + 1)) + ' / ' + num(nodes.length);
      if (progress) {
        var w = 100 / nodes.length;
        progress.style.width = w + '%';
        progress.style.insetInlineStart = (index * w) + '%';
      }
      if (prevBtn) prevBtn.disabled = index === 0;
      if (nextBtn) nextBtn.disabled = index === max;
      write(items[index], animate);
    }

    function write(item, animate) {
      if (!panel || !item) return;
      var paintPanel = function () {
        panel.innerHTML = '';
        if (item.kind === 'look') {
          panel.appendChild(bi('rail__cat', 'Full look', 'لوك كامل'));
          var h = el('h3', 'rail__name');
          h.appendChild(bi('', item.nameEn, item.nameAr));
          panel.appendChild(h);
          if (item.noteEn) panel.appendChild(bi('rail__desc', item.noteEn, item.noteAr));
          var list = el('ul', 'pieces');
          (item.pieces || []).forEach(function (p) {
            var li = el('li');
            var a = document.createElement('a');
            a.href = base + p.href;
            a.appendChild(bi('pieces__name', p.nameEn, p.nameAr));
            li.appendChild(a);
            list.appendChild(li);
          });
          panel.appendChild(list);
          var cta = el('div', 'rail__cta');
          var open = document.createElement('a');
          open.className = 'link link--gold';
          open.href = base + item.href;
          open.appendChild(bi('', 'Open the look', 'افتح اللوك'));
          var arr = el('span', 'arrow'); arr.textContent = '→';
          open.appendChild(arr);
          cta.appendChild(open);
          panel.appendChild(cta);
          return;
        }
        panel.appendChild(bi('rail__cat', item.catEn, item.catAr));
        var name = el('h3', 'rail__name');
        name.appendChild(bi('', item.nameEn, item.nameAr));
        panel.appendChild(name);
        panel.appendChild(bi('rail__desc', item.descEn, item.descAr));

        var spec = el('div', 'rail__spec');
        [['Fabric', 'القماش', item.fabricEn, item.fabricAr], ['Fit', 'القصة', item.fitEn, item.fitAr]].forEach(function (row) {
          var line = el('span');
          var e = el('span', 't-en');
          e.innerHTML = row[0] + ': <b></b>';
          e.querySelector('b').textContent = row[2];
          var a2 = el('span', 't-ar');
          a2.innerHTML = row[1] + ': <b></b>';
          a2.querySelector('b').textContent = row[3];
          line.appendChild(e); line.appendChild(a2);
          spec.appendChild(line);
        });
        panel.appendChild(spec);

        if (item.colors && item.colors.length) {
          var colours = el('div', 'rail__colors');
          item.colors.forEach(function (c) {
            var d = el('span', 'rail__dot');
            d.style.background = c.hex;
            d.title = c.en + ' / ' + c.ar;
            colours.appendChild(d);
            colours.appendChild(bi('rail__color-name', c.en, c.ar));
          });
          panel.appendChild(colours);
        }

        var cta2 = el('div', 'rail__cta');
        var off = el('span', 'btn btn--gold is-off');
        off.setAttribute('aria-disabled', 'true');
        off.appendChild(bi('', 'Ordering not open yet', 'الأوردر لسه مقفول'));
        cta2.appendChild(off);
        var link = document.createElement('a');
        link.className = 'link link--gold';
        link.href = base + item.href;
        link.appendChild(bi('', 'Open the piece', 'افتح القطعة'));
        var ar2 = el('span', 'arrow'); ar2.textContent = '→';
        link.appendChild(ar2);
        cta2.appendChild(link);
        panel.appendChild(cta2);
      };

      if (animate && !reduce) {
        panel.classList.add('is-swapping');
        setTimeout(function () { paintPanel(); panel.classList.remove('is-swapping'); }, 140);
      } else {
        paintPanel();
      }
    }

    function go(i, animate) {
      index = Math.max(0, Math.min(nodes.length - 1, i));
      paint(animate !== false);
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); });

    /* drag along the rod */
    var startX = null, startIndex = 0, moved = 0;
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      startX = e.clientX; startIndex = index; moved = 0;
      stage.classList.add('is-dragging');
      root.classList.add('is-dragging');
      if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    stage.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      moved = Math.abs(dx);
      var s = step();
      var raw = startIndex - dx / s;
      var max = nodes.length - 1;
      raw = Math.max(-0.6, Math.min(max + 0.6, raw));
      index = raw;
      var live = Math.round(raw);
      nodes.forEach(function (node, i) {
        var x = i - raw;
        var ax = Math.abs(x);
        node.style.setProperty('--x', x.toFixed(3));
        node.style.setProperty('--sc', (1 / (1 + 0.38 * ax)).toFixed(3));
        node.style.setProperty('--op', Math.max(0, 1 / (1 + 1.5 * ax)).toFixed(3));
        node.style.setProperty('--z', String(100 - Math.round(ax * 10)));
        node.classList.toggle('is-front', Math.abs(x) < 0.5);
      });
      void live;
    });
    function endDrag() {
      if (startX === null) return;
      stage.classList.remove('is-dragging');
      root.classList.remove('is-dragging');
      var target = Math.round(index);
      startX = null;
      go(target);
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('pointerleave', function () { if (startX !== null) endDrag(); });

    /* horizontal wheel / trackpad */
    stage.addEventListener('wheel', function (e) {
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
      if (!d) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      go(index + (d * (rtl() ? -1 : 1) > 0 ? 1 : -1));
      setTimeout(function () { wheelLock = false; }, 260);
    }, { passive: false });
    var wheelLock = false;

    /* keyboard */
    root.addEventListener('keydown', function (e) {
      var dir = rtl() ? -1 : 1;
      if (e.key === 'ArrowRight') { go(index + dir); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(index - dir); e.preventDefault(); }
    });

    /* language switch redraws the column */
    document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
      btn.addEventListener('click', function () { setTimeout(function () { paint(false); }, 0); });
    });

    window.addEventListener('resize', function () { paint(false); });

    /* the filter bar asks every rail on the page to redraw */
    root.__railRender = function () { build(); paint(false); };
    document.addEventListener('shakour:filter', root.__railRender);

    paint(false);
  }

  function init() {
    document.querySelectorAll('[data-rail]').forEach(buildRail);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
