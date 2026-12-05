// EP03 第3期《谁在看？》— style C. Shot list: episodes/EP03_谁在看/SHOTLIST.md
// All shot times are anchored to subtitle lines (at("…")), so re-timing the voiceover only needs align_subs.py.
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { clamp, easeInOut, easeOut, fade, keyNum, rng } from "../components/anim";
import { COLORS, FONT_SANS, FONT_SERIF, loadFonts } from "../components/theme";
import { Subtitles, Sub } from "../components/Subtitles";
import { LayerTags, Tag } from "../components/LayerTag";
import { Cam, Key, N, paint, solid, Stage, StateDef, useStates } from "./Stage";
import { loadSilhouettes, Mask, sample, sampleImage } from "./sampler";
import { ImageCard } from "./ImageCard";
import { Place, SIL } from "./silhouettes";
import subsJson from "../../../episodes/EP03_谁在看/subtitles.json";

const SUBS = subsJson as Sub[];
const W = 1920, H = 1080, CX = 960, CY = 540;
export const EP03_DURATION = 345.0;

/** start (or end) time of the subtitle line beginning with `prefix` */
const at = (prefix: string, end = false) => {
  const s = SUBS.find((x) => x.text.startsWith(prefix));
  if (!s) throw new Error(`EP03: no subtitle starting with ${prefix}`);
  return end ? s.end : s.start;
};

// ───────── key times ─────────
const T = {
  game0: at("准备好") + 1.35, game1: at("好，停") - 0.15,
  ask: at("刚才，有一个红色的圆"), gor: at("1999 年"), gorIn: at("中间，一个穿大猩猩"), beat: at("还捶了捶胸口"), half: at("大约一半"),
  eye: at("光，明明进了"), who: at("那么，到底是谁在看"), title: at("那么，到底是谁在看") + 2.4, phys: at("先用物理学"),
  red: at("那个红色的圆，在物理学里"), nm: at("只是一束波长"), noRed: at("它本身并没有"), pulse: at("光打到眼底"), same: at("而“红”的脉冲"),
  line: at("区别主要在走哪条线"), chain: at("整条链条"), noRed2: at("可哪一环上"), world: at("那是谁，把这串脉冲"),
  screen: at("很多人心里有这样"), desc: at("差不多四百年前"), pineal: at("一个叫松果体"), regress: at("可这个小人"), regEnd: at("何况，神经科学家"),
  split: at("大脑看东西"), lm: at("1983 年"), lmHurt: at("她大脑里管"), pour: at("麻烦出在倒咖啡"), freeze: at("而是一根冻住"), full: at("再一眨眼"),
  dept: at("原来，“流动”"), many: at("没有总屏幕"), whereMe: at("那，“我”在哪儿"),
  sutra: at("佛经里记着"), king: at("国王问那先"), cart: at("那先反问"), wheel: at("轮子是车吗"), axle: at("车轴是车吗"), box: at("车厢是车吗"),
  none: at("都不是"), noCart: at("可零件全拆开"), name: at("那先说"), wuwo: at("佛家管这叫"), hume: at("一千八百多年后"), humeW: at("撞见的总是"),
  brainNo: at("今天的脑科学"), roads: at("而是三条不同的路"), auto: at("可问题来了"),
  bs: at("有个病例"), corridor: at("研究人员在走廊里"), walk: at("他坚持说"), around: at("然后，他绕开了"), bsName: at("这叫“盲视”"),
  hard: at("1995 年"), machine: at("一台机器完全可以"), whyFeel: at("我们为什么会有感受"),
  zz: at("这道难题，庄子"), hao: at("他和惠子"), happy: at("庄子说"), notFish: at("惠子说"), key: at("惠子问到了要害"), outside: at("仪器都站在外面"),
  so: at("所以，谁在看"), buddhist: at("佛家会说"), neuro: at("很多神经科学家"), other: at("也有哲学家认为"), noAns: at("科学，现在还给不出"),
  wang: at("五百年前，王阳明"), wangSay: at("王阳明说"), bloom: at("你来看它，它的颜色"), phys2: at("物理学会说"),
  back: at("回到开头那个红色的圆"), silent: at("可对你来说"), where: at("那时候的“你”"), dunno: at("不知道"), explore: at("所以，继续探索"),
  queue: at("我们感受到的一切"), next: at("下一期"),
};

loadFonts(SUBS.map((s) => s.text).join("") + "第3期谁在看？天元纪元·示意原实验SimonsChabris1999约一半的人没看见电磁波波长约650纳米没有红眼睛视网膜电脉冲大脑红蓝光笛卡尔论人1664松果体颜色形状运动V4MTL.M.倒咖啡冰柱那先比丘经弥兰陀王问那先轮子车轴车厢车？无我休谟冷热明暗爱恨我？佛家脑科学同一个路口盲视他看到的一片空白难题查尔默斯简单问题感受濠梁之辩庄子秋水子非鱼安知鱼之乐心跳脑电快乐根境识和合看大脑活动没弄懂的传习录你未看此花时此花与汝心同归于寂你来看此花时则此花颜色一时明白起来陈淳花卉1540下一期时间为什么只能向前公有领域大都会艺术博物馆华祖立八大山人鱼石图1699Allan Ramsay1766HerbertErwinCCBY-SA3.0陈淳");

// ───────── cards: original images (MATERIALS.md). Missing files fall back to particle states. ─────────
type Card = { id: string; src: string; cx: number; cy: number; w: number; aspect: number; develop: number; out: number; credit: string; fallback?: string; gray?: { at: number; dur?: number }; push?: { zoom: number; fx?: number; fy?: number } };
const CARDS: Card[] = [
  { id: "desc", src: "descartes_pineal.gif", cx: CX, cy: 520, w: 470, aspect: 609 / 493, develop: T.desc + 0.3, out: T.regress - 0.2, credit: "笛卡尔《论人》插图（1664）· 公有领域", fallback: "brain" },
  { id: "tux", src: "tuxen_coffee.jpg", cx: CX, cy: 520, w: 520, aspect: 8766 / 7088, develop: T.lm + 0.2, out: T.pour, credit: "示意：L. 图克森《倒早晨的咖啡》· 公有领域" },
  { id: "mil", src: "milinda_nagasena.jpg", cx: CX, cy: 530, w: 900, aspect: 1353 / 1827, develop: T.sutra + 0.2, out: T.cart - 0.1, credit: "弥兰陀王问那先 · H. van Ruith 绘 · 公有领域" },
  { id: "hume", src: "hume_ramsay.jpg", cx: 620, cy: 540, w: 480, aspect: 4001 / 3365, develop: T.hume + 0.3, out: T.brainNo - 0.1, credit: "休谟 · Allan Ramsay 绘（1766）· 公有领域" },
  { id: "chal", src: "chalmers_2011.jpg", cx: 600, cy: 540, w: 440, aspect: 1872 / 1459, develop: T.hard + 0.1, out: T.whyFeel - 0.1, credit: "大卫·查尔默斯 · HerbertErwin · CC BY-SA 3.0" },
  { id: "zz", src: "zhuangzi_huazuli.jpg", cx: CX, cy: 540, w: 440, aspect: 1200 / 834, develop: T.zz + 0.1, out: T.hao, credit: "庄子像 · 华祖立（1326）· 公有领域" },
  { id: "fish", src: "badashanren_fish.jpg", cx: 1180, cy: 540, w: 400, aspect: 2400 / 1406, develop: T.hao + 0.3, out: T.so - 0.1, credit: "八大山人《鱼石图》（1699）· 大都会艺术博物馆 · 公有领域", push: { zoom: 2.4, fx: 0.46, fy: 0.75 } },
  { id: "wang", src: "wang_yangming.jpg", cx: CX, cy: 540, w: 460, aspect: 836 / 698, develop: T.wang + 0.2, out: T.wangSay - 0.1, credit: "王阳明像 · 公有领域" },
  { id: "flow", src: "chenchun_flowers.jpg", cx: CX, cy: 530, w: 1200, aspect: 1364 / 2400, develop: T.wangSay + 0.3, out: T.back + 0.6, credit: "陈淳《花卉》（1540）· 大都会艺术博物馆 · 公有领域", gray: { at: T.bloom + 1.2, dur: 2.2 } },
];
const LOADED = new Set<string>();
const has = (id: string) => LOADED.has(id);
const cardSrc = (c: Card) => `EP03_谁在看/assets/${c.src}`;
const cover = (t: number) => Math.max(0, ...CARDS.filter((c) => has(c.id)).map((c) => easeOut(clamp((t - c.develop) / 0.9)) * clamp((c.out - t) / 0.6)));

