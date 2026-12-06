// 排盘引擎封装：基于 iztro（MIT），只输出页面需要的精简数据。
// 口径：iztro 默认配置 —— 正月初一换年、晚子时按次日、闰月前半月按本月后半月按下月、通行四化表。
import { astro } from 'iztro';
import { lunar2solar, solar2lunar } from 'lunar-lite';

var PALACE_DISPLAY = {
  '命宫': '命宫', '兄弟': '兄弟宫', '夫妻': '夫妻宫', '子女': '子女宫',
  '财帛': '财帛宫', '疾厄': '疾厄宫', '迁移': '迁移宫', '仆役': '交友宫',
  '交友': '交友宫', '官禄': '官禄宫', '田宅': '田宅宫', '福德': '福德宫', '父母': '父母宫'
};
var MUTAGENS = ['禄', '权', '科', '忌'];
var YANG_STEMS = '甲丙戊庚壬';

function pad(n) { return n < 10 ? '0' + n : '' + n; }

function simplifyStar(s) {
  return { name: s.name, brightness: s.brightness || '', mutagen: s.mutagen || '' };
}

// 农历 → 公历，并校验日期真实存在。返回 { year, month, day, leapIgnored }；日期不存在时抛错。
function lunarToSolar(y, m, d, isLeap) {
  var s = lunar2solar(y + '-' + m + '-' + d, !!isLeap);
  var back = solar2lunar(s.solarYear + '-' + pad(s.solarMonth) + '-' + pad(s.solarDay));
  if (back.lunarYear !== y || back.lunarMonth !== m || back.lunarDay !== d) {
    throw new Error('INVALID_LUNAR_DATE');
  }
  return { year: s.solarYear, month: s.solarMonth, day: s.solarDay, leapIgnored: !!isLeap && !back.isLeap };
}

function solarDateValid(y, m, d) {
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// input: { year, month, day（公历）, timeIndex (0-12), gender: '女'|'男' }
function compute(input) {
  if (!solarDateValid(input.year, input.month, input.day)) throw new Error('INVALID_SOLAR_DATE');
  var dateStr = input.year + '-' + pad(input.month) + '-' + pad(input.day);
  var a = astro.bySolar(dateStr, input.timeIndex, input.gender, true, 'zh-CN');

  var palaces = a.palaces.map(function (p) {
    return {
      key: p.name,
      name: PALACE_DISPLAY[p.name] || p.name,
      stem: p.heavenlyStem,
      branch: p.earthlyBranch,
      isSoul: p.name === '命宫',
      isBody: !!p.isBodyPalace,
      isOrigin: !!p.isOriginalPalace,
      decadal: p.decadal && p.decadal.range ? [p.decadal.range[0], p.decadal.range[1]] : null,
      major: p.majorStars.map(simplifyStar),
      minor: p.minorStars.map(simplifyStar),
      adj: p.adjectiveStars.map(function (s) { return s.name; })
    };
  });

  var mutagens = {};
  palaces.forEach(function (p) {
    p.major.concat(p.minor).forEach(function (s) {
      if (s.mutagen && MUTAGENS.indexOf(s.mutagen) >= 0 && !mutagens[s.mutagen]) {
        mutagens[s.mutagen] = { star: s.name, palace: p.name, palaceKey: p.key, branch: p.branch, stem: p.stem };
      }
    });
  });

  var soulPalace = palaces.filter(function (p) { return p.isSoul; })[0];
  var bodyPalace = palaces.filter(function (p) { return p.isBody; })[0];
  var originPalace = palaces.filter(function (p) { return p.isOrigin; })[0] || null;
  var soulStars = soulPalace.major.map(function (s) { return s.name; });
  var borrowed = false;
  if (!soulStars.length) {
    // 命宫无主星：借对宫（迁移宫）主星参考
    var opp = palaces.filter(function (p) { return p.key === '迁移'; })[0];
    soulStars = opp ? opp.major.map(function (s) { return s.name; }) : [];
    borrowed = true;
  }

  var pillars = String(a.chineseDate).split(/\s+/);
  var yearStem = pillars[0] ? pillars[0].charAt(0) : '';
  var yinYang = (YANG_STEMS.indexOf(yearStem) >= 0 ? '阳' : '阴') + input.gender;

  return {
    solarDate: a.solarDate,
    lunarDate: a.lunarDate,
    chineseDate: a.chineseDate,
    pillars: pillars,
    yearStem: yearStem,
    yinYang: yinYang,
    time: a.time,
    timeRange: a.timeRange,
    zodiac: a.zodiac,
    fiveElementsClass: a.fiveElementsClass,
    soulMaster: a.soul,
    bodyMaster: a.body,
    gender: input.gender,
    palaces: palaces,
    mutagens: mutagens,
    soulPalace: { name: soulPalace.name, stem: soulPalace.stem, branch: soulPalace.branch },
    bodyPalace: bodyPalace ? { name: bodyPalace.name, stem: bodyPalace.stem, branch: bodyPalace.branch } : null,
    originPalace: originPalace ? { name: originPalace.name, stem: originPalace.stem, branch: originPalace.branch } : null,
    soulStars: soulStars,
    soulBorrowed: borrowed,
    lunarYear: a.rawDates && a.rawDates.lunarDate ? a.rawDates.lunarDate.lunarYear : null
  };
}

window.ZYEngine = { compute: compute, lunarToSolar: lunarToSolar };
