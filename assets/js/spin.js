/* Layered 3D garment viewer.
   One image, many depth layers: drag to turn it, press to bring it out.
   Falls back to the flat still when CSS 3D is unavailable. */
(function () {
  'use strict';

  var LAYERS = 11;

  function supports3d() {
    try {
      return window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d');
    } catch (e) {
      return false;
    }
  }

  function build(root) {
    var src = root.getAttribute('data-spin');
    if (!src) return null;
    var stage = document.createElement('div');
    stage.className = 'spin__stage';
    var layers = [];
    for (var i = 0; i < LAYERS; i++) {
      var t = (i / (LAYERS - 1)) * 2 - 1;          // -1 .. 1
      var z = t;                                    // depth, scaled in CSS
      var scale = 1;
      var el = document.createElement('div');
      el.className = 'spin__layer';
      el.style.backgroundImage = 'url("' + src + '")';
      el.style.setProperty('--z', z.toFixed(4));
      el.style.setProperty('--s', scale.toFixed(4));
      el.setAttribute('aria-hidden', 'true');
      stage.appendChild(el);
      layers.push({ el: el, z: z });
    }
    root.appendChild(stage);
    root.classList.add('is-live');
    return { stage: stage, layers: layers };
  }

  function init(root) {
    if (root.dataset.spinReady) return;
    root.dataset.spinReady = '1';

    if (!supports3d()) {
      root.classList.add('is-static');
      return;
    }

    var built = build(root);
    if (!built) return;
    var stage = built.stage;
    var layers = built.layers;

    var MIN = -44, MAX = 44;    // keep it a turn, never a fanned deck
    var angle = -14;            // a three-quarter view to start
    var target = angle;
    var idleDir = 1;
    var dragging = false;
    var lastX = 0;
    var velocity = 0;
    var raf = null;
    var idleTouched = false;

    function paint() {
      stage.style.transform = 'rotateY(' + angle.toFixed(2) + 'deg)';
      var rad = (angle * Math.PI) / 180;
      var cos = Math.cos(rad);
      for (var i = 0; i < layers.length; i++) {
        var z = layers[i].z;
        // how far this layer faces the viewer after rotation
        var facing = 0.5 + 0.5 * (z * cos + (1 - Math.abs(z)) * Math.abs(cos));
        var b = 0.62 + 0.46 * Math.max(0, Math.min(1, facing));
        layers[i].el.style.filter = 'brightness(' + b.toFixed(3) + ')';
      }
    }

    function frame() {
      raf = null;
      if (!dragging) {
        if (!idleTouched && Math.abs(velocity) < 0.02) {
          if (target >= 24) idleDir = -1;
          else if (target <= -24) idleDir = 1;
          target += 0.12 * idleDir;             // a slow, quiet sway
        } else {
          target += velocity;
          velocity *= 0.94;
        }
        if (target > MAX) { target = MAX; velocity = 0; }
        if (target < MIN) { target = MIN; velocity = 0; }
      }
      angle += (target - angle) * 0.14;
      paint();
      if (dragging || Math.abs(target - angle) > 0.05 || Math.abs(velocity) > 0.02 ||
          (!idleTouched && !prefersReduced())) {
        raf = requestAnimationFrame(frame);
      }
    }

    function kick() {
      if (raf === null) raf = requestAnimationFrame(frame);
    }

    function prefersReduced() {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function down(e) {
      dragging = true;
      idleTouched = true;
      lastX = (e.touches ? e.touches[0].clientX : e.clientX);
      velocity = 0;
      root.classList.add('is-grabbing');
      kick();
    }

    function move(e) {
      if (!dragging) return;
      var x = (e.touches ? e.touches[0].clientX : e.clientX);
      var dx = x - lastX;
      lastX = x;
      target += dx * 0.55;
      if (target > MAX) { target = MAX; velocity = 0; }
      if (target < MIN) { target = MIN; velocity = 0; }
      velocity = dx * 0.10;
      if (e.cancelable && e.touches) e.preventDefault();
      kick();
    }

    function up() {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('is-grabbing');
      kick();
    }

    root.addEventListener('mousedown', down);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    root.addEventListener('touchstart', down, { passive: true });
    root.addEventListener('touchmove', move, { passive: false });
    root.addEventListener('touchend', up);
    root.addEventListener('touchcancel', up);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        idleTouched = true;
        target += (e.key === 'ArrowLeft' ? -18 : 18);
        kick();
        e.preventDefault();
      }
    });
    root.setAttribute('tabindex', '0');

    paint();
    if (!prefersReduced()) kick();

    // start flat, then let the volume come out when it scrolls into view
    stage.style.setProperty('--spread', '0');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            setTimeout(function () { stage.style.setProperty('--spread', '1'); }, 220);
            io.disconnect();
          }
        });
      }, { threshold: 0.35 });
      io.observe(root);
    } else {
      stage.style.setProperty('--spread', '1');
    }
  }

  function boot() {
    document.querySelectorAll('[data-spin]').forEach(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
