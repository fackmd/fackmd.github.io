/* 烟火新年 · 主题烟花（升空拖尾 / 牡丹 / 金柳 / 同心圆 / 爱心 / 灯笼 / 主题文字） */
(function () {
  'use strict';
  if (window.__xnFireworksLoaded) return;
  window.__xnFireworksLoaded = true;

  var oldFx = document.getElementById('fx');
  if (oldFx) oldFx.style.display = 'none';

  var cvs = document.createElement('canvas');
  cvs.id = 'xnFireCanvas';
  cvs.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  document.body.appendChild(cvs);
  var ctx = cvs.getContext('2d');

  var W = 0, H = 0, DPR = 1, S = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
    cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    S = Math.max(0.82, Math.min(1.35, Math.min(W, H) / 640));
  }
  resize();
  window.addEventListener('resize', resize);

  var GOLD = '#ffd47a', CREAM = '#fff3d6', RED = '#ff5c3e', ORANGE = '#ff9d52', PINK = '#ff8fb5', PURPLE = '#c7a6ff', CYAN = '#8fe4ff', BLUE = '#86b8ff', GREEN = '#9ef0b4', WHITE = '#ffffff';
  var PALETTES = [
    [GOLD, CREAM, ORANGE],
    [RED, GOLD, CREAM],
    [PINK, PURPLE, CREAM],
    [CYAN, BLUE, CREAM],
    [GREEN, GOLD, CREAM],
    [GOLD, ORANGE, RED],
    [RED, PINK, GOLD],
    [GOLD, WHITE, '#ffe6a8']
  ];
  var TEXTS = ['2027', '新年快乐', '平安喜乐', '万事顺意', '福', '岁岁平安', '好运常在', '团圆', '有钱有闲', '心想事成'];
  var TYPES = ['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'ring', 'crossette', 'palm'];

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var particles = [], shapes = [], rockets = [], flashes = [];

  function addParticle(x, y, vx, vy, color, o) {
    o = o || {};
    if (particles.length > 2600) return;
    var life = o.life || 70;
    particles.push({
      x: x, y: y, vx: vx, vy: vy, color: color,
      g: o.g == null ? 0.045 : o.g,
      drag: o.drag == null ? 0.986 : o.drag,
      life: life, max: life, size: o.size || 2,
      trail: o.trail || 2.2, flick: !!o.flick,
      splitAt: o.splitAt || 0, splitN: o.splitN || 0, splitDone: false
    });
  }
  function addSparkles(x, y, n, pal) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = rnd(0.6, 5.8) * S;
      addParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, pick([CREAM, GOLD, (pal && pal[0]) || GOLD]), { g: 0.03, drag: 0.972, life: rnd(28, 62), size: rnd(0.9, 1.8) * S, trail: 1.4, flick: true });
    }
  }

  function launch(type, opts) {
    opts = opts || {};
    var x0 = opts.x != null ? opts.x : rnd(W * 0.14, W * 0.86);
    var y1 = opts.y != null ? opts.y : (type === 'text' ? H * 0.34 : rnd(H * 0.14, H * 0.42));
    var x1 = opts.x1 != null ? opts.x1 : x0 + rnd(-W * 0.06, W * 0.06);
    var dur = opts.dur || rnd(46, 68) * (0.8 + ((H - y1) / H) * 0.35);
    var pal = opts.palette || pick(PALETTES);
    rockets.push({ x0: x0, y0: H + 12, x1: x1, y1: y1, x: x0, y: H + 12, px: x0, py: H + 12, t: 0, dur: dur, pal: pal, type: type, payload: opts });
  }

  function explode(type, x, y, payload, pal) {
    payload = payload || {};
    pal = pal || pick(PALETTES);
    if (!type || type === 'random') type = pick(TYPES);
    flashes.push({ x: x, y: y, age: 0, life: 20, color: pal[0], maxR: 95 * S });

    var i, ang, spd, n;
    if (type === 'text') { spawnText(payload.text || pick(TEXTS), x, y, pal); addSparkles(x, y, 18, pal); return; }
    if (type === 'heart') { spawnHeart(x, y, pal); addSparkles(x, y, 10, pal); return; }
    if (type === 'lantern') { spawnLantern(x, y, pal); return; }

    if (type === 'willow') {
      for (i = 0; i < 112; i++) {
        ang = Math.random() * Math.PI * 2; spd = rnd(1.2, 4.6) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd * 0.85, pick([GOLD, '#ffb84d', '#ffe7a6', ORANGE]), { g: 0.085, drag: 0.993, life: rnd(130, 200), size: rnd(1.3, 2.4) * S, trail: 4.4, flick: i % 7 === 0 });
      }
      addSparkles(x, y, 16, [GOLD, CREAM]);
      return;
    }
    if (type === 'ring') {
      n = 60;
      for (i = 0; i < n; i++) {
        ang = i / n * Math.PI * 2; spd = (4.6 + rnd(-0.25, 0.25)) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, pal[0], { g: 0.035, drag: 0.982, life: rnd(60, 85), size: rnd(1.5, 2.3) * S, trail: 2.6 });
      }
      for (i = 0; i < 32; i++) {
        ang = i / 32 * Math.PI * 2 + rnd(-0.05, 0.05); spd = (2.3 + rnd(-0.15, 0.15)) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, pal[1] || CREAM, { g: 0.03, drag: 0.982, life: rnd(50, 70), size: rnd(1.2, 1.9) * S, trail: 2.2 });
      }
      for (i = 0; i < 24; i++) {
        ang = Math.random() * Math.PI * 2; spd = rnd(0.4, 1.5) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, CREAM, { g: 0.03, drag: 0.97, life: rnd(35, 55), size: rnd(1, 1.8) * S, trail: 1.5, flick: true });
      }
      return;
    }
    if (type === 'palm') {
      for (i = 0; i < 40; i++) {
        ang = Math.PI * 2 * i / 40 + rnd(-0.07, 0.07); spd = rnd(3.2, 5.6) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - rnd(0.2, 0.8), pick([GOLD, '#ffb84d', ORANGE, CREAM]), { g: 0.055, drag: 0.986, life: rnd(95, 140), size: rnd(2.6, 4.2) * S, trail: 3.8, splitAt: 30, splitN: 4 });
      }
      addSparkles(x, y, 12, pal);
      return;
    }
    if (type === 'crossette') {
      for (i = 0; i < 64; i++) {
        ang = Math.random() * Math.PI * 2; spd = rnd(2.6, 5.2) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, pick(pal), { g: 0.04, drag: 0.985, life: rnd(70, 100), size: rnd(1.6, 2.5) * S, trail: 2.6, splitAt: rnd(20, 30), splitN: 4 });
      }
      return;
    }
    if (type === 'chrysanthemum') {
      for (i = 0; i < 122; i++) {
        ang = Math.random() * Math.PI * 2; spd = rnd(2.4, 6.2) * S;
        addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, pick([pal[0], pal[1] || CREAM, pal[2] || GOLD]), { g: 0.048, drag: 0.98, life: rnd(80, 125), size: rnd(1.3, 2.3) * S, trail: 3.3, flick: i % 9 === 0 });
      }
      addSparkles(x, y, 26, pal);
      return;
    }
    // 牡丹
    for (i = 0; i < 96; i++) {
      ang = Math.random() * Math.PI * 2; spd = rnd(2.2, 5.8) * S;
      addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, pick(pal), { g: 0.04, drag: 0.984, life: rnd(65, 100), size: rnd(1.5, 2.6) * S, trail: 2.5, flick: i % 11 === 0 });
    }
    for (i = 0; i < 36; i++) {
      ang = Math.random() * Math.PI * 2; spd = rnd(0.6, 2.2) * S;
      addParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, CREAM, { g: 0.03, drag: 0.975, life: rnd(45, 70), size: rnd(1.1, 1.9) * S, trail: 1.8 });
    }
    addSparkles(x, y, 14, pal);
  }

  // ====== 主题图案烟花 ======
  function addShape(sx, sy, tx, ty, color, o) {
    o = o || {};
    if (shapes.length > 1700) return;
    shapes.push({ sx: sx, sy: sy, tx: tx, ty: ty, x: sx, y: sy, age: 0, delay: o.delay || 0, life: o.life || 130, color: color, size: o.size || 2, flick: !!o.flick, phase: Math.random() * 6.28, dx: rnd(-0.05, 0.05), dy: rnd(-0.015, 0.015) });
  }

  var tcv = document.createElement('canvas'); tcv.width = 480; tcv.height = 180;
  var tcx = tcv.getContext('2d');
  function textPoints(text) {
    var w = tcv.width, h = tcv.height;
    tcx.clearRect(0, 0, w, h);
    var size = 110;
    tcx.font = '700 ' + size + 'px KuaiLe, "Songti SC", "PingFang SC", sans-serif';
    var mw = tcx.measureText(text).width || size * text.length;
    if (mw > w - 40) {
      size = Math.floor(size * (w - 40) / mw);
      tcx.font = '700 ' + size + 'px KuaiLe, "Songti SC", "PingFang SC", sans-serif';
      mw = tcx.measureText(text).width || size * text.length;
    }
    tcx.textAlign = 'center'; tcx.textBaseline = 'middle'; tcx.fillStyle = '#fff';
    tcx.fillText(text, w / 2, h / 2);
    var data = tcx.getImageData(0, 0, w, h).data;
    var step = text.length <= 2 ? 4 : 5;
    var pts = [];
    for (var yy = 0; yy < h; yy += step) {
      for (var xx = 0; xx < w; xx += step) {
        if (data[(yy * w + xx) * 4 + 3] > 120) pts.push([xx - w / 2, yy - h / 2]);
      }
    }
    if (pts.length > 900) {
      var skip = Math.ceil(pts.length / 900), out = [];
      for (var i = 0; i < pts.length; i += skip) out.push(pts[i]);
      pts = out;
    }
    var wantW = Math.min(W * (text.length <= 2 ? 0.5 : 0.74), text.length <= 2 ? 260 : 440);
    return { pts: pts, scale: wantW / mw };
  }
  function spawnText(text, x, y, pal) {
    var tp = textPoints(text), sc = tp.scale, pts = tp.pts;
    for (var i = 0; i < pts.length; i++) {
      var tx = x + pts[i][0] * sc, ty = y + pts[i][1] * sc;
      if (tx < 8 || tx > W - 8 || ty < 8 || ty > H - 8) continue;
      addShape(x + rnd(-26, 26), y + rnd(-26, 26), tx, ty, pick([GOLD, CREAM, pal[0], pal[1] || GOLD, '#ffb055']), { delay: rnd(0, 14), life: rnd(125, 160), size: rnd(1.4, 2.5) * S, flick: i % 9 === 0 });
    }
  }
  function spawnHeart(x, y, pal) {
    var n = 88, sc = Math.min(W, H) * 0.0105;
    for (var i = 0; i < n; i++) {
      var t = i / n * Math.PI * 2;
      var hx = 16 * Math.pow(Math.sin(t), 3);
      var hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      addShape(x + rnd(-14, 14), y + rnd(-14, 14), x + hx * sc, y + hy * sc, pick([PINK, RED, GOLD, CREAM]), { delay: rnd(0, 8), life: rnd(95, 125), size: rnd(1.5, 2.5) * S, flick: i % 7 === 0 });
    }
  }
  function spawnLantern(x, y, pal) {
    var sc = Math.min(W, H) * 0.012, pts = [], i, t, u;
    for (i = 0; i < 46; i++) { t = i / 46 * Math.PI * 2; pts.push([Math.cos(t) * 10, Math.sin(t) * 13]); }
    for (i = 0; i < 46; i++) { t = i / 46 * Math.PI * 2; pts.push([Math.cos(t) * 7, Math.sin(t) * 10]); }
    for (i = 0; i < 24; i++) { u = i / 23; pts.push([-5 + u * 10, -14.5]); }
    for (i = 0; i < 24; i++) { u = i / 23; pts.push([-4 + u * 8, 14.5]); }
    for (i = 0; i < 10; i++) { u = i / 9; pts.push([rnd(-0.8, 0.8), 15 + u * 6]); }
    var ribs = [-6, -3, 0, 3, 6];
    for (var r = 0; r < ribs.length; r++) {
      for (i = 0; i < 13; i++) { u = i / 12; pts.push([ribs[r] * (0.6 + 0.4 * Math.sin(u * Math.PI)), -11 + u * 22]); }
    }
    for (i = 0; i < pts.length; i++) {
      addShape(x + rnd(-10, 10), y + rnd(-10, 10), x + pts[i][0] * sc, y + pts[i][1] * sc, i % 4 === 0 ? GOLD : pick([RED, ORANGE, GOLD]), { delay: rnd(0, 10), life: rnd(110, 140), size: rnd(1.5, 2.5) * S, flick: i % 9 === 0 });
    }
  }

  // ====== 每帧更新 ======
  var timeToNext = 1800, launchCount = 0, nyFinale = false, started = false;

  function launchOne(special) {
    launchCount++;
    if (special || launchCount % 5 === 0) {
      var r = Math.random();
      if (r < 0.6) launch('text', { text: pick(TEXTS), x: W * 0.5 + rnd(-W * 0.12, W * 0.12) });
      else if (r < 0.82) launch('heart', {});
      else launch('lantern', {});
    } else {
      launch(pick(TYPES), {});
    }
  }
  function launchShowFinale() {
    var seq = [
      ['text', '2027', 0], ['chrysanthemum', null, 420], ['text', '新年快乐', 820],
      ['willow', null, 1250], ['peony', null, 1650], ['heart', null, 2050],
      ['lantern', null, 2450], ['text', '平安喜乐', 2900], ['chrysanthemum', null, 3400]
    ];
    for (var i = 0; i < seq.length; i++) {
      (function (it) {
        setTimeout(function () {
          if (it[0] === 'text') launch('text', { text: it[1], x: W * 0.5 + rnd(-W * 0.08, W * 0.08), y: H * 0.34 });
          else launch(it[0], {});
        }, it[2]);
      })(seq[i]);
    }
  }

  function update(dt, dtMs) {
    // 跨年层：语音祝福结束、newyear 的烟花画布出现后，把主题烟花放到最上层并来一场主题秀
    var ny = document.getElementById('nyOverlay');
    var nyOpen = !!(ny && !ny.classList.contains('hidden'));
    var nyCanvas = document.getElementById('xnFxCanvas');
    if (nyOpen && nyCanvas && !nyFinale) {
      nyFinale = true; cvs.style.zIndex = '121'; launchShowFinale();
    } else if (!nyOpen && nyFinale) {
      nyFinale = false; cvs.style.zIndex = '1';
    }

    timeToNext -= dtMs;
    if (timeToNext <= 0) {
      launchOne(nyOpen);
      timeToNext = nyFinale ? rnd(360, 700) : (nyOpen ? rnd(650, 1100) : rnd(1100, 2300));
    }

    var i, k, e, nx, ny2;
    for (i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      r.t += dt;
      k = Math.min(1, r.t / r.dur);
      e = 1 - Math.pow(1 - k, 1.6);
      nx = r.x0 + (r.x1 - r.x0) * k;
      ny2 = r.y0 + (r.y1 - r.y0) * e;
      r.px = r.x; r.py = r.y;
      r.x = nx; r.y = ny2;
      if (Math.random() < 0.75 * dt) {
        addParticle(r.x + rnd(-2, 2), r.y + rnd(0, 4), rnd(-0.25, 0.25), rnd(0.2, 0.8), pick([GOLD, CREAM, '#ffb055']), { g: 0.02, drag: 0.95, life: rnd(14, 24), size: rnd(1, 1.7) * S, trail: 1 });
      }
      if (k >= 1) {
        rockets.splice(i, 1);
        explode(r.type, r.x1, r.y1, r.payload, r.pal);
      }
    }

    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt);
      p.vy = p.vy * Math.pow(p.drag, dt) + p.g * dt;
      p.life -= dt;
      if (p.splitAt && !p.splitDone && p.max - p.life >= p.splitAt) {
        p.splitDone = true;
        for (var j = 0; j < p.splitN; j++) {
          var a2 = Math.random() * Math.PI * 2, sp2 = rnd(0.6, 2.2) * S;
          addParticle(p.x, p.y, p.vx * 0.3 + Math.cos(a2) * sp2, p.vy * 0.3 + Math.sin(a2) * sp2, p.color, { g: 0.05, drag: 0.98, life: rnd(18, 34), size: p.size * 0.65, trail: 1.6, flick: true });
        }
      }
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (i = shapes.length - 1; i >= 0; i--) {
      var s = shapes[i];
      s.age += dt;
      if (s.age >= s.life) { shapes.splice(i, 1); continue; }
      if (s.age < s.delay) continue;
      var ag = s.age - s.delay;
      k = Math.min(1, ag / 26);
      e = 1 - Math.pow(1 - k, 3);
      var drift = ag > 30 ? (ag - 30) : 0;
      s.x = s.sx + (s.tx - s.sx) * e + s.dx * drift;
      s.y = s.sy + (s.ty - s.sy) * e + s.dy * drift + 0.0016 * drift * drift;
    }

    for (i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age >= flashes[i].life) flashes.splice(i, 1);
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    var i, p;

    for (i = 0; i < flashes.length; i++) {
      var f = flashes[i], fa = f.age / f.life;
      ctx.globalAlpha = (1 - fa) * 0.45;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.maxR * (0.25 + fa * 0.9), 0, Math.PI * 2);
      ctx.fill();
    }

    for (i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      if (s.age < s.delay) continue;
      var ag = s.age - s.delay;
      var sa = ag > s.life - 30 ? Math.max(0, (s.life - ag) / 30) : 1;
      if (sa <= 0) continue;
      var tw = 0.72 + 0.28 * Math.sin(ag * 0.35 + s.phase);
      ctx.globalAlpha = sa * (s.flick ? tw : 1);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * (s.flick ? (0.7 + 0.45 * tw) : 1), 0, Math.PI * 2);
      ctx.fill();
      if (s.flick) {
        ctx.globalAlpha = sa * 0.35 * tw;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.size * 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (i = 0; i < particles.length; i++) {
      p = particles[i];
      var ratio = Math.max(0, p.life / p.max);
      var al = Math.min(1, ratio * 1.7);
      if (p.flick) al *= 0.65 + 0.35 * Math.sin(p.life * 0.8 + p.x);
      ctx.globalAlpha = Math.max(0, al);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.9;
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * p.trail, p.y - p.vy * p.trail);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    for (i = 0; i < rockets.length; i++) {
      var r = rockets[i];
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2 * S;
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.2 * S, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  var last = 0;
  function frame(ts) {
    if (!last) last = ts;
    var dtMs = Math.min(80, Math.max(0, ts - last));
    last = ts;
    var dt = dtMs / 16.667;
    update(dt, dtMs);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 开场先来一组
  if (!started) {
    started = true;
    setTimeout(function () { launch('chrysanthemum', {}); }, 500);
    setTimeout(function () { launch('text', { text: '2027', x: W * 0.5, y: H * 0.33 }); }, 1100);
    setTimeout(function () { launch('willow', {}); }, 1900);
  }

  // 点击「点一朵烟花」时，这边也放一朵更丰富的
  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.id === 'btnFirework') { launchOne(true); break; }
      t = t.parentNode;
    }
  }, true);

  // ====== 同房间好友的烟花：额外再放一朵 ======
  var fxClient = null, fxTopic = '', mqttTries = 0;
  function getRoom() {
    try {
      var m = /[?&]room=([^&]+)/.exec(location.search || '');
      var r = m ? decodeURIComponent(m[1]) : '';
      if (r) return r.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || '2027';
    } catch (e) {}
    try { return (localStorage.getItem('xn27_room') || '2027').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || '2027'; } catch (e) { return '2027'; }
  }
  function subscribeRoom() {
    if (!fxClient || !fxClient.connected) return;
    var t = 'xinnian2027/v1/r/' + getRoom() + '/fx';
    if (t === fxTopic) return;
    if (fxTopic) { try { fxClient.unsubscribe(fxTopic); } catch (e) {} }
    fxTopic = t;
    try { fxClient.subscribe(t, { qos: 0 }); } catch (e) {}
  }
  function connectFx() {
    if (!window.mqtt || !window.mqtt.connect) {
      if (mqttTries++ < 40) setTimeout(connectFx, 1500);
      return;
    }
    if (fxClient) return;
    try {
      fxClient = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
        clientId: 'xnfx_' + Math.random().toString(16).slice(2, 12),
        reconnectPeriod: 5000, connectTimeout: 9000, keepalive: 30
      });
      fxClient.on('connect', function () { fxTopic = ''; subscribeRoom(); });
      fxClient.on('message', function (topic, payload) {
        if (topic !== fxTopic) return;
        try {
          var d = JSON.parse(payload.toString());
          var me = null;
          try { me = JSON.parse(localStorage.getItem('xn27_profile') || 'null'); } catch (e) {}
          if (me && d && d.uid === me.uid) return;
          var pal = d && d.color ? [d.color, GOLD, CREAM] : null;
          if (Math.random() < 0.45) launch('text', { text: pick(TEXTS), x: W * 0.5 + rnd(-W * 0.1, W * 0.1), palette: pal });
          else launch(pick(['peony', 'chrysanthemum', 'willow', 'ring', 'heart', 'crossette']), { palette: pal });
        } catch (e) {}
      });
      fxClient.on('error', function () {});
    } catch (e) {}
  }
  connectFx();
  setInterval(function () { try { subscribeRoom(); } catch (e) {} }, 2500);

  // 排查用
  window.__xnFireworks = {
    state: function () { return { particles: particles.length, shapes: shapes.length, rockets: rockets.length, flashes: flashes.length, w: W, h: H, z: cvs.style.zIndex, nyFinale: nyFinale, types: TYPES.slice(), texts: TEXTS.slice() }; },
    launch: function (type, opts) { launch(type || 'peony', opts || {}); },
    text: function (t) { launch('text', { text: t || '2027', x: W * 0.5, y: H * 0.34 }); },
    pulse: function (n) { n = n || 1; for (var i = 0; i < n; i++) setTimeout(function () { launchOne(true); }, i * 200); },
    tick: function (ms) { var step = ms || 16.7; update(step / 16.667, step); render(); return this.state(); },
    sample: function () {
      try {
        var d = ctx.getImageData(0, 0, cvs.width, cvs.height).data, n = 0;
        for (var i = 3; i < d.length; i += 4 * 31) if (d[i] > 12) n++;
        return n;
      } catch (e) { return -1; }
    }
  };
})();
