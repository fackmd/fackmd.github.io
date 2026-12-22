/* 跨年前最后 3 秒：新年钟声 + 语音祝福 + 烟花 */
(function () {
  'use strict';
  if (window.__xnNewYearLoaded) return;
  window.__xnNewYearLoaded = true;

  var GREETING_TEXT = '新年好！新的一年，祝你和家人平安喜乐、万事顺意、心想事成！愿所有的美好都如约而至。2027，新年快乐！';
  var target, newYear = 2027;
  var counted = false, celebrated = false;
  var finalCd = null, fcNum = null;
  var finalCdOn = false, finalCdLast = 0;
  var bellAC = null;
  var finaleStarted = false;

  // ====== 目标时间（与主页倒计时保持一致）======
  var now = new Date();
  if (now.getMonth() === 0 && now.getDate() <= 2) target = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  else target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
  newYear = target.getFullYear();
  try {
    var mTest = /[?&]__nytest=(\d+(?:\.\d+)?)/.exec(location.search || '');
    if (mTest) { target = new Date(Date.now() + parseFloat(mTest[1]) * 1000); newYear = 2027; }
  } catch (e) {}

  function injectStyle() {
    if (document.getElementById('xnNyStyle')) return;
    var st = document.createElement('style');
    st.id = 'xnNyStyle';
    st.textContent = '.xn-final-cd{position:fixed;inset:0;z-index:115;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:radial-gradient(circle at 50% 42%,rgba(120,20,20,.72),rgba(6,1,2,.94) 72%);animation:xnFcIn .3s ease both}' +
      '.xn-final-cd.xn-hide{display:none}' +
      '.xn-fc-label{font-size:14px;letter-spacing:4px;color:#f3d7c4;margin-bottom:6px}' +
      '.xn-fc-num{font-family:\'KuaiLe\',sans-serif;font-size:clamp(150px,46vw,240px);line-height:1;color:#ffd166;text-shadow:0 0 40px rgba(255,150,60,.85),0 0 90px rgba(255,80,40,.5);animation:xnFcPop .95s ease-out both}' +
      '.xn-fc-tip{margin-top:8px;font-size:13px;color:#ffe9b0;letter-spacing:2px}' +
      '@keyframes xnFcIn{from{opacity:0}to{opacity:1}}' +
      '@keyframes xnFcPop{0%{transform:scale(.55);opacity:.2}30%{transform:scale(1.14);opacity:1}100%{transform:scale(1);opacity:1}}';
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureOverlay() {
    if (finalCd) return;
    injectStyle();
    var wrap = document.createElement('div');
    wrap.id = 'xnFinalCd';
    wrap.className = 'xn-final-cd xn-hide';
    var label = document.createElement('div');
    label.className = 'xn-fc-label';
    label.textContent = '距离 ' + newYear + ' 年还有';
    var num = document.createElement('div');
    num.id = 'xnFcNum';
    num.className = 'xn-fc-num';
    num.textContent = '3';
    var tip = document.createElement('div');
    tip.className = 'xn-fc-tip';
    tip.textContent = '🔔 听，新年的钟声要敲响了';
    wrap.appendChild(label); wrap.appendChild(num); wrap.appendChild(tip);
    document.body.appendChild(wrap);
    finalCd = wrap; fcNum = num;
  }

  function showCountdown(diff) {
    ensureOverlay();
    finalCdOn = true;
    if (finalCd.classList.contains('xn-hide')) finalCd.classList.remove('xn-hide');
    var n = Math.max(1, Math.ceil(diff / 1000));
    if (n !== finalCdLast) {
      finalCdLast = n;
      fcNum.textContent = n;
      fcNum.style.animation = 'none'; void fcNum.offsetWidth; fcNum.style.animation = '';
      bellStrike(0.9);
    }
  }
  function hideCountdown() {
    finalCdOn = false; finalCdLast = 0;
    if (finalCd) finalCd.classList.add('xn-hide');
  }

  // ====== 钟声（Web Audio 合成）======
  function unlockBellAudio() {
    try {
      if (!bellAC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (C) bellAC = new C();
      }
      if (bellAC && bellAC.state === 'suspended') {
        var p = bellAC.resume(); if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }
  function bellStrike(strength) {
    try {
      unlockBellAudio();
      if (!bellAC) return;
      var t = bellAC.currentTime + 0.02, s = strength || 1, base = 587.33;
      var parts = [[1, 1, 2.8], [2, 0.5, 2.0], [2.76, 0.28, 1.5], [4.07, 0.16, 1.0], [5.4, 0.12, 0.8], [0.5, 0.35, 2.6]];
      for (var i = 0; i < parts.length; i++) {
        var h = parts[i];
        var o = bellAC.createOscillator(), g = bellAC.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(base * h[0], t);
        o.frequency.exponentialRampToValueAtTime(base * h[0] * 0.997, t + h[2]);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.32 * h[1] * s, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + h[2]);
        o.connect(g); g.connect(bellAC.destination);
        o.start(t); o.stop(t + h[2] + 0.05);
      }
    } catch (e) {}
  }

  // ====== 语音祝福（浏览器中文语音合成）======
  function playGreeting(onEnd) {
    var called = false, spoke = false;
    function done() { if (called) return; called = true; if (onEnd) onEnd(); }
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        var ss = window.speechSynthesis;
        try { ss.cancel(); } catch (e0) {}
        var u = new SpeechSynthesisUtterance(GREETING_TEXT);
        u.lang = 'zh-CN'; u.rate = 0.92; u.pitch = 1.05; u.volume = 1;
        try {
          var vs = ss.getVoices() || [];
          var zh = vs.filter(function (v) { return /zh|cmn|chinese|中文|普通话/i.test((v.lang || '') + ' ' + (v.name || '')); });
          var pick = zh.filter(function (v) { return /Tingting|婷婷|Xiaoxiao|晓晓|Yunjian|云健|Meijia|美佳|Sinji|Google|普通话/i.test(v.name || ''); })[0] || zh[0];
          if (pick) u.voice = pick;
        } catch (e1) {}
        var started = false;
        u.onstart = function () { started = true; };
        u.onend = done;
        u.onerror = done;
        ss.speak(u);
        spoke = true;
        // 如果 2.2 秒后语音仍没有开始（被浏览器拦截或无中文语音），就不再等待，直接进入烟花
        setTimeout(function () { if (!started && !ss.speaking) done(); }, 2200);
        setTimeout(done, 16000);
      }
    } catch (e) {}
    if (!spoke) setTimeout(done, 1000);
    return spoke;
  }

  // ====== 跨年页面与“再听一遍祝福”按钮 ======
  function ensurePageOverlay() {
    var ny = document.getElementById('nyOverlay');
    if (!ny) return null;
    if (ny.classList.contains('hidden')) ny.classList.remove('hidden');
    var y = document.getElementById('nyYear'); if (y) y.textContent = newYear;
    return ny;
  }
  function setSub(html) {
    var sub = document.getElementById('nySub');
    if (sub) sub.innerHTML = html;
  }
  function enhanceOverlay() {
    var ny = ensurePageOverlay();
    if (!ny || document.getElementById('xnGreetReplay')) return;
    var close = document.getElementById('nyClose');
    if (!close) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center';
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'xnGreetReplay'; b.className = 'btn'; b.textContent = '🔊 再听一遍祝福';
    b.addEventListener('click', function () {
      bellStrike(0.8);
      playGreeting(function () { startFinale(); });
    });
    var parent = close.parentNode || ny;
    if (parent.insertBefore) parent.insertBefore(wrap, close); else parent.appendChild(wrap);
    wrap.appendChild(b);
    wrap.appendChild(close);
  }

  // ====== 零点：钟声 + 祝福 + 烟花 ======
  function startCelebration() {
    celebrated = true;
    hideCountdown();
    ensurePageOverlay();
    enhanceOverlay();
    setSub('🔔 新年钟声已敲响，正在为你送上新年祝福…<br>愿你和朋友们都在彼此身边，所求皆如愿，所行化坦途 ✨');
    bellStrike(1.2);
    setTimeout(function () { bellStrike(0.85); }, 700);
    playGreeting(function () { startFinale(); });
  }

  // ====== 烟花（独立画布，盖在跨年页面上方）======
  var fxCanvas = null, fxCtx = null, fxCw = 0, fxCh = 0, fxDpr = 1;
  var fxParts = [], fxRunning = false, fxSpawnTimer = null;
  var FX_COLORS = ['#ffd166', '#ff6b6b', '#4ecdc4', '#a78bfa', '#f472b6', '#fb923c', '#34d399', '#60a5fa', '#fff3c4', '#ffe9b0'];
  function ensureFxCanvas() {
    if (fxCanvas) return;
    fxCanvas = document.createElement('canvas');
    fxCanvas.id = 'xnFxCanvas';
    fxCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:120';
    document.body.appendChild(fxCanvas);
    resizeFx();
    window.addEventListener('resize', resizeFx);
  }
  function resizeFx() {
    if (!fxCanvas) return;
    fxDpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCw = window.innerWidth; fxCh = window.innerHeight;
    fxCanvas.width = Math.floor(fxCw * fxDpr); fxCanvas.height = Math.floor(fxCh * fxDpr);
    fxCanvas.style.width = fxCw + 'px'; fxCanvas.style.height = fxCh + 'px';
    fxCtx = fxCanvas.getContext('2d');
    if (fxCtx) fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
  }
  function fxBurst(x, y, color, count) {
    if (fxParts.length > 1400) return;
    count = count || 76;
    var base = color || FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (Math.random() * 0.75 + 0.25) * (Math.min(fxCw, fxCh) / 560) * 6.2;
      fxParts.push({ x: x, y: y, px: x, py: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 60 + Math.random() * 55, max: 115, size: 1.4 + Math.random() * 2.2, color: base });
    }
  }
  function fxLoop() {
    if (!fxRunning || !fxCtx) return;
    fxCtx.clearRect(0, 0, fxCw, fxCh);
    fxCtx.globalCompositeOperation = 'lighter';
    for (var i = fxParts.length - 1; i >= 0; i--) {
      var p = fxParts[i];
      p.px = p.x; p.py = p.y;
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.055;
      p.x += p.vx; p.y += p.vy; p.life--;
      if (p.life <= 0) { fxParts.splice(i, 1); continue; }
      var a = Math.max(0, p.life / p.max);
      fxCtx.globalAlpha = a;
      fxCtx.strokeStyle = p.color; fxCtx.lineWidth = p.size * 0.9;
      fxCtx.beginPath(); fxCtx.moveTo(p.px, p.py); fxCtx.lineTo(p.x, p.y); fxCtx.stroke();
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2); fxCtx.fill();
    }
    fxCtx.globalAlpha = 1; fxCtx.globalCompositeOperation = 'source-over';
    if (fxParts.length > 0 || fxSpawnTimer) requestAnimationFrame(fxLoop);
    else fxRunning = false;
  }
  function startFinale() {
    if (finaleStarted) return;
    finaleStarted = true;
    setSub('🎆 新年快乐！愿你和朋友们都在彼此身边<br>所求皆如愿，所行化坦途 ✨');
    ensureFxCanvas();
    fxParts.length = 0;
    function fire() {
      fxBurst(fxCw * (0.16 + Math.random() * 0.68), fxCh * (0.14 + Math.random() * 0.42), null, 74 + Math.floor(Math.random() * 50));
      if (Math.random() < 0.35) fxBurst(fxCw * (0.2 + Math.random() * 0.6), fxCh * (0.15 + Math.random() * 0.35), '#ffe9b0', 90);
    }
    fire();
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxLoop); }
    var n = 0;
    fxSpawnTimer = setInterval(function () {
      fire();
      if (++n >= 22) { clearInterval(fxSpawnTimer); fxSpawnTimer = null; }
    }, 240);
  }

  // ====== 主循环 ======
  function tick() {
    var diff = target.getTime() - Date.now();
    if (diff > 0) {
      counted = true;
      if (diff <= 3000) showCountdown(diff);
      else if (finalCdOn) hideCountdown();
    } else if (!celebrated) {
      if (finalCdOn) hideCountdown();
      if (counted) startCelebration();
    }
  }

  document.addEventListener('pointerdown', unlockBellAudio, { passive: true });
  document.addEventListener('touchstart', unlockBellAudio, { passive: true });
  document.addEventListener('keydown', unlockBellAudio);
  setInterval(tick, 100);
  tick();

  // 便于排查状态（不影响页面）
  window.__xnNewYear = {
    info: function () {
      return { target: target.getTime(), now: Date.now(), diff: target.getTime() - Date.now(), counted: counted, celebrated: celebrated, finalCdOn: finalCdOn, newYear: newYear };
    }
  };
})();
