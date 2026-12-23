// Motion and interaction layer. The card works without this file.
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  // ---- line → keys: the drawing is traced from the render itself (edge detection), then dragged away
  var SHOTS = [
    ['mivida-entrance', 'Mivida retail store'],
    ['double-height-reception', 'Double-height reception'],
    ['majles-luxury', 'Luxury majles']
  ];
  var BASE = 'https://studio.hassanlasheen.net/images/projects/w640/';
  var frame = document.querySelector('.lk-frame');
  var canvas = frame.querySelector('canvas');
  var photo = frame.querySelector('img');
  var range = frame.querySelector('.lk-range');
  var tabs = document.querySelectorAll('.lk-tabs button');
  var touched = false;

  function cut(v) {
    frame.style.setProperty('--cut', v + '%');
    range.value = v;
  }

  function trace(img) {
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    var src = ctx.getImageData(0, 0, w, h).data;
    var gray = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) gray[i] = src[i * 4] * .299 + src[i * 4 + 1] * .587 + src[i * 4 + 2] * .114;
    var out = ctx.createImageData(w, h);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var p = y * w + x, e = 0;
        if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
          var gx = gray[p - w + 1] + 2 * gray[p + 1] + gray[p + w + 1] - gray[p - w - 1] - 2 * gray[p - 1] - gray[p + w - 1];
          var gy = gray[p + w - 1] + 2 * gray[p + w] + gray[p + w + 1] - gray[p - w - 1] - 2 * gray[p - w] - gray[p - w + 1];
          e = Math.min(1, Math.max(0, (Math.sqrt(gx * gx + gy * gy) - 28) / 150));
        }
        var grid = (x % 40 === 0 || y % 40 === 0) ? 10 : 0;
        out.data[p * 4] = 244 - grid - e * 181;      // paper #f4ecdc → ink #3f4722
        out.data[p * 4 + 1] = 236 - grid - e * 165;
        out.data[p * 4 + 2] = 220 - grid - e * 186;
        out.data[p * 4 + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  function show(i) {
    var name = SHOTS[i][0];
    tabs.forEach(function (t, n) { t.setAttribute('aria-pressed', String(n === i)); });
    photo.alt = SHOTS[i][1];
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      photo.src = img.src;
      try { trace(img); } catch (e) { /* no canvas access: the photo alone still shows */ }
    };
    img.src = BASE + name + '.webp';
  }

  function sweep() {
    var from = null;
    function step(t) {
      if (touched) return;
      if (from === null) from = t;
      var k = Math.min(1, (t - from) / 2200);
      cut(Math.round(55 + Math.sin(k * Math.PI * 2) * 42 * (1 - k * .3)));
      if (k < 1) requestAnimationFrame(step); else cut(55);
    }
    requestAnimationFrame(step);
  }

  range.addEventListener('input', function () { touched = true; cut(range.value); });
  tabs.forEach(function (t, n) { t.addEventListener('click', function () { show(n); }); });

  if ('IntersectionObserver' in window) {
    var once = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      once.disconnect();
      show(0);
      if (!calm) setTimeout(sweep, 500);
    }, { threshold: .35 });
    once.observe(frame);
  } else {
    show(0);
  }

  // ---- sections rise as they are reached
  if (!calm && 'IntersectionObserver' in window) {
    var rise = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        rise.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.group, .tail, footer, .lk').forEach(function (el) {
      el.classList.add('rv');
      rise.observe(el);
    });
  }

  // ---- the portrait leans toward the finger / pointer
  var hero = document.querySelector('.hero');
  var arch = document.querySelector('.arch');
  if (!calm) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      arch.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * 14 + 'px');
      arch.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * 8 + 'px');
    });
    hero.addEventListener('pointerleave', function () {
      arch.style.removeProperty('--px');
      arch.style.removeProperty('--py');
    });
  }

  // ---- QR full screen, for the person standing next to you
  var qrBtn = document.getElementById('qrBtn');
  var dlg = document.getElementById('qrFull');
  if (dlg.showModal) {
    qrBtn.addEventListener('click', function () {
      if (!dlg.firstChild) dlg.appendChild(qrBtn.querySelector('svg').cloneNode(true));
      dlg.showModal();
    });
    dlg.addEventListener('click', function () { dlg.close(); });
  }

  // ---- theme change wipes out from the button (runs before the card's own click handler)
  var themeBtn = document.getElementById('themeBtn');
  var replay = false;
  if (!calm && document.startViewTransition) {
    window.addEventListener('click', function (e) {
      if (replay || !themeBtn.contains(e.target)) return;
      e.stopPropagation();
      var r = themeBtn.getBoundingClientRect();
      root.style.setProperty('--tx', r.left + r.width / 2 + 'px');
      root.style.setProperty('--ty', r.top + r.height / 2 + 'px');
      document.startViewTransition(function () { replay = true; themeBtn.click(); replay = false; });
    }, true);
  }
})();
