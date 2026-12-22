/* 烟火新年 · 房间音乐同步 & 管理员指令
 * 独立连接同一房间的 MQTT：接收管理员的音乐指令（播放/暂停/切歌/顺序队列）与「强制解散房间」通知。
 * 浏览器限制：部分手机需要用户先轻触一下页面，才允许自动播放声音；脚本会在首次触屏时补播。 */
(function () {
  'use strict';
  if (window.__xnMusicSyncLoaded) return;
  window.__xnMusicSyncLoaded = true;

  var BROKER = 'wss://broker.emqx.io:8084/mqtt';
  var TOPIC_ROOT = 'xinnian2027/v1';
  var TRACK_NAMES = ['特别的新年', '零点以前', '倒数 3-2-1', '雪落跨年夜', '烟花不散场'];
  var AUTO_MS = 80000;

  var client = null, room = '', base = '', connected = false;
  var queue = [0, 1, 2, 3, 4], qIndex = 0, autoOn = false, autoTimer = null;
  var pending = null, pendingTimer = null;
  var dissolvedBase = '';

  function $(id) { return document.getElementById(id); }
  function toast(msg, ms) {
    var box = $('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 2800);
  }
  function readRoom() {
    var el = $('roomLabel');
    var r = el ? String(el.textContent || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    return r.length >= 4 ? r : '';
  }
  function musicState() {
    try { return window.__xnMusic && window.__xnMusic.state ? window.__xnMusic.state() : null; } catch (e) { return null; }
  }
  function itemEls() {
    return document.querySelectorAll('#xnm-list .xnm-item');
  }
  function clickEl(el) { if (el) { try { el.click(); } catch (e) {} } }
  function pauseChartPreview() {
    var a = $('xnc-audio');
    if (a && !a.paused) { try { a.pause(); } catch (e) {} }
  }
  function stopAuto() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  }
  function scheduleAuto() {
    stopAuto();
    if (!autoOn || !queue.length) return;
    autoTimer = setTimeout(function () {
      if (!autoOn || !queue.length) return;
      qIndex = (qIndex + 1) % queue.length;
      playQueueIndex();
      scheduleAuto();
    }, AUTO_MS);
  }

  // 执行动作；如果浏览器因缺少用户手势而没真正发出声音，就记下来等首次触屏补播
  function runWithGestureHint(fn, label) {
    clearPending();
    fn();
    setTimeout(function () {
      var st = musicState();
      if (!st) return;
      var running = st.ac === 'running';
      if (!(st.mode === 'synth' && st.playing && running)) {
        pending = fn;
        toast((label || '管理员切换了房间音乐') + '，轻触页面任意处播放 🎵', 4200);
      }
    }, 700);
  }
  function clearPending() {
    pending = null;
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
  }
  function flushPending() {
    if (!pending) return;
    var fn = pending;
    clearPending();
    setTimeout(function () {
      fn();
      setTimeout(function () {
        var st = musicState();
        if (st && st.mode === 'synth' && st.playing && st.ac === 'running') {
          toast('已开始播放管理员选的音乐 🎵');
        }
      }, 700);
    }, 0);
  }

  function playTrack(idx) {
    idx = Number(idx);
    if (!(idx >= 0 && idx < TRACK_NAMES.length)) return;
    var els = itemEls();
    if (!els || !els[idx]) return;
    pauseChartPreview();
    clickEl(els[idx]);
  }
  function currentTrack() {
    var st = musicState();
    return st && typeof st.synthIndex === 'number' ? st.synthIndex : 0;
  }
  function playQueueIndex() {
    if (!queue.length) return;
    qIndex = ((qIndex % queue.length) + queue.length) % queue.length;
    var track = queue[qIndex];
    runWithGestureHint(function () { playTrack(track); }, '管理员切到了「' + (TRACK_NAMES[track] || '音乐') + '」');
    scheduleAuto();
  }

  function handleMusic(data) {
    if (!data || !data.cmd) return;
    var cmd = data.cmd;
    if (cmd === 'queue') {
      var order = [];
      if (Array.isArray(data.order)) {
        data.order.forEach(function (n) {
          n = Number(n);
          if (n >= 0 && n < TRACK_NAMES.length && order.indexOf(n) < 0) order.push(n);
        });
      }
      if (!order.length) order = [0, 1, 2, 3, 4];
      queue = order;
      qIndex = Math.max(0, Math.min(order.length - 1, Number(data.index) || 0));
      autoOn = data.auto !== false;
      playQueueIndex();
    } else if (cmd === 'select' || cmd === 'playTrack') {
      var idx = Number(data.index);
      if (!(idx >= 0 && idx < TRACK_NAMES.length)) return;
      var at = queue.indexOf(idx);
      if (at >= 0) qIndex = at; else { queue = [idx]; qIndex = 0; }
      autoOn = data.auto === true;
      playQueueIndex();
    } else if (cmd === 'next') {
      if (queue.length) { qIndex = (qIndex + 1) % queue.length; playQueueIndex(); }
    } else if (cmd === 'prev') {
      if (queue.length) { qIndex = (qIndex - 1 + queue.length) % queue.length; playQueueIndex(); }
    } else if (cmd === 'play') {
      var st = musicState();
      if (!st) return;
      if (st.mode === 'synth') {
        if (!st.playing) {
          runWithGestureHint(function () { clickEl($('xnm-play')); }, '管理员继续播放房间音乐');
          scheduleAuto();
        }
      } else {
        playQueueIndex();
      }
    } else if (cmd === 'pause' || cmd === 'stop') {
      stopAuto();
      clearPending();
      autoOn = false;
      pauseChartPreview();
      var s2 = musicState();
      if (s2 && s2.playing) clickEl($('xnm-play'));
      toast(cmd === 'stop' ? '管理员停止了房间音乐' : '管理员暂停了房间音乐');
    }
  }

  function showDissolved() {
    if (dissolvedBase === base) return;
    dissolvedBase = base;
    stopAuto(); autoOn = false; clearPending();
    pauseChartPreview();
    var s = musicState();
    if (s && s.playing) clickEl($('xnm-play'));

    if (!document.getElementById('xns-dissolve-style')) {
      var st = document.createElement('style');
      st.id = 'xns-dissolve-style';
      st.textContent = [
        '.xns-mask{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(8,2,4,.84);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:xnsIn .25s ease both}',
        '@keyframes xnsIn{from{opacity:0}to{opacity:1}}',
        '.xns-box{width:100%;max-width:360px;padding:24px 20px;border-radius:22px;border:1px solid rgba(255,209,102,.42);background:linear-gradient(165deg,#3a0c12,#1e0508);box-shadow:0 24px 80px rgba(0,0,0,.65);text-align:center;color:#fff3df}',
        '.xns-icon{font-size:46px;line-height:1}',
        '.xns-title{font-family:"KuaiLe",-apple-system,sans-serif;font-size:24px;color:#ffe29a;margin:10px 0 8px;letter-spacing:2px}',
        '.xns-text{font-size:13px;line-height:1.8;color:#e6c9b8;margin:0 0 18px}',
        '.xns-btn{appearance:none;border:none;width:100%;padding:13px;border-radius:999px;background:linear-gradient(135deg,#ffe08a,#ff9a3c);color:#4b0b0b;font-size:15px;font-weight:700;cursor:pointer}'
      ].join('\n');
      document.head.appendChild(st);
    }
    var mask = document.createElement('div');
    mask.className = 'xns-mask'; mask.id = 'xns-dissolve';
    mask.innerHTML =
      '<div class="xns-box">' +
      '<div class="xns-icon">🧨</div>' +
      '<div class="xns-title">房间已解散</div>' +
      '<p class="xns-text">管理员已解散房间「' + (base.split('/').pop() || '') + '」。<br>可以创建一个新房间，把新房间号发给好友继续跨年。</p>' +
      '<button type="button" class="xns-btn" id="xns-newroom">进入新房间 →</button>' +
      '</div>';
    document.body.appendChild(mask);
    var btn = document.getElementById('xns-newroom');
    btn.addEventListener('click', function () {
      var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = 'NY';
      for (var i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
      mask.parentNode.removeChild(mask);
      dissolvedBase = '';
      var roomBtn = $('btnRoom'), rmInput = $('rmInput'), rmJoin = $('rmJoin');
      if (roomBtn && rmInput && rmJoin) {
        roomBtn.click();
        rmInput.value = code;
        rmJoin.click();
        toast('已进入新房间 ' + code + '，快把新房间号发给好友吧');
      } else {
        try { location.href = location.origin + location.pathname + '?room=' + code; } catch (e) {}
      }
    });
  }

  function handleRoomCmd(data) {
    if (!data || !data.cmd) return;
    if (data.cmd === 'dissolve') showDissolved();
  }

  function onMessage(topic, payload) {
    var text = payload ? payload.toString('utf8') : '';
    var data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    if (!data) return;
    if (topic === base + '/music') handleMusic(data);
    else if (topic === base + '/room') handleRoomCmd(data);
  }

  function connect() {
    if (!window.mqtt) return;
    if (client) { try { client.end(true); } catch (e) {} client = null; }
    if (!room) return;
    base = TOPIC_ROOT + '/r/' + room;
    var c;
    try {
      c = mqtt.connect(BROKER, {
        clientId: 'xn27sync_' + room + '_' + Math.random().toString(36).slice(2, 8),
        keepalive: 30, reconnectPeriod: 3000, connectTimeout: 12000, clean: true, protocolVersion: 4
      });
    } catch (e) { return; }
    client = c;
    c.on('connect', function () {
      if (c !== client) return;
      connected = true;
      c.subscribe([base + '/music', base + '/room'], { qos: 0 });
    });
    c.on('close', function () { if (c === client) connected = false; });
    c.on('error', function () {});
    c.on('message', function (topic, payload) { if (c === client) onMessage(topic, payload); });
  }

  function watchRoom() {
    setInterval(function () {
      var r = readRoom();
      if (r && r !== room) {
        room = r;
        dissolvedBase = '';
        stopAuto(); autoOn = false; clearPending();
        var mask = $('xns-dissolve');
        if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
        connect();
      }
    }, 1200);
  }

  function bindUnlock() {
    function unlock() { flushPending(); }
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('click', unlock, true);
  }

  function init() {
    room = readRoom();
    if (!room) {
      var tries = 0;
      var t = setInterval(function () {
        room = readRoom();
        if (room || ++tries > 40) { clearInterval(t); if (room) { connect(); } }
      }, 250);
    } else {
      connect();
    }
    watchRoom();
    bindUnlock();
  }

  window.__xnMusicSync = {
    state: function () {
      return { room: room, base: base, connected: connected, queue: queue.slice(), qIndex: qIndex, auto: autoOn, pending: !!pending };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
