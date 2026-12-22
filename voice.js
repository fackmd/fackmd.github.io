/* 烟火新年 · 房间语音开麦（WebRTC 点对点语音）+ 房间登记播报
 * 语音只在同房间、同意开启语音的成员之间点对点传输，不经过服务器存储。
 * 房间登记：每 12 秒向 xinnian2027/v1/rooms/<房间号> 播报，管理员控制台据此查看所有房间。 */
(function () {
  'use strict';
  if (window.__xnVoiceLoaded) return;
  window.__xnVoiceLoaded = true;

  var BROKER = 'wss://broker.emqx.io:8084/mqtt';
  var TOPIC_ROOT = 'xinnian2027/v1';
  var REG_ROOT = TOPIC_ROOT + '/rooms';
  var ROLLCALL_TOPIC = TOPIC_ROOT + '/rollcall';
  var PREF_KEY = 'xn27_voice_rooms';
  var ICE = [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  var uid = '', myName = '好友';
  var room = '', base = '', client = null, connected = false, lastRoll = 0;
  var inVoice = false, muted = false, localStream = null;
  var pcs = {};         // uid -> { pc, audio, pendingIce: [], hasRemote: false, name: '' }
  var voicePeers = {};  // uid -> { name }
  var regTimer = null, roomWatch = null;
  var fab, panel, statusEl, listEl, joinBtn, muteBtn, leaveBtn;

  function $(id) { return document.getElementById(id); }
  function toast(msg, ms) {
    var box = $('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 2800);
  }
  function getProfile() {
    try {
      var p = JSON.parse(localStorage.getItem('xn27_profile') || 'null');
      if (p && p.uid) { uid = String(p.uid).slice(0, 24); myName = p.name || '好友'; return; }
    } catch (e) {}
    if (!uid) uid = 'v_' + Math.random().toString(36).slice(2, 10);
  }
  function readRoom() {
    var el = $('roomLabel');
    var r = el ? String(el.textContent || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    return r.length >= 4 ? r : '';
  }
  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function savePrefs(m) { try { localStorage.setItem(PREF_KEY, JSON.stringify(m)); } catch (e) {} }
  function voiceEnabled(r) {
    r = r || room;
    var m = loadPrefs();
    return m[r] !== false; // 默认开启（用户在创建/进入房间时可取消勾选关闭）
  }
  function setVoicePref(r, on) {
    r = String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (r.length < 4) return;
    var m = loadPrefs();
    m[r] = !!on;
    savePrefs(m);
    if (r === room) {
      applyRoomVoice();
      announceRegistry(true);
      renderUI();
    }
  }

  // ====== 界面 ======
  function css() {
    if ($('xnv-style')) return;
    var st = document.createElement('style');
    st.id = 'xnv-style';
    st.textContent = [
      '.xnv-fab{position:fixed;left:14px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:90;display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;border:1px solid rgba(255,209,102,.5);background:linear-gradient(150deg,rgba(64,14,20,.96),rgba(30,6,10,.96));color:#ffe9c7;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.45);-webkit-tap-highlight-color:transparent}',
      '.xnv-fab:active{transform:scale(.95)}',
      '.xnv-fab.on{border-color:rgba(74,222,128,.7);background:linear-gradient(150deg,rgba(22,70,42,.96),rgba(10,36,22,.96));color:#b9f7cf}',
      '.xnv-fab .xnv-dot{width:7px;height:7px;border-radius:50%;background:#ffd166;flex-shrink:0}',
      '.xnv-fab.on .xnv-dot{background:#4ade80;box-shadow:0 0 8px #4ade80;animation:xnvPulse 1.6s infinite}',
      '@keyframes xnvPulse{0%,100%{opacity:1}50%{opacity:.4}}',
      '.xnv-panel{position:fixed;left:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:91;width:min(300px,calc(100vw - 24px));padding:14px;border-radius:18px;border:1px solid rgba(255,209,102,.38);background:linear-gradient(165deg,#3a0c12,#1e0508);box-shadow:0 24px 70px rgba(0,0,0,.6);color:#fff3df;animation:xnvIn .2s ease both}',
      '@keyframes xnvIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
      '.xnv-panel.hidden{display:none}',
      '.xnv-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:15px;color:#ffe29a;font-weight:600;letter-spacing:1px}',
      '.xnv-close{appearance:none;border:1px solid rgba(255,209,102,.3);background:rgba(255,255,255,.06);color:#ffe9c7;width:28px;height:28px;border-radius:50%;font-size:13px;cursor:pointer;line-height:1}',
      '.xnv-status{font-size:12px;color:#e6c9b8;line-height:1.7;margin-bottom:8px}',
      '.xnv-list{display:flex;flex-direction:column;gap:5px;margin-bottom:10px;max-height:130px;overflow-y:auto}',
      '.xnv-peer{display:flex;align-items:center;gap:7px;padding:6px 9px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);font-size:12.5px}',
      '.xnv-peer i{width:7px;height:7px;border-radius:50%;background:#4ade80;flex-shrink:0}',
      '.xnv-peer small{color:#d8b3a3;font-size:10.5px;margin-left:auto}',
      '.xnv-empty{font-size:12px;color:#c9a698;padding:6px 0}',
      '.xnv-actions{display:flex;gap:6px;flex-wrap:wrap}',
      '.xnv-btn{appearance:none;border:1px solid rgba(255,209,102,.35);background:rgba(255,255,255,.06);color:#ffe9c7;font-size:12.5px;font-weight:600;padding:8px 11px;border-radius:999px;cursor:pointer;flex:1;white-space:nowrap}',
      '.xnv-btn.primary{border:none;background:linear-gradient(135deg,#ffe08a,#ff9a3c);color:#4b0b0b}',
      '.xnv-btn.danger{border-color:rgba(255,90,77,.55);color:#ffb3a8;background:rgba(255,90,77,.1)}',
      '.xnv-btn:disabled{opacity:.45}',
      '.xnv-hint{font-size:10.5px;color:#b8988a;line-height:1.6;margin:9px 0 0}',
      '.xnv-opt{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:#f0d9c9;margin:10px 0 2px;line-height:1.5;cursor:pointer}',
      '.xnv-opt input{width:17px;height:17px;accent-color:#ffd166;margin-top:2px;flex-shrink:0}',
      '.xnv-opt small{display:block;color:#c9a698;font-size:10.5px;margin-top:2px}',
      '@media (max-width:380px){.xnv-fab .xnv-label{display:none}.xnv-fab{padding:12px;border-radius:50%}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function buildUI() {
    css();
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'xnv-fab'; fab.id = 'xnv-fab';
    fab.setAttribute('aria-label', '语音聊天');
    fab.innerHTML = '<span class="xnv-dot"></span><span class="xnv-label">🎙️ 语音</span>';
    document.body.appendChild(fab);

    panel = document.createElement('div');
    panel.className = 'xnv-panel hidden'; panel.id = 'xnv-panel';
    panel.innerHTML =
      '<div class="xnv-head"><span>🎙️ 房间语音</span><button type="button" class="xnv-close" id="xnv-close" aria-label="关闭">✕</button></div>' +
      '<div class="xnv-status" id="xnv-status">未加入语音 · 点「加入语音」开始和房间里的朋友说话</div>' +
      '<div class="xnv-list" id="xnv-list"></div>' +
      '<div class="xnv-actions">' +
      '<button type="button" class="xnv-btn primary" id="xnv-join">🎙️ 加入语音</button>' +
      '<button type="button" class="xnv-btn" id="xnv-mute" disabled>🔇 闭麦</button>' +
      '<button type="button" class="xnv-btn danger" id="xnv-leave" disabled>退出</button>' +
      '</div>' +
      '<p class="xnv-hint">语音只在同房间成员之间点对点传输，不录制、不存储；建议戴耳机减少回声，2–6 人效果最好。首次使用请允许麦克风权限。</p>';
    document.body.appendChild(panel);

    statusEl = $('xnv-status'); listEl = $('xnv-list');
    joinBtn = $('xnv-join'); muteBtn = $('xnv-mute'); leaveBtn = $('xnv-leave');

    fab.addEventListener('click', function () {
      panel.classList.toggle('hidden');
      if (!panel.classList.contains('hidden')) renderUI();
    });
    $('xnv-close').addEventListener('click', function () { panel.classList.add('hidden'); });
    joinBtn.addEventListener('click', function () {
      if (inVoice) return;
      joinVoice();
    });
    muteBtn.addEventListener('click', function () {
      if (!inVoice || !localStream) return;
      muted = !muted;
      localStream.getAudioTracks().forEach(function (t) { t.enabled = !muted; });
      renderUI();
      toast(muted ? '已闭麦，对方听不到你说话' : '已开麦');
    });
    leaveBtn.addEventListener('click', function () { leaveVoice(true); });

    injectRoomOptions();
  }

  // 在「第一次进入 / 换房间」弹窗里加「开启语音开麦」选项
  function injectRoomOptions() {
    function addOption(anchorId, inputId, checkboxId, where) {
      var anchor = $(anchorId);
      if (!anchor || $(checkboxId)) return;
      var label = document.createElement('label');
      label.className = 'xnv-opt'; label.setAttribute('for', checkboxId);
      label.innerHTML = '<input type="checkbox" id="' + checkboxId + '" checked><span>🎙️ 开启语音开麦聊天<small>不勾选则这个房间只支持文字祝福；之后也可以在房间设置里打开。</small></span>';
      if (where === 'after' && anchor.parentNode) anchor.parentNode.insertBefore(label, anchor.nextSibling);
      else anchor.appendChild(label);
      var cb = label.querySelector('input');
      cb.addEventListener('change', function () {
        var inp = $(inputId);
        var r = inp ? String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) : room;
        if (r.length < 4) r = room;
        setVoicePref(r, cb.checked);
        if (r === room && !cb.checked && inVoice) leaveVoice(true);
        toast(cb.checked ? '本房间已开启语音开麦' : '本房间已关闭语音开麦');
      });
      return cb;
    }
    // 新手引导弹窗：房间号输入框后面
    addOption('obRoomField', 'obRoom', 'obVoice', 'after');
    // 「换个房间」弹窗：房间号输入框后面
    var rmField = $('rmInput') ? $('rmInput').parentNode : null;
    if (rmField) addOption('rmInput', 'rmInput', 'rmVoice', 'after');

    function syncCheck(inputId, checkboxId) {
      var inp = $(inputId), cb = $(checkboxId);
      if (!inp || !cb) return;
      var r = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      cb.checked = voiceEnabled(r.length >= 4 ? r : room);
    }
    // 打开弹窗时同步勾选状态
    var btnRoom = $('btnRoom');
    if (btnRoom) btnRoom.addEventListener('click', function () { setTimeout(function () { syncCheck('rmInput', 'rmVoice'); }, 0); });
    var btnMe = $('btnMe');
    if (btnMe) btnMe.addEventListener('click', function () { setTimeout(function () { syncCheck('obRoom', 'obVoice'); }, 0); });
    var obRoom = $('obRoom'), rmInput = $('rmInput');
    if (obRoom) obRoom.addEventListener('input', function () { syncCheck('obRoom', 'obVoice'); syncCheckFor('obRoom', 'obVoice'); });
    if (rmInput) rmInput.addEventListener('input', function () { syncCheckFor('rmInput', 'rmVoice'); });
    function syncCheckFor(inputId, checkboxId) {
      var inp = $(inputId), cb = $(checkboxId);
      if (!inp || !cb) return;
      var r = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      if (r.length >= 4) cb.checked = voiceEnabled(r);
    }
    // 页面上没有弹窗时（脚本加载顺序）稍后再试
    if (!document.getElementById('obVoice')) {
      var tries = 0;
      var t = setInterval(function () {
        addOption('obRoomField', 'obRoom', 'obVoice', 'after');
        var rmField2 = $('rmInput') ? $('rmInput').parentNode : null;
        if (rmField2) addOption('rmInput', 'rmInput', 'rmVoice', 'after');
        if ($('obVoice') || ++tries > 20) clearInterval(t);
      }, 300);
    }
  }

  function applyRoomVoice() {
    var on = voiceEnabled(room);
    if (fab) fab.style.display = on ? '' : 'none';
    if (!on && inVoice) leaveVoice(true);
    if (!on && panel) panel.classList.add('hidden');
  }

  function renderUI() {
    if (!fab) return;
    var on = voiceEnabled(room);
    fab.style.display = on ? '' : 'none';
    fab.classList.toggle('on', inVoice);
    var label = fab.querySelector('.xnv-label');
    if (label) label.textContent = inVoice ? '🎙️ 语音中' : '🎙️ 语音';
    if (!panel) return;
    if (inVoice) {
      statusEl.textContent = muted ? '已加入语音 · 当前闭麦（对方听不到你）' : '已加入语音 · 正在开麦';
      joinBtn.style.display = 'none';
      muteBtn.disabled = false; muteBtn.textContent = muted ? '🎙️ 开麦' : '🔇 闭麦';
      leaveBtn.disabled = false;
    } else {
      statusEl.textContent = on ? '未加入语音 · 点「加入语音」开始和房间里的朋友说话' : '本房间未开启语音（可在「房间」里重新勾选开启）';
      joinBtn.style.display = '';
      joinBtn.disabled = !on;
      muteBtn.disabled = true; muteBtn.textContent = '🔇 闭麦';
      leaveBtn.disabled = true;
    }
    listEl.innerHTML = '';
    var peers = [];
    if (inVoice) peers.push({ uid: uid, name: myName, me: true });
    Object.keys(voicePeers).forEach(function (id) { if (id !== uid) peers.push({ uid: id, name: voicePeers[id].name || '好友' }); });
    if (!peers.length) {
      var em = document.createElement('div'); em.className = 'xnv-empty';
      em.textContent = inVoice ? '房间里暂时只有你在语音，等朋友加入…' : '还没有人加入语音';
      listEl.appendChild(em);
    } else {
      peers.forEach(function (p) {
        var row = document.createElement('div'); row.className = 'xnv-peer';
        var dot = document.createElement('i');
        var nm = document.createElement('span'); nm.textContent = (p.me ? '🎙️ ' : '🎧 ') + p.name;
        var tag = document.createElement('small'); tag.textContent = p.me ? (muted ? '我 · 闭麦' : '我 · 开麦') : '语音中';
        row.appendChild(dot); row.appendChild(nm); row.appendChild(tag);
        listEl.appendChild(row);
      });
    }
  }

  // ====== MQTT ======
  function pub(topic, obj) {
    if (!client || !client.connected) return;
    try { client.publish(topic, JSON.stringify(obj), { qos: 0 }); } catch (e) {}
  }
  function announceRegistry(force) {
    if (!room) return;
    var payload = JSON.stringify({
      v: 2, room: room, voice: voiceEnabled(room), uid: uid, name: myName, ts: Date.now()
    });
    if (client && client.connected) {
      try {
        // 重要时机用 QoS1 发送：管理员用持久会话订阅，离线期间创建的房间会在管理员上线时补发给他
        client.publish(REG_ROOT + '/' + room, payload, { qos: force ? 1 : 0, retain: true });
      } catch (e) {}
    }
  }
  function connect() {
    if (!window.mqtt) return;
    if (client) { try { client.end(true); } catch (e) {} client = null; }
    if (!room) return;
    base = TOPIC_ROOT + '/r/' + room;
    var c;
    try {
      c = mqtt.connect(BROKER, {
        clientId: 'xn27voice_' + uid + '_' + Math.random().toString(36).slice(2, 6),
        keepalive: 30, reconnectPeriod: 3000, connectTimeout: 12000, clean: true, protocolVersion: 4
      });
    } catch (e) { return; }
    client = c;
    c.on('connect', function () {
      if (c !== client) return;
      connected = true;
      c.subscribe([base + '/voice', base + '/room', ROLLCALL_TOPIC], { qos: 0 }, function () {
        announceRegistry(true);
        if (inVoice) pub(base + '/voice', { t: 'hello', from: uid, name: myName, ts: Date.now() });
      });
    });
    c.on('close', function () { if (c === client) connected = false; });
    c.on('error', function () {});
    c.on('message', function (topic, payload) { if (c === client) onMessage(topic, payload); });
    if (regTimer) clearInterval(regTimer);
    regTimer = setInterval(announceRegistry, 12000);
  }

  function onMessage(topic, payload) {
    var text = payload ? payload.toString('utf8') : '';
    var data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    if (!data) return;
    if (topic === ROLLCALL_TOPIC) {
      if (Date.now() - lastRoll > 1200) {
        lastRoll = Date.now();
        announceRegistry(true);
      }
      return;
    }
    if (topic === base + '/room') {
      if (data.cmd === 'dissolve') leaveVoice(false);
      return;
    }
    if (topic !== base + '/voice') return;
    var from = String(data.from || '');
    if (!from || from === uid) return;
    if (data.to && data.to !== uid && data.to !== '*') return;
    var t = data.t;
    if (t === 'hello') {
      if (!inVoice) return;
      addVoicePeer(from, data.name);
      pub(base + '/voice', { t: 'here', from: uid, name: myName, to: from, ts: Date.now() });
      if (uid < from) makeOffer(from);
    } else if (t === 'here') {
      if (!inVoice) return;
      addVoicePeer(from, data.name);
      if (uid < from) makeOffer(from);
    } else if (t === 'offer') {
      if (!inVoice || !data.sdp) return;
      handleOffer(from, data.sdp, data.name);
    } else if (t === 'answer') {
      var p = pcs[from];
      if (p && p.pc && data.sdp) {
        p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp)).then(function () {
          p.hasRemote = true; flushIce(from);
        }).catch(function () {});
      }
    } else if (t === 'ice') {
      if (!data.cand) return;
      var pp = pcs[from];
      if (!pp || !pp.pc) return;
      if (!pp.hasRemote) { pp.pendingIce.push(data.cand); return; }
      try { pp.pc.addIceCandidate(new RTCIceCandidate(data.cand)).catch(function () {}); } catch (e) {}
    } else if (t === 'leave' || t === 'bye') {
      var name = (voicePeers[from] && voicePeers[from].name) || data.name || '好友';
      closePeer(from);
      delete voicePeers[from];
      if (inVoice) toast(name + ' 退出了语音');
      renderUI();
    }
  }

  // ====== WebRTC ======
  function addVoicePeer(id, name) {
    voicePeers[id] = { name: name || (voicePeers[id] && voicePeers[id].name) || '好友' };
    renderUI();
  }
  function ensurePC(id, name) {
    if (pcs[id] && pcs[id].pc) return pcs[id];
    if (typeof RTCPeerConnection === 'undefined') { toast('当前浏览器不支持语音通话'); return null; }
    var pc = new RTCPeerConnection({ iceServers: ICE });
    var rec = { pc: pc, audio: null, pendingIce: [], hasRemote: false, name: name || '好友' };
    pcs[id] = rec;
    if (localStream) {
      localStream.getTracks().forEach(function (track) { try { pc.addTrack(track, localStream); } catch (e) {} });
    }
    pc.onicecandidate = function (ev) {
      if (ev.candidate) pub(base + '/voice', { t: 'ice', from: uid, to: id, cand: ev.candidate, ts: Date.now() });
    };
    pc.ontrack = function (ev) {
      var stream = (ev.streams && ev.streams[0]) || null;
      if (!stream) return;
      if (!rec.audio) {
        var a = document.createElement('audio');
        a.autoplay = true; a.setAttribute('playsinline', ''); a.style.display = 'none';
        a.srcObject = stream;
        document.body.appendChild(a);
        rec.audio = a;
      }
      var play = function () { try { var pr = rec.audio.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} };
      rec.audio.srcObject = stream;
      play();
      // iOS 需要用户手势才能播放：首次触摸页面时再尝试播放
      var retry = function () { if (rec.audio && rec.audio.paused) play(); };
      document.addEventListener('pointerdown', retry, { once: true });
      document.addEventListener('touchstart', retry, { once: true });
    };
    pc.onconnectionstatechange = function () {
      if (!pcs[id] || pcs[id].pc !== pc) return;
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        closePeer(id);
        delete voicePeers[id];
        renderUI();
      }
    };
    return rec;
  }
  function flushIce(id) {
    var rec = pcs[id];
    if (!rec || !rec.pc) return;
    rec.pendingIce.forEach(function (cand) {
      try { rec.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(function () {}); } catch (e) {}
    });
    rec.pendingIce = [];
  }
  function makeOffer(id) {
    if (!inVoice || !localStream) return;
    if (pcs[id] && pcs[id].pc && pcs[id].pc.signalingState !== 'stable') return;
    var rec = ensurePC(id);
    if (!rec) return;
    var pc = rec.pc;
    try {
      pc.createOffer().then(function (offer) {
        return pc.setLocalDescription(offer).then(function () { return offer; });
      }).then(function (offer) {
        pub(base + '/voice', { t: 'offer', from: uid, name: myName, to: id, sdp: { type: offer.type, sdp: offer.sdp }, ts: Date.now() });
      }).catch(function () {});
    } catch (e) {}
  }
  function handleOffer(id, sdp, name) {
    var rec = ensurePC(id, name);
    if (!rec) return;
    var pc = rec.pc;
    try {
      pc.setRemoteDescription(new RTCSessionDescription(sdp)).then(function () {
        rec.hasRemote = true; flushIce(id);
        return pc.createAnswer();
      }).then(function (answer) {
        return pc.setLocalDescription(answer).then(function () { return answer; });
      }).then(function (answer) {
        pub(base + '/voice', { t: 'answer', from: uid, name: myName, to: id, sdp: { type: answer.type, sdp: answer.sdp }, ts: Date.now() });
      }).catch(function () {});
    } catch (e) {}
  }
  function closePeer(id) {
    var rec = pcs[id];
    if (!rec) return;
    try { if (rec.pc) rec.pc.close(); } catch (e) {}
    try { if (rec.audio && rec.audio.parentNode) rec.audio.parentNode.removeChild(rec.audio); } catch (e) {}
    delete pcs[id];
  }

  // ====== 加入 / 离开语音 ======
  function joinVoice() {
    if (inVoice) return;
    if (!voiceEnabled(room)) { toast('本房间没有开启语音，可在「房间」里勾选开启'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('当前浏览器或环境不支持麦克风（需要 HTTPS 和系统支持）');
      return;
    }
    if (typeof RTCPeerConnection === 'undefined') { toast('当前浏览器不支持语音通话'); return; }
    getProfile();
    if (!uid) uid = 'v_' + Math.random().toString(36).slice(2, 10);
    joinBtn.disabled = true; joinBtn.textContent = '正在请求麦克风…';
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }).then(function (stream) {
      localStream = stream;
      muted = false;
      inVoice = true;
      joinBtn.disabled = false; joinBtn.textContent = '🎙️ 加入语音';
      Object.keys(pcs).forEach(function (id) { closePeer(id); });
      pcs = {}; voicePeers = {};
      renderUI();
      if (client && client.connected) {
        pub(base + '/voice', { t: 'hello', from: uid, name: myName, ts: Date.now() });
      } else {
        setTimeout(function () { if (inVoice) pub(base + '/voice', { t: 'hello', from: uid, name: myName, ts: Date.now() }); }, 1200);
      }
      toast('已加入语音，正在连接房间里的朋友…');
    }).catch(function (err) {
      joinBtn.disabled = false; joinBtn.textContent = '🎙️ 加入语音';
      var msg = '无法使用麦克风';
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) msg = '没有麦克风权限，请在浏览器设置里允许后再试';
      else if (err && err.name === 'NotFoundError') msg = '没有检测到麦克风设备';
      toast(msg);
    });
  }
  function leaveVoice(notify) {
    if (!inVoice && !localStream) { renderUI(); return; }
    if (notify !== false) pub(base + '/voice', { t: 'leave', from: uid, name: myName, ts: Date.now() });
    try { if (localStream) localStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    localStream = null;
    Object.keys(pcs).forEach(function (id) { closePeer(id); });
    pcs = {};
    inVoice = false; muted = false;
    renderUI();
    if (notify !== false) toast('已退出语音');
  }

  // ====== 初始化 ======
  function init() {
    getProfile();
    buildUI();
    room = readRoom();
    if (!room) {
      var tries = 0;
      var t = setInterval(function () {
        room = readRoom();
        if (room || ++tries > 40) { clearInterval(t); if (room) { applyRoomVoice(); connect(); } }
      }, 250);
    } else {
      applyRoomVoice();
      connect();
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && room) announceRegistry(true);
    });
    if (roomWatch) clearInterval(roomWatch);
    roomWatch = setInterval(function () {
      var r = readRoom();
      if (r && r !== room) {
        leaveVoice(false);
        voicePeers = {};
        room = r;
        applyRoomVoice();
        renderUI();
        connect();
        setTimeout(function () { announceRegistry(true); }, 800);
      }
    }, 1200);
  }

  window.__xnVoice = {
    state: function () {
      return { room: room, voiceEnabled: voiceEnabled(room), inVoice: inVoice, muted: muted, peers: Object.keys(voicePeers), pcs: Object.keys(pcs), connected: connected };
    },
    join: joinVoice,
    leave: leaveVoice,
    setVoicePref: setVoicePref
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
