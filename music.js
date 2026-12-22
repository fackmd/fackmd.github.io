/* 烟火新年 · 背景音乐播放器（内置原创合成曲目 + 从手机选歌）
 * 不依赖外部音频文件：内置 5 首用 Web Audio 实时合成的 R&B / 流行风格音乐；
 * 想听具体歌手的原曲，可以用「从手机选歌」添加手机里的音频文件播放。 */
(function () {
  'use strict';
  if (window.__xnMusicLoaded) return;
  window.__xnMusicLoaded = true;

  // ====== 偏好 ======
  var STORE_KEY = 'xn27_music';
  function loadPref() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function savePref(o) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {}
  }
  var pref = loadPref();
  var volume = (typeof pref.vol === 'number') ? Math.max(0, Math.min(1, pref.vol)) : 0.6;
  var lastSynth = (typeof pref.track === 'number' && pref.track >= 0 && pref.track < 5) ? pref.track : 0;

  // ====== 合成曲目定义 ======
  // prog: 每小节 { bass: 低音 MIDI, notes: 和弦音 MIDI }；鼓点/贝斯/和弦为 16 步字符串
  var TRACKS = [
    {
      id: 'citypop', name: '特别的新年', sub: 'City Pop · R&B 律动', bpm: 96, swing: 0.16,
      prog: [
        { bass: 41, notes: [57, 60, 64, 67] },   // Fmaj9
        { bass: 38, notes: [53, 57, 60, 64] },   // Dm9
        { bass: 43, notes: [58, 62, 65, 69] },   // Gm9
        { bass: 36, notes: [52, 57, 58, 62] }    // C13
      ],
      kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.o.',
      bassPat: 'R.....R..F...O..', epPat: 'C.......c...c...',
      scale: [65, 67, 69, 72, 74, 77, 79, 81],
      lead: [
        [null, 3, 4, null, 3, 2, null, 1],
        [null, 1, 2, null, 4, null, 3, 2],
        [null, 3, 5, 4, null, 3, 2, null],
        [null, 2, 3, null, 1, 0, null, null]
      ],
      drumsVol: 0.80, bassVol: 0.90, epVol: 1.00, leadVol: 0.95, padVol: 0
    },
    {
      id: 'soul', name: '零点以前', sub: 'Soul · 慢板 R&B', bpm: 72, swing: 0.22,
      prog: [
        { bass: 39, notes: [55, 58, 62, 65] },   // Ebmaj9
        { bass: 36, notes: [51, 55, 58, 62] },   // Cm9
        { bass: 44, notes: [55, 60, 63, 67] },   // Abmaj9
        { bass: 46, notes: [56, 62, 65, 67] }    // Bb13
      ],
      kick: 'x.........x.....', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.',
      bassPat: 'R.....F...R...O.', epPat: 'C.......c.......',
      scale: [63, 65, 67, 70, 72, 75, 77, 79],
      lead: [
        [null, null, 2, null, 3, 2, null, null],
        [null, 1, 2, null, 0, null, 1, null],
        [null, 2, 3, 4, null, 3, null, 2],
        [null, null, 1, null, 2, 1, 0, null]
      ],
      drumsVol: 0.68, bassVol: 0.95, epVol: 1.05, leadVol: 1.00, padVol: 0.55
    },
    {
      id: 'party', name: '倒数 3-2-1', sub: '流行 · 轻快', bpm: 118, swing: 0.08,
      prog: [
        { bass: 36, notes: [52, 55, 60, 62] },   // Cadd9
        { bass: 45, notes: [52, 55, 60, 64] },   // Am7
        { bass: 41, notes: [52, 57, 60, 64] },   // Fmaj7
        { bass: 43, notes: [50, 55, 59, 64] }    // G6
      ],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
      bassPat: 'R.R.F.R.R.R.F.O.', epPat: 'C...c...c...c...',
      scale: [60, 62, 64, 67, 69, 72, 74, 76],
      lead: [
        [2, null, 3, 4, null, 3, 2, null],
        [1, null, 2, 3, null, 4, 3, null],
        [2, 3, 4, null, 5, null, 4, 3],
        [4, null, 2, null, 1, 0, null, null]
      ],
      drumsVol: 0.82, bassVol: 0.90, epVol: 0.92, leadVol: 0.98, padVol: 0
    },
    {
      id: 'snow', name: '雪落跨年夜', sub: '钢琴 · 安静', bpm: 66, swing: 0.12,
      prog: [
        { bass: 45, notes: [55, 59, 60, 64] },   // Am9
        { bass: 41, notes: [57, 60, 64, 67] },   // Fmaj9
        { bass: 36, notes: [55, 59, 64, 67] },   // Cmaj7
        { bass: 43, notes: [59, 62, 64, 67] }    // G6
      ],
      kick: 'x...............', snare: '', hat: '..x...x...x...x.',
      bassPat: 'R...............', epPat: 'C...............',
      scale: [60, 62, 64, 67, 69, 72, 74, 76],
      lead: [
        [null, null, 4, null, null, 2, null, null],
        [null, 3, null, null, 1, null, null, null],
        [null, null, 2, null, 4, null, 3, null],
        [null, 1, null, null, null, 0, null, null]
      ],
      drumsVol: 0.32, bassVol: 0.55, epVol: 0.95, leadVol: 0.90, padVol: 0.95, longEp: true
    },
    {
      id: 'funk', name: '烟花不散场', sub: 'Funk · 律动', bpm: 104, swing: 0.14,
      prog: [
        { bass: 38, notes: [53, 57, 60, 64] },   // Dm9
        { bass: 43, notes: [53, 57, 59, 64] },   // G13
        { bass: 36, notes: [52, 55, 59, 62] },   // Cmaj9
        { bass: 45, notes: [55, 61, 64, 67] }    // A7#9
      ],
      kick: 'x..x....x..x....', snare: '....x..x....x...', hat: 'x.x.x.x.x.x.x.o.',
      bassPat: 'R..R..F.R..O..F.', epPat: 'C...c.c.c...c.c.',
      scale: [62, 64, 65, 67, 69, 71, 72, 74],
      lead: [
        [null, 0, 2, null, 3, 2, 0, null],
        [null, 1, 2, null, 4, 3, null, 2],
        [null, 2, 4, 3, null, 2, 1, null],
        [null, 0, null, 2, 1, null, 0, null]
      ],
      drumsVol: 0.84, bassVol: 0.95, epVol: 0.88, leadVol: 0.95, padVol: 0
    }
  ];
  lastSynth = Math.min(lastSynth, TRACKS.length - 1);

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ====== 音频引擎 ======
  var AC = null, master = null, comp = null, noiseBuf = null;
  var timer = null, nextTime = 0, stepIdx = 0, curTrack = null;
  var state = { mode: null, synthIndex: lastSynth, localIndex: -1, playing: false };
  var localTracks = [];

  function ensureAC() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!AC) {
      AC = new Ctx();
      master = AC.createGain();
      master.gain.value = volume;
      comp = AC.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 4;
      comp.attack.value = 0.005; comp.release.value = 0.2;
      master.connect(comp); comp.connect(AC.destination);
      var len = Math.floor(AC.sampleRate * 0.6);
      noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return AC;
  }

  function resumeAC() {
    if (!AC) return;
    if (AC.state === 'suspended') {
      try {
        var p = AC.resume();
        if (p && p.catch) p.catch(function () { toast('当前设备暂时无法播放声音'); });
      } catch (e) { toast('当前设备暂时无法播放声音'); }
    }
  }

  // —— 音色 ——
  function ep(freq, t, dur, vel) {
    if (!AC) return;
    var g = AC.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(vel * 0.38, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o1 = AC.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    var o2 = AC.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2.0;
    var g2 = AC.createGain(); g2.gain.value = 0.16;
    var o3 = AC.createOscillator(); o3.type = 'sine'; o3.frequency.value = freq * 4.0;
    var g3 = AC.createGain(); g3.gain.value = 0.035;
    o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
    g.connect(master);
    var end = t + dur + 0.05;
    o1.start(t); o2.start(t); o3.start(t);
    o1.stop(end); o2.stop(end); o3.stop(end);
  }
  function pad(freq, t, dur, vel) {
    if (!AC) return;
    var o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = 820; f.Q.value = 0.6;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.55);
    g.gain.setValueAtTime(vel, Math.max(t + 0.6, t + dur - 0.7));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function bass(freq, t, dur, vel) {
    if (!AC) return;
    var g = AC.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vel * 0.55, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 430;
    var o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq;
    var o2 = AC.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq;
    var g2 = AC.createGain(); g2.gain.value = 1.05;
    o.connect(f); f.connect(g); o2.connect(g); g.connect(master);
    var end = t + dur + 0.05;
    o.start(t); o2.start(t); o.stop(end); o2.stop(end);
  }
  function lead(freq, t, dur, vel) {
    if (!AC) return;
    var g = AC.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = AC.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    var o2 = AC.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
    var g2 = AC.createGain(); g2.gain.value = 0.14;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
    var end = t + dur + 0.04;
    o.start(t); o2.start(t); o.stop(end); o2.stop(end);
  }
  function noiseHit(t, dur, vol, type, freq, q) {
    if (!AC || !noiseBuf) return;
    var src = AC.createBufferSource(); src.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq || 6000;
    if (q) f.Q.value = q;
    var g = AC.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }
  function kick(t, vol) {
    if (!AC) return;
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.27);
  }
  function snare(t, vol) {
    noiseHit(t, 0.15, vol, 'bandpass', 1900, 0.9);
    if (!AC) return;
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(200, t);
    g.gain.setValueAtTime(vol * 0.45, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.12);
  }
  function hat(t, vol, open) {
    noiseHit(t, open ? 0.22 : 0.045, vol, 'highpass', 7600, 0.7);
  }

  function scheduleStep(idx, time) {
    var t = curTrack;
    if (!t) return;
    var s = idx % 16;
    var bar = Math.floor(idx / 16) % t.prog.length;
    var ch = t.prog[bar];
    var stepDur = 60 / t.bpm / 4;
    if (s % 2 === 1 && t.swing) time += stepDur * t.swing;
    var dv = t.drumsVol || 0.8;

    // 鼓
    if (t.kick && t.kick.charAt(s) === 'x') kick(time, 0.85 * dv);
    if (t.snare && t.snare.charAt(s) === 'x') snare(time, 0.42 * dv);
    if (t.hat) {
      var hc = t.hat.charAt(s);
      if (hc === 'x') hat(time, 0.10 * dv, false);
      else if (hc === 'o') hat(time, 0.11 * dv, true);
    }

    // 和弦 / 钢琴
    if (t.epPat) {
      var ec = t.epPat.charAt(s);
      if (ec === 'C' || ec === 'c') {
        var beat = 60 / t.bpm;
        var dur = t.longEp ? beat * 3.8 : (ec === 'C' ? beat * 1.35 : beat * 0.26);
        var ev = (ec === 'C' ? 0.085 : 0.058) * (t.epVol || 1);
        for (var i = 0; i < ch.notes.length; i++) ep(mtof(ch.notes[i]), time, dur, ev);
      }
    }
    // 铺底 Pad（每小节开始）
    if (s === 0 && t.padVol) {
      var barDur = (60 / t.bpm) * 4;
      for (var j = 0; j < ch.notes.length; j++) pad(mtof(ch.notes[j]), time, barDur, 0.03 * t.padVol);
      pad(mtof(ch.bass + 12), time, barDur, 0.022 * t.padVol);
    }
    // 贝斯
    if (t.bassPat) {
      var bp = t.bassPat.charAt(s);
      if (bp !== '.') {
        var off = bp === 'R' ? 0 : (bp === 'F' ? 7 : (bp === 'O' ? 12 : 0));
        bass(mtof(ch.bass + off), time, 0.42, 0.24 * (t.bassVol || 1));
      }
    }
    // 旋律（8 分音符网格）
    if (s % 2 === 0 && t.lead) {
      var arr = t.lead[bar];
      var deg = arr[s / 2];
      if (deg !== null && deg !== undefined) {
        var note = t.scale[deg % t.scale.length];
        lead(mtof(note), time, (60 / t.bpm / 2) * 0.8, 0.15 * (t.leadVol || 1));
      }
    }
  }

  function scheduler() {
    if (!AC || !state.playing || state.mode !== 'synth' || !curTrack) return;
    var stepDur = 60 / curTrack.bpm / 4;
    if (nextTime < AC.currentTime - 0.2) nextTime = AC.currentTime + 0.05;
    var guard = 0;
    while (nextTime < AC.currentTime + 0.12 && guard++ < 32) {
      scheduleStep(stepIdx, nextTime);
      stepIdx++;
      nextTime += stepDur;
    }
  }

  function stopSynthTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  // ====== 本地音频 ======
  var audioEl = null;
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function fmtSize(bytes) {
    if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  // ====== UI ======
  var fab, panel, listEl, titleEl, subEl, playBtn, eqEl, progEl, seekEl, curEl, durEl, volEl, volVal, fileInput;
  var progTimer = null;

  function toast(msg) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2400);
  }

  function css() {
    var style = document.createElement('style');
    style.id = 'xn-music-style';
    style.textContent = [
      '.xnm-fab{position:fixed;right:14px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:90;display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;border:1px solid rgba(255,209,102,.5);background:linear-gradient(150deg,rgba(64,14,20,.96),rgba(30,6,10,.96));color:#ffe9c7;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.45),0 0 0 1px rgba(255,209,102,.1);-webkit-tap-highlight-color:transparent;transition:transform .15s}',
      '.xnm-fab:active{transform:scale(.95)}',
      '.xnm-fab .xnm-note{font-size:17px;line-height:1}',
      '.xnm-fab.playing .xnm-note{animation:xnmBeat 1s ease-in-out infinite}',
      '@keyframes xnmBeat{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-3px) rotate(6deg)}}',
      '.xnm-panel{position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:91;width:min(360px,calc(100vw - 24px));max-height:min(72vh,620px);overflow-y:auto;padding:14px;border-radius:20px;border:1px solid rgba(255,209,102,.38);background:linear-gradient(165deg,#3a0c12,#1e0508);box-shadow:0 24px 70px rgba(0,0,0,.6);color:#fff3df;-webkit-overflow-scrolling:touch;transform-origin:bottom right;animation:xnmIn .2s ease both}',
      '@keyframes xnmIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}',
      '.xnm-panel.hidden{display:none}',
      '.xnm-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-family:"KuaiLe",-apple-system,sans-serif;font-size:17px;color:#ffe29a;letter-spacing:1px}',
      '.xnm-close{appearance:none;border:1px solid rgba(255,209,102,.3);background:rgba(255,255,255,.06);color:#ffe9c7;width:30px;height:30px;border-radius:50%;font-size:14px;cursor:pointer;line-height:1}',
      '.xnm-now{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.08);margin-bottom:10px}',
      '.xnm-now-info{flex:1;min-width:0}',
      '.xnm-title{font-size:15px;font-weight:700;color:#ffe9c7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.xnm-sub{font-size:11px;color:#d8b3a3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.xnm-eq{display:flex;align-items:flex-end;gap:2px;height:20px;flex-shrink:0}',
      '.xnm-eq i{display:block;width:3px;height:5px;border-radius:2px;background:#ffd166;opacity:.35}',
      '.xnm-eq.on i{opacity:1;animation:xnmEq .8s ease-in-out infinite}',
      '.xnm-eq.on i:nth-child(2){animation-delay:.15s}.xnm-eq.on i:nth-child(3){animation-delay:.3s}.xnm-eq.on i:nth-child(4){animation-delay:.45s}',
      '@keyframes xnmEq{0%,100%{height:5px}50%{height:18px}}',
      '.xnm-controls{display:flex;align-items:center;justify-content:center;gap:18px;margin:6px 0 10px}',
      '.xnm-ctrl{appearance:none;border:1px solid rgba(255,209,102,.32);background:rgba(255,255,255,.06);color:#ffe9c7;width:42px;height:42px;border-radius:50%;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}',
      '.xnm-ctrl:active{transform:scale(.94)}',
      '.xnm-play{width:54px;height:54px;font-size:20px;border:none;background:linear-gradient(135deg,#ffe08a,#ff9a3c);color:#4b0b0b;box-shadow:0 6px 20px rgba(255,150,60,.4)}',
      '.xnm-progress{margin:2px 0 8px}',
      '.xnm-progress input[type=range],.xnm-vol input[type=range]{width:100%;accent-color:#ffd166;height:22px}',
      '.xnm-times{display:flex;justify-content:space-between;font-size:11px;color:#d8b3a3;margin-top:-4px}',
      '.xnm-vol{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;color:#d8b3a3}',
      '.xnm-vol input{flex:1}',
      '.xnm-vol #xnm-vol-val{width:26px;text-align:right;font-size:11px}',
      '.xnm-section{font-size:12px;color:#d8b3a3;letter-spacing:1px;margin:8px 0 6px}',
      '.xnm-list{display:flex;flex-direction:column;gap:6px}',
      '.xnm-item{display:flex;align-items:center;gap:9px;width:100%;text-align:left;padding:9px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.045);color:#fff3df;cursor:pointer;font-size:13px;appearance:none}',
      '.xnm-item:active{background:rgba(255,209,102,.14)}',
      '.xnm-item.active{border-color:rgba(255,209,102,.6);background:rgba(255,209,102,.12)}',
      '.xnm-item .ic{font-size:17px;flex-shrink:0}',
      '.xnm-item .nm{flex:1;min-width:0}',
      '.xnm-item .nm b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.xnm-item .nm small{display:block;font-size:10.5px;color:#d8b3a3;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.xnm-item .tag{font-size:10px;color:#ffd166;flex-shrink:0}',
      '.xnm-item .rm{appearance:none;border:none;background:transparent;color:#d8b3a3;font-size:14px;padding:4px;cursor:pointer;flex-shrink:0}',
      '.xnm-add{display:block;margin-top:10px;text-align:center;padding:10px;border-radius:12px;border:1px dashed rgba(255,209,102,.45);background:rgba(255,209,102,.07);color:#ffe6bd;font-size:13px;font-weight:600;cursor:pointer}',
      '.xnm-add input{display:none}',
      '.xnm-hint{font-size:11px;line-height:1.7;color:#c9a698;margin:9px 0 2px}',
      'footer{padding-bottom:60px}',
      '@media (max-width:380px){.xnm-fab .xnm-fab-label{display:none}.xnm-fab{padding:12px;border-radius:50%}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function buildUI() {
    css();
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'xnm-fab'; fab.id = 'xnm-fab';
    fab.setAttribute('aria-label', '打开音乐播放器');
    fab.innerHTML = '<span class="xnm-note">🎵</span><span class="xnm-fab-label">音乐</span>';
    document.body.appendChild(fab);

    panel = document.createElement('div');
    panel.className = 'xnm-panel hidden'; panel.id = 'xnm-panel';
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '背景音乐');
    panel.innerHTML =
      '<div class="xnm-head"><span>🎵 背景音乐</span><button type="button" class="xnm-close" id="xnm-close" aria-label="关闭音乐面板">✕</button></div>' +
      '<div class="xnm-now"><div class="xnm-now-info"><div class="xnm-title" id="xnm-title">选一首歌开始</div><div class="xnm-sub" id="xnm-sub">内置原创音乐 · 也可从手机选歌</div></div>' +
      '<div class="xnm-eq" id="xnm-eq"><i></i><i></i><i></i><i></i></div></div>' +
      '<div class="xnm-controls">' +
      '<button type="button" class="xnm-ctrl" id="xnm-prev" aria-label="上一首">⏮</button>' +
      '<button type="button" class="xnm-ctrl xnm-play" id="xnm-play" aria-label="播放或暂停">▶</button>' +
      '<button type="button" class="xnm-ctrl" id="xnm-next" aria-label="下一首">⏭</button>' +
      '</div>' +
      '<div class="xnm-progress" id="xnm-progress" style="display:none">' +
      '<input type="range" id="xnm-seek" min="0" max="1000" value="0" aria-label="播放进度">' +
      '<div class="xnm-times"><span id="xnm-cur">0:00</span><span id="xnm-dur">0:00</span></div></div>' +
      '<div class="xnm-vol"><span>🔊</span><input type="range" id="xnm-vol" min="0" max="100" value="' + Math.round(volume * 100) + '" aria-label="音量"><span id="xnm-vol-val">' + Math.round(volume * 100) + '</span></div>' +
      '<div class="xnm-section">选择歌曲</div>' +
      '<div class="xnm-list" id="xnm-list"></div>' +
      '<label class="xnm-add">＋ 从手机选歌（mp3 / m4a / wav…）<input type="file" id="xnm-file" accept="audio/*,.mp3,.m4a,.wav,.flac,.aac,.ogg,.opus" multiple></label>' +
      '<p class="xnm-hint">内置曲目是本应用原创合成的 R&amp;B / 流行风格音乐。想听方大同《特别的人》《春风吹》《Love Song》《三人游》等原曲，把歌曲文件存到手机后，点上面按钮选进来就能播放。</p>';
    document.body.appendChild(panel);

    audioEl = document.createElement('audio');
    audioEl.id = 'xnm-audio'; audioEl.preload = 'metadata'; audioEl.setAttribute('playsinline', '');
    audioEl.style.display = 'none';
    document.body.appendChild(audioEl);

    listEl = document.getElementById('xnm-list');
    titleEl = document.getElementById('xnm-title');
    subEl = document.getElementById('xnm-sub');
    playBtn = document.getElementById('xnm-play');
    eqEl = document.getElementById('xnm-eq');
    progEl = document.getElementById('xnm-progress');
    seekEl = document.getElementById('xnm-seek');
    curEl = document.getElementById('xnm-cur');
    durEl = document.getElementById('xnm-dur');
    volEl = document.getElementById('xnm-vol');
    volVal = document.getElementById('xnm-vol-val');
    fileInput = document.getElementById('xnm-file');

    fab.addEventListener('click', function () {
      panel.classList.toggle('hidden');
      if (!panel.classList.contains('hidden')) updateUI();
    });
    document.getElementById('xnm-close').addEventListener('click', function () { panel.classList.add('hidden'); });
    document.getElementById('xnm-play').addEventListener('click', togglePlay);
    document.getElementById('xnm-prev').addEventListener('click', function () { step(-1); });
    document.getElementById('xnm-next').addEventListener('click', function () { step(1); });

    volEl.addEventListener('input', function () {
      volume = Math.max(0, Math.min(1, Number(volEl.value) / 100));
      volVal.textContent = Math.round(volume * 100);
      if (master) master.gain.value = volume;
      if (audioEl) audioEl.volume = volume;
      pref.vol = volume; savePref({ vol: volume, track: state.synthIndex });
    });

    seekEl.addEventListener('input', function () {
      if (state.mode === 'local' && audioEl && isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = (Number(seekEl.value) / 1000) * audioEl.duration;
      }
    });

    fileInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fileInput.files || []);
      if (!files.length) return;
      var start = localTracks.length, added = 0;
      files.forEach(function (f) {
        var isAudio = /^audio\//.test(f.type || '') || /\.(mp3|m4a|wav|flac|aac|ogg|opus)$/i.test(f.name || '');
        if (!isAudio) return;
        localTracks.push({
          name: (f.name || '未命名').replace(/\.[^.]+$/, ''),
          sub: fmtSize(f.size || 0),
          url: URL.createObjectURL(f)
        });
        added++;
      });
      fileInput.value = '';
      if (!added) { toast('没有找到可播放的音频文件'); return; }
      renderList();
      playLocal(start);
      toast('已加入 ' + added + ' 首歌曲');
    });

    audioEl.addEventListener('play', function () {
      if (state.mode === 'local') { state.playing = true; updateUI(); startProgress(); }
    });
    audioEl.addEventListener('pause', function () {
      if (state.mode === 'local') { state.playing = false; updateUI(); stopProgress(); }
    });
    audioEl.addEventListener('ended', function () {
      if (state.mode === 'local') step(1);
    });
    audioEl.addEventListener('loadedmetadata', function () {
      if (state.mode === 'local') updateProgress();
    });
    audioEl.addEventListener('error', function () {
      if (state.mode === 'local') { state.playing = false; updateUI(); toast('这首歌无法播放，换一首试试'); }
    });

    renderList();
  }

  // ====== 播放控制 ======
  function allItems() {
    var arr = TRACKS.map(function (t, i) { return { kind: 'synth', i: i, name: t.name, sub: t.sub }; });
    localTracks.forEach(function (t, i) { arr.push({ kind: 'local', i: i, name: t.name, sub: '手机歌曲 · ' + t.sub }); });
    return arr;
  }
  function currentPos() {
    if (state.mode === 'synth') return state.synthIndex;
    if (state.mode === 'local') return TRACKS.length + state.localIndex;
    return -1;
  }
  function playAt(pos) {
    var items = allItems();
    if (!items.length) return;
    if (pos < 0) pos = items.length - 1;
    pos = pos % items.length;
    var it = items[pos];
    if (it.kind === 'synth') playSynth(it.i); else playLocal(it.i);
  }
  function step(dir) {
    var items = allItems();
    if (!items.length) return;
    var pos = currentPos();
    if (pos < 0) pos = dir > 0 ? -1 : 0;
    playAt(pos + dir);
  }

  function playSynth(idx) {
    var ACx = ensureAC();
    if (!ACx) { toast('当前浏览器不支持音乐播放'); return; }
    stopSynthTimer();
    stopProgress();
    try { audioEl.pause(); } catch (e) {}
    state.mode = 'synth'; state.synthIndex = idx; state.playing = true;
    curTrack = TRACKS[idx];
    stepIdx = 0;
    resumeAC();
    nextTime = ACx.currentTime + 0.06;
    timer = setInterval(scheduler, 25);
    scheduler();
    savePref({ vol: volume, track: idx });
    updateUI();
  }

  function playLocal(i) {
    var t = localTracks[i];
    if (!t) return;
    stopSynthTimer();
    curTrack = null;
    state.mode = 'local'; state.localIndex = i; state.playing = false;
    try {
      audioEl.pause();
      audioEl.src = t.url;
      audioEl.volume = volume;
      audioEl.currentTime = 0;
      var p = audioEl.play();
      if (p && p.catch) p.catch(function () { state.playing = false; updateUI(); toast('播放失败，换一首试试'); });
    } catch (e) { toast('播放失败，换一首试试'); }
    updateUI();
  }

  function togglePlay() {
    if (state.mode === 'synth') {
      var ACx = ensureAC();
      if (!ACx) { toast('当前浏览器不支持音乐播放'); return; }
      if (state.playing) {
        state.playing = false; stopSynthTimer();
      } else {
        resumeAC();
        state.playing = true;
        nextTime = ACx.currentTime + 0.05;
        timer = setInterval(scheduler, 25);
        scheduler();
      }
      updateUI();
    } else if (state.mode === 'local') {
      if (audioEl.paused) {
        audioEl.volume = volume;
        var p = audioEl.play();
        if (p && p.catch) p.catch(function () { toast('播放失败，换一首试试'); });
      } else {
        audioEl.pause();
      }
    } else {
      playSynth(state.synthIndex);
    }
  }

  function removeLocal(i) {
    var t = localTracks[i];
    if (!t) return;
    var wasPlaying = state.mode === 'local' && state.localIndex === i;
    if (wasPlaying) {
      try { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); } catch (e) {}
      stopProgress();
      state.mode = null; state.playing = false; state.localIndex = -1;
    } else if (state.mode === 'local' && state.localIndex > i) {
      state.localIndex--;
    }
    try { URL.revokeObjectURL(t.url); } catch (e) {}
    localTracks.splice(i, 1);
    renderList();
    if (wasPlaying) updateUI();
  }

  function renderList() {
    if (!listEl) return;
    listEl.innerHTML = '';
    var pos = currentPos();
    allItems().forEach(function (it, idx) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'xnm-item' + (idx === pos ? ' active' : '');
      var ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = it.kind === 'synth' ? '🎹' : '🎧';
      var nm = document.createElement('span'); nm.className = 'nm';
      var b = document.createElement('b'); b.textContent = it.name;
      var s = document.createElement('small'); s.textContent = it.sub;
      nm.appendChild(b); nm.appendChild(s);
      row.appendChild(ic); row.appendChild(nm);
      if (idx === pos && state.playing) {
        var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = '播放中';
        row.appendChild(tag);
      }
      row.addEventListener('click', function () { playAt(idx); });
      if (it.kind === 'local') {
        var rm = document.createElement('span'); rm.className = 'rm'; rm.textContent = '✕'; rm.title = '移除这首歌';
        rm.addEventListener('click', function (ev) { ev.stopPropagation(); removeLocal(it.i); });
        row.appendChild(rm);
      }
      listEl.appendChild(row);
    });
  }

  function updateProgress() {
    if (state.mode !== 'local' || !audioEl) return;
    var d = audioEl.duration;
    if (isFinite(d) && d > 0) {
      seekEl.value = Math.round((audioEl.currentTime / d) * 1000);
      durEl.textContent = fmtTime(d);
    } else {
      durEl.textContent = '0:00';
    }
    curEl.textContent = fmtTime(audioEl.currentTime);
  }
  function startProgress() {
    stopProgress();
    updateProgress();
    progTimer = setInterval(updateProgress, 300);
  }
  function stopProgress() {
    if (progTimer) { clearInterval(progTimer); progTimer = null; }
  }

  function updateUI() {
    if (!panel) return;
    var items = allItems();
    var pos = currentPos();
    if (pos >= 0 && items[pos]) {
      titleEl.textContent = items[pos].name;
      subEl.textContent = items[pos].sub;
    } else {
      titleEl.textContent = '选一首歌开始';
      subEl.textContent = '内置原创音乐 · 也可从手机选歌';
    }
    var playing = state.playing;
    playBtn.textContent = playing ? '⏸' : '▶';
    eqEl.classList.toggle('on', playing);
    fab.classList.toggle('playing', playing);
    if (state.mode === 'local') {
      progEl.style.display = '';
      updateProgress();
      if (playing) startProgress(); else stopProgress();
    } else {
      progEl.style.display = 'none';
      stopProgress();
    }
    renderList();
  }

  // 暴露给调试/自动化测试
  window.__xnMusic = {
    state: function () { return { mode: state.mode, synthIndex: state.synthIndex, playing: state.playing, local: localTracks.length, ac: AC ? AC.state : null, volume: volume }; },
    tracks: TRACKS.map(function (t) { return t.name; })
  };

  function init() {
    if (!document.getElementById('toasts')) return;
    buildUI();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.mode === 'synth' && state.playing) resumeAC();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
