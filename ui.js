/* 烟火新年界面：改为纸墨朱红的编辑排版，去掉表情堆叠与模板感（只改外观，不动功能） */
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

  // 顶部品牌：朱红小印 + 宋体字
  var brand = document.querySelector('.brand');
  if (brand) {
    brand.innerHTML = '<span class="brand-mark" aria-hidden="true">福</span>' +
      '<div><h1>烟火新年</h1><p>和好朋友一起，等 <span id="brandYear">2027</span> 年的第一朵烟花</p></div>';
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
    var node, changed = false;
    while ((node = walker.nextNode())) {
      var v = node.nodeValue;
      if (!v || !EMOJI.test(v)) continue;
      EMOJI.lastIndex = 0;
      var nv = v.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/g, ' ');
      if (nv !== v) { node.nodeValue = nv; changed = true; }
    }
    return changed;
  }

  function cleanAll() {
    for (var t = 0; t < TARGETS.length; t++) {
      var list = document.querySelectorAll(TARGETS[t]);
      for (var j = 0; j < list.length; j++) strip(list[j]);
    }
  }

  cleanAll();

  // 页面脚本会动态更新文案（连接状态、房间弹窗、免责声明、跨年层），有变化就再清理一次
  var pending = false;
  function scheduleClean() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; cleanAll(); }, 60);
  }
  var mo = new MutationObserver(scheduleClean);
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });

  // 公开一个手动清理入口，便于排查
  window.__xnUi = { clean: cleanAll };
})();
