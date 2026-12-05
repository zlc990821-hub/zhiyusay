// 排盘引擎封装：基于 iztro（MIT），只输出页面需要的精简数据。
import { astro } from 'iztro';

var PALACE_DISPLAY = {
  '命宫': '命宫', '兄弟': '兄弟宫', '夫妻': '夫妻宫', '子女': '子女宫',
  '财帛': '财帛宫', '疾厄': '疾厄宫', '迁移': '迁移宫', '仆役': '交友宫',
  '交友': '交友宫', '官禄': '官禄宫', '田宅': '田宅宫', '福德': '福德宫', '父母': '父母宫'
};
var MUTAGENS = ['禄', '权', '科', '忌'];

function pad(n) { return n < 10 ? '0' + n : '' + n; }

function simplifyStar(s) {
  return { name: s.name, brightness: s.brightness || '', mutagen: s.mutagen || '' };
}

// input: { calendar: 'solar'|'lunar', year, month, day, isLeap, timeIndex (0-12), gender: '女'|'男' }
function compute(input) {
  var dateStr = input.year + '-' + pad(input.month) + '-' + pad(input.day);
  var a = input.calendar === 'lunar'
    ? astro.byLunar(dateStr, input.timeIndex, input.gender, !!input.isLeap, true, 'zh-CN')
    : astro.bySolar(dateStr, input.timeIndex, input.gender, true, 'zh-CN');

  var palaces = a.palaces.map(function (p) {
    return {
      key: p.name,
      name: PALACE_DISPLAY[p.name] || p.name,
      stem: p.heavenlyStem,
      branch: p.earthlyBranch,
      isSoul: p.name === '命宫',
      isBody: !!p.isBodyPalace,
      major: p.majorStars.map(simplifyStar),
      minor: p.minorStars.map(simplifyStar)
    };
  });

  var mutagens = {};
  palaces.forEach(function (p) {
    p.major.concat(p.minor).forEach(function (s) {
      if (s.mutagen && MUTAGENS.indexOf(s.mutagen) >= 0 && !mutagens[s.mutagen]) {
        mutagens[s.mutagen] = { star: s.name, palace: p.name, palaceKey: p.key, branch: p.branch };
      }
    });
  });

  var soulPalace = palaces.filter(function (p) { return p.isSoul; })[0];
  var soulStars = soulPalace.major.map(function (s) { return s.name; });
  var borrowed = false;
  if (!soulStars.length) {
    // 命宫无主星：借对宫（迁移宫）主星参考
    var opp = palaces.filter(function (p) { return p.key === '迁移'; })[0];
    soulStars = opp ? opp.major.map(function (s) { return s.name; }) : [];
    borrowed = true;
  }

  return {
    solarDate: a.solarDate,
    lunarDate: a.lunarDate,
    chineseDate: a.chineseDate,
    time: a.time,
    timeRange: a.timeRange,
    zodiac: a.zodiac,
    fiveElementsClass: a.fiveElementsClass,
    soulMaster: a.soul,
    bodyMaster: a.body,
    gender: input.gender,
    palaces: palaces,
    mutagens: mutagens,
    soulStars: soulStars,
    soulBorrowed: borrowed
  };
}

window.ZYEngine = { compute: compute };
