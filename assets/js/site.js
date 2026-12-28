/* SHAKOUR — site behaviour
   language switch · reveals · parallax · bar · menu · appointment form */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- language ---------------- */
  var META = {
    en: {
      title: {
        home: 'SHAKOUR — Haute Couture',
        winter: 'Noir de Minuit — Winter 2026 · SHAKOUR',
        summer: 'Ivoire — Summer 2027 · SHAKOUR'
      },
      desc: {
        home: 'SHAKOUR is a haute couture house founded in Cairo, shown in Paris and Milan. Cut by hand, once, for one person.',
        winter: 'Noir de Minuit, the winter 2026 collection by SHAKOUR: wool crepe, silk velvet, twelve looks cut for the cold and the dark.',
        summer: 'Ivoire, the summer 2027 collection by SHAKOUR: silk mousseline and linen gazar, pleated by hand, nine looks for heat and daylight.'
      }
    },
    ar: {
      title: {
        home: 'شاكور — كوتور راقٍ',
        winter: 'نوار دو مينوي — شتاء ٢٠٢٦ · شاكور',
        summer: 'إيفوار — صيف ٢٠٢٧ · شاكور'
      },
      desc: {
        home: 'شاكور دار كوتور تأسست في القاهرة وتُعرض في باريس وميلانو. كل قطعة تُقصّ باليد، مرة واحدة، لشخص واحد.',
        winter: 'مجموعة نوار دو مينوي لشتاء ٢٠٢٦ من شاكور: صوف كريب ومخمل حريري، اثنا عشر تصميمًا قُصّت للبرد والعتمة.',
        summer: 'مجموعة إيفوار لصيف ٢٠٢٧ من شاكور: شيفون حريري وكازار كتاني، مطويّ باليد، تسعة تصاميم للحرّ والضوء.'
      }
    }
  };
  var page = body.getAttribute('data-page') || 'home';

  function applyLang(lang, remember) {
    var isAr = lang === 'ar';
    root.setAttribute('lang', isAr ? 'ar' : 'en');
    root.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    body.classList.toggle('is-ar', isAr);

    var t = META[lang] || META.en;
    var titleEn = body.getAttribute('data-title-en');
    var titleAr = body.getAttribute('data-title-ar');
    var descEn = body.getAttribute('data-desc-en');
    var descAr = body.getAttribute('data-desc-ar');
    if (titleEn && titleAr) {
      document.title = isAr ? titleAr : titleEn;
    } else {
      document.title = (t.title[page] || t.title.home);
    }
    var d = document.querySelector('meta[name="description"]');
    if (d) {
      if (descEn && descAr) d.setAttribute('content', isAr ? descAr : descEn);
      else d.setAttribute('content', t.desc[page] || t.desc.home);
    }

    document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
      btn.setAttribute('aria-label', isAr ? 'Switch to English' : 'التبديل إلى العربية');
      var label = btn.querySelector('[data-lang-label]');
      if (label) label.textContent = isAr ? 'English' : 'العربية';
    });
    document.querySelectorAll('[data-lang-switch]').forEach(function (btn) {
      btn.setAttribute('lang', isAr ? 'en' : 'ar');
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
      requestAnimationFrame(measureParallax);
    });
  });

  /* ---------------- veil ---------------- */
  var veil = document.querySelector('.veil');
  if (veil) {
    var hide = function () { veil.classList.add('is-done'); };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { setTimeout(hide, 180); });
    }
    setTimeout(hide, 1400);
  }

  /* ---------------- reveals ---------------- */
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- bar ---------------- */
  var bar = document.querySelector('.bar');
  var hero = document.querySelector('.hero');
  var threshold = 0;

  function measureBar() {
    threshold = hero ? hero.offsetHeight * 0.62 : window.innerHeight * 0.5;
  }

  /* ---------------- parallax ---------------- */
  var pEls = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var items = [];

  function measureParallax() {
    items = pEls.map(function (el) {
      return { el: el, img: el.querySelector('img') || el, speed: parseFloat(el.getAttribute('data-parallax')) || 0.06 };
    });
    onScroll();
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || window.pageYOffset;
      if (bar) bar.classList.toggle('is-on', y > threshold);

      if (!reduce && window.innerWidth > 720) {
        var vh = window.innerHeight;
        items.forEach(function (it) {
          var r = it.el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          var mid = r.top + r.height / 2 - vh / 2;
          var shift = -mid * it.speed;
          it.img.style.transform = 'translate3d(0,' + shift.toFixed(2) + 'px,0) scale(1.06)';
        });
      }
      ticking = false;
    });
  }

  measureBar();
  measureParallax();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measureBar(); measureParallax(); });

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

  /* ---------------- appointment form ---------------- */
  var form = document.querySelector('[data-appointment-form]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var get = function (n) {
        var f = form.querySelector('[name="' + n + '"]');
        return f ? f.value.trim() : '';
      };
      var ar = root.getAttribute('lang') === 'ar';
      var status = form.querySelector('.form__status');
      var name = get('name'), email = get('email'), city = get('city'),
          date = get('date'), note = get('note');
      var subject = ar ? 'طلب موعد قياس — شاكور' : 'Appointment request — SHAKOUR';
      var lines = ar
        ? ['الاسم: ' + name, 'البريد: ' + email, 'المدينة: ' + city, 'التاريخ المفضّل: ' + date, '', 'ملاحظات:', note]
        : ['Name: ' + name, 'Email: ' + email, 'City: ' + city, 'Preferred date: ' + date, '', 'Notes:', note];
      var href = 'mailto:atelier@shakour.com?subject=' + encodeURIComponent(subject) +
                 '&body=' + encodeURIComponent(lines.join('\n'));
      if (status) {
        status.textContent = ar
          ? 'جارٍ تحضير البريد في تطبيقك…'
          : 'Preparing the message in your mail app…';
      }
      window.location.href = href;
    });
  }

  /* ---------------- year ---------------- */
  function arDigits(v) {
    return String(v).replace(/[0-9]/g, function (d) {
      return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+d];
    });
  }
  function writeYear() {
    var ar = root.getAttribute('lang') === 'ar';
    var y = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = ar ? arDigits(y) : y;
    });
  }
  writeYear();

  root.classList.remove('no-js');
})();
