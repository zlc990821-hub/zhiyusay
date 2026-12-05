// 知予说 · 生年四化小工具 —— 页面逻辑（ES2017，经典脚本，事件均用 addEventListener 绑定）
import './content.js';

(function () {
  'use strict';

  var C = window.ZYContent;
  var $ = function (id) { return document.getElementById(id); };

  // ---------------- 小红书容器能力（按在线文档 §3.1 / §3.6 判空与版本判断） ----------------
  function readBuildVersion(launchOptions) {
    var env = launchOptions && launchOptions.miniToolEnv;
    var value = env && env.buildVersion;
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
    var v = Number(value);
    return Number.isSafeInteger(v) ? v : null;
  }

  var buildVersionPromise = null;
  function getBuildVersion() {
    if (buildVersionPromise) return buildVersionPromise;
    buildVersionPromise = (async function () {
      var xhs = window.xhs;
      var sync = readBuildVersion(xhs && xhs.launchOptions);
      if (sync !== null) return sync;
      var mt = xhs && xhs.miniTool;
      if (!mt || typeof mt.getLaunchOptions !== 'function') return null;
      try { return readBuildVersion(await mt.getLaunchOptions()); } catch (e) { return null; }
    })();
    return buildVersionPromise;
  }

  function atLeast(buildVersion, min) {
    if (!Number.isSafeInteger(buildVersion) || buildVersion <= 0) return false;
    return Math.floor(buildVersion / 1000) >= min;
  }

  // min 为 null 表示文档未注明最低版本：只做方法存在性检查
  async function getMiniTool(min, methods) {
    var mt = window.xhs && window.xhs.miniTool;
    if (!mt) return null;
    for (var i = 0; i < methods.length; i++) {
      if (typeof mt[methods[i]] !== 'function') return null;
    }
    if (min !== null) {
      var bv = await getBuildVersion();
      if (!atLeast(bv, min)) return null;
    }
    return mt;
  }

  // 顶部避让：按 getWindowInfo 实测值设置内容起点（客户端 9.49+）
  async function applyWindowInfo() {
    try {
      var mt = await getMiniTool(9490, ['getWindowInfo']);
      if (!mt) return;
      var info = await mt.getWindowInfo();
      var mb = info.menuButtons || {};
      var ok = function (r) { return r && r.width > 0 && r.height > 0; };
      var rects = ok(mb.capsule) ? [mb.capsule] : [mb.back, mb.me, mb.share].filter(ok);
      var top = rects.reduce(function (t, r) { return Math.max(t, r.bottom); }, (info.safeArea && info.safeArea.top) || 0);
      if (top > 0) document.documentElement.style.setProperty('--content-top', (top + 8) + 'px');
    } catch (e) { /* 保持默认留白 */ }
  }

  // ---------------- 通用 ----------------
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  var MK_CLASS = { '禄': 'mk-lu', '权': 'mk-quan', '科': 'mk-ke', '忌': 'mk-ji' };

  // ---------------- 表单 ----------------
  var LUNAR_MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  var LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  var TIMES = ['早子时 00:00–00:59', '丑时 01:00–02:59', '寅时 03:00–04:59', '卯时 05:00–06:59',
    '辰时 07:00–08:59', '巳时 09:00–10:59', '午时 11:00–12:59', '未时 13:00–14:59',
    '申时 15:00–16:59', '酉时 17:00–18:59', '戌时 19:00–20:59', '亥时 21:00–22:59', '晚子时 23:00–23:59'];

  var state = { calendar: 'solar', gender: '女' };

  function fillSelect(sel, items, selected) {
    sel.innerHTML = '';
    items.forEach(function (it) {
      var o = document.createElement('option');
      o.value = String(it.value);
      o.textContent = it.label;
      if (String(it.value) === String(selected)) o.selected = true;
      sel.appendChild(o);
    });
  }

  function daysInSolarMonth(y, m) { return new Date(y, m, 0).getDate(); }

  function refreshMonthDay() {
    var y = Number($('selYear').value);
    var m = Number($('selMonth').value) || 1;
    var d = Number($('selDay').value) || 1;
    var lunar = state.calendar === 'lunar';
    fillSelect($('selMonth'), LUNAR_MONTHS.map(function (name, i) {
      return { value: i + 1, label: lunar ? name : (i + 1) + '月' };
    }), m);
    var count = lunar ? 30 : daysInSolarMonth(y, m);
    var days = [];
    for (var i = 1; i <= count; i++) days.push({ value: i, label: lunar ? LUNAR_DAYS[i - 1] : i + '日' });
    fillSelect($('selDay'), days, Math.min(d, count));
    $('leapWrap').hidden = !lunar;
  }

  function initForm() {
    var years = [];
    for (var y = 1940; y <= 2015; y++) years.push({ value: y, label: y + '年' });
    fillSelect($('selYear'), years, 1995);
    fillSelect($('selMonth'), [], 1);
    fillSelect($('selDay'), [], 1);
    fillSelect($('selTime'), TIMES.map(function (t, i) { return { value: i, label: t }; }), 6);
    refreshMonthDay();

    $('selYear').addEventListener('change', refreshMonthDay);
    $('selMonth').addEventListener('change', refreshMonthDay);

    bindSeg('segCalendar', function (v) { state.calendar = v; refreshMonthDay(); });
    bindSeg('segGender', function (v) { state.gender = v; });

    $('birthForm').addEventListener('submit', function (e) { e.preventDefault(); onCompute(); });
    $('btnBack').addEventListener('click', function () { showView('form'); });
    $('btnPost').addEventListener('click', onPost);
    $('btnSave').addEventListener('click', onSave);
    $('btnShare').addEventListener('click', onShare);
  }

  function bindSeg(id, onChange) {
    var wrap = $(id);
    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.seg-btn') : e.target;
      if (!btn || !btn.getAttribute('data-value')) return;
      var all = wrap.querySelectorAll('.seg-btn');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('is-on');
      btn.classList.add('is-on');
      onChange(btn.getAttribute('data-value'));
    });
  }

  function showView(name) {
    $('viewForm').hidden = name !== 'form';
    $('viewResult').hidden = name !== 'result';
    window.scrollTo(0, 0);
  }

  // ---------------- 排盘 ----------------
  var current = null;

  function onCompute() {
    if (!window.ZYEngine) { toast('排盘引擎加载中，请稍候再试'); return; }
    var input = {
      calendar: state.calendar,
      year: Number($('selYear').value),
      month: Number($('selMonth').value),
      day: Number($('selDay').value),
      isLeap: state.calendar === 'lunar' && $('chkLeap').checked,
      timeIndex: Number($('selTime').value),
      gender: state.gender
    };
    try {
      current = window.ZYEngine.compute(input);
    } catch (e) {
      toast('这个日期好像不存在，检查一下农历月份或闰月');
      return;
    }
    if (!current || Object.keys(current.mutagens).length < 4) { toast('排盘失败，换个日期试试'); return; }
    cachedImage = null;
    renderResult(current);
    showView('result');
    if (input.isLeap && current.lunarDate.indexOf('闰') < 0) {
      toast('这一年没有闰' + LUNAR_MONTHS[input.month - 1] + '，已按普通月份排盘');
    }
  }

  function renderResult(r) {
    $('resultMeta').textContent = '公历 ' + r.solarDate + ' · 农历 ' + r.lunarDate + ' · ' + r.time +
      ' · ' + r.chineseDate + ' · ' + r.fiveElementsClass;

    var box = $('mutagenCards');
    box.innerHTML = '';
    C.ORDER.forEach(function (k) {
      var m = r.mutagens[k];
      var info = C.MUTAGEN_INFO[k];
      var rd = C.reading(k, m.palace);
      var card = el('div', 'card m-card');
      var icon = el('div', 'm-icon', k);
      icon.style.background = info.color;
      var body = el('div', 'm-body');
      var where = el('div', 'm-where');
      where.appendChild(document.createTextNode(m.star + info.label + ' → '));
      where.appendChild(el('b', null, m.palace));
      body.appendChild(where);
      if (rd) {
        body.appendChild(el('div', 'm-headline', rd.headline));
        body.appendChild(el('div', 'm-text', rd.text));
      }
      body.appendChild(el('div', 'm-intro', info.label + '｜' + info.intro));
      card.appendChild(icon);
      card.appendChild(body);
      box.appendChild(card);
    });

    var soul = $('soulCard');
    soul.innerHTML = '';
    soul.appendChild(el('div', 's-title', r.soulBorrowed ? '你的命宫无主星，借对宫来看' : '你的命宫主星'));
    soul.appendChild(el('div', 's-stars', r.soulStars.join(' · ') || '—'));
    var desc = r.soulStars.map(function (s) { return C.SOUL_STAR[s] || ''; }).filter(Boolean).join('');
    if (r.soulBorrowed) desc = '命宫没有主星的人，性格更有弹性，常随环境与身边人调整。' + desc;
    soul.appendChild(el('div', 's-text', desc));

    renderChart(r);
  }

  var GRID_POS = {
    '巳': [1, 1], '午': [1, 2], '未': [1, 3], '申': [1, 4],
    '辰': [2, 1], '酉': [2, 4],
    '卯': [3, 1], '戌': [3, 4],
    '寅': [4, 1], '丑': [4, 2], '子': [4, 3], '亥': [4, 4]
  };

  function starNode(s, cls) {
    var span = el('span', cls);
    span.appendChild(document.createTextNode(s.name));
    if (s.brightness && cls === 'c-major') span.appendChild(el('span', 'c-bright', s.brightness));
    if (s.mutagen) span.appendChild(el('span', 'mk ' + MK_CLASS[s.mutagen], s.mutagen));
    return span;
  }

  function renderChart(r) {
    var chart = $('chart');
    chart.innerHTML = '';
    r.palaces.forEach(function (p) {
      var pos = GRID_POS[p.branch];
      if (!pos) return;
      var cell = el('div', 'cell' + (p.isSoul ? ' is-soul' : ''));
      cell.style.gridRow = String(pos[0]);
      cell.style.gridColumn = String(pos[1]);
      var wrap = el('div', 'c-stars-wrap');
      var stars = el('div', 'c-stars');
      p.major.forEach(function (s) { stars.appendChild(starNode(s, 'c-major')); });
      wrap.appendChild(stars);
      if (p.minor.length) {
        var minor = el('div', 'c-minor');
        p.minor.forEach(function (s, i) {
          if (i) minor.appendChild(document.createTextNode(' '));
          minor.appendChild(starNode(s, ''));
        });
        wrap.appendChild(minor);
      }
      cell.appendChild(wrap);
      var foot = el('div', 'c-foot');
      var name = el('span', 'c-name', p.name.replace('宫', '') === '命' ? '命宫' : p.name.replace(/宫$/, ''));
      if (p.isBody) name.appendChild(el('span', 'c-body', '身'));
      foot.appendChild(name);
      foot.appendChild(el('span', 'c-gz', p.stem + p.branch));
      cell.appendChild(foot);
      chart.appendChild(cell);
    });
    var center = el('div', 'center');
    center.appendChild(el('div', 'ct-brand', '知予说'));
    center.appendChild(el('div', 'ct-title', '紫微命盘'));
    [r.chineseDate, r.fiveElementsClass + ' · 生肖' + r.zodiac, '命主 ' + r.soulMaster + ' · 身主 ' + r.bodyMaster, r.gender + ' · ' + r.time]
      .forEach(function (t) { center.appendChild(el('div', 'ct-line', t)); });
    chart.appendChild(center);
  }

  // ---------------- 结果图（Canvas 2D） ----------------
  var cachedImage = null;
  var SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif';
  var SANS = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Microsoft YaHei",sans-serif';

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var lines = [];
    var line = '';
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = text[i];
        if (lines.length === maxLines) break;
      } else {
        line = test;
      }
    }
    if (lines.length < maxLines && line) lines.push(line);
    if (lines.length === maxLines && i < text.length) {
      var last = lines[maxLines - 1];
      while (last.length && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function drawImage(r) {
    if (cachedImage) return cachedImage;
    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#F8F2E8'); g.addColorStop(1, '#F1E7D6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#D9C9AE'; ctx.lineWidth = 3; ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.textBaseline = 'top';
    ctx.fillStyle = '#B8893B'; ctx.font = '32px ' + SANS; ctx.textAlign = 'center';
    ctx.fillText('知予说 · 紫微斗数', W / 2, 92);
    ctx.fillStyle = '#2B2622'; ctx.font = 'bold 76px ' + SERIF;
    ctx.fillText('我的生年四化', W / 2, 146);
    ctx.fillStyle = '#6B6158'; ctx.font = '28px ' + SANS;
    ctx.fillText(r.chineseDate + ' · ' + r.time + ' · ' + r.fiveElementsClass, W / 2, 248);

    var top = 300, blockH = 240;
    ctx.textAlign = 'left';
    C.ORDER.forEach(function (k, idx) {
      var m = r.mutagens[k];
      var info = C.MUTAGEN_INFO[k];
      var rd = C.reading(k, m.palace) || { headline: '', text: '' };
      var y = top + idx * blockH;
      ctx.fillStyle = 'rgba(255,251,244,0.92)';
      roundRect(ctx, 84, y, W - 168, blockH - 24, 24); ctx.fill();
      ctx.fillStyle = info.color;
      ctx.beginPath(); ctx.arc(170, y + 70, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 52px ' + SERIF; ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(k, 170, y + 72);
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6B6158'; ctx.font = '28px ' + SANS;
      ctx.fillText(m.star + info.label + ' → ' + m.palace, 246, y + 30);
      ctx.fillStyle = '#2B2622'; ctx.font = 'bold 42px ' + SERIF;
      ctx.fillText(rd.headline, 246, y + 72);
      ctx.fillStyle = '#4A423B'; ctx.font = '27px ' + SANS;
      wrapLines(ctx, rd.text, W - 168 - 190, 2).forEach(function (ln, i) { ctx.fillText(ln, 246, y + 136 + i * 40); });
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#B3412F'; ctx.font = 'bold 34px ' + SANS;
    ctx.fillText('你的四化落在哪？来 @知予说 测一测', W / 2, H - 150);
    ctx.fillStyle = '#9C9186'; ctx.font = '24px ' + SANS;
    ctx.fillText('仅作传统文化与性格倾向参考，不作吉凶判断', W / 2, H - 96);

    cachedImage = cv.toDataURL('image/png');
    return cachedImage;
  }

  function roundRect(ctx, x, y, w, h, rad) {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  async function imageRef(dataUrl) {
    var mt = await getMiniTool(null, ['writeTempFile']);
    if (!mt) return dataUrl;
    try {
      var res = await mt.writeTempFile({ data: dataUrl });
      return (res && res.filePath) || dataUrl;
    } catch (e) { return dataUrl; }
  }

  // ---------------- 操作按钮 ----------------
  var busy = false;
  async function guard(fn) {
    if (busy || !current) return;
    busy = true;
    try { await fn(); } finally { busy = false; }
  }

  function onPost() {
    guard(async function () {
      var mt = await getMiniTool(null, ['postNote']);
      if (!mt) { toast('请在小红书 App 内使用「晒到笔记」'); return; }
      var r = current;
      var lines = C.ORDER.map(function (k) {
        var m = r.mutagens[k];
        var rd = C.reading(k, m.palace);
        return C.MUTAGEN_INFO[k].label + '在' + m.palace + '：' + (rd ? rd.headline : '');
      });
      var content = '用 @知予说 的小工具测了我的生年四化：\n' + lines.join('\n') +
        '\n\n你的四化落在哪个宫？评论区说说～\n#紫微斗数 #生年四化 #命盘';
      var title = ('我的化科在' + r.mutagens['科'].palace + '，化忌在' + r.mutagens['忌'].palace).slice(0, 20);
      try {
        var img = await imageRef(drawImage(r));
        await mt.postNote({ title: title, content: content, pageType: 'photo_publish', mediaInfo: { image_resources: [{ url: img }] } });
      } catch (e) {
        toast('没能打开发布页，稍后再试');
      }
    });
  }

  function onSave() {
    guard(async function () {
      var mt = await getMiniTool(9420, ['saveImageToPhotosAlbum']);
      if (!mt) { toast('请在小红书 App 内保存结果图'); return; }
      try {
        var img = await imageRef(drawImage(current));
        await mt.saveImageToPhotosAlbum({ filePath: img });
        toast('已保存到相册');
      } catch (e) {
        toast('保存失败，请检查相册权限');
      }
    });
  }

  function onShare() {
    guard(async function () {
      var mt = await getMiniTool(9530, ['share']);
      if (!mt) { toast('请升级小红书 App 后使用分享'); return; }
      try {
        await mt.share({ type: 'card' });
      } catch (e) {
        toast('暂时无法分享，稍后再试');
      }
    });
  }

  // ---------------- 启动 ----------------
  initForm();
  applyWindowInfo();
})();
