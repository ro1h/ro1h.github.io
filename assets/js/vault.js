(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)');

  // search + filter
  var q = $('#q'), cells = $$('#grid .cell'), cats = $$('.cats button'), none = $('#none'), status = $('#status'), cat = '';
  var W = {1: [7], 2: [7, 5], 3: [4, 4, 4], 4: [7, 5, 5, 7]};
  function widths(n) { if (W[n]) return W[n]; var o = [7, 5]; while (o.length < n) { var left = n - o.length; o = o.concat(left === 1 ? [7] : left === 2 ? [5, 7] : left === 4 ? [5, 7, 7, 5] : [4, 4, 4]); } return o; }
  function fold(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function apply() {
    var words = fold(q.value).split(/\s+/).filter(Boolean);
    var shown = cells.filter(function (c) {
      var ok = (!cat || c.dataset.cat === cat) && words.every(function (w) { return c.dataset.find.indexOf(w) > -1; });
      c.hidden = !ok; return ok;
    });
    widths(shown.length).forEach(function (w, i) { if (shown[i]) shown[i].dataset.w = w; });
    none.hidden = shown.length > 0;
    if (!shown.length) $('#nonetext').textContent = q.value.trim() ? 'Nothing here for “' + q.value.trim() + '”' : 'Nothing in this category';
    status.textContent = shown.length + (shown.length === 1 ? ' resource' : ' resources') + ' shown';
  }
  if (q) {
    q.addEventListener('input', apply);
    // on a phone the keyboard covers half the screen: bring the field to the top so results stay visible
    q.addEventListener('focus', function () { if (innerWidth < 700) setTimeout(function () { $('.finder').scrollIntoView({block: 'start', behavior: still.matches ? 'auto' : 'smooth'}); }, 60); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; apply(); } });
    cats.forEach(function (b) { b.addEventListener('click', function () { cat = b.dataset.cat; cats.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); apply(); }); });
    $('#reset').addEventListener('click', function () { q.value = ''; if (cats[0]) cats[0].click(); else apply(); q.focus(); });
    if (q.value) apply();
  }

  // copy page link
  $$('[data-copy]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var url = location.href.split('#')[0], label = $('span', b);
      function done(ok) { label.textContent = ok ? 'Link copied' : 'Copy failed'; setTimeout(function () { label.textContent = 'Copy page link'; }, 2200); }
      function old() { var t = document.createElement('textarea'); t.value = url; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); b.focus(); done(ok); }
      if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(url).then(function () { done(true); }, old); else old();
    });
  });
  // copy one text; a link to #item opens it
  $$('[data-text]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var box = $('.text', b.closest('.note')), label = $('span', b);
      function done(ok) { label.textContent = ok ? 'Copied' : 'Select the text and copy it'; setTimeout(function () { label.textContent = 'Copy text'; }, 2200); }
      function old() { var g = document.createRange(), ok = false; g.selectNodeContents(box); getSelection().empty(); getSelection().addRange(g); try { ok = document.execCommand('copy'); } catch (e) {} done(ok); }
      if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(box.textContent).then(function () { done(true); }, old); else old();
    });
  });
  if (location.hash.length > 1) { var hit = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (hit && hit.matches('.note')) { hit.open = true; hit.scrollIntoView(); } }
  // Instagram's own browser often blocks file downloads: say so where it matters
  if (/Instagram|FBAN|FBAV/i.test(navigator.userAgent)) $$('.hint').forEach(function (h) { h.classList.add('on'); });

  // phone download bar, only while the main button is out of view
  var bar = $('.bar'), go = $('#go');
  if (bar && go && 'IntersectionObserver' in window) {
    var past = false, end = false, set = function () { bar.classList.toggle('on', past && !end); };
    new IntersectionObserver(function (e) { past = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; set(); }).observe(go);
    new IntersectionObserver(function (e) { end = e[0].isIntersecting; set(); }).observe($('.more') || $('.foot'));
  }

  // depth: pointer tilt with a mouse, gentle scroll tilt on touch
  var tilt = $$('.card,.plane');
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) tilt.forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      if (still.matches) return;
      var r = c.parentNode.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  }); else {
    var due = false, roll = function () { due = false; if (still.matches) return; var h = innerHeight; tilt.forEach(function (c) { var r = c.parentNode.getBoundingClientRect(); if (r.bottom < 0 || r.top > h) return; var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - h / 2) / h)); c.style.setProperty('--rx', (p * -7).toFixed(2) + 'deg'); }); };
    addEventListener('scroll', function () { if (!due) { due = true; requestAnimationFrame(roll); } }, {passive: true}); roll();
  }

  // dust in the light
  var cv = $('#dust'), cx = cv && cv.getContext && cv.getContext('2d'), P = [], raf = 0, last = 0, w = 0, h = 0;
  if (!cx) return;
  function fit() { var d = Math.min(devicePixelRatio || 1, 1.5); w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function draw(t) {
    raf = requestAnimationFrame(draw); if (t - last < 32) return; var dt = Math.min(60, t - last); last = t; cx.clearRect(0, 0, w, h);
    P.forEach(function (p) { p.y -= p.v * dt; p.x += Math.sin(t / 4000 + p.k) * .008 * dt; if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; } cx.globalAlpha = p.a * (.55 + .45 * Math.sin(t / 1600 + p.k)); cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); });
  }
  function run() { cancelAnimationFrame(raf); if (still.matches || document.hidden) return; cx.fillStyle = '#ffc39f'; raf = requestAnimationFrame(draw); }
  fit(); for (var i = 0, n = w < 700 ? 22 : 46; i < n; i++) P.push({x: Math.random() * w, y: Math.random() * h, r: .5 + Math.random() * 1.3, v: .003 + Math.random() * .009, a: .12 + Math.random() * .4, k: Math.random() * 7});
  addEventListener('resize', function () { fit(); run(); }); document.addEventListener('visibilitychange', run); still.addEventListener && still.addEventListener('change', function () { cx.clearRect(0, 0, w, h); run(); }); run();
})();
