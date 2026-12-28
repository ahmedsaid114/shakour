/* SHAKOUR — shop the look runway (static site)
   a shallow arc of looks: the front one sharp, the neighbours stepped back and blurred,
   the row sliding sideways as the next look comes forward, pins opening the pieces panel,
   and a look selector with a progress rule. */
(function () {
  'use strict';

  var root = document.querySelector('[data-runway]');
  if (!root) return;

  var dataEl = document.querySelector('[data-runway-data]');
  var looks = [];
  try { looks = dataEl ? JSON.parse(dataEl.textContent) : []; } catch (e) { looks = []; }
  if (!looks.length) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var track = root.querySelector('[data-runway-track]');
  var figures = [].slice.call(root.querySelectorAll('[data-runway-look]'));
  var names = [].slice.call(root.querySelectorAll('[data-runway-name]'));
  var panel = root.querySelector('[data-runway-panel]');
  var panelLook = root.querySelector('[data-panel-look]');
  var panelPieces = root.querySelector('[data-panel-pieces]');
  var progress = root.querySelector('[data-runway-progress]');
  var closeBtn = root.querySelector('[data-runway-close]');
  var prevBtn = root.querySelector('[data-runway-prev]');
  var nextBtn = root.querySelector('[data-runway-next]');

  var index = 0;
  var timer = null;
  var held = false;

  function rtl() { return document.documentElement.getAttribute('dir') === 'rtl'; }
  function ar() { return document.documentElement.getAttribute('lang') === 'ar'; }
  function arDigits(v) {
    return String(v).replace(/[0-9]/g, function (d) {
      return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+d];
    });
  }

  function paint() {
    figures.forEach(function (figure, i) {
      var offset = i - index;
      figure.classList.toggle('is-front', offset === 0);
      figure.style.setProperty('--offset', offset);
      figure.style.setProperty('--abs', Math.abs(offset));
      figure.setAttribute('aria-hidden', offset === 0 ? 'false' : 'true');
    });
    names.forEach(function (name, i) {
      name.classList.toggle('is-on', i === index);
      name.setAttribute('aria-pressed', i === index ? 'true' : 'false');
    });
    if (progress) progress.style.width = ((index + 1) / looks.length * 100).toFixed(2) + '%';
    if (panel && panel.getAttribute('aria-hidden') === 'false') fillPanel(index);
  }

  function fillPanel(i) {
    var look = looks[i];
    if (!look) return;
    panelLook.textContent = ar() ? look.nameAr : look.nameEn;
    panelPieces.innerHTML = '';
    look.pieces.forEach(function (piece) {
      var li = document.createElement('li');
      li.className = 'runway__piece';

      var link = document.createElement('a');
      link.className = 'runway__piece-media';
      link.href = piece.href;
      var img = document.createElement('img');
      img.src = piece.image;
      img.alt = ar() ? piece.nameAr : piece.nameEn;
      img.loading = 'lazy';
      img.width = 1400; img.height = 1750;
      link.appendChild(img);

      var body = document.createElement('div');
      body.className = 'runway__piece-body';

      var no = document.createElement('span');
      no.className = 'runway__piece-no';
      no.textContent = ar() ? arDigits('0' + piece.no) : '0' + piece.no;

      var name = document.createElement('a');
      name.className = 'runway__piece-name';
      name.href = piece.href;
      name.textContent = ar() ? piece.nameAr : piece.nameEn;

      var price = document.createElement('span');
      price.className = 'runway__piece-price';
      price.textContent = ar() ? piece.priceAr : piece.priceEn;

      body.appendChild(no);
      body.appendChild(name);
      body.appendChild(price);

      li.appendChild(link);
      li.appendChild(body);
      panelPieces.appendChild(li);
    });
  }

  function openPanel(i) {
    index = i;
    paint();
    if (!panel) return;
    fillPanel(i);
    panel.setAttribute('aria-hidden', 'false');
    root.classList.add('is-panel');
  }

  function closePanel() {
    if (!panel) return;
    panel.setAttribute('aria-hidden', 'true');
    root.classList.remove('is-panel');
  }

  function go(i) {
    index = Math.max(0, Math.min(looks.length - 1, i));
    paint();
  }

  function hold() {
    held = true;
    if (timer) { clearInterval(timer); timer = null; }
  }

  function step(dir) {
    hold();
    go(index + dir);
    closePanel();
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

  names.forEach(function (name) {
    name.addEventListener('click', function () {
      hold();
      go(parseInt(name.getAttribute('data-index'), 10) || 0);
      closePanel();
    });
  });

  figures.forEach(function (figure, i) {
    figure.addEventListener('click', function (e) {
      if (e.target.closest('[data-pin]') && i === index) { hold(); openPanel(i); return; }
      if (i !== index) { hold(); go(i); closePanel(); }
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closePanel);

  /* drag / swipe along the line */
  var startX = null;
  var moved = 0;
  root.addEventListener('pointerdown', function (e) {
    if (e.target.closest('[data-pin]') || e.target.closest('[data-runway-panel]') || e.target.closest('button')) return;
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
    if (e.key === 'Escape') closePanel();
  });
  root.setAttribute('tabindex', '0');

  /* the language switch can flip the reading direction */
  document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setTimeout(function () {
        paint();
        if (panel && panel.getAttribute('aria-hidden') === 'false') fillPanel(index);
      }, 0);
    });
  });

  /* a slow step, only until he touches it, and never over reduced motion */
  if (!reduce) {
    var start = function () {
      if (held || timer) return;
      timer = setInterval(function () {
        if (document.hidden) return;
        index = (index + 1) % looks.length;
        paint();
      }, 7000);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) start(); });
      }, { threshold: 0.35 }).observe(root);
    } else {
      start();
    }
    root.addEventListener('mouseenter', function () { if (timer) { clearInterval(timer); timer = null; } });
    root.addEventListener('focusin', hold);
  }

  paint();
})();
