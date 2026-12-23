/* 烟火新年 · 氛围与触碰特效（火星、点击火花、秒针跳动、入场） */
(function () {
  'use strict';
  if (window.__xnEffectsLoaded) return;
  window.__xnEffectsLoaded = true;

  var css = document.createElement('style');
  css.id = 'xn-effects-style';
  css.textContent = [
    'body::after{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(620px 440px at 50% 106%,rgba(255,140,70,.22),transparent 70%);animation:xnBreathe 7s ease-in-out infinite alternate}',
    '@keyframes xnBreathe{from{opacity:.4}to{opacity:1}}',
    '.top,.hero,.side .card,.wall-card,footer{animation:xnRise .65s cubic-bezier(.2,.75,.3,1) both}',
    '.hero{animation-delay:.06s}.wall-card{animation-delay:.12s}.side .card:nth-child(1){animation-delay:.16s}.side .card:nth-child(2){animation-delay:.22s}footer{animation-delay:.28s}',
    '@keyframes xnRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
    '.cd-num.xn-pulse{animation:xnSec .5s ease-out}',
    '@keyframes xnSec{0%{transform:translateY(0);color:#ffe3b0}35%{transform:translateY(-2px) scale(1.07);color:#fff2cf}100%{transform:none;color:#ffebc6}}',
    '.brand-mark.xn-wiggle{animation:xnWiggle .55s ease}',
    '@keyframes xnWiggle{0%,100%{transform:rotate(-4deg)}25%{transform:rotate(4deg) scale(1.06)}55%{transform:rotate(-7deg)}78%{transform:rotate(0) scale(1.03)}}',
    '.msg{animation:xnMsgIn .36s cubic-bezier(.2,.8,.2,1) both}',
    '@keyframes xnMsgIn{from{opacity:0;transform:translateY(8px) rotate(-.5deg)}to{opacity:1;transform:none}}',
    '.ny-year{animation:xnYearGlow 2.8s ease-in-out infinite alternate}',
    '@keyframes xnYearGlow{from{text-shadow:0 6px 38px rgba(216,69,47,.42)}to{text-shadow:0 6px 52px rgba(255,160,90,.75),0 0 110px rgba(216,69,47,.45)}}',
    '@media (prefers-reduced-motion: reduce){.top,.hero,.side .card,.wall-card,footer,.ny-year,.brand-mark,.cd-num{animation:none!important}body::after{animation:none!important}.msg{animation:none!important}}'
  ].join('\n');
  document.head.appendChild(css);

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ====== 背景：慢慢上浮的暖色火星 ======
  var ec = document.createElement('canvas');
  ec.id = 'xnEmberCanvas';
  ec.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  document.body.appendChild(ec);
  var ectx = ec.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  function resizeEmber() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    ec.width = Math.round(W * DPR); ec.height = Math.round(H * DPR);
    ec.style.width = W + 'px'; ec.style.height = H + 'px';
    ectx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resizeEmber();
  window.addEventListener('resize', resizeEmber);

  var embers = [];
  var EMBER_COLORS = ['255,168,92', '255,210,130', '255,120,78', '255,232,180'];
  function spawnEmber(seed) {
    embers.push({
      x: Math.random() * W, y: seed ? Math.random() * H : H + rnd(0, 40),
      vx: rnd(-0.16, 0.16), vy: -rnd(0.16, 0.52),
      life: rnd(260, 540), max: 540,
      size: rnd(0.8, 2.1), color: pick(EMBER_COLORS),
      sway: Math.random() * 6.28, sp: rnd(0.5, 1.3)
    });
  }
  for (var e0 = 0; e0 < 20; e0++) spawnEmber(true);

  var eLast = 0;
  function emberFrame(ts) {
    if (!eLast) eLast = ts;
    var dt = Math.min(50, ts - eLast) / 16.667;
    eLast = ts;
    if (embers.length < 34 && Math.random() < 0.1 * dt) spawnEmber(false);
    ectx.clearRect(0, 0, W, H);
    ectx.globalCompositeOperation = 'lighter';
    for (var i = embers.length - 1; i >= 0; i--) {
      var e = embers[i];
      e.life -= dt;
      e.x += (e.vx + Math.sin(e.sway + ts * 0.0011 * e.sp) * 0.14) * dt;
      e.y += e.vy * dt;
      if (e.life <= 0 || e.y < -24) { embers.splice(i, 1); continue; }
      var a = Math.min(1, e.life / 70) * (0.42 + 0.34 * Math.sin(ts * 0.0026 + e.sway));
      if (a <= 0) continue;
      ectx.globalAlpha = a;
      ectx.fillStyle = 'rgba(' + e.color + ',1)';
      ectx.beginPath(); ectx.arc(e.x, e.y, e.size, 0, Math.PI * 2); ectx.fill();
      ectx.globalAlpha = a * 0.22;
      ectx.beginPath(); ectx.arc(e.x, e.y, e.size * 2.6, 0, Math.PI * 2); ectx.fill();
    }
    ectx.globalAlpha = 1;
    ectx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(emberFrame);
  }
  requestAnimationFrame(emberFrame);

  // ====== 上层：点击/触碰的小火花 ======
  var tc = document.createElement('canvas');
  tc.id = 'xnTapCanvas';
  tc.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:125';
  document.body.appendChild(tc);
  var tctx = tc.getContext('2d');
  var TW = 0, TH = 0, TDPR = 1;
  function resizeTap() {
    TDPR = Math.min(window.devicePixelRatio || 1, 2);
    TW = window.innerWidth; TH = window.innerHeight;
    tc.width = Math.round(TW * TDPR); tc.height = Math.round(TH * TDPR);
    tc.style.width = TW + 'px'; tc.style.height = TH + 'px';
    tctx.setTransform(TDPR, 0, 0, TDPR, 0, 0);
  }
  resizeTap();
  window.addEventListener('resize', resizeTap);

  var sparks = [], tapRunning = false, tLast = 0;
  function sparkBurst(x, y, n, big) {
    n = n || 10;
    var colors = big ? ['#ffd47a', '#ffb05c', '#ff6b4a', '#fff3d6', '#ff8fb5'] : ['#ffd47a', '#ffb05c', '#fff3d6'];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = rnd(0.5, big ? 4.6 : 2.8);
      sparks.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rnd(0.1, 0.9),
        life: rnd(22, 42), max: 42, size: rnd(1.1, big ? 2.8 : 2.2),
        color: pick(colors), g: 0.035
      });
    }
    if (!tapRunning) { tapRunning = true; tLast = 0; requestAnimationFrame(tapFrame); }
  }
  function tapFrame(ts) {
    if (!tLast) tLast = ts;
    var dt = Math.min(50, ts - tLast) / 16.667;
    tLast = ts;
    tctx.clearRect(0, 0, TW, TH);
    tctx.globalCompositeOperation = 'lighter';
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.life -= dt;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.97; p.vy = p.vy * 0.97 + p.g * dt;
      var a = p.life / p.max;
      tctx.globalAlpha = a;
      tctx.fillStyle = p.color;
      tctx.beginPath(); tctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); tctx.fill();
      tctx.globalAlpha = a * 0.25;
      tctx.beginPath(); tctx.arc(p.x, p.y, p.size * 2.8, 0, Math.PI * 2); tctx.fill();
    }
    tctx.globalAlpha = 1;
    tctx.globalCompositeOperation = 'source-over';
    if (sparks.length > 0) requestAnimationFrame(tapFrame);
    else { tapRunning = false; tctx.clearRect(0, 0, TW, TH); }
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    sparkBurst(e.clientX, e.clientY, 9, false);
  }, { passive: true, capture: true });
  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.id === 'btnFirework') {
        var r = t.getBoundingClientRect();
        sparkBurst(r.left + r.width / 2, r.top + r.height / 2, 22, true);
        break;
      }
      if (t.classList && t.classList.contains('brand-mark')) {
        t.classList.remove('xn-wiggle'); void t.offsetWidth; t.classList.add('xn-wiggle');
        break;
      }
      t = t.parentNode;
    }
  }, true);

  // ====== 倒计时秒针跳动 ======
  var cdS = document.getElementById('cdS');
  if (cdS) {
    var lastSec = cdS.textContent;
    var mo = new MutationObserver(function () {
      if (cdS.textContent === lastSec) return;
      lastSec = cdS.textContent;
      cdS.classList.remove('xn-pulse'); void cdS.offsetWidth; cdS.classList.add('xn-pulse');
    });
    mo.observe(cdS, { characterData: true, childList: true, subtree: true });
  }

  // 排查用
  window.__xnEffects = {
    state: function () { return { embers: embers.length, sparks: sparks.length, emberCanvas: !!ec, tapCanvas: !!tc }; },
    tap: function (x, y, n, big) { sparkBurst(x || TW / 2, y || TH / 2, n || 16, !!big); return this.state(); }
  };
})();