// ───────── game: dot bounces 15 times between two lines; a red circle drifts through the middle ─────────
const LINE_Y = [330, 750];
const BOUNCES = 15;
const dotAt = (t: number): [number, number] => {
  const per = (T.game1 - T.game0) / (BOUNCES + 0.4);
  const u = clamp((t - T.game0) / per, 0, BOUNCES + 0.4);
  const k = Math.floor(u), f = u - k;
  const y0 = LINE_Y[k % 2], y1 = LINE_Y[(k + 1) % 2];
  const x = CX + Math.sin(u * 1.7) * 380;
  return [x, y0 + (y1 - y0) * f];
};
export const bounceTimes = () => {
  const per = (T.game1 - T.game0) / (BOUNCES + 0.4);
  return Array.from({ length: BOUNCES }, (_, k) => T.game0 + per * (k + 1));
};
const RED = { t0: T.game0 + 3.6, t1: T.game0 + 9.6, x0: 280, x1: 1640, r: 56 };
const redX = (t: number, t0 = RED.t0, t1 = RED.t1) => RED.x0 + (RED.x1 - RED.x0) * clamp((t - t0) / (t1 - t0));

// ───────── places ─────────
const P = {
  eye: { cx: CX, cy: 500, size: 560 },
  eyeL: { cx: 470, cy: 500, size: 380 }, brainR: { cx: 1380, cy: 480, size: 560 },
  brain: { cx: CX, cy: 470, size: 700 },
  cup: { cx: 1010, cy: 640, size: 380 },
  human: { cx: CX, cy: 500, size: 560 },
  wheel: { cx: 860, cy: 600, size: 330 }, axle: { cx: 1000, cy: 610, size: 760 }, carbox: { cx: 900, cy: 470, size: 420 },
  wheelX: { cx: 430, cy: 560, size: 330 }, axleX: { cx: CX, cy: 790, size: 760 }, carboxX: { cx: 1490, cy: 520, size: 420 },
} satisfies Record<string, Place>;
const POT = { x: 1010, y: 300 }; // spout
const CUP_TOP = 640;

// corridor (top view) for blindsight
const OBST = [
  { x: 600, y: 470, w: 120, h: 120, k: "box" }, { x: 840, y: 610, w: 110, h: 110, k: "chair" },
  { x: 1080, y: 455, w: 130, h: 120, k: "box" }, { x: 1320, y: 600, w: 110, h: 110, k: "chair" },
];
const WALK: [number, number][] = [[300, 560], [520, 640], [660, 650], [780, 520], [900, 500], [1020, 640], [1150, 650], [1270, 520], [1400, 500], [1520, 560], [1680, 560]];
const walkAt = (u: number): [number, number] => {
  const s = clamp(u) * (WALK.length - 1), k = Math.min(WALK.length - 2, Math.floor(s)), f = s - k;
  const p0 = WALK[Math.max(0, k - 1)], p1 = WALK[k], p2 = WALK[k + 1], p3 = WALK[Math.min(WALK.length - 1, k + 2)];
  const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
  return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
};
const walkU = (t: number) => easeInOut(clamp((t - T.walk) / (T.bsName - T.walk - 0.2)));

// ───────── camera: mostly still; the homunculus regress is one continuous zoom ─────────
const REG = { x: CX, y: 610, s: 0.07, z1: 1 / (0.07 * 0.07) };
const regP = (t: number) => clamp((t - (T.regress + 0.3)) / (T.regEnd - T.regress - 0.3));
const camAt = (t: number): Cam => {
  const p = regP(t);
  const c = { x: CX + Math.sin(t * 0.05) * 14, y: CY + Math.cos(t * 0.04) * 8 }; // gentle drift
  if (p > 0 && p < 1 && t < T.regEnd) {
    // zoom about the fixed point of the nesting map; at z = 1/s² the view is identical to z = 1, so the cut back is invisible
    const fx = REG.x, fy = REG.y - 8 / (1 - REG.s), z = Math.exp(Math.log(REG.z1) * easeInOut(p));
    return { x: fx + (c.x - fx) / z, y: fy + (c.y - fy) / z, z };
  }
  return { ...c, z: 1 };
};
const camTf = (c: Cam) => `translate(${W / 2},${H / 2}) scale(${c.z}) translate(${-c.x},${-c.y})`;

// ───────── particle keys ─────────
const KEYS: Key[] = [
  [0, "dust"], [T.game0 - 0.6, "dim"], [T.gor - 0.4, "dim"], [T.gor + 1.0, "players"], [T.eye - 0.3, "players"], [T.eye + 0.9, "eye"],
  [T.who + 0.6, "eye"], [T.who + 2.0, "point"], [T.phys + 0.5, "point"], [T.red + 0.2, "wave"], [T.noRed, "wave"], [T.noRed + 0.9, "waveW"],
  [T.pulse - 0.2, "waveW"], [T.pulse + 1.0, "chain"], [T.screen - 0.4, "chain"], [T.screen + 0.6, "brain"],
  [T.desc - 0.2, "brain"], [T.desc + 0.3, "img:desc"], [T.regress - 0.3, "img:desc"], [T.regress + 0.3, "brain"],
  [T.regEnd, "brain"], [T.split - 0.4, "brain"], [T.split + 0.6, "regions"],
  [T.lm - 0.2, "regions"], [T.lm + 0.2, "img:tux"], [T.pour - 0.4, "img:tux"], [T.pour + 0.6, "coffee"], [T.freeze, "coffee"], [T.freeze + 0.15, "coffeeIce"],
  [T.full - 0.05, "coffeeIce"], [T.full + 0.05, "coffeeFull"], [T.dept - 0.3, "coffeeFull"], [T.dept + 0.7, "regions"], [T.many + 2.6, "regionsBusy"],
  [T.whereMe, "regionsBusy"], [T.whereMe + 1.2, "dust"],
  [T.sutra - 0.2, "dust"], [T.sutra + 0.2, "img:mil"], [T.cart - 0.4, "img:mil"], [T.cart + 0.8, "cart"],
  [T.wheel, "cart"], [T.wheel + 0.8, "cartW"], [T.axle, "cartW"], [T.axle + 0.8, "cartWA"], [T.box, "cartWA"], [T.box + 0.8, "cartX"],
  [T.name, "cartX"], [T.name + 1.4, "dust"], [T.hume - 0.1, "dust"], [T.hume + 0.3, "img:hume"], [T.brainNo - 0.4, "img:hume"], [T.brainNo + 0.6, "brain"],
  [T.roads - 0.3, "brain"], [T.roads + 0.8, "point"], [T.auto + 0.6, "point"], [T.bs, "dust"],
  [T.corridor - 0.6, "dust"], [T.corridor + 0.6, "corridor"], [T.bsName + 1.0, "corridor"], [T.hard - 0.4, "dust"],
  [T.hard - 0.1, "dust"], [T.hard + 0.1, "img:chal"], [T.whyFeel - 0.4, "img:chal"], [T.whyFeel + 0.5, "humanGlow"],
  [T.zz - 0.3, "humanGlow"], [T.zz + 0.1, "img:zz"], [T.hao - 0.3, "img:zz"], [T.hao + 0.3, "img:fish"], [T.so - 0.4, "img:fish"], [T.so + 0.6, "human"], [T.buddhist - 0.2, "human"], [T.buddhist + 0.8, "dim"],
  [T.wang - 0.3, "dim"], [T.wang + 0.2, "img:wang"], [T.wangSay - 0.3, "img:wang"], [T.wangSay + 0.3, "img:flow"],
  [T.back + 0.2, "img:flow"], [T.back + 1.6, "dim"], [T.queue - 0.2, "dim"], [T.queue + 1.4, "arrow"], [T.next + 1.0, "arrow"], [T.next + 3.0, "dust"],
];
const GAIN: [number, number][] = [[0, 0.6], [T.game0 - 0.6, 0.6], [T.game0, 0.35], [T.game1, 0.35], [T.gor - 0.3, 1], [T.regress + 0.4, 1], [T.regress + 1.4, 0],
  [T.regEnd - 0.2, 0], [T.regEnd + 0.6, 1], [T.back + 1.2, 1], [T.back + 2, 0.4], [T.queue, 0.4], [T.queue + 1, 1], [EP03_DURATION - 1.2, 1], [EP03_DURATION, 0]];

