// 出生时间校正：夏令时还原（中国大陆 1986–1991）+ 真太阳时（经度差 + 均时差）。
// 纯函数，无 DOM 依赖，便于单测。
(function () {
  // 中国大陆夏令时：当日 02:00 起拨快 1 小时，结束日 02:00（夏令时）拨回。
  // 依据：国务院办公厅 1986 年通知及 1987–1991 年各年度实施安排（4 月中旬第一个星期日 至 9 月中旬第一个星期日）。
  var CN_DST = {
    1986: [[5, 4], [9, 14]],
    1987: [[4, 12], [9, 13]],
    1988: [[4, 10], [9, 11]],
    1989: [[4, 16], [9, 17]],
    1990: [[4, 15], [9, 16]],
    1991: [[4, 14], [9, 15]]
  };

  function key(m, d) { return m * 100 + d; }

  // 钟表时间是否处于夏令时（结束日 01:00–01:59 出现两次，按夏令时处理）
  function isDst(y, m, d, hh) {
    var r = CN_DST[y];
    if (!r) return false;
    var k = key(m, d), ks = key(r[0][0], r[0][1]), ke = key(r[1][0], r[1][1]);
    if (k < ks || k > ke) return false;
    if (k === ks) return hh >= 2;
    if (k === ke) return hh < 2;
    return true;
  }

  function dstRange(y) {
    var r = CN_DST[y];
    return r ? { start: r[0], end: r[1] } : null;
  }

  // 一年中的第几天（1 起）
  function dayOfYear(y, m, d) {
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  }

  // 均时差（分钟），常用近似式，误差约 ±1 分钟：E = 9.87 sin2B − 7.53 cosB − 1.5 sinB，B = 2π(N−81)/364
  function equationOfTime(y, m, d) {
    var B = 2 * Math.PI * (dayOfYear(y, m, d) - 81) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }

  // 时刻 → 时辰序号（0 早子 … 11 亥，12 晚子）
  function timeIndexOf(hh) {
    if (hh === 0) return 0;
    if (hh === 23) return 12;
    return Math.floor((hh + 1) / 2);
  }

  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function signed(min) {
    var r = Math.round(min);
    return (r >= 0 ? '+' : '−') + Math.abs(r) + ' 分';
  }

  // opts: { y, m, d（公历）, hh, mm, lon（东经，null 表示不做经度修正）, place, xinjiangTime（记录为新疆时间 UTC+6）, mainland }
  // 返回校正后的公历日期、时刻、时辰序号与步骤说明
  function correct(opts) {
    var steps = [];
    var total = opts.hh * 60 + opts.mm;
    steps.push({ label: '记录时间', value: fmt(total) });

    if (opts.xinjiangTime) {
      total += 120;
      steps.push({ label: '新疆时间换算为北京时间', value: '+120 分' });
    }

    var dst = opts.mainland !== false && !opts.xinjiangTime && isDst(opts.y, opts.m, opts.d, opts.hh);
    if (dst) {
      total -= 60;
      steps.push({ label: '夏令时还原（' + opts.y + ' 年）', value: '−60 分' });
    }

    var lonDelta = 0, eot = 0;
    if (typeof opts.lon === 'number') {
      lonDelta = (opts.lon - 120) * 4;
      eot = equationOfTime(opts.y, opts.m, opts.d);
      total += lonDelta + eot;
      steps.push({ label: '经度修正（' + (opts.place || '') + ' 东经 ' + opts.lon.toFixed(1) + '°）', value: signed(lonDelta) });
      steps.push({ label: '均时差（' + opts.m + ' 月 ' + opts.d + ' 日）', value: signed(eot) });
    }

    total = Math.round(total);
    var dayShift = Math.floor(total / 1440);
    total -= dayShift * 1440;
    var dt = new Date(Date.UTC(opts.y, opts.m - 1, opts.d + dayShift));
    var hh = Math.floor(total / 60), mm = total % 60;
    var ti = timeIndexOf(hh);
    steps.push({
      label: typeof opts.lon === 'number' ? '真太阳时' : '校正后时间',
      value: (dayShift ? (dayShift < 0 ? '前一日 ' : '次日 ') : '') + fmt(total)
    });

    return {
      y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(),
      hh: hh, mm: mm, timeIndex: ti, dayShift: dayShift,
      dst: dst, lonDelta: lonDelta, eot: eot, steps: steps
    };
  }

  window.ZYTime = {
    correct: correct,
    isDst: isDst,
    dstRange: dstRange,
    equationOfTime: equationOfTime,
    timeIndexOf: timeIndexOf,
    DST_YEARS: Object.keys(CN_DST).map(Number)
  };
})();
