/* 烟火新年 · 免责声明与使用协议（首次进入时确认，页脚可随时重新查看） */
(function () {
  'use strict';
  if (window.__xnDisclaimerLoaded) return;
  window.__xnDisclaimerLoaded = true;
  var KEY = 'xn27_terms_v1';

  function agreed() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function setAgreed() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  var SECTIONS = [
    ['一、服务性质', '「烟火新年」是一个非商业性的朋友间跨年娱乐网页工具，提供倒计时、在线名单、公屏祝福、烟花互动、背景音乐与语音聊天等功能。本站不向用户收取任何费用，也不以营利为目的。'],
    ['二、公屏与用户内容', '公屏祝福、公告、昵称与头像均由用户自行发布，不代表本站观点。管理员可以对违规内容进行删除、清空，并有权解散房间。请勿发布违法、辱骂、骚扰、虚假、侵权或涉及他人隐私的内容；因用户发布内容引发的一切责任由发布者自行承担。'],
    ['三、语音聊天', '语音聊天由用户自愿开启，仅在同意开启语音的同房间成员之间通过点对点（WebRTC）方式实时传输，本站不录制、不存储、不转播任何语音内容。语音内容由参与者自行负责，请勿在语音中透露身份证号、银行卡、住址等敏感信息，并尊重他人隐私。建议在安静、合适的环境下使用，避免打扰他人。'],
    ['四、音乐与试听', '内置背景音乐为本应用原创合成的旋律，不包含任何歌手的录音制品。歌手试听板块播放的是 Apple 官方接口提供的 30 秒公开预览片段，本站不下载、不转存、不修改，并提供「完整版↗」链接跳转到正版音乐平台收听。用户通过「从手机选歌」选择的音频文件仅在其本机浏览器中播放，不上传、不存储、不分发。'],
    ['五、知识产权', '如权利人认为本站中的任何内容侵犯了您的合法权益，请通过管理员或页面公布的联系方式告知，我们会在核实后及时删除或断开相关链接。'],
    ['六、第三方服务与免责', '本站依赖公共 MQTT 服务器、公共网络及浏览器能力运行，可能因网络波动、设备兼容、第三方服务中断等原因出现连接失败、语音卡顿或功能不可用。本站按现状提供服务，不对因使用或无法使用本站造成的任何直接或间接损失承担责任。请勿将本站用于任何违法用途。'],
    ['七、其他', '使用本站即表示您已阅读、理解并同意本声明。本声明可能随功能更新而调整，更新后的内容将在本页面公布。']
  ];

  function css() {
    if (document.getElementById('xnd-style')) return;
    var st = document.createElement('style');
    st.id = 'xnd-style';
    st.textContent = [
      '.xnd-link{color:#ffd166;text-decoration:underline;cursor:pointer}',
      '.xnd-mask{position:fixed;inset:0;z-index:220;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,2,4,.86);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:xndIn .25s ease both}',
      '@keyframes xndIn{from{opacity:0}to{opacity:1}}',
      '.xnd-box{width:100%;max-width:520px;max-height:86vh;display:flex;flex-direction:column;border-radius:22px;border:1px solid rgba(255,209,102,.42);background:linear-gradient(165deg,#3a0c12,#1e0508);box-shadow:0 24px 80px rgba(0,0,0,.65);color:#fff3df;overflow:hidden}',
      '.xnd-head{padding:16px 18px 12px;border-bottom:1px solid rgba(255,209,102,.18);display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.xnd-head b{font-family:"KuaiLe",-apple-system,sans-serif;font-size:20px;color:#ffe29a;letter-spacing:2px;font-weight:400}',
      '.xnd-x{appearance:none;border:1px solid rgba(255,209,102,.3);background:rgba(255,255,255,.06);color:#ffe9c7;width:30px;height:30px;border-radius:50%;font-size:14px;cursor:pointer;line-height:1;flex-shrink:0}',
      '.xnd-body{padding:14px 18px;overflow-y:auto;-webkit-overflow-scrolling:touch;font-size:13px;line-height:1.85;color:#ecd5c6}',
      '.xnd-body h3{font-size:13.5px;color:#ffe29a;margin:12px 0 4px;font-weight:700}',
      '.xnd-body h3:first-child{margin-top:0}',
      '.xnd-body p{margin:0 0 8px;text-align:justify}',
      '.xnd-foot{padding:12px 18px 16px;border-top:1px solid rgba(255,209,102,.18)}',
      '.xnd-agree{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:#f0d9c9;margin-bottom:10px;cursor:pointer}',
      '.xnd-agree input{width:17px;height:17px;accent-color:#ffd166;margin-top:2px;flex-shrink:0}',
      '.xnd-btn{appearance:none;border:none;width:100%;padding:12px;border-radius:999px;background:linear-gradient(135deg,#ffe08a,#ff9a3c);color:#4b0b0b;font-size:15px;font-weight:700;cursor:pointer}',
      '.xnd-btn:disabled{opacity:.45;cursor:default;filter:grayscale(.4)}',
      '.xnd-tip{font-size:11px;color:#c9a698;margin:8px 0 0;text-align:center}'
    ].join('\n');
    document.head.appendChild(st);
  }

  var modalEl = null;
  function closeModal() {
    if (modalEl && modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
    modalEl = null;
  }
  function openModal() {
    css();
    closeModal();
    var mask = document.createElement('div');
    mask.className = 'xnd-mask'; mask.id = 'xnd-mask';
    mask.setAttribute('role', 'dialog'); mask.setAttribute('aria-modal', 'true');
    var sections = SECTIONS.map(function (s) {
      return '<h3>' + s[0] + '</h3><p>' + s[1] + '</p>';
    }).join('');
    var isAgreed = agreed();
    mask.innerHTML =
      '<div class="xnd-box">' +
      '<div class="xnd-head"><b>🎆 免责声明与使用协议</b><button type="button" class="xnd-x" id="xnd-x" aria-label="关闭">✕</button></div>' +
      '<div class="xnd-body" id="xnd-body">' +
      '<p style="color:#ffd166;font-size:12px">生效日期：2026 年 12 月 22 日</p>' + sections +
      '</div>' +
      '<div class="xnd-foot">' +
      '<label class="xnd-agree"><input type="checkbox" id="xnd-check"' + (isAgreed ? ' checked' : '') + '><span>我已阅读并同意《免责声明与使用协议》，理解本站为非商业娱乐工具，并对我在公屏和语音中发布的内容负责。</span></label>' +
      '<button type="button" class="xnd-btn" id="xnd-ok"' + (isAgreed ? '' : ' disabled') + '>' + (isAgreed ? '关闭' : '同意并继续') + '</button>' +
      '<p class="xnd-tip">不同意请直接关闭页面；继续使用即视为同意本声明。</p>' +
      '</div></div>';
    document.body.appendChild(mask);
    modalEl = mask;
    var check = mask.querySelector('#xnd-check'), ok = mask.querySelector('#xnd-ok');
    check.addEventListener('change', function () { ok.disabled = !check.checked; ok.textContent = check.checked ? (isAgreed ? '关闭' : '同意并继续') : '同意并继续'; });
    ok.addEventListener('click', function () {
      if (!check.checked) return;
      setAgreed();
      closeModal();
    });
    mask.querySelector('#xnd-x').addEventListener('click', function () {
      // 已经同意过的可以关闭；未同意的关闭后仍可继续浏览，但下次会再次弹出
      closeModal();
    });
  }

  function addFooterLink() {
    var link = document.getElementById('xnd-footer-link');
    if (link) return;
    var foot = document.querySelector('footer');
    if (!foot) return;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'margin-top:8px;font-size:11px';
    var a = document.createElement('a');
    a.id = 'xnd-footer-link'; a.className = 'xnd-link'; a.href = 'javascript:void(0)';
    a.textContent = '免责声明与使用协议';
    a.addEventListener('click', function (e) { e.preventDefault(); openModal(); });
    wrap.appendChild(a);
    foot.appendChild(wrap);
  }

  function init() {
    addFooterLink();
    if (!agreed()) setTimeout(openModal, 500);
  }
  window.__xnDisclaimer = { open: openModal, agreed: agreed };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