// ───────── particle states ─────────
const g = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
/** combine several samples: particle i goes to part k when (i % 100) falls in that part's share band */
const parts = (list: [Float32Array, number][]) => {
  const out = new Float32Array(N * 2), bands: number[] = [];
  let acc = 0; for (const [, s] of list) { acc += s; bands.push(acc); }
  const which = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const q = (i % 100) / 100; let k = bands.findIndex((b) => q < b); if (k < 0) k = list.length - 1;
    which[i] = k; out[i * 2] = list[k][0][i * 2]; out[i * 2 + 1] = list[k][0][i * 2 + 1];
  }
  return { pos: out, which };
};

const buildStates = async (): Promise<Record<string, StateDef>> => {
  const m = (await loadSilhouettes()) as Record<string, Mask>;
  const S: Record<string, StateDef> = {};
  const r = rng(11);
  const pt = (x: number, y: number, spread = 5) => Float32Array.from({ length: N * 2 }, (_, k) => (k % 2 ? y : x) + (r() - 0.5) * spread);
  const dust = Float32Array.from({ length: N * 2 }, (_, k) => (k % 2 ? r() * H : r() * W));
  S.dust = { pos: dust, col: solid([0.75, 0.8, 1]), bright: new Float32Array(N).fill(0.14) };
  S.dim = { pos: dust, col: solid([0.75, 0.8, 1]), bright: new Float32Array(N).fill(0.06) };
  S.point = { pos: pt(CX, 720), col: solid([1, 0.92, 0.78]), bright: new Float32Array(N).fill(0.3) };

  // ball game: 6 players + a gorilla walking in, beating its chest, walking out
  const hum = Array.from({ length: 6 }, (_, k) => sample(m.human, N, { cx: CX + (k - 2.5) * 210, cy: 600, size: 300 }, 20 + k, 0.5));
  const gor = sample(m.gorilla, N, { cx: 0, cy: 590, size: 340 }, 30, 0.5);
  const grp = Uint8Array.from({ length: N }, (_, i) => i % 7);
  const gx = (t: number) => keyNum(t, [[T.gorIn - 0.2, 2200], [T.beat - 0.2, CX], [T.half + 0.4, CX], [T.eye + 0.6, -300]]);
  S.players = {
    pos: (t, out) => {
      const X = gx(t), beat = t > T.beat && t < T.half ? Math.abs(Math.sin((t - T.beat) * 9)) * 10 : 0;
      for (let i = 0; i < N; i++) {
        const k = grp[i];
        if (k === 6) { out[i * 2] = gor[i * 2] + X; out[i * 2 + 1] = gor[i * 2 + 1] - beat; }
        else { const sway = Math.sin(t * 0.9 + k * 1.7) * 36; out[i * 2] = hum[k][i * 2] + sway; out[i * 2 + 1] = hum[k][i * 2 + 1]; }
      }
    },
    col: paint((i) => (i % 7 === 6 ? [0.75, 0.55, 0.4] : i % 7 < 3 ? [0.95, 0.95, 0.95] : [0.45, 0.5, 0.62])),
  };
  S.eye = { pos: sample(m.eyeSide, N, P.eye, 2), col: solid([0.85, 0.9, 1.0], [1, 0.82, 0.55], 0.15) };

  // light as a wave (positions follow a travelling sine)
  const wu = Float32Array.from({ length: N }, () => r()), wj = Float32Array.from({ length: N }, () => g(r));
  const wave = (t: number, out: Float32Array) => {
    for (let i = 0; i < N; i++) {
      const x = 260 + wu[i] * 1400;
      out[i * 2] = x; out[i * 2 + 1] = 500 + Math.sin((x - t * 240) / 70) * 90 + wj[i] * 5;
    }
  };
  S.wave = { pos: wave, col: solid([1, 0.22, 0.2], [1, 0.5, 0.4], 0.2), bright: new Float32Array(N).fill(1.2) };
  S.waveW = { pos: wave, col: solid([0.85, 0.85, 0.88]), bright: new Float32Array(N).fill(0.8) };
  S.chain = { pos: parts([[sample(m.eyeSide, N, P.eyeL, 3), 0.4], [sample(m.brain, N, P.brainR, 4), 0.6]]).pos, col: paint((i) => (i % 100 < 40 ? [0.85, 0.9, 1.0] : [1, 0.72, 0.6])) };

  const br = sample(m.brain, N, P.brain, 5);
  S.brain = { pos: br, col: solid([1, 0.72, 0.6], [1, 0.9, 0.7], 0.2) };
  // functional regions: colour (lower back) / shape (lower middle) / motion (a small patch) — schematic only
  const region = (i: number) => {
    const x = (br[i * 2] - P.brain.cx) / P.brain.size, y = (br[i * 2 + 1] - P.brain.cy) / P.brain.size;
    if (Math.hypot(x - 0.22, y + 0.02) < 0.07) return 3; // motion (MT)
    if (x > 0.2 && y > 0.02) return 1; // colour
    if (x > -0.15 && x <= 0.2 && y > 0.05) return 2; // shape
    return 0;
  };
  const reg = Uint8Array.from({ length: N }, (_, i) => region(i));
  const RC: [number, number, number][] = [[0.55, 0.5, 0.48], [0.35, 0.85, 1], [0.75, 0.55, 1], [1, 0.82, 0.3]];
  S.regions = { pos: br, col: paint((i) => RC[reg[i]]), bright: Float32Array.from({ length: N }, (_, i) => (reg[i] ? 1.5 : 0.5)) };
  const cellOf = Uint16Array.from({ length: N }, (_, i) => Math.floor((br[i * 2] - 600) / 70) * 13 + Math.floor((br[i * 2 + 1] - 120) / 70));
  S.regionsBusy = {
    pos: br,
    col: paint((i) => (reg[i] ? RC[reg[i]] : [1, 0.75, 0.6])),
    bright: (t, out) => { for (let i = 0; i < N; i++) { const c = cellOf[i]; out[i] = 0.45 + 1.4 * Math.max(0, Math.sin(t * (2 + (c % 5) * 0.7) + c * 1.3)) ** 6; } },
  };

  // coffee: cup + a stream from the spout; frozen version; full cup + spill
  const cup = sample(m.cup, N, P.cup, 6);
  const su = Float32Array.from({ length: N }, () => r());
  const isStream = (i: number) => i % 100 < 30;
  const stream = (tt: number, out: Float32Array) => {
    for (let i = 0; i < N; i++) {
      if (!isStream(i)) { out[i * 2] = cup[i * 2]; out[i * 2 + 1] = cup[i * 2 + 1]; continue; }
      const u = (su[i] + tt * 1.6) % 1;
      const y = POT.y + u * (CUP_TOP - POT.y);
      out[i * 2] = POT.x + wj[i] * (4 + 4 * u) + Math.sin(y / 18 + tt * 9) * 2; out[i * 2 + 1] = y;
    }
  };
  const coffeeCol = paint((i) => (isStream(i) ? [0.75, 0.45, 0.25] : [0.92, 0.9, 0.86]));
  S.coffee = { pos: (t, out) => stream(t, out), col: coffeeCol, bright: Float32Array.from({ length: N }, (_, i) => (isStream(i) ? 1.6 : 1)) };
  S.coffeeIce = { pos: (_t, out) => stream(T.freeze + 0.15, out), col: paint((i) => (isStream(i) ? [0.7, 0.9, 1] : [0.92, 0.9, 0.86])), bright: Float32Array.from({ length: N }, (_, i) => (isStream(i) ? 2.2 : 1)) };
  const spill = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    if (!isStream(i)) { spill[i * 2] = cup[i * 2]; spill[i * 2 + 1] = cup[i * 2 + 1]; continue; }
    if (su[i] < 0.45) { spill[i * 2] = P.cup.cx - 20 + (r() - 0.5) * 230; spill[i * 2 + 1] = CUP_TOP + 6 + r() * 30; } // brim
    else { const a = r() * Math.PI * 2, d = Math.sqrt(r()); spill[i * 2] = P.cup.cx - 20 + Math.cos(a) * d * 420; spill[i * 2 + 1] = 838 + Math.sin(a) * d * 40; }
  }
  S.coffeeFull = { pos: spill, col: coffeeCol, bright: Float32Array.from({ length: N }, (_, i) => (isStream(i) ? 1.4 : 1)) };

  // the cart and its parts
  const cw = sample(m.wheel, N, P.wheel, 7, 0.6), ca = sample(m.axle, N, P.axle, 8, 0.6), cb = sample(m.carbox, N, P.carbox, 9, 0.6);
  const cwX = sample(m.wheel, N, P.wheelX, 7, 0.6), caX = sample(m.axle, N, P.axleX, 8, 0.6), cbX = sample(m.carbox, N, P.carboxX, 9, 0.6);
  const cartCol = paint((i) => (i % 100 < 40 ? [1, 0.85, 0.55] : i % 100 < 60 ? [0.95, 0.75, 0.45] : [0.9, 0.82, 0.7]));
  S.cart = { pos: parts([[cw, 0.4], [ca, 0.2], [cb, 0.4]]).pos, col: cartCol };
  S.cartW = { pos: parts([[cwX, 0.4], [ca, 0.2], [cb, 0.4]]).pos, col: cartCol };
  S.cartWA = { pos: parts([[cwX, 0.4], [caX, 0.2], [cb, 0.4]]).pos, col: cartCol };
  S.cartX = { pos: parts([[cwX, 0.4], [caX, 0.2], [cbX, 0.4]]).pos, col: cartCol };

  // corridor outline (top view): walls + obstacle outlines
  const cor = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const q = r();
    if (q < 0.35) { cor[i * 2] = 260 + r() * 1440; cor[i * 2 + 1] = (r() < 0.5 ? 380 : 740) + g(r) * 2; }
    else {
      const o = OBST[Math.floor(r() * OBST.length)], s = r() * 4, e = r();
      const side = Math.floor(s);
      cor[i * 2] = o.x + (side === 0 ? e * o.w : side === 1 ? o.w : side === 2 ? (1 - e) * o.w : 0) + g(r) * 1.5;
      cor[i * 2 + 1] = o.y + (side === 0 ? 0 : side === 1 ? e * o.h : side === 2 ? o.h : (1 - e) * o.h) + g(r) * 1.5;
    }
  }
  S.corridor = { pos: cor, col: solid([0.8, 0.85, 0.95]), bright: new Float32Array(N).fill(0.7) };

  const hm = sample(m.human, N, P.human, 12);
  S.human = { pos: hm, col: solid([1, 0.85, 0.58]), bright: new Float32Array(N).fill(0.6) };
  S.humanGlow = { pos: hm, col: solid([1, 0.8, 0.5], [1, 0.95, 0.8], 0.3), bright: (t, out) => { for (let i = 0; i < N; i++) out[i] = 1 + 0.35 * Math.sin(t * 2.2 + (i % 50) * 0.3); } };

  // queue → arrow of time
  const au = Float32Array.from({ length: N }, () => r());
  S.arrow = {
    pos: (t, out) => {
      for (let i = 0; i < N; i++) {
        if (i % 100 < 8) { const s = au[i], side = i % 2 ? 1 : -1; out[i * 2] = 1640 - s * 70; out[i * 2 + 1] = 470 + side * s * 46; continue; }
        const u = (au[i] + t * 0.05) % 1; out[i * 2] = 280 + u * 1360; out[i * 2 + 1] = 470 + wj[i] * 4 * (1 - u * 0.6);
      }
    },
    col: paint((i) => { const u = au[i]; return [0.55 + 0.45 * u, 0.6 + 0.3 * u, 1 - 0.5 * u]; }),
    bright: Float32Array.from({ length: N }, (_, i) => 0.5 + au[i]),
  };

  for (const c of CARDS) {
    try {
      const im = await sampleImage(staticFile(cardSrc(c)), N, { cx: c.cx, cy: c.cy, size: c.w }, 60 + c.id.length);
      S[`img:${c.id}`] = { pos: im.pos, col: im.col };
      LOADED.add(c.id);
    } catch {
      S[`img:${c.id}`] = S[c.fallback ?? "dust"];
    }
  }
  return S;
};

