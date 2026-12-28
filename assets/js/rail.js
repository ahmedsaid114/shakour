/* SHAKOUR — the rail
   garments hanging from a gold rod: drag, arrows or a click on a neighbour
   slides the next one forward, and the details column follows it. */
(function () {
  'use strict';

  var root = document.querySelector('[data-rail]');
  if (!root) return;

  var dataEl = document.querySelector('[data-rail-data]');
  var pieces = [];
  try { pieces = dataEl ? JSON.parse(dataEl.textContent) : []; } catch (e) { pieces = []; }
  if (!pieces.length) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var track = root.querySelector('[data-rail-track]');
  var nodes = [].slice.call(root.querySelectorAll('[data-rail-piece]'));
  var panel = root.querySelector('[data-rail-panel]');
  var chips = [].slice.call(root.querySelectorAll('[data-rail-chip]'));
  var progress = root.querySelector('[data-rail-progress]');
  var prevBtn = root.querySelector('[data-rail-prev]');
  var nextBtn = root.querySelector('[data-rail-next]');

  var index = 0;
  var visible = nodes.slice();

  /* the chip counts are printed server-side in latin digits; keep the number
     and re-write it in whatever script the page is reading in */
  var chipCounts = chips.map(function (c) {
    var n = c.querySelector('.rail__chip-n');
    return n ? { node: n, latin: (n.textContent || '').trim() } : null;
  });

  function ar() { return document.documentElement.getAttribute('lang') === 'ar'; }
  function rtl() { return document.documentElement.getAttribute('dir') === 'rtl'; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function paint(animate) {
    visible.forEach(function (node, i) {
      var offset = i - index;
      node.style.setProperty('--offset', offset);
      node.style.setProperty('--abs', Math.abs(offset));
      node.classList.toggle('is-front', offset === 0);
      node.setAttribute('aria-hidden', offset === 0 ? 'false' : 'true');
      node.tabIndex = offset === 0 ? 0 : -1;
    });
    if (progress) {
      var pct = visible.length > 1 ? (index + 1) / visible.length * 100 : 100;
      progress.style.width = pct.toFixed(2) + '%';
    }
    chipCounts.forEach(function (c) {
      if (c) c.node.textContent = ar() ? arDigits(c.latin) : c.latin;
    });
    fill(animate);
  }

  function fill(animate) {
    var p = pieces[visible[index] ? visible[index].getAttribute('data-index') : index];
    if (!p || !panel) return;
    if (animate && !reduce) {
      panel.classList.add('is-swapping');
      setTimeout(function () { write(p); panel.classList.remove('is-swapping'); }, 170);
    } else {
      write(p);
    }
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  var AR_DIGITS = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  /* any string of latin digits to arabic-indic, comma to the arabic separator */
  function arDigits(v) {
    return String(v).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; }).replace(/,/g, '\u066C');
  }
  function arNum(n) { return arDigits(n); }

  function write(p) {
    panel.innerHTML = '';

    /* the counter reads against whatever the chips are showing, not the whole range */
    var pos = index + 1, of = visible.length;
    var counter = ar() ? (arNum(pos) + ' / ' + arNum(of)) : (pad2(pos) + ' / ' + of);
    panel.appendChild(el('p', 'rail__dept', (ar() ? p.catAr : p.catEn) + ' — ' + counter));

    var h = el('h3', 'rail__name');
    h.appendChild(el('span', 't-en', p.nameEn));
    h.appendChild(el('span', 't-ar', p.nameAr));
    panel.appendChild(h);

    var price = el('p', 'rail__price');
    price.appendChild(el('span', 't-en', p.priceEn));
    price.appendChild(el('span', 't-ar', ar() ? arDigits(p.priceAr) : p.priceAr));
    var note = el('span', 'price-note');
    note.appendChild(el('span', 't-en', 'indicative'));
    note.appendChild(el('span', 't-ar', 'سعر مبدئي'));
    price.appendChild(note);
    panel.appendChild(price);

    var desc = el('p', 'rail__desc');
    desc.appendChild(el('span', 't-en', p.descEn));
    desc.appendChild(el('span', 't-ar', p.descAr));
    panel.appendChild(desc);

    var sw = el('div', 'rail__swatches');
    p.colors.forEach(function (c) {
      var s = el('span', 'rail__swatch');
      s.style.background = c.hex;
      s.title = c.en + ' / ' + c.ar;
      sw.appendChild(s);
    });
    panel.appendChild(sw);

    var spec = el('dl', 'rail__spec');
    [['Fabric', 'القماش', p.fabricEn, p.fabricAr], ['Fit', 'القصة', p.fitEn, p.fitAr]].forEach(function (row) {
      var d = el('span');
      var t = el('span', 't-en');
      t.innerHTML = row[0] + ': <b>' + row[2] + '</b>';
      var ta = el('span', 't-ar');
      ta.innerHTML = row[1] + ': <b>' + row[3] + '</b>';
      d.appendChild(t); d.appendChild(ta);
      spec.appendChild(d);
    });
    panel.appendChild(spec);

    var cta = el('div', 'rail__cta');
    var off = el('span', 'btn btn--gold is-off');
    off.setAttribute('aria-disabled', 'true');
    off.appendChild(el('span', 't-en', 'Ordering not open yet'));
    off.appendChild(el('span', 't-ar', 'الأوردر لسه مقفول'));
    cta.appendChild(off);
    var link = el('a', 'link link--gold');
    link.href = p.href;
    link.appendChild(el('span', 't-en', 'Open the piece'));
    link.appendChild(el('span', 't-ar', 'افتح القطعة'));
    var arrow = el('span', 'arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    link.appendChild(arrow);
    cta.appendChild(link);
    panel.appendChild(cta);
  }

  function go(i) {
    index = Math.max(0, Math.min(visible.length - 1, i));
    paint(true);
  }
  function step(dir) { go(index + dir); }

  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

  nodes.forEach(function (node) {
    node.addEventListener('click', function () {
      if (node.classList.contains('is-front')) {
        var p = pieces[parseInt(node.getAttribute('data-index'), 10)];
        if (p && p.href) location.href = p.href;
        return;
      }
      var pos = visible.indexOf(node);
      if (pos > -1) go(pos);
    });
  });

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var cat = chip.getAttribute('data-rail-chip');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      visible = nodes.filter(function (n) { return cat === 'all' || n.getAttribute('data-cat') === cat; });
      nodes.forEach(function (n) { n.classList.toggle('is-hidden', visible.indexOf(n) === -1); });
      index = 0;
      paint(true);
    });
  });

  /* drag / swipe along the rail */
  var startX = null, moved = 0;
  root.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button[data-rail-chip]') || e.target.closest('[data-rail-panel]')) return;
    startX = e.clientX; moved = 0;
    root.classList.add('is-grabbing');
  });
  root.addEventListener('pointermove', function (e) { if (startX !== null) moved = e.clientX - startX; });
  root.addEventListener('pointerup', function () {
    if (startX === null) return;
    var dir = rtl() ? -1 : 1;
    if (Math.abs(moved) > 40) step(moved * dir < 0 ? 1 : -1);
    startX = null;
    root.classList.remove('is-grabbing');
  });
  root.addEventListener('pointercancel', function () { startX = null; root.classList.remove('is-grabbing'); });

  root.addEventListener('keydown', function (e) {
    var dir = rtl() ? -1 : 1;
    if (e.key === 'ArrowRight') { step(dir); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-dir); e.preventDefault(); }
  });
  root.setAttribute('tabindex', '0');

  document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
    btn.addEventListener('click', function () { setTimeout(function () { paint(false); }, 0); });
  });

  paint(false);
})();
