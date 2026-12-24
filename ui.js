/* 烟火新年界面：暖灯、留言簿和手写感的编辑排版（只改外观与文案，不动功能） */
(function () {
  'use strict';
  if (window.__xnUiLoaded) return;
  window.__xnUiLoaded = true;

  // 样式表兜底（正常由页面或加载器先引入 ui.css）
  if (!document.getElementById('xn-ui-css')) {
    var link = document.createElement('link');
    link.id = 'xn-ui-css'; link.rel = 'stylesheet'; link.href = 'ui.css';
    (document.head || document.documentElement).appendChild(link);
  }

  // 去掉旧版悬挂灯笼（CSS 也会隐藏，双保险）
  var lanterns = document.querySelectorAll('.lantern');
  for (var i = 0; i < lanterns.length; i++) {
    if (lanterns[i].parentNode) lanterns[i].parentNode.removeChild(lanterns[i]);
  }

  // 顶部品牌：朱红小印 + 手写感标题
  var brand = document.querySelector('.brand');
  if (brand) {
    brand.innerHTML = '<span class="brand-mark" aria-hidden="true">福</span>' +
      '<div><h1>烟火新年</h1><p>今晚，和好朋友一起等 <span id="brandYear">2027</span> 年的第一朵烟花</p></div>';
  }

  // 一点人味：倒计时旁的一句话，页脚留一句
  var cd = document.getElementById('countdown');
  if (cd && cd.parentNode && !document.querySelector('.xn-hs-line')) {
    var hs = document.createElement('p');
    hs.className = 'xn-hs-line';
    hs.innerHTML = '今年也辛苦了。<span>坐下来，等零点。</span>';
    cd.parentNode.insertBefore(hs, cd.nextSibling);
  }
  var foot = document.querySelector('footer');
  if (foot && !document.querySelector('.xn-foot-note')) {
    var fn = document.createElement('p');
    fn.className = 'xn-foot-note';
    fn.textContent = '今晚的烟花，记得和重要的人一起看。';
    foot.appendChild(fn);
  }

  // 清理界面文案里的表情符号（头像、昵称、聊天内容不受影响）
  var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;
  var TARGETS = [
    '.card h2', '.stats', '.hero-actions', '.f-actions', '#quick', '.sheet h3', '.sheet .sub',
    '.sheet-actions .btn', '.xnd-head b', '#xnSub', '#nySub', '#xnFinalCd', '#connPill', 'footer',
    '.xnm-head span', '.xnv-head span', '.xnv-btn', '.xnv-label', '.xnm-fab-label',
    '#nyClose', '#obSave', '#obSub', '#obTitle', '#obName', '#rmInput', '#rmCopy', '#rmJoin', '#rmClose',
    '.xnm-add', '.xnm-section'
  ];

  function strip(el) {
    if (!el) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var v = node.nodeValue;
      if (!v || !EMOJI.test(v)) continue;
      EMOJI.lastIndex = 0;
      var nv = v.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/g, ' ');
      if (nv !== v) node.nodeValue = nv;
    }
  }

  // 文案改得更像人说的话
  function setText(id, text) {
    var el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }
  function setHeading(countId, text) {
    var count = document.getElementById(countId);
    if (!count || !count.parentNode) return;
    var h = count.parentNode;
    var want = text + ' ';
    if (h.firstChild && h.firstChild.nodeType === 3 && h.firstChild !== count) {
      if (h.firstChild.nodeValue !== want) h.firstChild.nodeValue = want;
    } else {
      h.insertBefore(document.createTextNode(want), count);
    }
    for (var i = 0; i < h.childNodes.length; i++) {
      var c = h.childNodes[i];
      if (c === count) break;
      if (c.nodeType === 3 && c !== h.firstChild && c.nodeValue.trim() !== '') c.nodeValue = '';
    }
  }
  function setStatLabel(i, text) {
    var st = document.querySelectorAll('.stats .stat')[i];
    if (!st || !st.firstChild || st.firstChild.nodeType !== 3) return;
    if (st.firstChild.nodeValue !== text + ' ') st.firstChild.nodeValue = text + ' ';
  }
  function applyCopy() {
    setHeading('onlineCount', '屋里的人');
    setHeading('wallCount', '留言簿');
    setStatLabel(0, '屋里');
    setStatLabel(1, '留言');
    setStatLabel(2, '烟花');
    var hs = document.querySelectorAll('.side .card h2');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].textContent.indexOf('新年签') >= 0 && hs[i].textContent !== '摇支新年签') hs[i].textContent = '摇支新年签';
    }
    setText('btnFirework', '点一朵烟花');
    setText('btnWrite', '写句话');
    setText('btnFortune', '摇一签');
    setText('btnShareFortune', '贴到留言簿');
    setText('blessSend', '贴上去');
    setText('rmJoin', '进屋');
    setText('rmCopy', '复制邀请');
    setText('rmClose', '先不换');
    var inp = document.getElementById('blessInput');
    if (inp && inp.placeholder !== '写点什么，贴在墙上…') inp.placeholder = '写点什么，贴在墙上…';
    var cancel = document.getElementById('obCancel');
    var editing = !!(cancel && cancel.style.display !== 'none');
    setText('obSave', editing ? '保存' : '进屋');
    setText('obSub', editing ? '改个昵称或头像，好友会立刻看到。' : '取个昵称、挑个头像，屋里已经有人等你了。');
    setText('obTitle', editing ? '我的资料' : '欢迎进屋');
    var hint = document.querySelector('.side .card .hint');
    var pub = document.body.classList.contains('xn-public');
    var hintText = pub ? '这是公开大厅，所有人都在这里。想只和好友玩，点右上角「房间」换个房间号。' : '把房间号发给朋友，人齐了，屋里才热闹。';
    if (hint && hint.textContent !== hintText) hint.textContent = hintText;
    var rsub = document.querySelector('#roomModal .sub');
    if (rsub && rsub.textContent !== '把房间号告诉朋友，人齐了才热闹。换个房间，就是换一屋人。') rsub.textContent = '把房间号告诉朋友，人齐了才热闹。换个房间，就是换一屋人。';
  }

  function cleanAll() {
    for (var t = 0; t < TARGETS.length; t++) {
      var list = document.querySelectorAll(TARGETS[t]);
      for (var j = 0; j < list.length; j++) strip(list[j]);
    }
    applyCopy();
  }

  cleanAll();

  // 页面脚本会动态更新文案（连接状态、房间弹窗、免责声明、跨年层），有变化就再清理一次
  var pending = false;
  function scheduleClean() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; cleanAll(); }, 40);
  }
  var mo = new MutationObserver(scheduleClean);
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });

  // 公开一个手动清理入口，便于排查
  window.__xnUi = { clean: cleanAll };
})();