// ───────── overlays (world space) ─────────
const OutlineDefs = () => (
  <defs>
    <filter id="ol3" x="-20%" y="-20%" width="140%" height="140%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="d" />
      <feComposite in="d" in2="SourceAlpha" operator="out" result="o" />
      <feFlood floodColor="#f2c94c" />
      <feComposite in2="o" operator="in" result="line" />
      <feGaussianBlur in="line" stdDeviation="5" result="glow" />
      <feMerge><feMergeNode in="glow" /><feMergeNode in="line" /></feMerge>
    </filter>
    <filter id="glow3"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
  </defs>
);
const Outline: React.FC<{ id: string; k: string; p: Place; t: number; a: number; b: number; s?: number }> = ({ id, k, p, t, a, b, s = 0.8 }) => {
  const o = fade(t, a, b, 0.35, 0.35);
  if (o <= 0) return null;
  const rev = easeOut(clamp((t - a) / 0.8));
  return (
    <g opacity={o * s}>
      <clipPath id={`e3-${id}`}><rect x={p.cx - p.size / 2 - 20} y={p.cy + p.size / 2 + 20 - (p.size + 40) * rev} width={p.size + 40} height={(p.size + 40) * rev} /></clipPath>
      <g clipPath={`url(#e3-${id})`}><g filter="url(#ol3)" transform={`translate(${p.cx - p.size / 2},${p.cy - p.size / 2}) scale(${p.size / 600})`} dangerouslySetInnerHTML={{ __html: SIL[k] }} /></g>
    </g>
  );
};
const Label: React.FC<{ x: number; y: number; o: number; text: string; size?: number; color?: string; anchor?: "start" | "middle" | "end"; serif?: boolean }> = ({ x, y, o, text, size = 30, color = "rgba(244,241,234,0.85)", anchor = "middle", serif }) =>
  o > 0 ? <text x={x} y={y} textAnchor={anchor} fontFamily={serif ? FONT_SERIF : FONT_SANS} fontWeight={serif ? 700 : 400} fontSize={size} fill={color} opacity={o} style={{ paintOrder: "stroke", stroke: "rgba(5,6,10,0.7)", strokeWidth: 6 }}>{text}</text> : null;

