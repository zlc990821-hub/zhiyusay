// 知予说 · 生年四化小工具 —— 页面逻辑（ES2017，经典脚本，事件均用 addEventListener 绑定）
import './knowledge.js';
import './palace.js';
import './stats.js';
import './timefix.js';
import './cities.js';

(function () {
  'use strict';

  var K = window.ZYKnowledge;
  var P = window.ZYPalace;
  var S = window.ZYStats;
  var T = window.ZYTime;
  var CITIES = window.ZYCities;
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
  function toast(msg, ms) {
    var box = $('toast');
    box.textContent = msg;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.hidden = true; }, ms || 2400);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtSolar(str) {
    var p = String(str).split('-').map(Number);
    return p[0] + '年' + p[1] + '月' + p[2] + '日';
  }

  var MK_CLASS = { '禄': 'mk-lu', '权': 'mk-quan', '科': 'mk-ke', '忌': 'mk-ji' };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------- 表单 ----------------
  var LUNAR_MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  var LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  var TIMES = ['早子时 00:00–00:59', '丑时 01:00–02:59', '寅时 03:00–04:59', '卯时 05:00–06:59',
    '辰时 07:00–08:59', '巳时 09:00–10:59', '午时 11:00–12:59', '未时 13:00–14:59',
    '申时 15:00–16:59', '酉时 17:00–18:59', '戌时 19:00–20:59', '亥时 21:00–22:59', '晚子时 23:00–23:59'];
  var TIME_NAMES = ['早子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时', '晚子时'];

  var state = { calendar: 'solar', gender: '女', timeMode: 'shichen', xjTime: 'bj' };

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

  function range(a, b, label) {
    var out = [];
    for (var i = a; i <= b; i++) out.push({ value: i, label: label(i) });
    return out;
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
    fillSelect($('selDay'), range(1, count, function (i) { return lunar ? LUNAR_DAYS[i - 1] : i + '日'; }), Math.min(d, count));
    $('leapWrap').hidden = !lunar;
  }

  function currentProvince() {
    var v = $('selProvince').value;
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].province === v) return CITIES[i];
    return null;
  }

  function refreshCities() {
    var p = currentProvince();
    var sel = $('selCity');
    if (!p) {
      fillSelect(sel, [{ value: '', label: '城市' }], '');
      sel.disabled = true;
    } else {
      fillSelect(sel, p.cities.map(function (c, i) { return { value: i, label: c.name }; }), 0);
      sel.disabled = false;
    }
    $('segXjTime').hidden = !(p && p.province === '新疆');
  }

  function initForm() {
    fillSelect($('selYear'), range(1930, 2024, function (y) { return y + '年'; }), 1995);
    fillSelect($('selMonth'), [], 1);
    fillSelect($('selDay'), [], 1);
    fillSelect($('selTime'), TIMES.map(function (t, i) { return { value: i, label: t }; }), 6);
    fillSelect($('selHour'), range(0, 23, function (h) { return pad2(h) + ' 时'; }), 12);
    fillSelect($('selMinute'), range(0, 59, function (m) { return pad2(m) + ' 分'; }), 0);
    fillSelect($('selProvince'), [{ value: '', label: '出生地（可选）' }].concat(CITIES.map(function (p) {
      return { value: p.province, label: p.province };
    })), '');
    refreshCities();
    refreshMonthDay();

    $('selYear').addEventListener('change', refreshMonthDay);
    $('selMonth').addEventListener('change', refreshMonthDay);
    $('selProvince').addEventListener('change', refreshCities);

    bindSeg('segCalendar', function (v) { state.calendar = v; refreshMonthDay(); });
    bindSeg('segGender', function (v) { state.gender = v; });
    bindSeg('segXjTime', function (v) { state.xjTime = v; });
    bindSeg('segTimeMode', function (v) {
      state.timeMode = v;
      $('boxShichen').hidden = v !== 'shichen';
      $('boxExact').hidden = v !== 'exact';
    });

    $('birthForm').addEventListener('submit', function (e) { e.preventDefault(); onCompute(); });
    $('btnBack').addEventListener('click', function () { showView('form'); });
    $('btnPost').addEventListener('click', onPost);
    $('btnSave').addEventListener('click', onSave);
    $('btnShare').addEventListener('click', onShare);
    $('btnExpandAll').addEventListener('click', toggleAll);
    $('secNav').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button') : e.target;
      var id = btn && btn.getAttribute('data-target');
      if (!id) return;
      if (id === 'schoolBox') $('schoolBox').open = true;
      scrollToEl($(id));
    });
    $('palaceList').addEventListener('click', function (e) {
      var head = e.target.closest ? e.target.closest('.pc-head') : null;
      if (head) { togglePalace(head.parentNode); return; }
      var jump = e.target.closest ? e.target.closest('[data-jump]') : null;
      if (jump) openPalace(jump.getAttribute('data-jump'));
    });
    $('summary').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('[data-jump]') : null;
      if (row) openPalace(row.getAttribute('data-jump'));
    });
    $('chart').addEventListener('click', function (e) {
      var cell = e.target.closest ? e.target.closest('.cell') : null;
      if (cell && cell.getAttribute('data-palace')) openPalace(cell.getAttribute('data-palace'));
    });
  }

  function scrollToEl(node) {
    if (!node) return;
    var top = node.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 12;
    try { window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, top); }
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
    $('viewLoading').hidden = name !== 'loading';
    $('viewResult').hidden = name !== 'result';
    window.scrollTo(0, 0);
  }

  // ---------------- 排盘 ----------------
  var current = null;
  var computing = false;

  function readInput() {
    var y = Number($('selYear').value), m = Number($('selMonth').value), d = Number($('selDay').value);
    var info = { calendar: state.calendar, inputLabel: '', leapIgnored: false, fix: null, dstHint: null };
    var solar;
    if (state.calendar === 'lunar') {
      var isLeap = $('chkLeap').checked;
      solar = window.ZYEngine.lunarToSolar(y, m, d, isLeap); // 日期不存在时抛错
      info.leapIgnored = solar.leapIgnored;
      info.inputLabel = '农历 ' + y + '年' + (isLeap && !solar.leapIgnored ? '闰' : '') + LUNAR_MONTHS[m - 1] + LUNAR_DAYS[d - 1];
    } else {
      solar = { year: y, month: m, day: d };
      info.inputLabel = '公历 ' + y + '年' + m + '月' + d + '日';
    }

    var timeIndex;
    var date = { year: solar.year, month: solar.month, day: solar.day };
    if (state.timeMode === 'exact') {
      var p = currentProvince();
      var city = p ? p.cities[Number($('selCity').value) || 0] : null;
      var fix = T.correct({
        y: solar.year, m: solar.month, d: solar.day,
        hh: Number($('selHour').value), mm: Number($('selMinute').value),
        lon: city ? city.lon : null,
        place: city ? city.name : '',
        xinjiangTime: !!(p && p.province === '新疆' && state.xjTime === 'xj'),
        mainland: p ? p.mainland : true
      });
      date = { year: fix.y, month: fix.m, day: fix.d };
      timeIndex = fix.timeIndex;
      info.fix = fix;
      info.fix.cityName = city ? city.name : '';
      info.fix.overseas = !!(p && !p.mainland);
    } else {
      timeIndex = Number($('selTime').value);
      if (T.dstRange(solar.year) && T.isDst(solar.year, solar.month, solar.day, 12)) {
        var r = T.dstRange(solar.year);
        info.dstHint = solar.year + ' 年 ' + r.start[0] + ' 月 ' + r.start[1] + ' 日至 ' + r.end[0] + ' 月 ' + r.end[1] + ' 日';
      }
    }
    return {
      engine: { year: date.year, month: date.month, day: date.day, timeIndex: timeIndex, gender: state.gender },
      info: info
    };
  }

  function onCompute() {
    if (computing) return;
    if (!window.ZYEngine) { toast('排盘引擎加载中，请稍候再试'); return; }
    var input, result;
    try {
      input = readInput();
    } catch (e) {
      toast('农历这个月没有' + LUNAR_DAYS[Number($('selDay').value) - 1] + '，请检查日期');
      return;
    }
    try {
      result = window.ZYEngine.compute(input.engine);
    } catch (e) {
      toast('这个日期好像不存在，请检查一下');
      return;
    }
    if (!result || Object.keys(result.mutagens).length < 4) { toast('排盘失败，换个日期试试'); return; }
    result.info = input.info;
    current = result;
    cachedImage = null;
    computing = true;
    showView('loading');
    setTimeout(function () {
      computing = false;
      renderResult(current);
      showView('result');
      playReveal();
      if (input.info.leapIgnored) {
        toast('这一年没有闰' + LUNAR_MONTHS[Number($('selMonth').value) - 1] + '，已按普通月份排盘', 3200);
      }
    }, reduceMotion ? 200 : 1100);
  }

  function playReveal() {
    var view = $('viewResult');
    view.classList.remove('is-in');
    void view.offsetWidth;
    var items = view.querySelectorAll('.reveal');
    for (var i = 0; i < items.length; i++) items[i].style.animationDelay = Math.min(i * 70, 900) + 'ms';
    view.classList.add('is-in');
  }

  // ---------------- 结果渲染 ----------------
  function renderResult(r) {
    renderHead(r);
    renderTimeNote(r);
    renderSummary(r);
    renderPalaces(r);
    renderOverview(r);
    renderCards(r);
    renderOrigin(r);
    renderChart(r);
    renderSchool(r);
  }

  function renderHead(r) {
    var box = $('pillars');
    box.innerHTML = '';
    ['年柱', '月柱', '日柱', '时柱'].forEach(function (lb, i) {
      var gz = r.pillars[i] || '';
      var col = el('div', 'pillar' + (i === 0 ? ' is-year' : ''));
      col.appendChild(el('div', 'p-lb', lb));
      var g = el('div', 'p-gz');
      g.appendChild(el('i', null, gz.charAt(0)));
      g.appendChild(el('i', null, gz.charAt(1)));
      col.appendChild(g);
      if (i === 0) col.appendChild(el('div', 'p-tip', '年干起四化'));
      box.appendChild(col);
    });
    var tr = r.timeRange ? '（' + r.timeRange.replace('~', '–') + '）' : '';
    var meta = $('resultMeta');
    meta.innerHTML = '';
    meta.appendChild(el('span', null, r.info.inputLabel + ' · ' + r.time + tr));
    meta.appendChild(el('span', null, r.info.calendar === 'lunar' ? '公历 ' + fmtSolar(r.solarDate) : '农历 ' + r.lunarDate));
    $('resultMeta2').textContent = r.fiveElementsClass + ' · ' + r.yinYang + ' · 生肖' + r.zodiac +
      ' · 命主' + r.soulMaster + ' · 身主' + r.bodyMaster;
  }

  function renderTimeNote(r) {
    var box = $('timeNote');
    box.innerHTML = '';
    var info = r.info;
    if (info.fix) {
      box.appendChild(el('div', 'note-title', '出生时间校正'));
      info.fix.steps.forEach(function (s) {
        var row = el('div', 'note-row');
        row.appendChild(el('span', null, s.label));
        row.appendChild(el('b', null, s.value));
        box.appendChild(row);
      });
      var fin = el('div', 'note-row is-final');
      fin.appendChild(el('span', null, '取用时辰'));
      fin.appendChild(el('b', null, TIME_NAMES[info.fix.timeIndex] + (info.fix.dayShift ? '（按 ' + info.fix.m + ' 月 ' + info.fix.d + ' 日排）' : '')));
      box.appendChild(fin);
      var tips = [];
      if (!info.fix.cityName) tips.push('未选出生地，没有换算真太阳时。');
      if (info.fix.overseas) tips.push('港澳台的历史夏令时未纳入自动还原，如出生时间为夏令时请自行减去 1 小时。');
      if (tips.length) box.appendChild(el('p', 'note-text', tips.join('')));
      box.hidden = false;
    } else if (info.dstHint) {
      box.appendChild(el('div', 'note-title', '夏令时提醒'));
      box.appendChild(el('p', 'note-text', '你出生在中国实行夏令时的时段（' + info.dstHint + '），当时的钟表比标准时间快 1 小时。' +
        '如果家里记的是当时的钟表时间，实际时辰可能要早一个。可以切换到「精确到分钟」，会自动还原。'));
      box.hidden = false;
    } else {
      box.hidden = true;
    }
  }

  function renderOverview(r) {
    var box = $('overview');
    box.innerHTML = '';
    K.ORDER.forEach(function (k) {
      var m = r.mutagens[k];
      var info = K.MUTAGEN_INFO[k];
      var ov = el('div', 'ov');
      ov.style.borderTopColor = info.color;
      var lb = el('div', 'ov-lb', info.label);
      lb.style.color = info.color;
      ov.appendChild(lb);
      ov.appendChild(el('div', 'ov-star', m.star));
      ov.appendChild(el('div', 'ov-pl', m.palace));
      box.appendChild(ov);
    });
  }

  function note(tag, text) {
    var p = el('p', 'm-note');
    p.appendChild(el('em', null, tag));
    p.appendChild(document.createTextNode(text));
    return p;
  }

  function renderCards(r) {
    var box = $('mutagenCards');
    box.innerHTML = '';
    K.ORDER.forEach(function (k) {
      var m = r.mutagens[k];
      var info = K.MUTAGEN_INFO[k];
      var rd = K.reading(k, m.palace);
      var card = el('div', 'card m-card reveal');

      var top = el('div', 'm-top');
      var icon = el('div', 'm-icon', k);
      icon.style.background = info.color;
      top.appendChild(icon);
      var head = el('div');
      head.appendChild(el('div', 'm-where', m.star + ' · ' + info.label));
      var pl = el('div', 'm-palace', '落 ' + m.palace);
      pl.appendChild(el('small', null, m.stem + m.branch));
      head.appendChild(pl);
      top.appendChild(head);
      card.appendChild(top);

      if (rd) {
        card.appendChild(el('div', 'm-headline', rd.headline));
        card.appendChild(el('div', 'm-text', rd.text));
      }
      var notes = el('div', 'm-notes');
      var trait = K.starTrait(m.star, k);
      if (trait) notes.appendChild(note('星性', m.star + info.label + '：' + trait));
      if (K.PALACE_INFO[m.palace]) notes.appendChild(note('宫义', m.palace + '：' + K.PALACE_INFO[m.palace] + '。'));
      notes.appendChild(note(info.label, info.intro));
      card.appendChild(notes);
      box.appendChild(card);
    });
  }

  function renderOrigin(r) {
    var box = $('originCard');
    box.innerHTML = '';
    var o = r.originPalace;
    if (!o) { box.hidden = true; return; }
    box.hidden = false;
    box.appendChild(el('div', 'oc-lb', '来因宫'));
    var t = el('div', 'oc-title', o.name);
    t.appendChild(el('small', null, o.stem + o.branch));
    box.appendChild(t);
    box.appendChild(el('p', 'oc-text', K.ORIGIN[o.name] || ''));
    box.appendChild(el('p', 'oc-foot', '来因宫是宫干与生年天干（' + r.yearStem + '）相同的宫位（子、丑两宫不取），代表此生因缘所系，四化派尤其看重。'));
  }

  // ---------------- v2：一眼看懂 + 十二宫逐宫解读 ----------------
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥';

  function palaceOf(r, name) {
    for (var i = 0; i < r.palaces.length; i++) if (r.palaces[i].name === name) return r.palaces[i];
    return null;
  }
  function palaceAt(r, branch) {
    for (var i = 0; i < r.palaces.length; i++) if (r.palaces[i].branch === branch) return r.palaces[i];
    return null;
  }
  function related(r, p) {
    var i = BRANCHES.indexOf(p.branch);
    return {
      opp: palaceAt(r, BRANCHES.charAt((i + 6) % 12)),
      tri: [palaceAt(r, BRANCHES.charAt((i + 4) % 12)), palaceAt(r, BRANCHES.charAt((i + 8) % 12))]
    };
  }
  function majorNames(p) { return p.major.map(function (s) { return s.name; }); }
  function starsLabel(p) { return p.major.length ? majorNames(p).join('') : '空宫'; }

  function currentAge(r) {
    if (!r.lunarYear) return null;
    var age = new Date().getFullYear() - r.lunarYear + 1;
    return age > 0 && age < 130 ? age : null;
  }
  function currentDecadal(r) {
    var age = currentAge(r);
    if (age === null) return null;
    for (var i = 0; i < r.palaces.length; i++) {
      var d = r.palaces[i].decadal;
      if (d && age >= d[0] && age <= d[1]) return { palace: r.palaces[i], age: age };
    }
    return { palace: null, age: age };
  }

  // 一宫的主要读法：有主星读本宫，空宫借对宫
  function palaceStars(r, p) {
    if (p.major.length) return { borrowed: false, from: p, stars: p.major };
    var opp = related(r, p).opp;
    return { borrowed: true, from: opp, stars: opp ? opp.major : [] };
  }
  function palaceHeadline(r, p) {
    var ps = palaceStars(r, p);
    var heads = ps.stars.map(function (s) { var m = P.major(s.name, p.name); return m ? m.headline : ''; }).filter(Boolean);
    if (!heads.length) return '';
    var line = heads[0];
    if (heads.length > 1 && (heads[0] + heads[1]).length <= 14) line = heads[0] + '，' + heads[1];
    return line;
  }

  function sumRow(label, main, sub, jump) {
    var row = el('div', 'sm-row');
    if (jump) { row.setAttribute('data-jump', jump); row.className += ' is-link'; }
    row.appendChild(el('span', 'sm-lb', label));
    var body = el('div', 'sm-body');
    body.appendChild(el('div', 'sm-main', main));
    if (sub) body.appendChild(el('div', 'sm-sub', sub));
    row.appendChild(body);
    return row;
  }

  function renderSummary(r) {
    var box = $('summary');
    box.innerHTML = '';
    var head = el('div', 'sm-title');
    head.appendChild(el('span', null, '一眼看懂'));
    head.appendChild(el('small', null, '点任意一行，跳到对应宫位'));
    box.appendChild(head);

    var soul = palaceOf(r, '命宫');
    var soulMain = r.soulBorrowed ? '空宫 · 借迁移宫 ' + r.soulStars.join('·') : r.soulStars.join(' · ');
    var soulSub = palaceHeadline(r, soul);
    var key = soul && soul.major.length ? P.comboKey(majorNames(soul)) : '空宫';
    var pct = S && S.soul ? S.soul[key] : null;
    if (pct) {
      soulSub += (soulSub ? '。' : '') + (key === '空宫'
        ? '命宫空宫的人约占 ' + pct + '%，差不多每 6 个人就有 1 个'
        : '在 ' + S.total + ' 张命盘里，约 ' + pct + '% 的命宫是' + (soul.major.length > 1 ? '这个组合' : '这颗星独坐'));
    }
    var soulRow = sumRow('命宫', soulMain, soulSub, '命宫');
    soulRow.className += ' is-soul';
    box.appendChild(soulRow);

    if (r.bodyPalace) {
      var bodyText = P.BODY[r.bodyPalace.name] || '';
      box.appendChild(sumRow('身宫', r.bodyPalace.name, bodyText.split('：').slice(1).join('：').split('。')[0] + '。', r.bodyPalace.name));
    }
    if (r.originPalace) {
      box.appendChild(sumRow('来因', r.originPalace.name, (K.ORIGIN[r.originPalace.name] || '').split('。')[0], r.originPalace.name));
    }
    var cd = currentDecadal(r);
    if (cd && cd.palace) {
      box.appendChild(sumRow('大限', '现在走' + cd.palace.name + '（' + cd.palace.decadal[0] + '–' + cd.palace.decadal[1] + ' 岁）',
        '这十年的重心多在「' + (P.PALACE_THEME[cd.palace.name] || '') + '」上', cd.palace.name));
    }
    var mrow = el('div', 'sm-row sm-mut');
    mrow.appendChild(el('span', 'sm-lb', '四化'));
    var chips = el('div', 'sm-body sm-chips');
    K.ORDER.forEach(function (k) {
      var m = r.mutagens[k];
      var chip = el('span', 'sm-chip');
      chip.setAttribute('data-jump', m.palace);
      chip.appendChild(el('i', 'mk ' + MK_CLASS[k], k));
      chip.appendChild(document.createTextNode(m.star + ' · ' + m.palace.replace(/宫$/, '')));
      chips.appendChild(chip);
    });
    mrow.appendChild(chips);
    box.appendChild(mrow);
  }

  function brightTag(b) {
    var info = P.BRIGHT[b];
    if (!info) return null;
    return el('span', 'bt bt-' + ({ '庙': 'a', '旺': 'a', '得': 'b', '利': 'b', '平': 'c', '不': 'd', '陷': 'd' }[b] || 'c'), b + ' · ' + info[0]);
  }

  function starBlock(s, palaceName, borrowedFrom) {
    var m = P.major(s.name, palaceName);
    var box = el('div', 'ps');
    var top = el('div', 'ps-top');
    top.appendChild(el('b', 'ps-name', s.name));
    var bt = s.brightness ? brightTag(s.brightness) : null;
    if (bt && !borrowedFrom) top.appendChild(bt);
    if (s.mutagen) top.appendChild(el('span', 'mk ' + MK_CLASS[s.mutagen], s.mutagen));
    if (borrowedFrom) top.appendChild(el('span', 'ps-from', '借自' + borrowedFrom));
    box.appendChild(top);
    if (m) {
      box.appendChild(el('div', 'ps-head', m.headline));
      box.appendChild(el('p', 'ps-text', m.text));
    }
    return box;
  }

  function subTitle(text) { return el('div', 'pc-sub', text); }

  function palaceCard(r, p, cd) {
    var card = el('div', 'card pc reveal' + (p.isSoul ? ' is-soul' : ''));
    card.id = 'pc-' + p.name;
    card.setAttribute('data-palace', p.name);

    // 头部
    var head = el('div', 'pc-head');
    head.setAttribute('role', 'button');
    var line1 = el('div', 'pc-line1');
    line1.appendChild(el('span', 'pc-name', p.name));
    line1.appendChild(el('span', 'pc-gz', p.stem + p.branch));
    if (p.isBody) line1.appendChild(el('span', 'tag tag-body', '身'));
    if (p.isOrigin) line1.appendChild(el('span', 'tag tag-origin', '因'));
    p.major.concat(p.minor).forEach(function (s) { if (s.mutagen) line1.appendChild(el('span', 'mk ' + MK_CLASS[s.mutagen], s.mutagen)); });
    head.appendChild(line1);
    var ps = palaceStars(r, p);
    var line2 = el('div', 'pc-stars', p.major.length ? majorNames(p).join(' · ') : '空宫 · 借' + (ps.from ? ps.from.name : '对宫') + (ps.stars.length ? ' ' + ps.stars.map(function (s) { return s.name; }).join('·') : ''));
    head.appendChild(line2);
    var hl = palaceHeadline(r, p);
    if (hl) head.appendChild(el('div', 'pc-hl', hl));
    head.appendChild(el('span', 'pc-arrow'));
    card.appendChild(head);

    // 展开内容
    var body = el('div', 'pc-body');
    body.hidden = true;
    body.appendChild(el('p', 'pc-what', P.PALACE_DETAIL[p.name] || ''));

    if (cd && cd.palace === p) {
      body.appendChild(el('p', 'pc-now', '你现在（虚岁约 ' + cd.age + ' 岁）正走这一宫的大限，这十年它的分量会更重。'));
    }

    body.appendChild(subTitle(p.major.length ? '主星' : '主星（空宫借对宫）'));
    if (!p.major.length) body.appendChild(el('p', 'pc-note', P.EMPTY_NOTE));
    var names = ps.stars.map(function (s) { return s.name; });
    var combo = P.combo(names);
    if (combo) body.appendChild(el('p', 'pc-combo', names.join('') + '同宫：' + combo));
    ps.stars.forEach(function (s) { body.appendChild(starBlock(s, p.name, ps.borrowed && ps.from ? ps.from.name : '')); });
    if (p.major.some(function (s) { return s.brightness; })) body.appendChild(el('p', 'pc-foot', P.BRIGHT_NOTE));

    // 生年四化落在本宫
    var muts = p.major.concat(p.minor).filter(function (s) { return s.mutagen; });
    if (muts.length) {
      body.appendChild(subTitle('生年四化在这一宫'));
      muts.forEach(function (s) {
        var info = K.MUTAGEN_INFO[s.mutagen];
        var rd = K.reading(s.mutagen, p.name);
        var b = el('div', 'pm');
        b.style.borderLeftColor = info.color;
        var t = el('div', 'pm-top');
        t.appendChild(el('span', 'mk ' + MK_CLASS[s.mutagen], s.mutagen));
        t.appendChild(document.createTextNode(s.name + info.label));
        b.appendChild(t);
        if (rd) {
          b.appendChild(el('div', 'ps-head', rd.headline));
          b.appendChild(el('p', 'ps-text', rd.text));
        }
        body.appendChild(b);
      });
    }

    // 辅星、煞星
    if (p.minor.length) {
      body.appendChild(subTitle('辅星 · 煞星'));
      var withNames = p.major.concat(p.minor).map(function (x) { return x.name; })
        .concat(p.major.concat(p.minor).filter(function (x) { return x.mutagen; }).map(function (x) { return x.name + x.mutagen; }));
      p.minor.forEach(function (s) {
        var m = P.minor(s.name, p.name, withNames);
        if (!m) return;
        var row = el('div', 'mi');
        var nm = el('span', 'mi-name k-' + ({ '吉': 'good', '煞': 'tough', '禄': 'lu', '马': 'ma' }[m.kind] || 'good'), s.name);
        row.appendChild(nm);
        var txt = el('div', 'mi-text');
        var meta = el('div', 'mi-meta', m.kind === '煞' ? '煞星' : (m.kind === '吉' ? '吉星' : (m.kind === '禄' ? '禄星' : '驿马')));
        if (s.brightness) meta.appendChild(document.createTextNode(' · ' + s.brightness));
        txt.appendChild(meta);
        txt.appendChild(el('p', null, m.core + (m.special ? '落在' + p.name + '，' + m.special : '') + m.extra));
        row.appendChild(txt);
        body.appendChild(row);
      });
    }

    if (p.minor.length) body.appendChild(el('p', 'pc-foot', '辅星、煞星落在哪一宫，就在哪件事上给你助力或压力：这里是「' + (P.PALACE_THEME[p.name] || '') + '」。'));

    // 杂曜
    var adjs = (p.adj || []).filter(function (n) { return P.adj(n); });
    if (adjs.length) {
      body.appendChild(subTitle('杂曜（锦上添花，只作参考）'));
      var ul = el('div', 'adj');
      adjs.forEach(function (n) {
        var it = el('p', 'adj-it');
        it.appendChild(el('b', null, n));
        it.appendChild(document.createTextNode(P.adj(n)));
        ul.appendChild(it);
      });
      body.appendChild(ul);
    }

    // 三方四正 + 大限
    var rel = related(r, p);
    body.appendChild(subTitle('三方四正'));
    var relBox = el('p', 'pc-rel');
    relBox.appendChild(document.createTextNode('看这一宫，还要连着看：'));
    [['对宫', rel.opp]].concat([['三合', rel.tri[0]], ['三合', rel.tri[1]]]).forEach(function (pair, i) {
      if (!pair[1]) return;
      if (i) relBox.appendChild(document.createTextNode('、'));
      var a = el('span', 'pc-jump', pair[0] + ' ' + pair[1].name + '（' + starsLabel(pair[1]) + '）');
      a.setAttribute('data-jump', pair[1].name);
      relBox.appendChild(a);
    });
    body.appendChild(relBox);
    if (p.decadal) body.appendChild(el('p', 'pc-foot', '大限：虚岁 ' + p.decadal[0] + '–' + p.decadal[1] + ' 岁走这一宫。'));

    card.appendChild(body);
    return card;
  }

  function renderPalaces(r) {
    var box = $('palaceList');
    box.innerHTML = '';
    var cd = currentDecadal(r);
    P.PALACES.forEach(function (name) {
      var p = palaceOf(r, name);
      if (p) box.appendChild(palaceCard(r, p, cd));
    });
    var first = $('pc-命宫');
    if (first) setOpen(first, true);
    $('btnExpandAll').textContent = '全部展开';
  }

  function setOpen(card, open) {
    var body = card.querySelector('.pc-body');
    if (!body) return;
    body.hidden = !open;
    if (open) card.classList.add('is-open'); else card.classList.remove('is-open');
  }
  function togglePalace(card) { setOpen(card, !card.classList.contains('is-open')); }
  function openPalace(name) {
    var card = $('pc-' + name);
    if (!card) return;
    setOpen(card, true);
    scrollToEl(card);
  }
  function toggleAll() {
    var cards = $('palaceList').querySelectorAll('.pc');
    var expand = $('btnExpandAll').textContent === '全部展开';
    for (var i = 0; i < cards.length; i++) setOpen(cards[i], expand);
    $('btnExpandAll').textContent = expand ? '全部收起' : '全部展开';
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
      cell.setAttribute('data-palace', p.name);
      cell.style.gridRow = String(pos[0]);
      cell.style.gridColumn = String(pos[1]);
      var stars = el('div', 'c-stars');
      p.major.forEach(function (s) { stars.appendChild(starNode(s, 'c-major')); });
      if (!p.major.length) stars.appendChild(el('span', 'c-empty', '（无主星）'));
      if (p.minor.length) {
        var minor = el('div', 'c-minor');
        p.minor.forEach(function (s, i) {
          if (i) minor.appendChild(document.createTextNode(' '));
          minor.appendChild(starNode(s, ''));
        });
        stars.appendChild(minor);
      }
      cell.appendChild(stars);

      var bottom = el('div');
      if (p.decadal) bottom.appendChild(el('div', 'c-dec', p.decadal[0] + '–' + p.decadal[1]));
      var foot = el('div', 'c-foot');
      var name = el('span', 'c-name', p.isSoul ? '命宫' : p.name.replace(/宫$/, ''));
      if (p.isBody) name.appendChild(el('span', 'tag tag-body', '身'));
      if (p.isOrigin) name.appendChild(el('span', 'tag tag-origin', '因'));
      foot.appendChild(name);
      foot.appendChild(el('span', 'c-gz', p.stem + p.branch));
      bottom.appendChild(foot);
      cell.appendChild(bottom);
      chart.appendChild(cell);
    });

    var center = el('div', 'center');
    center.appendChild(el('div', 'ct-kicker', '知予说'));
    center.appendChild(el('div', 'ct-title', '紫微斗数命盘'));
    var pillars = el('div', 'ct-pillars');
    r.pillars.forEach(function (gz) {
      var s = el('span');
      s.appendChild(el('i', null, gz.charAt(0)));
      s.appendChild(el('i', null, gz.charAt(1)));
      pillars.appendChild(s);
    });
    center.appendChild(pillars);
    [r.fiveElementsClass + ' · ' + r.yinYang, '命主' + r.soulMaster + ' · 身主' + r.bodyMaster, r.solarDate + ' ' + r.time]
      .forEach(function (t) { center.appendChild(el('div', 'ct-line', t)); });
    chart.appendChild(center);
  }

  function renderSchool(r) {
    var box = $('schoolBody');
    box.innerHTML = '';
    var ul = el('ul');
    K.SCHOOL.notes.concat([
      '真太阳时 = 北京时间 +（出生地经度 − 120°）× 4 分钟 + 均时差；1986–1991 年夏令时期间的钟表时间先减 1 小时。',
      '大限按五行局起运，阳男阴女顺行、阴男阳女逆行（虚岁）。'
    ]).forEach(function (t) { ul.appendChild(el('li', null, t)); });
    box.appendChild(ul);

    box.appendChild(el('p', 'school-sub', '十干四化表（你的年干已标出）'));
    var table = el('table', 'sh-table');
    var thead = el('tr');
    thead.appendChild(el('th', null, '年干'));
    K.ORDER.forEach(function (k) {
      var th = el('th', null, '化' + k);
      th.style.background = K.MUTAGEN_INFO[k].color;
      thead.appendChild(th);
    });
    table.appendChild(thead);
    K.SCHOOL.table.forEach(function (row) {
      var tr = el('tr', row[0] === r.yearStem ? 'is-mine' : '');
      row.forEach(function (c) { tr.appendChild(el('td', null, c)); });
      table.appendChild(tr);
    });
    box.appendChild(table);
    box.appendChild(el('p', 'school-cite', '星曜与宫位释义参考《紫微斗数全书》（旧题宋·陈希夷著，明·罗洪先校）、' +
      '《十八飞星策天紫微斗数全集》（明《续道藏》本）等古籍，解读文字为知予说整理的现代表述；排盘算法基于开源项目 iztro。'));
  }

  // ---------------- 结果图（Canvas 2D） ----------------
  var cachedImage = null;
  var SERIF = '"ZYSerif","Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif';
  var SANS = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Microsoft YaHei",sans-serif';

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var lines = [];
    var line = '';
    var i;
    for (i = 0; i < text.length; i++) {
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

  // 取能放进一行的完整句子：优先第一句；放不下就截到最后一个能放下的逗号处
  function firstSentence(ctx, text, maxWidth) {
    var first = text.split('。')[0];
    if (ctx.measureText(first + '。').width <= maxWidth) return first + '。';
    var parts = first.split('，'), acc = '';
    for (var i = 0; i < parts.length; i++) {
      var next = acc ? acc + '，' + parts[i] : parts[i];
      if (ctx.measureText(next + '。').width > maxWidth) break;
      acc = next;
    }
    return acc ? acc + '。' : wrapLines(ctx, text, maxWidth, 1)[0];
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

  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  function ridge(ctx, W, H, base, amp, waves, seed) {
    var rand = rng(seed);
    var ph = waves.map(function () { return rand() * 6.28; });
    ctx.beginPath();
    ctx.moveTo(-10, H);
    for (var x = -10; x <= W + 10; x += 8) {
      var y = base;
      for (var i = 0; i < waves.length; i++) y -= waves[i][1] * amp * Math.sin(x / waves[i][0] + ph[i]);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 10, H);
    ctx.closePath();
  }

  function drawSeal(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(-4 * Math.PI / 180);
    ctx.fillStyle = '#A8382B';
    roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.1); ctx.fill();
    ctx.strokeStyle = 'rgba(251,239,224,0.6)'; ctx.lineWidth = 2;
    roundRect(ctx, -size / 2 + 5, -size / 2 + 5, size - 10, size - 10, size * 0.06); ctx.stroke();
    ctx.fillStyle = '#FBEFE0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + Math.round(size * 0.34) + 'px ' + SERIF;
    ctx.fillText('知', 0, -size * 0.19);
    ctx.fillText('予', 0, size * 0.2);
    ctx.restore();
  }

  async function ensureFont() {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.race([
          document.fonts.load('700 40px "ZYSerif"', '知予说四化'),
          new Promise(function (res) { setTimeout(res, 1500); })
        ]);
      }
    } catch (e) { /* 回退到系统宋体 */ }
  }

  async function drawImage(r) {
    if (cachedImage) return cachedImage;
    await ensureFont();
    var W = 1080, H = 1440, BAND = 470;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var i;

    // 宣纸底 + 颗粒
    ctx.fillStyle = '#F4EDE1'; ctx.fillRect(0, 0, W, H);
    var rand = rng(1205);
    for (i = 0; i < 2600; i++) {
      ctx.fillStyle = 'rgba(120,92,60,' + (0.03 + rand() * 0.06).toFixed(3) + ')';
      ctx.fillRect(rand() * W, BAND + rand() * (H - BAND), 1 + rand() * 2, 1 + rand() * 1.5);
    }

    // 夜空
    var sky = ctx.createLinearGradient(0, 0, 0, BAND);
    sky.addColorStop(0, '#121722'); sky.addColorStop(0.6, '#1F2838'); sky.addColorStop(1, '#3A3F4A');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, BAND);
    var glow = ctx.createRadialGradient(W * 0.8, 60, 0, W * 0.8, 60, 520);
    glow.addColorStop(0, 'rgba(201,161,91,0.22)'); glow.addColorStop(1, 'rgba(201,161,91,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, BAND);
    for (i = 0; i < 120; i++) {
      ctx.fillStyle = 'rgba(243,233,210,' + (0.25 + rand() * 0.55).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(rand() * W, rand() * (BAND - 140), 0.8 + rand() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
    // 北斗与北极（与首屏同一投影）
    var dip = [[247, 153], [264, 139], [279, 138], [298, 135], [310, 144], [332, 129], [325, 112], [298, 135]];
    var polar = [291, 24];
    var sx = function (p) { return (p[0] - 200) * 2.2 + 560; };
    var sy = function (p) { return p[1] * 2.2 + 30; };
    ctx.strokeStyle = 'rgba(201,161,91,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    dip.forEach(function (p, j) { if (j) ctx.lineTo(sx(p), sy(p)); else ctx.moveTo(sx(p), sy(p)); });
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([6, 9]);
    ctx.strokeStyle = 'rgba(201,161,91,0.3)';
    ctx.beginPath(); ctx.moveTo(sx([332, 129]), sy([332, 129])); ctx.lineTo(sx(polar), sy(polar)); ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);
    dip.slice(0, 7).concat([polar]).forEach(function (p) {
      ctx.fillStyle = 'rgba(233,211,160,0.16)';
      ctx.beginPath(); ctx.arc(sx(p), sy(p), 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F6E7C4';
      ctx.beginPath(); ctx.arc(sx(p), sy(p), 5.5, 0, Math.PI * 2); ctx.fill();
    });
    // 远山
    ctx.fillStyle = 'rgba(74,84,102,0.55)'; ridge(ctx, W, BAND, BAND - 90, 60, [[100, 0.6], [45, 0.3], [18, 0.1]], 1); ctx.fill();
    ctx.fillStyle = 'rgba(44,52,67,0.85)'; ridge(ctx, W, BAND, BAND - 30, 70, [[140, 0.55], [56, 0.3], [24, 0.15]], 7); ctx.fill();
    var mist = ctx.createLinearGradient(0, BAND - 160, 0, BAND);
    mist.addColorStop(0, 'rgba(244,237,225,0)'); mist.addColorStop(1, 'rgba(244,237,225,0.92)');
    ctx.fillStyle = mist; ctx.fillRect(0, BAND - 160, W, 160);
    ctx.fillStyle = '#F4EDE1'; ridge(ctx, W, BAND + 40, BAND - 30, 22, [[190, 0.6], [78, 0.3], [30, 0.1]], 3); ctx.fill();

    // 标题区
    drawSeal(ctx, 84, 72, 64);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(243,233,210,0.75)'; ctx.font = '28px ' + SANS;
    ctx.fillText('知予说 · 紫微斗数', 170, 104);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#F7EFDF'; ctx.font = '700 84px ' + SERIF;
    ctx.fillText('我的紫微命盘', 84, 250);
    ctx.fillStyle = 'rgba(243,233,210,0.88)'; ctx.font = '700 32px ' + SERIF;
    ctx.fillText(r.pillars.join('  '), 84, 314);
    ctx.fillStyle = 'rgba(243,233,210,0.7)'; ctx.font = '26px ' + SANS;
    ctx.fillText(r.fiveElementsClass + ' · ' + r.yinYang + ' · 命主' + r.soulMaster + ' · 身主' + r.bodyMaster, 84, 362);

    // 四化
    var top = 500, rowH = 172;
    K.ORDER.forEach(function (k, idx) {
      var m = r.mutagens[k];
      var info = K.MUTAGEN_INFO[k];
      var rd = K.reading(k, m.palace) || { headline: '', text: '' };
      var y = top + idx * rowH;
      ctx.fillStyle = info.color;
      roundRect(ctx, 84, y, 112, 112, 26); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      roundRect(ctx, 91, y + 7, 98, 98, 21); ctx.stroke();
      ctx.fillStyle = '#FBF2E4'; ctx.font = '700 60px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(k, 140, y + 58);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#968B7E'; ctx.font = '26px ' + SANS;
      ctx.fillText(m.star + ' · ' + info.label + ' · 落' + m.palace, 228, y + 30);
      ctx.fillStyle = '#23201D'; ctx.font = '700 44px ' + SERIF;
      ctx.fillText(wrapLines(ctx, rd.headline, W - 228 - 84, 1)[0] || '', 228, y + 86);
      ctx.fillStyle = '#5E554C'; ctx.font = '26px ' + SANS;
      ctx.fillText(firstSentence(ctx, rd.text, W - 228 - 84), 228, y + 132);
      if (idx < 3) {
        ctx.strokeStyle = '#E2D6C2'; ctx.lineWidth = 2;
        if (ctx.setLineDash) ctx.setLineDash([8, 8]);
        ctx.beginPath(); ctx.moveTo(84, y + rowH - 16); ctx.lineTo(W - 84, y + rowH - 16); ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
      }
    });

    // 命宫 · 身宫
    var yO = top + 4 * rowH + 8;
    ctx.fillStyle = 'rgba(168,128,63,0.1)';
    roundRect(ctx, 84, yO, W - 168, 80, 18); ctx.fill();
    ctx.fillStyle = '#A8803F'; ctx.font = '700 30px ' + SERIF; ctx.textBaseline = 'middle';
    var soulLabel = r.soulBorrowed ? '命宫空宫' : '命宫 · ' + r.soulStars.join('');
    ctx.fillText(soulLabel, 112, yO + 41);
    var soulW = ctx.measureText(soulLabel).width;
    ctx.fillStyle = '#5E554C'; ctx.font = '25px ' + SANS;
    var soulP = palaceOf(r, '命宫');
    var extra = (soulP ? palaceHeadline(r, soulP) : '') + (r.bodyPalace ? '　身宫在' + r.bodyPalace.name : '');
    ctx.fillText(wrapLines(ctx, extra, W - 168 - soulW - 80, 1)[0] || '', 112 + soulW + 28, yO + 42);

    // 落款
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#A8382B'; ctx.font = '700 36px ' + SERIF;
    ctx.fillText('你的十二宫长什么样？来 @知予说 测一测', W / 2, H - 90);
    ctx.fillStyle = '#968B7E'; ctx.font = '22px ' + SANS;
    ctx.fillText('仅作传统文化与性格倾向参考，不作吉凶判断', W / 2, H - 46);

    cachedImage = cv.toDataURL('image/png');
    return cachedImage;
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
      var lines = K.ORDER.map(function (k) {
        var m = r.mutagens[k];
        var rd = K.reading(k, m.palace);
        return m.star + K.MUTAGEN_INFO[k].label + '·' + m.palace + '：' + (rd ? rd.headline : '');
      });
      var soulP = palaceOf(r, '命宫');
      var head = (r.soulBorrowed ? '命宫空宫，借迁移宫' + r.soulStars.join('') : '命宫' + r.soulStars.join('')) +
        (soulP && palaceHeadline(r, soulP) ? '：' + palaceHeadline(r, soulP) : '');
      if (r.bodyPalace) head += '\n身宫在' + r.bodyPalace.name;
      if (r.originPalace) lines.push('来因宫·' + r.originPalace.name);
      var content = '用 @知予说 的小工具排了我的紫微命盘。\n' + head + '\n\n生年四化：\n' + lines.join('\n') +
        '\n\n你的命宫是哪颗星？评论区说说～\n#紫微斗数 #紫微命盘 #十二宫 #生年四化';
      var title = (r.soulBorrowed ? '我的命宫是空宫' : '我的命宫是' + r.soulStars.join('')) + '，化忌在' + r.mutagens['忌'].palace;
      title = title.slice(0, 20);
      try {
        var img = await imageRef(await drawImage(r));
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
        var img = await imageRef(await drawImage(current));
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

  // 供本地测试生成结果图
  window.__zyDrawImage = function () { return current ? drawImage(current) : Promise.resolve(null); };

  // ---------------- 启动 ----------------
  initForm();
  applyWindowInfo();
})();
