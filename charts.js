/* 烟火新年 · 华语歌手官方试听（接入 Apple iTunes Search 的正版 30 秒试听）
 * 只是试听片段，完整版请到音乐 App 收听；不存储、不分发任何歌曲文件。 */
(function () {
  'use strict';
  if (window.__xnChartsLoaded) return;
  window.__xnChartsLoaded = true;

  var ARTISTS = ['方大同', '颜人中', '陶喆', '周杰伦', '林俊杰', '陈奕迅', '王力宏', '邓紫棋', '孙燕姿', '五月天', '薛之谦', '李荣浩', '毛不易', '蔡依林', '王菲', '张学友', '莫文蔚'];
  var API = 'https://itunes.apple.com/search';
  var cache = {};
  var chartAudio = null, listEl = null, statusEl = null, chipsEl = null, qEl = null;
  var results = [], nowRow = null, started = false, seq = 0;

  function $(id) { return document.getElementById(id); }
  function toast(msg) {
    var box = $('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2400);
  }

  function css() {
    if ($('xn-charts-style')) return;
    var s = document.createElement('style');
    s.id = 'xn-charts-style';
    s.textContent = [
      '.xnc-box{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(255,209,102,.28)}',
      '.xnc-title{font-size:13px;color:#ffe29a;letter-spacing:1px;margin-bottom:8px;font-weight:600}',
      '.xnc-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch}',
      '.xnc-chip{flex:0 0 auto;appearance:none;border:1px solid rgba(255,209,102,.26);background:rgba(255,209,102,.07);color:#ffe6bd;font-size:12px;padding:5px 11px;border-radius:999px;cursor:pointer;white-space:nowrap}',
      '.xnc-chip.on{background:rgba(255,209,102,.24);border-color:rgba(255,209,102,.7);color:#fff0c2;font-weight:600}',
      '.xnc-search{display:flex;gap:6px;margin:6px 0 4px}',
      '.xnc-search input{flex:1;min-width:0;background:rgba(0,0,0,.32);border:1px solid rgba(255,209,102,.24);color:#fff3df;border-radius:999px;padding:8px 13px;font-size:13px;outline:none}',
      '.xnc-search input::placeholder{color:#a78578}',
      '.xnc-search input:focus{border-color:rgba(255,209,102,.65)}',
      '.xnc-search button{appearance:none;border:none;background:linear-gradient(135deg,#ffe08a,#ff9a3c);color:#4b0b0b;font-size:13px;font-weight:700;padding:0 15px;border-radius:999px;cursor:pointer}',
      '.xnc-status{font-size:11px;color:#d8b3a3;margin:2px 0 6px;line-height:1.5}',
      '.xnc-list{display:flex;flex-direction:column;gap:5px;max-height:250px;overflow-y:auto;padding-right:2px}',
      '.xnc-row{display:flex;align-items:center;gap:4px}',
      '.xnc-item{display:flex;align-items:center;gap:8px;flex:1;min-width:0;text-align:left;padding:6px 8px;border-radius:11px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.045);color:#fff3df;cursor:pointer;appearance:none}',
      '.xnc-full{flex-shrink:0;font-size:10.5px;color:#ffd166;text-decoration:none;padding:6px 7px;border-radius:9px;border:1px solid rgba(255,209,102,.3);background:rgba(255,209,102,.08);white-space:nowrap}',
      '.xnc-item:active{background:rgba(255,209,102,.15)}',
      '.xnc-item.now{border-color:rgba(255,209,102,.6);background:rgba(255,209,102,.12)}',
      '.xnc-item img{width:34px;height:34px;border-radius:8px;flex-shrink:0;object-fit:cover;background:#2a0508}',
      '.xnc-nm{flex:1;min-width:0}',
      '.xnc-nm b{display:block;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.xnc-nm small{display:block;font-size:10.5px;color:#d8b3a3;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.xnc-play-i{color:#ffd166;font-size:13px;flex-shrink:0;width:18px;text-align:center}',
      '.xnc-note{font-size:10.5px;color:#b8988a;line-height:1.6;margin-top:6px}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function jsonp(url) {
    return new Promise(function (resolve, reject) {
      var name = '__xncCb' + Date.now() + Math.floor(Math.random() * 1000);
      var script = document.createElement('script');
      var done = false;
      function finish(data) {
        if (done) return; done = true;
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        resolve(data || { results: [] });
      }
      window[name] = finish;
      script.onerror = function () { if (!done) { done = true; try { delete window[name]; } catch (e) {} if (script.parentNode) script.parentNode.removeChild(script); reject(new Error('jsonp error')); } };
      script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + name;
      document.head.appendChild(script);
      setTimeout(function () { finish({ results: [] }); }, 9000);
    });
  }

  function requestJson(url) {
    if (window.fetch) {
      return fetch(url).then(function (r) { return r.json(); }).catch(function () { return jsonp(url); });
    }
    return jsonp(url);
  }

  function search(term) {
    term = String(term || '').trim();
    if (!term) return;
    var my = ++seq;
    if (statusEl) statusEl.textContent = '正在加载「' + term + '」…';
    if (listEl) listEl.innerHTML = '';
    var key = term;
    function handle(d) {
      if (my !== seq) return;
      var list = (d && d.results) ? d.results.slice() : [];
      // 优先展示歌手名匹配的歌曲
      var exact = list.filter(function (r) { return r.artistName && r.artistName.indexOf(term) >= 0; });
      if (exact.length) list = exact;
      list = list.filter(function (r) { return r.trackName; });
      cache[key] = list;
      render(list, term);
    }
    if (cache[key]) { handle({ results: cache[key] }); return; }
    var base = API + '?term=' + encodeURIComponent(term) + '&entity=song&limit=18&lang=zh_cn';
    requestJson(base + '&country=tw').then(function (d) {
      if (d && d.results && d.results.length) return d;
      return requestJson(base + '&country=us');
    }).then(function (d) {
      if (!d || !d.results || !d.results.length) {
        return requestJson(base + '&country=hk');
      }
      return d;
    }).then(handle).catch(function () {
      if (my !== seq) return;
      if (statusEl) statusEl.textContent = '加载失败，请检查网络后再试';
    });
  }

  function setNow(row, icon) {
    if (nowRow && nowRow !== row) {
      nowRow.classList.remove('now');
      var old = nowRow.querySelector('.xnc-play-i');
      if (old) old.textContent = '▶';
    }
    nowRow = row || null;
    if (nowRow) {
      nowRow.classList.add('now');
      var cur = nowRow.querySelector('.xnc-play-i');
      if (cur) cur.textContent = icon || '⏸';
    }
  }

  function playPreview(t, row) {
    if (!t.previewUrl) { toast('这首没有官方试听，换一首试试'); return; }
    if (nowRow === row && chartAudio && !chartAudio.paused) {
      chartAudio.pause(); setNow(row, '▶'); return;
    }
    // 暂停内置播放器
    try {
      var st = window.__xnMusic && window.__xnMusic.state();
      if (st && st.playing) {
        var pb = $('xnm-play');
        if (pb) pb.click();
      }
    } catch (e) {}
    try { chartAudio.pause(); } catch (e) {}
    chartAudio.src = t.previewUrl;
    try {
      var vs = window.__xnMusic && window.__xnMusic.state();
      chartAudio.volume = vs && typeof vs.volume === 'number' ? vs.volume : 0.6;
    } catch (e) {}
    setNow(row, '⏸');
    var p = chartAudio.play();
    if (p && p.catch) p.catch(function () { setNow(row, '▶'); toast('试听加载失败，换一首试试'); });
  }

  function render(list, term) {
    results = list;
    if (!listEl) return;
    listEl.innerHTML = '';
    if (!list.length) {
      if (statusEl) statusEl.textContent = '没找到「' + term + '」的试听，换个关键词试试';
      return;
    }
    if (statusEl) statusEl.textContent = '「' + term + '」· 找到 ' + list.length + ' 首，点歌名试听 30 秒';
    list.forEach(function (t) {
      var wrap = document.createElement('div'); wrap.className = 'xnc-row';
      var row = document.createElement('button');
      row.type = 'button'; row.className = 'xnc-item';
      var img = document.createElement('img');
      img.src = t.artworkUrl60 || t.artworkUrl100 || '';
      img.alt = ''; img.loading = 'lazy';
      var nm = document.createElement('span'); nm.className = 'xnc-nm';
      var b = document.createElement('b'); b.textContent = t.trackName || '';
      var s = document.createElement('small');
      s.textContent = (t.artistName || '') + (t.collectionName ? ' · ' + t.collectionName : '');
      nm.appendChild(b); nm.appendChild(s);
      var ic = document.createElement('span'); ic.className = 'xnc-play-i'; ic.textContent = '▶';
      row.appendChild(img); row.appendChild(nm); row.appendChild(ic);
      row.title = t.previewUrl ? '播放 30 秒试听' : '暂无试听';
      row.addEventListener('click', function () { playPreview(t, row); });
      wrap.appendChild(row);
      if (t.trackViewUrl) {
        var full = document.createElement('a');
        full.className = 'xnc-full'; full.textContent = '完整版↗';
        full.href = t.trackViewUrl; full.target = '_blank'; full.rel = 'noopener';
        full.title = '在音乐 App 里听完整版';
        wrap.appendChild(full);
      }
      listEl.appendChild(wrap);
    });
  }

  function markChip(name) {
    if (!chipsEl) return;
    var kids = chipsEl.children;
    for (var i = 0; i < kids.length; i++) kids[i].classList.toggle('on', kids[i].textContent === name);
  }

  function loadArtist(name) {
    markChip(name);
    search(name);
  }

  function openOnce() {
    if (started) return;
    started = true;
    setTimeout(function () { loadArtist('方大同'); }, 150);
  }

  function injectUI() {
    var panel = $('xnm-panel');
    if (!panel || $('xnc-box')) return false;
    css();
    var box = document.createElement('div');
    box.id = 'xnc-box'; box.className = 'xnc-box';
    box.innerHTML =
      '<div class="xnc-title">🎤 华语歌手 · 官方试听</div>' +
      '<div class="xnc-chips" id="xnc-chips"></div>' +
      '<div class="xnc-search"><input id="xnc-q" type="text" placeholder="搜歌名 / 歌手，如：方大同 特别的人" autocomplete="off" enterkeyhint="search"><button type="button" id="xnc-go">搜</button></div>' +
      '<div class="xnc-status" id="xnc-status">点上面的歌手名字，加载 30 秒官方试听</div>' +
      '<div class="xnc-list" id="xnc-list"></div>' +
      '<p class="xnc-note">试听为 Apple 官方 30 秒片段；点每首歌右侧「完整版↗」去音乐 App 听全曲，或把手机里的完整歌曲用「从手机选歌」加进来播放。内置 5 首是原创合成音乐。</p>';
    var addLabel = panel.querySelector('.xnm-add');
    panel.insertBefore(box, addLabel || null);

    chipsEl = $('xnc-chips'); listEl = $('xnc-list'); statusEl = $('xnc-status'); qEl = $('xnc-q');
    ARTISTS.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'xnc-chip'; b.textContent = a;
      b.addEventListener('click', function () { loadArtist(a); });
      chipsEl.appendChild(b);
    });
    $('xnc-go').addEventListener('click', function () {
      var q = qEl.value.trim();
      if (!q) { toast('先输入歌名或歌手'); return; }
      markChip(''); search(q);
    });
    qEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var q = qEl.value.trim(); if (q) { markChip(''); search(q); } }
    });

    chartAudio = document.createElement('audio');
    chartAudio.id = 'xnc-audio'; chartAudio.preload = 'none'; chartAudio.setAttribute('playsinline', '');
    chartAudio.style.display = 'none';
    document.body.appendChild(chartAudio);
    chartAudio.addEventListener('ended', function () { setNow(nowRow, '▶'); });
    chartAudio.addEventListener('error', function () { setNow(nowRow, '▶'); toast('试听加载失败，换一首试试'); });

    var fab = $('xnm-fab');
    if (fab) fab.addEventListener('click', openOnce);

    // 内置播放器开始播放时，停掉试听
    setInterval(function () {
      if (!chartAudio || chartAudio.paused) return;
      try {
        var st = window.__xnMusic && window.__xnMusic.state();
        if (st && st.playing && st.mode) { chartAudio.pause(); setNow(nowRow, '▶'); }
      } catch (e) {}
    }, 400);
    return true;
  }

  function init() {
    if (!injectUI()) {
      var tries = 0;
      var t = setInterval(function () {
        if (injectUI() || ++tries > 40) clearInterval(t);
      }, 250);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__xnCharts = { search: search, artists: ARTISTS };
})();