/** the game board: two gold lines, bouncing dot, the red circle */
const Game: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(fade(t, 1.0, T.ask + 6.5, 0.8, 0.8), fade(t, T.back - 0.2, T.where + 1.5, 1.0, 1.2));
  if (o <= 0) return null;
  const [dx, dy] = t < T.game0 ? [CX, LINE_Y[0]] : dotAt(Math.min(t, T.game1));
  const firstRed = t > RED.t0 && t < RED.t1 + 0.5;
  const replay = t > T.ask && t < T.ask + 6.3;
  const rx = replay ? keyNum(t, [[T.ask + 0.3, RED.x0], [T.ask + 3.6, CX]]) : redX(t);
  const ending = t > T.back - 0.2;
  const endX = keyNum(t, [[T.back, RED.x0], [T.back + 4.5, CX], [T.silent, CX]]);
  const endO = ending ? fade(t, T.back + 0.2, T.where + 1.5, 0.8, 1.2) * (1 - 0.85 * clamp((t - T.silent - 0.6) / 2.2)) : 0;
  return (
    <g opacity={o}>
      {LINE_Y.map((y) => <line key={y} x1={360} y1={y} x2={1560} y2={y} stroke="#f2c94c" strokeWidth={3} strokeOpacity={0.8} />)}
      {firstRed && <circle cx={rx} cy={CY} r={RED.r} fill="#e23b3b" opacity={0.85 * fade(t, RED.t0, RED.t1 + 0.5, 0.5, 0.5)} />}
      {replay && (
        <g opacity={fade(t, T.ask, T.ask + 6.3, 0.4, 0.6)}>
          <line x1={RED.x0} y1={CY} x2={RED.x1} y2={CY} stroke="#e23b3b" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="8 10" />
          <circle cx={rx} cy={CY} r={RED.r} fill="#e23b3b" opacity={0.9} />
          {t > T.ask + 3.8 && <circle cx={rx} cy={CY} r={RED.r + 22} fill="none" stroke="#f2c94c" strokeWidth={4} pathLength={1} strokeDasharray={`${easeOut(clamp((t - T.ask - 3.8) / 0.8))} 1`} filter="url(#glow3)" />}
        </g>
      )}
      {ending && endO > 0 && <circle cx={endX} cy={CY} r={RED.r} fill="#e23b3b" opacity={endO} />}
      {(!ending || t < T.back + 0.3) && <circle cx={dx} cy={dy} r={16} fill="#f2c94c" filter="url(#glow3)" opacity={t < T.ask ? 1 : 1 - clamp((t - T.ask) / 0.5)} />}
      {ending && <circle cx={CX} cy={LINE_Y[0]} r={16} fill="#f2c94c" filter="url(#glow3)" opacity={fade(t, T.back + 0.6, T.where + 1.5, 0.8, 1.2)} />}
    </g>
  );
};

/** ball passes between players during the gorilla re-enactment */
const Passes: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, T.gor + 0.8, T.eye + 0.2, 0.5, 0.5);
  if (o <= 0) return null;
  const per = 0.9, k = Math.floor((t - T.gor) / per), f = ((t - T.gor) / per) % 1;
  const ra = rng(300 + k), rb = rng(400 + k);
  const a = Math.floor(ra() * 6), b = (a + 1 + Math.floor(rb() * 5)) % 6;
  const xa = CX + (a - 2.5) * 210, xb = CX + (b - 2.5) * 210;
  const x = xa + (xb - xa) * f, y = 470 - Math.sin(f * Math.PI) * 120;
  return <circle cx={x} cy={y} r={11} fill="#f2c94c" opacity={o} filter="url(#glow3)" />;
};

/** one level of the homunculus: a screen and a little viewer in front of it (local coords) */
const Homunculus: React.FC<{ depth: number }> = ({ depth }) => (
  <g>
    <rect x={-130} y={-190} width={260} height={150} rx={6} fill="rgba(159,196,255,0.10)" stroke="#9fc4ff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    <circle cx={0} cy={-115} r={22} fill="#e23b3b" opacity={0.85} />
    <path d="M -34 46 Q -36 10 0 8 Q 36 10 34 46 Z" fill="#0b0e18" stroke="#f2c94c" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
    <circle cx={0} cy={-8} r={14} fill="#0b0e18" stroke="#f2c94c" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
    {depth > 0 && <g transform={`translate(0,-8) scale(${REG.s})`}><Homunculus depth={depth - 1} /></g>}
  </g>
);

const Gear: React.FC<{ x: number; y: number; r: number; teeth: number; a: number }> = ({ x, y, r, teeth, a }) => (
  <g transform={`translate(${x},${y}) rotate(${a})`} fill="none" stroke="#9fc4ff" strokeWidth={3}>
    <circle r={r} /><circle r={r * 0.28} />
    {Array.from({ length: teeth }, (_, i) => <rect key={i} x={-7} y={-r - 16} width={14} height={18} transform={`rotate(${(i / teeth) * 360})`} />)}
  </g>
);

const trace = (x0: number, x1: number, y: number, f: (u: number) => number) =>
  Array.from({ length: 160 }, (_, i) => { const u = i / 159; return `${i ? "L" : "M"} ${x0 + (x1 - x0) * u} ${y - f(u)}`; }).join(" ");

