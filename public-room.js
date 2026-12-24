/* 烟火新年 · 公开大厅（所有人默认进入的房间） */
(function () {
  'use strict';
  if (window.__xnPublicRoomLoaded) return;
  window.__xnPublicRoomLoaded = true;

  var PUBLIC = 'PUBLIC';

  // 首页（没有指定房间号）默认进公开大厅；指定 ?room=... 仍进对应房间
  try {
    if (!/[?&]room=/.test(location.search || '')) {
      localStorage.setItem('xn27_room', PUBLIC);
    }
  } catch (e) {}

  var css = document.createElement('style');
  css.id = 'xn-public-style';
  css.textContent = [
    '.xn-hall-btn{appearance:none;border:1px solid rgba(255,220,170,.45);background:transparent;color:#ffe9c8;font-family:var(--hand,"KuaiLe",serif);font-size:13px;font-weight:400;letter-spacing:.06em;padding:7px 11px;border-radius:3px;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}',
    '.xn-hall-btn:active{background:rgba(255,236,210,.1)}',
    'body.xn-public .xn-hall-btn{background:#d8452f;border-color:#d8452f;color:#fff5e6;box-shadow:0 3px 0 rgba(90,20,12,.55)}',
    'body.xn-public #roomLabel{font-size:0}',
    'body.xn-public #roomLabel::after{content:"公开大厅";font-size:13px;font-family:var(--hand,"KuaiLe",serif);letter-spacing:.05em;color:#ffe9c8}',
    '.xn-public-banner{display:none;margin:14px 0 0;padding:10px 14px;border-left:3px solid #d8452f;background:rgba(216,69,47,.1);color:#ffe3b8;font-family:var(--hand,"KuaiLe",serif);font-size:14px;line-height:1.75;letter-spacing:.03em}',
    'body.xn-public .xn-public-banner{display:block}',
    '.xn-public-banner b{color:#ffd47a;font-weight:400}',
    '.xn-public-banner span{color:rgba(247,234,212,.68);font-size:12.5px;display:block;margin-top:2px}',
    '.xn-hall-opt{display:block;width:100%;margin:0 0 8px;padding:9px 12px;border:1px dashed rgba(255,220,170,.4);background:transparent;color:#ffe3b8;font-family:var(--hand,"KuaiLe",serif);font-size:14px;letter-spacing:.04em;border-radius:2px;cursor:pointer;text-align:center}',
    '.xn-hall-opt:active{background:rgba(255,236,210,.08)}'
  ].join('\n');
  document.head.appendChild(css);

  function tip(msg) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2300);
  }

  var hallBtn = null, banner = null;

  function ensureUI() {
    if (!hallBtn) {
      var topActions = document.querySelector('.top-actions');
      if (topActions) {
        hallBtn = document.createElement('button');
        hallBtn.type = 'button';
        hallBtn.id = 'xnHallBtn';
        hallBtn.className = 'xn-hall-btn';
        hallBtn.textContent = '公开大厅';
        hallBtn.title = '进入公开大厅，和大家一起聊天、放烟花';
        hallBtn.addEventListener('click', switchToPublic);
        topActions.insertBefore(hallBtn, topActions.firstChild);
      }
    }
    if (!banner) {
      var top = document.querySelector('.top');
      if (top && top.parentNode) {
        banner = document.createElement('div');
        banner.id = 'xnPublicBanner';
        banner.className = 'xn-public-banner';
        banner.innerHTML = '你现在在 <b>公开大厅</b>，所有人都在这一屋，留言和烟花大家都能看到。<span>想只和好友玩，点右上角「房间」换个房间号。</span>';
        top.parentNode.insertBefore(banner, top.nextSibling);
      }
    }
    var roomField = document.getElementById('obRoomField');
    if (roomField && !document.getElementById('xnObHall')) {
      var ob = document.createElement('button');
      ob.type = 'button'; ob.id = 'xnObHall'; ob.className = 'xn-hall-opt';
      ob.textContent = '不知道去哪？直接进公开大厅';
      ob.addEventListener('click', function () {
        var inp = document.getElementById('obRoom');
        if (inp) { inp.value = PUBLIC; try { inp.focus(); } catch (e) {} }
      });
      roomField.appendChild(ob);
    }
    var roomModal = document.querySelector('#roomModal .sheet');
    if (roomModal && !document.getElementById('xnRmHall')) {
      var actions = roomModal.querySelectorAll('.sheet-actions');
      var rm = document.createElement('button');
      rm.type = 'button'; rm.id = 'xnRmHall'; rm.className = 'xn-hall-opt';
      rm.textContent = '进公开大厅（所有人都在这里）';
      rm.addEventListener('click', switchToPublic);
      if (actions && actions[0]) roomModal.insertBefore(rm, actions[0]);
      else roomModal.appendChild(rm);
    }
  }

  function readRoom() {
    var el = document.getElementById('roomLabel');
    return el ? String(el.textContent || '').trim().toUpperCase() : '';
  }
  function isPublic() { return readRoom() === PUBLIC; }

  function sync() {
    ensureUI();
    var pub = isPublic();
    if (document.body.classList.contains('xn-public') !== pub) {
      document.body.classList.toggle('xn-public', pub);
      if (window.__xnUi && window.__xnUi.clean) { try { window.__xnUi.clean(); } catch (e) {} }
    }
    document.title = pub ? '烟火新年 · 公开大厅' : '烟火新年 · 和好朋友一起跨年';
    if (hallBtn) hallBtn.setAttribute('aria-pressed', pub ? 'true' : 'false');
  }

  function switchToPublic() {
    ensureUI();
    if (isPublic()) { tip('你已经在公开大厅啦'); return; }
    var prof = null;
    try { prof = JSON.parse(localStorage.getItem('xn27_profile') || 'null'); } catch (e) {}
    var ob = document.getElementById('onboard');
    if (ob && !ob.classList.contains('hidden') && !prof) {
      var oi = document.getElementById('obRoom');
      if (oi) { oi.value = PUBLIC; try { oi.focus(); } catch (e) {} }
      return;
    }
    var ri = document.getElementById('rmInput'), rj = document.getElementById('rmJoin');
    if (ri && rj) { ri.value = PUBLIC; rj.click(); }
  }

  // 公开大厅的邀请文案更直白
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      tip(ok ? '公开大厅邀请已复制，去发给朋友吧' : '复制失败，请手动复制网址');
    } catch (e) { tip('复制失败，请手动复制网址'); }
  }
  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { tip('公开大厅邀请已复制，去发给朋友吧'); }, function () { fallbackCopy(text); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.id === 'rmCopy' && isPublic()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var u;
        try { u = new URL(location.href); u.searchParams.delete('room'); } catch (e2) { u = null; }
        var link = u ? u.toString() : 'https://fackmd.github.io/';
        copyText('来「烟火新年」的公开大厅一起跨年吧，点开就能进：' + link);
        break;
      }
      t = t.parentNode;
    }
  }, true);

  function boot() {
    ensureUI();
    sync();
    var el = document.getElementById('roomLabel');
    if (el) {
      var mo = new MutationObserver(sync);
      mo.observe(el, { characterData: true, childList: true, subtree: true });
    }
    setInterval(sync, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
