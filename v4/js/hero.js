/* ===== hero.js — v4: secuencia de cámara ligada al scroll =====
   assets/hero/{d|m}-NN.webp son cuadros pre-renderizados de una órbita de cámara:
   vista cenital → costado del barco → vista desde la popa. El scroll elige el cuadro (con fundido entre vecinos).
   Al cargar (sin scroll) corre una intro: partículas de espuma/estela sobre el cuadro cenital.
   Optimización: escena sticky, un listener pasivo + rAF, carga progresiva (cuadro 0 primero),
   juegos distintos para móvil y escritorio, pausa fuera de pantalla / pestaña oculta / reduced-motion. */
(function () {
  'use strict';
  var hero = document.querySelector('[data-hero]'); if (!hero) return;
  var canvas = document.getElementById('hero-canvas'), fxc = document.getElementById('hero-fx');
  var content = hero.querySelector('.hero-content'), cue = hero.querySelector('.hero-cue');
  var META = window.HERO_META; if (!canvas || !META) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var portrait = window.matchMedia && matchMedia('(max-aspect-ratio: 1/1)').matches;
  var kind = portrait ? 'm' : 'd', M = META[kind], N = M.n, FW = M.w, FH = M.h;
  var ctx = canvas.getContext('2d', { alpha: false }), fx = fxc.getContext('2d');
  var frames = new Array(N), ready = new Array(N), loadedCount = 0;
  var H = hero.offsetHeight, vh = innerHeight, cw = 0, ch = 0, sc = 1, dx = 0, dy = 0, fscale = 1;
  var p = 0, lastKey = '', ticking = false, inView = true;
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var pad = function (i) { return (i < 10 ? '0' : '') + i; };
  var lite = function () { return document.documentElement.classList.contains('lite'); };

  /* ---------- carga progresiva: primero 0 y el final, luego cuadros espaciados, luego el resto ---------- */
  var order = [0, N - 1], seen = {}; order.forEach(function (i) { seen[i] = 1; });
  [8, 4, 2, 1].forEach(function (step) { for (var i = 0; i < N; i += step) if (!seen[i]) { seen[i] = 1; order.push(i); } });
  var qi = 0, active = 0;
  function pump() {
    while (active < 3 && qi < order.length) {
      (function (i) {
        var im = new Image(); active++;
        im.onload = im.onerror = function () { active--; if (im.naturalWidth) { frames[i] = im; ready[i] = true; loadedCount++; lastKey = ''; render(); } pump(); };
        im.decoding = 'async'; im.src = 'assets/hero/' + kind + '-' + pad(i) + '.webp';
      })(order[qi++]);
    }
  }
  function nearest(i, dir) { for (var k = i; k >= 0 && k < N; k += dir) if (ready[k]) return k; return -1; }

  /* ---------- tamaño y transformación "cover" ---------- */
  function resize() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cw = Math.max(2, Math.round(r.width * dpr)); ch = Math.max(2, Math.round(r.height * dpr));
    canvas.width = cw; canvas.height = ch; fxc.width = Math.round(r.width); fxc.height = Math.round(r.height);
    sc = Math.max(cw / FW, ch / FH);
    dx = (cw - FW * sc) * (portrait ? 0.5 : 0.62); dy = (ch - FH * sc) * 0.5;
    var fs = Math.max(fxc.width / FW, fxc.height / FH);
    fscale = fs; fxDx = (fxc.width - FW * fs) * (portrait ? 0.5 : 0.62); fxDy = (fxc.height - FH * fs) * 0.5;
    H = hero.offsetHeight; vh = innerHeight; lastKey = ''; render();
  }
  var fxDx = 0, fxDy = 0;

  /* ---------- dibujo ---------- */
  function drawFrame(i, a) {
    var im = frames[i]; if (!im) return;
    ctx.globalAlpha = a; ctx.drawImage(im, dx, dy, FW * sc, FH * sc);
  }
  function render() {
    if (!cw) return;
    var t = clamp((p - 0.012) / 0.9), f = t * (N - 1), i0 = Math.floor(f), a = f - i0;
    var key = i0 + ':' + Math.round(a * 20) + ':' + loadedCount; if (key === lastKey) return; lastKey = key;
    var lo = nearest(i0, -1), hi = nearest(Math.min(i0 + 1, N - 1), 1);
    if (lo < 0 && hi < 0) return;
    if (lo < 0) lo = hi; if (hi < 0) hi = lo;
    var w = lo === hi ? 0 : clamp((f - lo) / (hi - lo));
    drawFrame(lo, 1); if (w > 0.03) drawFrame(hi, w);
    ctx.globalAlpha = 1; canvas.classList.add('ready');
    var poster = hero.querySelector('.hero-poster'); if (poster && poster.style.visibility !== 'hidden') poster.style.visibility = 'hidden';
    warm(i0);
  }
  function warm(i) { for (var k = i - 1; k <= i + 3; k++) { var im = frames[k]; if (im && im.decode && !im._w) { im._w = 1; im.decode().catch(function () {}); } } }

  /* ---------- scroll ---------- */
  function frame() {
    ticking = false; var range = Math.max(H - vh, 1);
    p = clamp(window.pageYOffset / range); render();
    var co = clamp(1 - p / 0.2);
    content.style.opacity = co.toFixed(3);
    content.style.transform = 'translate3d(0,' + (-p * 50).toFixed(1) + 'px,0)';
    content.style.pointerEvents = co < 0.15 ? 'none' : '';
    if (cue) cue.style.opacity = clamp(1 - p / 0.05).toFixed(2);
    if (p < 0.12) startFx();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  /* ---------- intro: partículas de agua/estela sobre el cuadro cenital ---------- */
  var parts = [], fxRun = false, fxLast = 0;
  function spawn(kindP) {
    var L = 1000 * M.s, hwid = 75 * M.s, o = {}; // coordenadas en px del cuadro
    if (kindP === 0) { // espuma pegada al casco, desde la proa hacia atrás
      var u = Math.random(), x = M.cx + (0.5 - u * 0.95) * L, side = Math.random() < 0.5 ? -1 : 1;
      o = { x: x, y: M.cy + side * (hwid * (0.95 + Math.random() * 0.35)), vx: -(150 + Math.random() * 80) * M.s * 1.8, vy: side * (6 + Math.random() * 14), life: 1.3 + Math.random() * 1.1, len: 14 + Math.random() * 22, a: 0.7 };
    } else if (kindP === 1) { // estela en abanico detrás de la popa
      var sx = M.cx - 0.5 * L, spread = (Math.random() - 0.5) * 2;
      o = { x: sx - Math.random() * 26, y: M.cy + spread * hwid * 0.8, vx: -(110 + Math.random() * 90) * M.s * 1.8, vy: spread * (20 + Math.random() * 26), life: 1.8 + Math.random() * 1.4, len: 10 + Math.random() * 16, a: 0.6 };
    } else { // destellos que cruzan el mar hacia atrás (el barco avanza)
      o = { x: Math.random() * FW, y: Math.random() * FH, vx: -(70 + Math.random() * 60) * M.s * 1.8, vy: 0, life: 2.4 + Math.random() * 2.2, len: 12 + Math.random() * 26, a: 0.32 };
    }
    o.age = Math.random() * 0.3; return o;
  }
  function fxFrame(now) {
    if (!fxRun) return;
    var dt = Math.min((now - fxLast) / 1000, 0.05); fxLast = now;
    var k = clamp(1 - p / 0.12);
    if (k <= 0 || !inView || document.hidden) { fx.clearRect(0, 0, fxc.width, fxc.height); fxRun = false; return; }
    var target = lite() ? 34 : (portrait ? 60 : 84);
    while (parts.length < target) parts.push(spawn(parts.length % 5 === 0 ? 2 : (parts.length % 3 === 0 ? 1 : 0)));
    fx.clearRect(0, 0, fxc.width, fxc.height); fx.lineCap = 'round'; fx.lineWidth = Math.max(1.4, fscale * 1.6);
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i]; q.age += dt;
      if (q.age >= q.life) { parts[i] = spawn(i % 5 === 0 ? 2 : (i % 3 === 0 ? 1 : 0)); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      var u = q.age / q.life, al = q.a * Math.sin(Math.PI * Math.min(u * 1.1, 1)) * k;
      var x = q.x * fscale + fxDx, y = q.y * fscale + fxDy, l = q.len * fscale;
      fx.strokeStyle = 'rgba(255,255,255,' + al.toFixed(3) + ')';
      fx.beginPath(); fx.moveTo(x, y); fx.lineTo(x + l, y + q.vy * 0.05 * fscale); fx.stroke();
    }
    requestAnimationFrame(fxFrame);
  }
  function startFx() { if (fxRun || reduce || p >= 0.12 || !inView || document.hidden) return; fxRun = true; fxLast = performance.now(); requestAnimationFrame(fxFrame); }

  /* ---------- arranque ---------- */
  resize();
  if (!reduce) {
    window.addEventListener('scroll', onScroll, { passive: true });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
    frame(); pump(); startFx();
  } else {
    /* reduced-motion: sin pin ni partículas, queda la imagen del cuadro 0 (poster) */
    canvas.style.display = 'none'; fxc.style.display = 'none';
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) startFx(); }).observe(hero);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) startFx(); });

  /* Guardia de rendimiento: si los primeros cuadros van lentos, modo "lite" (menos partículas) */
  if (!lite() && !reduce) {
    var n = 0, t0 = 0, slow = 0;
    (function sample(t) {
      if (n > 0 && t - t0 > 34) slow++;
      t0 = t; n++;
      if (n < 100) requestAnimationFrame(sample);
      else if (slow > 35) { document.documentElement.classList.add('lite'); try { sessionStorage.setItem('lite', '1'); } catch (e) {} }
    })(performance.now());
  }
})();