const World: React.FC<{ t: number }> = ({ t }) => {
  // light rays into the eye
  const rays = fade(t, T.eye + 0.3, T.who + 1.6, 0.5, 0.6);
  // physics chain
  const nm = fade(t, T.nm, T.pulse, 0.4, 0.4), noRed = fade(t, T.noRed + 0.4, T.pulse, 0.4, 0.4);
  const spikes = fade(t, T.pulse + 0.8, T.screen - 0.2, 0.5, 0.5);
  const same = fade(t, T.same, T.screen - 0.2, 0.4, 0.4);
  const chainO = fade(t, T.chain, T.screen - 0.2, 0.4, 0.4);
  const xs = fade(t, T.noRed2 + 0.4, T.screen - 0.2, 0.3, 0.4);
  const q = fade(t, T.world + 0.6, T.screen + 0.2, 0.4, 0.4);
  // homunculus
  const homO = fade(t, T.screen + 0.6, T.regEnd + 1.6, 0.6, 0.8) * (1 - fade(t, T.desc, T.regress + 0.2, 0.4, 0.4));
  const homCross = fade(t, T.regEnd + 0.4, T.regEnd + 1.8, 0.3, 0.4);
  // regions
  const regO = fade(t, T.split + 0.8, T.lm, 0.4, 0.4);
  // coffee
  const potO = fade(t, T.pour + 0.4, T.dept - 0.2, 0.5, 0.5);
  const inset = fade(t, T.lmHurt, T.dept - 0.2, 0.5, 0.5);
  const hurt = clamp((t - T.lmHurt - 0.8) / 0.8);
  // cart labels
  const lab = (a: number) => fade(t, a + 0.2, T.name + 0.8, 0.3, 0.4);
  const no = fade(t, T.none, T.name + 0.8, 0.2, 0.4);
  const empty = fade(t, T.noCart + 0.5, T.name + 1.2, 0.5, 0.5);
  const nameO = fade(t, T.name + 1.6, T.wuwo + 0.3, 0.5, 0.4);
  // hume words
  const words = ["冷", "热", "明", "暗", "爱", "恨"];
  const meRing = fade(t, T.humeW + 2.6, T.brainNo - 0.2, 0.4, 0.4);
  const centreEmpty = fade(t, T.brainNo + 0.8, T.roads - 0.1, 0.4, 0.4);
  // three roads
  const roads = fade(t, T.roads + 0.2, T.bs - 0.1, 0.4, 0.6), roadP = easeOut(clamp((t - T.roads - 0.2) / 2.4));
  const autoQ = fade(t, T.auto + 0.6, T.bs - 0.1, 0.4, 0.4);
  // blindsight
  const cor = fade(t, T.corridor + 0.3, T.hard - 0.3, 0.5, 0.5);
  const [wx, wy] = walkAt(walkU(t));
  const view = fade(t, T.walk, T.hard - 0.3, 0.4, 0.5);
  // hard problem
  const gears = fade(t, T.machine, T.whyFeel + 0.2, 0.5, 0.5);
  const qFeel = fade(t, T.whyFeel + 0.6, T.zz, 0.5, 0.4);
  // fish instruments
  const inst = fade(t, T.key + 1.4, T.so - 0.2, 0.5, 0.5), instP = clamp((t - T.key - 1.4) / 1.6);
  const happy = fade(t, T.happy + 0.6, T.so - 0.2, 0.5, 0.5);
  const wall = fade(t, T.outside, T.so - 0.2, 0.4, 0.4);
  // three views
  const v1 = fade(t, T.buddhist, T.wang - 0.2, 0.5, 0.5), v2 = fade(t, T.neuro, T.wang - 0.2, 0.5, 0.5), v3 = fade(t, T.other, T.wang - 0.2, 0.5, 0.5);
  const fishCard = CARDS.find((c) => c.id === "fish")!;
  const fx0 = fishCard.cx - fishCard.w / 2;
  return (
    <g>
      <Game t={t} />
      <Passes t={t} />
      {rays > 0 && (
        <g opacity={rays} stroke="#f2c94c" strokeWidth={2} strokeDasharray="10 12" strokeDashoffset={-t * 60}>
          {[-60, 0, 60].map((d) => <line key={d} x1={1880} y1={500 + d * 3} x2={P.eye.cx + 150} y2={500 + d * 0.5} />)}
        </g>
      )}

      {/* physics: wave → pulses */}
      <Label x={CX} y={300} o={nm} text="电磁波 · 波长约 650 纳米" size={34} color="#ff8a80" />
      <Label x={CX} y={720} o={noRed} text="光本身，没有“红”" size={34} />
      {spikes > 0 && (
        <g opacity={spikes}>
          {[0, 1, 2].map((k) => {
            const y0 = 470 + (k - 1) * 70, x0 = 780, x1 = 1130;
            const hot = same > 0 && k !== 1;
            return (
              <g key={k}>
                <line x1={x0} y1={y0} x2={x1} y2={y0} stroke={hot ? "#f4f1ea" : "rgba(244,241,234,0.35)"} strokeWidth={hot ? 2.5 : 1.5} />
                {Array.from({ length: 6 }, (_, j) => {
                  const u = ((t * 0.55 + j / 6 + k * 0.13) % 1);
                  const x = x0 + (x1 - x0) * u;
                  return <path key={j} d={`M ${x - 10} ${y0} L ${x - 4} ${y0} L ${x} ${y0 - 34} L ${x + 4} ${y0 + 10} L ${x + 9} ${y0}`} fill="none" stroke="#f4f1ea" strokeWidth={2.5} />;
                })}
              </g>
            );
          })}
          <Label x={766} y={400 + 10} o={same} text="“红”" size={28} color="#ff8a80" anchor="end" />
          <Label x={766} y={540 + 10} o={same} text="“蓝”" size={28} color="#8ab4ff" anchor="end" />
          <Label x={955} y={350} o={fade(t, T.line, T.screen - 0.2, 0.4, 0.4)} text="一样的脉冲 · 不同的线" size={30} />
        </g>
      )}
      {chainO > 0 && (
        <g opacity={chainO}>
          {[["光", 260], ["眼睛", 470], ["电脉冲", 890], ["大脑", 1380]].map(([s, x]) => (
            <g key={s as string}>
              <Label x={x as number} y={800} o={1} text={s as string} size={32} />
              <g opacity={xs} stroke="#ef6f5e" strokeWidth={4}><line x1={(x as number) - 20} y1={826} x2={(x as number) + 20} y2={846} /><line x1={(x as number) + 20} y1={826} x2={(x as number) - 20} y2={846} /></g>
            </g>
          ))}
          <Label x={CX} y={890} o={xs} text="哪一环都没有“红色”" size={26} color="#ff8a80" />
        </g>
      )}
      {q > 0 && <text x={P.brainR.cx} y={500} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={700} fontSize={150} fill="#f2c94c" opacity={q * 0.85} filter="url(#glow3)">?</text>}

      {/* homunculus + regress (continuous zoom into its head) */}
      {homO > 0 && (
        <g opacity={homO} transform={`translate(${REG.x},${REG.y})`}>
          <Homunculus depth={4} />
        </g>
      )}
      {homCross > 0 && <g opacity={homCross} transform={`translate(${REG.x},${REG.y - 115})`} stroke="#ef6f5e" strokeWidth={8} strokeLinecap="round"><line x1={-150} y1={-90} x2={150} y2={90} /><line x1={150} y1={-90} x2={-150} y2={90} /></g>}
      {has("desc") && (() => {
        const c = CARDS[0], o = fade(t, T.pineal + 0.4, T.regress - 0.2, 0.4, 0.4);
        const x = c.cx - c.w / 2 + 0.155 * c.w, y = c.cy - (c.w * c.aspect) / 2 + 0.195 * c.w * c.aspect;
        return o > 0 ? <g opacity={o}><circle cx={x} cy={y} r={28} fill="none" stroke="#ef6f5e" strokeWidth={4} filter="url(#glow3)" /><line x1={x - 30} y1={y} x2={c.cx - c.w / 2 - 30} y2={y} stroke="#ef6f5e" strokeWidth={2} /><Label x={c.cx - c.w / 2 - 44} y={y + 10} o={1} text="松果体" size={32} color="#ff8a80" anchor="end" /></g> : null;
      })()}

      {/* regions */}
      {regO > 0 && (
        <g opacity={regO}>
          <Label x={1250} y={640} o={1} text="颜色" size={32} color="#7fdcff" />
          <Label x={930} y={700} o={1} text="形状" size={32} color="#c4a8ff" />
          <Label x={1240} y={420} o={1} text="运动" size={32} color="#ffd36a" />
        </g>
      )}
      {/* coffee pot + inset brain with the motion area knocked out */}
      {potO > 0 && (
        <g opacity={potO} fill="none" stroke="#f4f1ea" strokeWidth={3} strokeOpacity={0.8}>
          <g transform={`translate(${POT.x - 150},${POT.y - 90}) rotate(-28)`}>
            <path d="M -70 -110 L 70 -110 L 85 90 Q 0 120 -85 90 Z" />
            <path d="M 70 -60 L 150 -20 L 140 0 L 80 -10" />
            <path d="M -85 -60 C -150 -60 -150 50 -85 50" />
            <line x1={-80} y1={-128} x2={80} y2={-128} />
          </g>
          <Label x={1500} y={300} o={fade(t, T.freeze + 0.3, T.full, 0.2, 0.2)} text="“冰柱”" size={40} color="#a8e4ff" serif />
        </g>
      )}
      {inset > 0 && (
        <g opacity={inset}>
          <Outline id="ib" k="brain" p={{ cx: 300, cy: 300, size: 300 }} t={t} a={T.lmHurt} b={T.dept - 0.2} s={0.7} />
          <circle cx={366} cy={300} r={22} fill={hurt > 0.5 ? "#333" : "#ffd36a"} stroke="#ef6f5e" strokeWidth={hurt > 0.5 ? 3 : 0} opacity={0.95} />
          <Label x={300} y={490} o={1} text={hurt > 0.5 ? "运动区受损（V5/MT）" : "运动区"} size={24} />
        </g>
      )}

      {/* the cart */}
      <Label x={P.wheelX.cx} y={800} o={lab(T.wheel)} text="轮子？" size={36} serif />
      <Label x={P.axleX.cx} y={700} o={lab(T.axle)} text="车轴？" size={36} serif />
      <Label x={P.carboxX.cx} y={780} o={lab(T.box)} text="车厢？" size={36} serif />
      {no > 0 && [[P.wheelX.cx, 800], [P.axleX.cx, 700], [P.carboxX.cx, 780]].map(([x, y], i) => (
        <line key={i} opacity={no} x1={x - 62} y1={y - 12} x2={x - 62 + 124 * easeOut(clamp((t - T.none - i * 0.12) / 0.4))} y2={y - 12} stroke="#ef6f5e" strokeWidth={4} strokeLinecap="round" />
      ))}
      {empty > 0 && <g opacity={empty}><rect x={CX - 170} y={380} width={340} height={260} rx={10} fill="none" stroke="#f2c94c" strokeWidth={3} strokeDasharray="12 12" /><Label x={CX} y={530} o={1} text="车？" size={60} color="#f2c94c" serif /></g>}
      <Label x={CX} y={520} o={nameO} text="“那先”" size={84} color={COLORS.text} serif />
      <Label x={CX} y={610} o={nameO * 0.8} text="只是一个名字" size={32} />

      {/* Hume: perceptions, no self */}
      {t > T.humeW - 0.2 && t < T.brainNo + 0.2 && words.map((w, i) => {
        const o = fade(t, T.humeW + i * 0.42, T.brainNo - 0.1, 0.35, 0.4);
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        return <Label key={w} x={1360 + Math.cos(a) * 200} y={540 + Math.sin(a) * 200 + 14} o={o} text={w} size={50} serif color="rgba(244,241,234,0.9)" />;
      })}
      {meRing > 0 && <g opacity={meRing}><circle cx={1360} cy={540} r={70} fill="none" stroke="#f2c94c" strokeWidth={3} strokeDasharray="8 10" /><Label x={1360} y={556} o={1} text="我？" size={40} color="#f2c94c" serif /></g>}
      {centreEmpty > 0 && <g opacity={centreEmpty}><circle cx={P.brain.cx} cy={P.brain.cy} r={80} fill="none" stroke="#f2c94c" strokeWidth={3} strokeDasharray="8 10" /><Label x={P.brain.cx} y={P.brain.cy + 14} o={1} text="我？" size={40} color="#f2c94c" serif /></g>}

      {/* three roads → one crossing */}
      {roads > 0 && (
        <g opacity={roads}>
          {[["佛家 · 那先", 300], ["哲学 · 休谟", 540], ["脑科学", 780]].map(([s, y]) => (
            <g key={s as string}>
              <path d={`M 360 ${y} C 820 ${y} 1020 540 1250 540`} fill="none" stroke="#f2c94c" strokeWidth={3} pathLength={1} strokeDasharray={`${roadP} 1`} />
              <Label x={340} y={(y as number) + 10} o={1} text={s as string} size={30} anchor="end" />
            </g>
          ))}
          <circle cx={1250} cy={540} r={10} fill="#f2c94c" opacity={clamp((roadP - 0.8) / 0.2)} filter="url(#glow3)" />
          <Label x={1280} y={552} o={clamp((roadP - 0.8) / 0.2)} text="同一个路口" size={36} color="#f2c94c" serif anchor="start" />
          <Label x={1250} y={700} o={autoQ} text="“看见”会自动发生吗？" size={40} serif />
        </g>
      )}

      {/* blindsight corridor */}
      {cor > 0 && (
        <g opacity={cor}>
          {OBST.map((o, i) => <Label key={i} x={o.x + o.w / 2} y={o.y + o.h / 2 + 10} o={0.7} text={o.k === "box" ? "箱子" : "椅子"} size={24} />)}
          {t > T.walk && (
            <g>
              <path d={Array.from({ length: 60 }, (_, i) => { const [x, y] = walkAt((i / 59) * walkU(t)); return `${i ? "L" : "M"} ${x} ${y}`; }).join(" ")} fill="none" stroke="#f2c94c" strokeWidth={3} strokeDasharray="6 8" />
              <circle cx={wx} cy={wy} r={18} fill="#f2c94c" filter="url(#glow3)" />
            </g>
          )}
        </g>
      )}
      {view > 0 && (
        <g opacity={view}>
          <rect x={1440} y={110} width={340} height={200} rx={8} fill="#000" stroke="rgba(244,241,234,0.5)" strokeWidth={2} />
          <Label x={1610} y={96} o={1} text="他自己“看到”的" size={24} />
          <Label x={1610} y={220} o={1} text="（一片空白）" size={26} color="rgba(244,241,234,0.45)" />
        </g>
      )}

      {/* hard problem: a machine that does the work without feeling */}
      {gears > 0 && (
        <g opacity={gears}>
          <Gear x={1290} y={460} r={110} teeth={12} a={t * 40} />
          <Gear x={1475} y={585} r={74} teeth={8} a={-t * 40 * (110 / 74) + 12} />
          <Label x={1370} y={760} o={1} text="把活干完 · 没有感受" size={30} />
        </g>
      )}
      {qFeel > 0 && <Label x={CX + 330} y={360} o={qFeel} text="为什么会有感受？" size={44} serif color="#f2c94c" />}

      {/* Zhuangzi's fish: instruments outside, "joy" inside */}
      {inst > 0 && (
        <g opacity={inst} fill="none" strokeWidth={3}>
          <path d={trace(240, 240 + (fx0 - 300) * instP, 380, (u) => { const ph = (u * 7) % 1; return ph < 0.08 ? Math.sin(ph / 0.08 * Math.PI) * 60 : ph < 0.12 ? -18 : 0; })} stroke="#ef6f5e" />
          <path d={trace(240, 240 + (fx0 - 300) * instP, 560, (u) => Math.sin(u * 60) * 14 + Math.sin(u * 23) * 10)} stroke="#9fc4ff" />
          <Label x={240} y={330} o={1} text="心跳" size={28} anchor="start" />
          <Label x={240} y={510} o={1} text="脑电" size={28} anchor="start" />
        </g>
      )}
      {wall > 0 && <g opacity={wall}><line x1={fx0 - 40} y1={220} x2={fx0 - 40} y2={860} stroke="#f2c94c" strokeWidth={3} strokeDasharray="10 10" /><Label x={(fx0 - 40) / 2 + 120} y={720} o={1} text="仪器：站在外面" size={30} /><Label x={fx0 + 200} y={176} o={1} text="感受：只在里面" size={30} color="#f2c94c" /></g>}
      {happy > 0 && <Label x={fx0 + 200} y={790} o={happy} text="快乐？" size={40} serif color="#f2c94c" />}

      {/* three answers */}
      {v1 + v2 + v3 > 0 && (
        <g>
          <g opacity={v1}><Label x={420} y={300} o={1} text="佛家" size={44} serif color="#f2c94c" /><Label x={420} y={370} o={1} text="眼 · 光 · 心识" size={30} /><Label x={420} y={420} o={1} text="碰到一起，“看”生起" size={30} /><Label x={420} y={470} o={1} text="没有看者" size={30} /></g>
          <g opacity={v2}><Label x={CX} y={300} o={1} text="神经科学" size={44} serif color="#9fc4ff" /><Label x={CX} y={370} o={1} text="“看”" size={30} /><Label x={CX} y={420} o={1} text="= 大脑活动本身" size={30} /></g>
          <g opacity={v3}><Label x={1500} y={300} o={1} text="难题" size={44} serif color="#c4a8ff" /><Label x={1500} y={370} o={1} text="大脑活动之外" size={30} /><Label x={1500} y={420} o={1} text="还有没弄懂的？" size={30} /></g>
        </g>
      )}

      {/* original images */}
      {CARDS.filter((c) => has(c.id)).map((c) => (
        <ImageCard key={c.id} t={t} src={cardSrc(c)} p={{ cx: c.cx, cy: c.cy, w: c.w, aspect: c.aspect }} develop={c.develop} out={c.out} credit={c.credit} gray={c.gray} push={c.push} />
      ))}
      {has("flow") && <Label x={CX} y={140} o={fade(t, T.phys2 + 0.3, T.back + 0.4, 0.4, 0.4)} text="光和花，一直都在 · 颜色，在看的那一刻亮起来" size={30} />}
    </g>
  );
};

