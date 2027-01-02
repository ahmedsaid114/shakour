/* SHAKOUR — the design request form: preview the chosen image, keep the size honest */
(function () {
  'use strict';
  var form = document.querySelector('[data-custom-form]');
  if (!form) return;
  var input = form.querySelector('[data-design-input]');
  var preview = form.querySelector('[data-design-preview]');
  var note = form.querySelector('[data-design-note]');
  if (!input || !preview) return;

  var MAX = 8 * 1024 * 1024;
  var ar = function () { return document.documentElement.getAttribute('lang') === 'ar'; };

  function say(en, arText, bad) {
    if (!note) return;
    note.textContent = ar() ? arText : en;
    note.classList.toggle('is-bad', !!bad);
  }

  function clear() {
    preview.hidden = true;
    preview.querySelector('img').removeAttribute('src');
    input.value = '';
    say('', '');
  }

  input.addEventListener('change', function () {
    var file = input.files && input.files[0];
    if (!file) { clear(); return; }

    if (file.size > MAX) {
      say('That image is ' + (file.size / 1048576).toFixed(1) + ' MB. Keep it under 8 MB.',
          'الصورة ' + (file.size / 1048576).toFixed(1) + ' ميجا. خليها أقل من ٨ ميجا.', true);
      clear();
      return;
    }
    if (!/^image\//.test(file.type)) {
      say('That is not an image. Send a JPG, PNG or WEBP.',
          'دي مش صورة. ابعت JPG أو PNG أو WEBP.', true);
      clear();
      return;
    }

    say(file.name + ' · ' + (file.size / 1024).toFixed(0) + ' KB', file.name + ' · ' + (file.size / 1024).toFixed(0) + ' كيلو', false);
    var img = preview.querySelector('img');
    img.src = URL.createObjectURL(file);
    img.alt = file.name;
    preview.hidden = false;
  });

  form.addEventListener('submit', function (e) {
    var file = input.files && input.files[0];
    if (!file) {
      e.preventDefault();
      say('Choose the design image first.', 'اختار صورة التصميم الأول.', true);
      return;
    }
    if (file.size > MAX) {
      e.preventDefault();
      say('That image is too big. Keep it under 8 MB.', 'الصورة كبيرة. خليها أقل من ٨ ميجا.', true);
    }
  });
})();
