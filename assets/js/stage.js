/* SHAKOUR — the rack at the top of the shop.
   A turning carousel: the pieces revolve past the centre, the one in front is
   full size and its neighbours recede. It turns on its own at the reel's pace,
   it can be dragged, and it settles on the nearest piece instead of spinning
   forever. Colours are named on the tag, never painted onto the photograph. */
(function () {
  'use strict';

  var DATA = window.SHAKOUR || {};
  var PIECES = DATA.pieces || [];
  var AR_DIGITS = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  /* keep the rack clear of the masthead at every width */
  var mast = document.querySelector('.masthead');
  function setMast() {
    if (!mast) return;
    var h = Math.round(mast.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--mast-h', h + 'px');
  }
  setMast();
  window.addEventListener('resize', setMast);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setMast);

  var root = document.querySelector('[data-stage]');
  var CUT = (root && root.getAttribute('data-cutouts')) || '/assets/img/cutouts/';
  if (!root || !PIECES.length) return;

  var rack = root.querySelector('[data-stage-rack]');
  var numEl = root.querySelector('[data-stage-num]');
  var prevBtn = root.querySelector('[data-stage-prev]');
  var nextBtn = root.querySelector('[data-stage-next]');

  var VISIBLE = 5;              // pieces kept in the ring
  var STEP_MS = 2300;           // one piece every 2.3s, the reel's pace
  var EASE_MS = 900;            // how long each turn takes
  var AUTO_AFTER = 6000;        // the rack rests this long after a touch

  var pos = 0;                  // continuous position, in pieces
  var target = 0;
  var nodes = [];
  var dragging = false, startX = 0, startPos = 0, lastX = 0, lastT = 0, velocity = 0;
  var lastTouch = -6000, autoTimer = null;

  function ar() { return document.documentElement.getAttribute('lang') === 'ar'; }
  function arNum(v) { return String(v).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; }); }
  function num(v) { return ar() ? arNum(v) : String(v); }
  function pad(v) { return (v < 10 ? '0' : '') + v; }
  function mod(n, m) { return ((n % m) + m) % m; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function spacing() { return Math.max(120, Math.min(250, rack.clientWidth / 5.7)); }

  function build() {
    rack.innerHTML = '';
    nodes = [];
    for (var k = 0; k < VISIBLE; k++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ring__piece';
      b.setAttribute('data-k', k);

      var hanger = document.createElement('span');
      hanger.className = 'ring__hanger';
      hanger.innerHTML = '<svg viewBox="0 0 100 40" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M50 6c0-3 6-3 6 1 0 3-3 3.6-6 5"/><path d="M50 12v8"/><path d="M18 31 50 19l32 12"/><path d="M18 31v5"/><path d="M82 31v5"/></svg>';
      b.appendChild(hanger);

      var fig = document.createElement('span');
      fig.className = 'ring__figure';
      var img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      fig.appendChild(img);
      b.appendChild(fig);

      var tag = document.createElement('span');
      tag.className = 'ring__tag';
      tag.innerHTML = '<span class="ring__tagName"></span><span class="ring__tagDots"></span>';
      b.appendChild(tag);

      rack.appendChild(b);
      nodes.push({ el: b, img: img, name: tag.querySelector('.ring__tagName'), dots: tag.querySelector('.ring__tagDots'), piece: null, k: k });
    }
    paint();
  }

  function paint() {
    var sp = spacing();
    var centre = Math.round(pos);
    var rtl = document.documentElement.getAttribute('dir') === 'rtl' ? -1 : 1;

    nodes.forEach(function (n) {
      var i = centre + (n.k - Math.floor(VISIBLE / 2));
      var piece = PIECES[mod(i, PIECES.length)];
      if (n.piece !== piece) {
        n.piece = piece;
        /* the rack shows the garment itself, whole, as the reel does; the worn
           photograph is a torso crop, so it belongs in the focused view only */
        var flat = CUT + piece.slug + '.png';
        n.img.onerror = function () { n.img.onerror = null; n.img.src = piece.still.replace(/\.jpg$/, '-flat.jpg'); };
        n.img.src = flat;
        n.img.alt = piece.nameEn;
        n.name.textContent = ar() ? piece.nameAr : piece.nameEn;
        n.dots.innerHTML = '';
        (piece.colors || []).slice(0, 4).forEach(function (c) {
          var d = document.createElement('span');
          d.className = 'ring__dot';
          d.style.background = c.hex;
          d.title = c.en + ' / ' + c.ar;
          n.dots.appendChild(d);
        });
        n.el.setAttribute('aria-label', piece.nameEn);
      }

      var x = (i - pos) * rtl;
      var ax = Math.abs(x);
      var sc = 1 / (1 + 0.12 * ax * ax);
      var op = Math.max(0.42, 1 - 0.13 * ax);
      n.el.style.transform = 'translate3d(calc(' + (x * sp).toFixed(2) + 'px - 50%),0,0) scale(' + sc.toFixed(3) + ')';
      n.el.style.opacity = op.toFixed(3);
      n.el.style.zIndex = String(200 - Math.round(ax * 20));
      n.el.classList.toggle('is-front', ax < 0.5);
    });

    var front = mod(centre, PIECES.length);
    if (numEl) numEl.textContent = num(pad(front + 1)) + ' / ' + num(PIECES.length);
    root.setAttribute('data-piece', PIECES[front].slug);
  }

  /* ---- motion: CSS does the easing, JS only sets the target ---- */
  function goTo(n) {
    if (dragging) return;
    target = n;
    pos = n;
    paint();
  }

  function autoTurn() {
    if (dragging) return;
    if (performance.now() - lastTouch < AUTO_AFTER) return;
    goTo(Math.round(pos) + 1);
  }
  autoTimer = setInterval(autoTurn, STEP_MS);

  function step(dir) { lastTouch = performance.now(); goTo(Math.round(pos) + dir); }
  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

  /* ---- drag ---- */
  function down(e) {
    dragging = true; animating = false;
    startX = lastX = (e.touches ? e.touches[0].clientX : e.clientX);
    startPos = pos; velocity = 0; lastT = performance.now();
    rack.classList.add('is-dragging');
    rack.style.setProperty('--drag', '1');
  }
  function move(e) {
    if (!dragging) return;
    var x = (e.touches ? e.touches[0].clientX : e.clientX);
    var rtl = document.documentElement.getAttribute('dir') === 'rtl' ? -1 : 1;
    var dx = (x - startX) * rtl;
    var now = performance.now();
    velocity = (x - lastX) / Math.max(1, now - lastT);
    lastX = x; lastT = now;
    pos = startPos - dx / spacing();
    paint();
    if (e.cancelable) e.preventDefault();
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    rack.classList.remove('is-dragging');
    rack.style.removeProperty('--drag');
    lastTouch = performance.now();
    var glide = -velocity * 2.2;
    goTo(Math.round(pos + glide));
  }

  rack.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  rack.addEventListener('touchstart', down, { passive: true });
  rack.addEventListener('touchmove', move, { passive: false });
  rack.addEventListener('touchend', up);
  rack.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) < 8) return;
    lastTouch = performance.now();
    goTo(Math.round(pos) + (e.deltaX > 0 ? 1 : -1));
  }, { passive: true });

  rack.addEventListener('click', function (e) {
    var b = e.target.closest('.ring__piece');
    if (!b || dragging) return;
    var n = nodes[parseInt(b.getAttribute('data-k'), 10)];
    if (!n || !n.piece) return;
    if (b.classList.contains('is-front')) { openFocus(n.piece); return; }
    lastTouch = performance.now();
    goTo(Math.round(pos) + (parseInt(b.getAttribute('data-k'), 10) - Math.floor(VISIBLE / 2)));
  });

  root.addEventListener('keydown', function (e) {
    var dir = document.documentElement.getAttribute('dir') === 'rtl' ? -1 : 1;
    if (e.key === 'ArrowRight') { step(dir); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-dir); e.preventDefault(); }
  });
  window.addEventListener('resize', function () { build(); });

  /* ---- the focused view ---- */
  var focus = root.querySelector('[data-focus]');
  var fImg = root.querySelector('[data-focus-img]');
  var fName = root.querySelector('[data-focus-name]');
  var fDesc = root.querySelector('[data-focus-desc]');
  var fColours = root.querySelector('[data-focus-colours]');
  var fNote = root.querySelector('[data-focus-colourNote]');
  var fLink = root.querySelector('[data-focus-link]');
  var turnEl = root.querySelector('[data-focus-turn]');
  var turnNote = root.querySelector('[data-focus-turnNote]');
  var sideBtns = root.querySelectorAll('[data-side]');
  var LAYERS = 11, side = 'front';

  function buildTurn(src) {
    if (!turnEl) return;
    turnEl.innerHTML = '';
    for (var i = 0; i < LAYERS; i++) {
      var t = (i / (LAYERS - 1)) * 2 - 1;
      var layer = document.createElement('div');
      layer.className = 'focus__layer';
      layer.style.backgroundImage = 'url("' + src + '")';
      layer.style.setProperty('--z', t.toFixed(4));
      turnEl.appendChild(layer);
    }
    turnEl.setAttribute('data-ready', 'true');
  }

  function setSide(next) {
    side = next;
    Array.prototype.forEach.call(sideBtns, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-side') === side ? 'true' : 'false');
    });
    if (turnEl) turnEl.classList.toggle('is-back', side === 'back');
    if (turnNote) turnNote.hidden = side !== 'back';
    if (fImg) fImg.style.visibility = side === 'back' ? 'hidden' : 'visible';
  }
  Array.prototype.forEach.call(sideBtns, function (b) {
    b.addEventListener('click', function () { setSide(b.getAttribute('data-side')); });
  });

  function openFocus(p) {
    if (!focus) return;
    fImg.src = p.image.replace('.webp', '.jpg');
    fImg.alt = p.nameEn;
    fName.innerHTML = '<span class="t-en"></span><span class="t-ar"></span>';
    fName.querySelector('.t-en').textContent = p.nameEn;
    fName.querySelector('.t-ar').textContent = p.nameAr;
    fDesc.innerHTML = '<span class="t-en"></span><span class="t-ar"></span>';
    fDesc.querySelector('.t-en').textContent = p.descEn || '';
    fDesc.querySelector('.t-ar').textContent = p.descAr || '';
    fLink.href = p.href;

    fColours.innerHTML = '';
    (p.colors || []).forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = c.hex;
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.setAttribute('aria-label', ar() ? c.ar : c.en);
      b.title = c.en + ' / ' + c.ar;
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(fColours.children, function (n) { n.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        var first = p.colors[0];
        fNote.innerHTML = '<span class="t-en"></span><span class="t-ar"></span>';
        fNote.querySelector('.t-en').textContent = c.hex === first.hex
          ? c.en + ' · colour preview'
          : c.en + ' · colour preview — the photograph shows this piece in ' + first.en + '.';
        fNote.querySelector('.t-ar').textContent = c.hex === first.hex
          ? c.ar + ' · معاينة لون'
          : c.ar + ' · معاينة لون — الصورة للقطعة بلون ' + first.ar + '.';
      });
      fColours.appendChild(b);
    });
    if (p.colors && p.colors.length) {
      fNote.innerHTML = '<span class="t-en"></span><span class="t-ar"></span>';
      fNote.querySelector('.t-en').textContent = p.colors[0].en + ' · colour preview';
      fNote.querySelector('.t-ar').textContent = p.colors[0].ar + ' · معاينة لون';
    }

    buildTurn(p.image);
    setSide('front');
    focus.hidden = false;
    document.documentElement.classList.add('is-locked');
  }

  function closeFocus() {
    if (!focus) return;
    focus.hidden = true;
    document.documentElement.classList.remove('is-locked');
  }

  if (focus) {
    focus.addEventListener('click', function (e) { if (e.target === focus) closeFocus(); });
    var closeBtn = root.querySelector('[data-focus-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeFocus);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFocus(); });
    var sizes = root.querySelector('[data-focus-sizes]');
    if (sizes) sizes.addEventListener('click', function (e) {
      var b = e.target.closest('[data-size]');
      if (!b) return;
      Array.prototype.forEach.call(sizes.children, function (n) { n.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
    });
  }

  document.querySelectorAll('[data-lang-switch]').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(build, 0); });
  });

  build();
})();