const Callout: React.FC<{ t: number; a: number; b: number; big: string; small?: string; y?: number }> = ({ t, a, b, big, small, y = 0.05 }) => {
  const o = fade(t, a, b, 0.45, 0.45);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: "50%", top: `${y * 100}%`, transform: `translate(-50%, ${(1 - easeOut(clamp((t - a) / 0.6))) * 14}px)`, textAlign: "center", opacity: o, whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 54, letterSpacing: 4, color: COLORS.text, textShadow: "0 0 30px rgba(0,0,0,0.9)" }}>{big}</div>
      {small && <div style={{ fontFamily: FONT_SANS, fontSize: 24, letterSpacing: 3, color: COLORS.dim, marginTop: 8, textShadow: "0 0 12px rgba(0,0,0,0.9)" }}>{small}</div>}
    </div>
  );
};
const Big: React.FC<{ t: number; lines: [string, number][]; out: number; size?: number; top?: number; gold?: boolean }> = ({ t, lines, out, size = 84, top, gold }) => {
  const o = clamp((out - t) / 0.6);
  if (t < lines[0][1] - 0.1 || o <= 0) return null;
  return (
    <AbsoluteFill style={{ justifyContent: top === undefined ? "center" : "flex-start", alignItems: "center", paddingTop: top }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, alignItems: "center", opacity: o }}>
        {lines.map(([txt, a]) => (
          <div key={txt} style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: size, letterSpacing: size * 0.16, color: gold ? "#f2c94c" : COLORS.text, textShadow: "0 0 40px rgba(0,0,0,0.9)" }}>
            {Array.from(txt).map((ch, i) => { const p = easeOut(clamp((t - a - i * 0.07) / 0.45)); return <span key={i} style={{ opacity: p, filter: `blur(${(1 - p) * 8}px)` }}>{ch}</span>; })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const UI: React.FC<{ t: number }> = ({ t }) => {
  const ti = easeOut(clamp((t - T.title) / 0.9));
  const to = fade(t, T.title - 0.2, T.phys + 0.2, 0.8, 0.5);
  return (
    <AbsoluteFill>
      {to > 0 && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: to }}>
          <div style={{ textAlign: "center", marginTop: 40 }}>
            <div style={{ fontFamily: FONT_SANS, fontSize: 30, letterSpacing: 14, color: "#f2c94c", transform: `translateY(${(1 - ti) * 12}px)` }}>天元纪元 · 第3期</div>
            <div style={{ marginTop: 26, fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 120, letterSpacing: 24, color: COLORS.text, transform: `translateY(${(1 - ti) * 20}px)` }}>谁在看？</div>
            <div style={{ margin: "34px auto 0", height: 1, width: 520 * ti, background: "linear-gradient(90deg, transparent, rgba(242,201,76,0.8), transparent)" }} />
          </div>
        </AbsoluteFill>
      )}
      <Callout t={t} a={T.gor + 0.4} b={T.eye} big="视而不见" small="示意重现 · 原实验：Simons & Chabris，1999" />
      <Callout t={t} a={T.half} b={T.eye} big="约一半的人没看见" y={0.18} />
      <Callout t={t} a={T.desc + 0.2} b={T.regress - 0.2} big="笛卡尔 · 松果体" small="《论人》：灵魂与身体在这里交会" />
      <Callout t={t} a={T.lm + 0.2} b={T.pour} big="病人 L.M. · 1983" small="Zihl 等，《Brain》" />
      <Callout t={t} a={T.sutra + 0.2} b={T.cart - 0.1} big="《那先比丘经》" small="国王弥兰陀，问比丘那先" />
      <Big t={t} lines={[["无我", T.wuwo + 0.5]]} out={T.hume - 0.1} size={130} gold />
      <Callout t={t} a={T.hume + 0.3} b={T.brainNo - 0.1} big="休谟 · 1739" small="《人性论》：我从来抓不到一个“我”" />
      <Callout t={t} a={T.bsName} b={T.hard - 0.3} big="盲视" small="视觉主区毁损，大脑仍在处理光" y={0.05} />
      <Callout t={t} a={T.hard + 0.2} b={T.whyFeel - 0.1} big="意识的“难题”" small="大卫·查尔默斯，1995" />
      <Callout t={t} a={T.hao + 0.3} b={T.notFish} big="濠梁之辩" small="《庄子·秋水》" />
      <Callout t={t} a={T.notFish} b={T.key} big="子非鱼，安知鱼之乐？" small="—— 惠子" />
      <Callout t={t} a={T.wangSay + 0.3} b={T.bloom} big="“你未看此花时，此花与汝心同归于寂”" small="王阳明《传习录》" y={0.035} />
      <Callout t={t} a={T.bloom} b={T.phys2} big="“你来看此花时，则此花颜色一时明白起来”" small="王阳明《传习录》" y={0.035} />
      <Big t={t} lines={[["那时候的“你”，在哪里？", T.where]]} out={T.dunno - 0.1} size={70} top={160} />
      <Big t={t} lines={[["不知道，", T.dunno], ["所以，继续探索。", T.explore]]} out={T.queue - 0.1} size={84} top={300} />
      {t > T.next - 0.2 && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: fade(t, T.next - 0.2, EP03_DURATION, 0.6, 0.6) }}>
          <div style={{ textAlign: "center", marginTop: 300 }}>
            <div style={{ fontFamily: FONT_SANS, fontSize: 30, letterSpacing: 14, color: "#f2c94c" }}>下一期</div>
            <div style={{ marginTop: 22, fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 72, letterSpacing: 10, color: COLORS.text }}>《时间，为什么只能向前？》</div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const TAGS: Tag[] = [
  { layer: "S", in: T.gor + 0.4, out: T.who },
  { layer: "S", in: T.phys, out: T.screen },
  { layer: "P", in: T.screen, out: T.split },
  { layer: "S", in: T.split, out: T.whereMe + 1 },
  { layer: "P", in: T.whereMe + 1, out: T.auto },
  { layer: "S", in: T.auto, out: T.hard },
  { layer: "P", in: T.hard, out: T.dunno },
];

export const EP03: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const states = useStates(buildStates);
  const cam = camAt(t);
  const gain = keyNum(t, GAIN);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, #0b0e18 0%, ${COLORS.bg} 70%)` }}>
      {states && (
        <ThreeCanvas width={W} height={H} orthographic camera={{ zoom: 1, position: [0, 0, 100], near: 0.1, far: 1000 }} gl={{ antialias: true }}>
          <Stage t={t} states={states} keys={KEYS} gain={gain * 1.7 * (1 - 0.9 * cover(t))} size={3.2} cam={cam} />
        </ThreeCanvas>
      )}
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <OutlineDefs />
        <g transform={camTf(cam)}><World t={t} /></g>
      </svg>
      <UI t={t} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.5) 100%)" }} />
      <LayerTags tags={TAGS} />
      <Subtitles subs={SUBS} hide={["不知道，", "所以，继续探索。", "那时候的“你”，在哪里？"]} />
      <Audio src={staticFile("EP03_谁在看/audio/vo_edit.wav")} />
      <Audio src={staticFile("EP03_谁在看/audio/sfx.wav")} />
    </AbsoluteFill>
  );
};

export { easeInOut, sample };
