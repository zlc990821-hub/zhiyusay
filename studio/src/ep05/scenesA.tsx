// EP05 镜头 01–11（0:00–2:18）。每个函数收全局时间 t（秒），返回一个满屏画面。
import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp, easeInOut, easeOut, fade, keyNum, rng } from "../components/anim";
import { FONT_SANS, FONT_SERIF } from "../components/theme";
import { Aside, Cut, Electron, Plate, Words } from "./collage";
import { ASSET, Credit, Dots, FilmStrip, Img, Monolith, PaperNote, Photon, Screen, Stamp, WaveTop } from "./fx";
import { T } from "./timing";

const between = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** 镜头推拉：把整幅画面绕 (ox,oy) 缩放 */
const Cam: React.FC<{ s: number; ox: number; oy: number; x?: number; y?: number; children: React.ReactNode }> = ({ s, ox, oy, x = 0, y = 0, children }) => (
  <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: `${ox}px ${oy}px` }}>{children}</AbsoluteFill>
);
const Night: React.FC<{ seed?: number; n?: number; tint?: string }> = ({ seed = 3, n = 260, tint = "#0a1330" }) => {
  const r = rng(seed);
  const stars = Array.from({ length: n }, () => [r() * 1920, r() * 1080, r() * 1.6 + 0.4, r()]);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 80% at 50% 40%, ${tint} 0%, #04060e 100%)` }}>
      {stars.map(([x, y, s, a], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "#fff", opacity: 0.25 + 0.6 * a }} />)}
    </AbsoluteFill>
  );
};
/** 一束从左上照下来的光（光是主角） */
const Beam: React.FC<{ o: number; x?: number; ang?: number; w?: number }> = ({ o, x = 420, ang = -24, w = 360 }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: -200, width: w, height: 1600, transform: `rotate(${ang}deg)`, transformOrigin: "50% 0", background: "linear-gradient(90deg, rgba(255,214,150,0) 0%, rgba(255,214,150,0.16) 30%, rgba(255,226,170,0.26) 50%, rgba(255,214,150,0.16) 70%, rgba(255,214,150,0) 100%)", filter: "blur(6px)", mixBlendMode: "screen", opacity: o }} />
  );
/** 光束里旋转的一粒灰尘 */
export const Dust: React.FC<{ x: number; y: number; t: number; o?: number; s?: number }> = ({ x, y, t, o = 1, s = 1 }) => (
  <div style={{ position: "absolute", left: x + 6 * Math.sin(t * 0.9), top: y + 4 * Math.sin(t * 0.7 + 1), opacity: o }}>
    <div style={{ position: "absolute", left: -40 * s, top: -40 * s, width: 80 * s, height: 80 * s, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,232,180,0.6) 0%, rgba(255,200,120,0.12) 40%, rgba(255,200,120,0) 70%)" }} />
    <div style={{ position: "absolute", left: -4 * s, top: -3 * s, width: 8 * s, height: 6 * s, borderRadius: "40% 60% 50% 50%", background: "#fff7e2", transform: `rotate(${t * 70}deg)`, boxShadow: "0 0 10px #ffe0a0" }} />
  </div>
);

// ───────── 01–03  0:00–0:20  网上那句话 + 木头人 ─────────
const RUNNERS = [
  { src: "cut_L014.png", x0: 1180, by: 700, h: 150, v: 70, e: 9 },
  { src: "cut_L021.png", x0: 380, by: 760, h: 240, v: 40, e: 6.4 },
  { src: "cut_L007.png", x0: 900, by: 880, h: 330, v: 95, e: 7.3 },
  { src: "cut_L006.png", x0: 640, by: 1000, h: 420, v: 60, e: 5.1 },
  { src: "cut_L034.png", x0: 1500, by: 980, h: 300, v: -55, e: 8.2 },
];
export const S01: React.FC<{ t: number }> = ({ t }) => {
  const freeze = T.turn + 0.12;
  const tr = Math.min(t, freeze);
  const runIn = between(t, T.game, T.game + 0.6);
  const runOut = 1 - between(t, T.real + 0.2, T.real + 0.8);
  const zoom = keyNum(t, [[T.real + 0.6, 1], [T.ep, 3.4]]);
  const turnLight = clamp((t - T.turn) / 0.35) * (1 - clamp((t - T.real - 1) / 2) * 0.5);
  return (
    <AbsoluteFill style={{ background: "#0d2a5c" }}>
      <Cam s={zoom} ox={960} oy={520}>
        <Plate src="plate_field.jpg" t={t} dur={T.ep} zoom={[1.0, 1.06]} pan={[0, 0, -40, 0]} />
        {/* 01 网上那句话：打电话传话的女孩 + 探头的两个人 */}
        <Cut src="cut_L046.png" cx={470} by={960} h={520} t={t} tin={0.8} opacity={1 - between(t, T.elec - 0.4, T.elec)} />
        <Cut src="cut_L043.png" cx={1740 + 260 * (1 - easeOut(between(t, T.claim + 1.4, T.claim + 1.9)))} by={1000} h={620} t={t} tin={T.claim + 1.4} pop={false} opacity={1 - between(t, T.elec - 0.3, T.elec)} />
        <Words text="量子力学证明了：" y={150} size={34} spacing={10} font={FONT_SERIF} o={fade(t, T.claim, T.elec, 0.4, 0.3)} color="rgba(240,230,205,0.9)" />
        <Words text="你一看，现实就变了。" y={205} size={78} spacing={16} font={FONT_SERIF} o={fade(t, T.claim + 1.2, T.elec, 0.5, 0.3)} />
        {/* 02 说的是电子：一颗电子出现在画面中央 */}
        <Electron x={960} y={430} r={9} wave={1} t={t} o={fade(t, T.elec, T.game + 0.4, 0.3, 0.4)} />
        {/* 木头人：大家头上各顶一颗电子，乱跑；一回头，全体定住 */}
        {RUNNERS.map((R, i) => {
          const dx = (tr - T.game) * R.v + 26 * Math.sin(tr * 2.2 + i);
          const bob = t < freeze ? -Math.abs(Math.sin(tr * R.e)) * R.h * 0.05 : 0;
          const ex = R.x0 + dx, ey = R.by - R.h - 46 + bob + 14 * Math.sin(tr * 3 + i * 2);
          return (
            <React.Fragment key={R.src}>
              <div style={{ position: "absolute", inset: 0, transform: `translate(${dx}px, ${bob}px)`, opacity: runIn * runOut }}>
                <Cut src={R.src} cx={R.x0} by={R.by} h={R.h} t={t} tin={T.game + i * 0.12} shadow={0.4} flip={R.v < 0} />
              </div>
              <Electron x={ex} y={ey} r={5 + R.h / 70} wave={t < freeze ? 1 : Math.max(0, 1 - (t - freeze) * 4)} t={tr} o={runIn * runOut} />
            </React.Fragment>
          );
        })}
        {/* 一回头：暖光从左边扫进来 */}
        <AbsoluteFill style={{ background: "linear-gradient(100deg, rgba(255,214,150,0.42) 0%, rgba(255,214,150,0.12) 38%, rgba(255,214,150,0) 62%)", mixBlendMode: "screen", opacity: turnLight }} />
        <Cut src="cut_L043.png" cx={1760 + 300 * (1 - easeOut(between(t, T.turn - 0.15, T.turn + 0.2)))} by={1010} h={560} t={t} tin={T.turn - 0.15} pop={false} opacity={1 - between(t, T.real, T.real + 0.4)} />
        <PaperNote text="（电子：我什么都没干）" x={1180} y={250} o={fade(t, T.turn + 0.7, T.real + 0.6, 0.3, 0.3)} rot={-3} />
        {/* 03 推近那一颗电子 */}
        <Electron x={960} y={520} r={8} wave={0.8} t={t} o={between(t, T.real + 0.7, T.real + 1.6)} />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── 04  0:20–0:33  题目 + 半个答案 ─────────
export const S04: React.FC<{ t: number }> = ({ t }) => {
  const beam = between(t, T.notYou + 1.2, T.notYou + 2.6);
  return (
    <AbsoluteFill>
      <Night seed={5} tint="#0d1a44" />
      <Electron x={960} y={540 - 60 * between(t, T.ep, T.title)} r={9} wave={1 - between(t, T.notYou, T.notYou + 1)} t={t} o={1 - between(t, T.notYou + 0.5, T.notYou + 1.2)} />
      <Words text="这一期" y={200} size={30} spacing={20} font={FONT_SERIF} o={fade(t, T.ep + 0.2, T.half, 0.6, 0.4)} color="rgba(240,226,190,0.85)" />
      <Words text="观察，到底改变了什么？" y={600} size={84} spacing={18} font={FONT_SERIF} o={fade(t, T.title + 0.3, T.half, 0.8, 0.5)} />
      <Words text="它确实改变了结果。" y={300} size={56} spacing={12} font={FONT_SERIF} o={fade(t, T.half + 1.2, T.notYou + 2.6, 0.5, 0.5)} color="#ffd48a" />
      {/* 观察者：一个低头看的男孩——随后被一束光和一粒灰尘替换 */}
      <Cut src="cut_L045.png" cx={960} by={1000} h={430} t={t} tin={T.notYou} opacity={1 - between(t, T.notYou + 1.4, T.notYou + 2.1)} />
      <Words text="观察者 ≠ 你" y={440} size={44} spacing={10} font={FONT_SERIF} o={fade(t, T.notYou + 1.0, T.how - 0.2, 0.5, 0.6)} color="rgba(250,244,230,0.92)" />
      <Beam o={beam} x={760} ang={-22} w={420} />
      <Dust x={1210} y={640} t={t} o={beam} s={1.4} />
    </AbsoluteFill>
  );
};

// ───────── 05  0:33–0:49  双缝：旷野里的石墙 + 暗玻璃屏 ─────────
const fireN = (t: number) => {
  // 已落到屏上的电子数：先一颗一颗，再成千上万
  if (t < T.hit) return 0;
  if (t < T.k) return (t - T.hit) * 4;
  if (t < T.fr) return 8 + ((t - T.k) / (T.fr - T.k)) ** 2 * 900;
  return Math.min(7000, 908 + (t - T.fr) * 1500);
};
export const SlitField: React.FC<{ t: number; n: number; V: number; eye?: number; stones?: boolean; flying?: boolean; dark?: number; who?: number }> = ({ t, n, V, eye = 0, stones = false, flying = true, dark = 0, who = 0 }) => (
  <AbsoluteFill style={{ background: "#0d2a5c" }}>
    <Plate src="plate_field.jpg" t={t} dur={30} zoom={[1, 1]} filter={dark ? `brightness(${1 - 0.5 * dark}) saturate(${1 - 0.3 * dark})` : undefined} />
    <Screen x={1180} y={300} w={470} h={380} n={n} V={V} fresh={n < 200 ? 6 : 40} />
    <Monolith x={600} y={420} w={300} h={260} eye={eye} />
    {flying && [0, 1, 2, 3].map((i) => {
      const ph = ((t * 1.6 + i / 4) % 1);
      const x = 300 + ph * 470, y = 560 - 4 * ph;
      return stones
        ? <div key={i} style={{ position: "absolute", left: x - 9, top: y - 7, width: 18, height: 14, borderRadius: "45% 55% 50% 50%", background: "radial-gradient(circle at 35% 35%, #d9d2c6, #7c746a)", boxShadow: "0 2px 4px rgba(0,0,0,0.4)", opacity: 0.4 + ph * 0.6 }} />
        : <Electron key={i} x={x} y={y} r={4 + ph * 2} glow={0.5 + ph * 0.4} o={0.3 + ph * 0.7} wave={V > 0.5 ? 0.6 : 0} t={t} />;
    })}
    {who > 0 && <Cut src="cut_L048.png" cx={330} by={790} h={260} flip shadow={0.4} opacity={who} />}
  </AbsoluteFill>
);
export const S05: React.FC<{ t: number }> = ({ t }) => {
  const push = easeInOut(between(t, T.fr + 1.2, T.wave));
  return (
    <AbsoluteFill>
      <Cam s={1 + 3.2 * push} ox={1415} oy={490} x={(960 - 1415) * push} y={(540 - 490) * push}>
        <SlitField t={t} n={fireN(t)} V={1} flying={t > T.fire - 0.2} />
        <Cut src="cut_L021.png" cx={210} by={800} h={300} t={t} tin={T.fire - 0.3} shadow={0.4} />
        <Cut src="cut_L026.png" cx={1010} by={760} h={110} t={t} tin={T.wall + 0.6} shadow={0.4} />
        <PaperNote text="一颗、一颗……" x={150} y={330} o={fade(t, T.fire + 0.3, T.k, 0.3, 0.3)} rot={-4} size={28} />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── 06  0:49–1:05  只有波画得出来 → 跟它自己 → 一支队伍 ─────────
export const S06a: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Plate src="plate_L013.jpg" t={t - T.wave} dur={T.both - T.wave + 1} zoom={[1.12, 1.0]} />
    <Words text="波" y={150} size={120} spacing={0} font={FONT_SERIF} o={fade(t, T.wave + 0.9, T.both + 0.6, 0.6, 0.4)} />
  </AbsoluteFill>
);
export const S06b: React.FC<{ t: number }> = ({ t }) => {
  const lt = t - T.both;
  const mean = between(t, T.both + 1.6, T.one - 0.2) * (1 - between(t, T.one, T.one + 0.6));
  const e1 = between(t, T.one + 0.2, T.who);
  const split = between(t, T.self, T.self + 0.9);
  return (
    <AbsoluteFill style={{ background: "#0a1228" }}>
      <WaveTop t={lt} mean={mean} o={1 - 0.65 * between(t, T.one, T.one + 0.8)} />
      {/* 一颗电子从左边来，到了墙前分成两路——“跟它自己”叠 */}
      <Electron x={180 + 220 * e1} y={540} r={10} wave={1} t={t} o={between(t, T.one, T.one + 0.4) * (1 - split)} />
      {[-1, 1].map((s) => (
        <Electron key={s} x={400 + 40 * split + 380 * easeOut(between(t, T.self + 0.5, T.team))} y={540 + s * (86 * split) * (1 - between(t, T.self + 1.1, T.team) * 0.85)} r={9} wave={1} t={t} o={split} />
      ))}
      <Words text="？" y={300} size={110} spacing={0} font={FONT_SERIF} o={fade(t, T.who, T.self, 0.3, 0.3)} />
      <Words text="跟它自己。" y={250} size={64} spacing={14} font={FONT_SERIF} o={fade(t, T.self + 0.2, T.team + 0.4, 0.4, 0.3)} color="#ffd48a" />
      <Aside text="（自己卷自己）" x={1300} y={720} o={fade(t, T.self + 0.8, T.team + 0.4, 0.3, 0.3)} font={FONT_SANS} />
    </AbsoluteFill>
  );
};
export const S06c: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Plate src="plate_L016.jpg" t={t - T.team} dur={T.det - T.team} zoom={[1.0, 1.08]} pan={[40, 0, -40, 0]} />
    <Screen x={1380} y={170} w={400} h={320} n={7000} V={1} o={between(t, T.run2 - 0.3, T.run2 + 0.2)} />
    <Stamp text="乱跑" x={1580} y={330} t={t} at={T.run2 + 0.5} size={80} />
  </AbsoluteFill>
);

// ───────── 07  1:05–1:20  探测器：条纹没了，只剩两道亮带 ─────────
export const S07: React.FC<{ t: number }> = ({ t }) => {
  const eye = between(t, T.det + 0.8, T.det + 1.6);
  const refill = t < T.gone ? 7000 : Math.min(7000, (t - T.gone - 0.3) * 2600);
  const split = between(t, T.stand - 0.2, T.stand + 0.6);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - split }}>
        <SlitField t={t} n={Math.max(0, refill)} V={t < T.gone ? 1 : 0} eye={eye} stones={t > T.stone} who={between(t, T.det + 0.4, T.det + 1)} />
        <PaperNote text="（被盯上了）" x={760} y={300} o={fade(t, T.det + 1.4, T.gone + 1, 0.3, 0.3)} rot={3} size={26} />
      </div>
      {/* 并排：乱跑 ↔ 站好 */}
      <AbsoluteFill style={{ background: "#0a1024", opacity: split }}>
        <Screen x={250} y={260} w={600} h={440} n={7000} V={1} shadow={false} />
        <Screen x={1070} y={260} w={600} h={440} n={7000} V={0} shadow={false} />
        <Stamp text="乱跑" x={550} y={790} t={t} at={T.stand + 0.4} size={70} rot={-6} />
        <Stamp text="站好" x={1370} y={790} t={t} at={T.stand + 1.0} size={70} rot={5} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────── 08  1:20–1:29  外村彰：灯箱上的胶片 ─────────
export const S08: React.FC<{ t: number }> = ({ t }) => {
  const pan = easeInOut(between(t, T.tono, T.why));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 55%, #2a2118 0%, #0b0806 100%)" }}>
      <div style={{ position: "absolute", left: 60, right: 60, top: 300, height: 420, background: "linear-gradient(180deg, #fff7e6, #f3e6c8)", opacity: 0.12, filter: "blur(30px)" }} />
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${80 - 160 * pan}px)` }}>
        <FilmStrip x={95} y={330} t={t} reveal={between(t, T.shot - 0.4, T.grow + 3.4)} />
      </div>
      <Words text="外村彰 · 1989" y={170} size={40} spacing={12} font={FONT_SERIF} o={fade(t, T.tono + 0.3, T.why, 0.5, 0.4)} color="rgba(250,238,210,0.92)" />
      <Credit text="依据外村彰等 1989 年论文的实验，用代码重现（数字为电子数）" o={fade(t, T.tono + 0.5, T.why, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── 09  1:29–1:44  两条路都有份；被谁弄清？ ─────────
const Path: React.FC<{ s: number; lit: number; cold: number }> = ({ s, lit, cold }) => {
  const c = cold > 0 ? `rgba(${255 - 140 * cold},${210 - 30 * cold},${130 + 100 * cold},${0.95 - 0.6 * cold})` : "rgba(255,210,130,0.95)";
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <path d={`M 260 540 C 520 540, 620 ${540 + s * 150}, 820 ${540 + s * 150} S 1220 ${540 + s * 40}, 1460 540`} fill="none" stroke={c} strokeWidth={6} strokeDasharray="2400" strokeDashoffset={2400 * (1 - lit)} style={{ filter: `drop-shadow(0 0 ${12 * (1 - cold)}px rgba(255,200,110,0.9))` }} />
    </svg>
  );
};
export const S09: React.FC<{ t: number }> = ({ t }) => {
  const lit = between(t, T.before, T.lr + 1.2);
  const cold = between(t, T.known + 0.3, T.known + 1.4);
  const V = 1 - cold;
  const seesaw = fade(t, T.lr - 0.2, T.share + 0.3, 0.3, 0.4);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 50%, #1d3363 0%, #0a1430 100%)" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.18, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, rgba(0,0,0,0) 1px 4px)" }} />
      <div style={{ position: "absolute", left: 800, top: 300, width: 40, height: 480, background: "#eee6d6", boxShadow: "0 0 30px rgba(0,0,0,0.4)" }} />
      <Path s={-1} lit={lit} cold={0} />
      <Path s={1} lit={lit} cold={cold} />
      <Electron x={260} y={540} r={10} t={t} />
      <Screen x={1470} y={330} w={300} h={420} n={5000} V={V} shadow={false} o={between(t, T.share, T.stack)} />
      <Words text="左？" x={600} y={290} size={48} spacing={8} font={FONT_SERIF} o={fade(t, T.lr + 0.5, T.share, 0.3, 0.3)} />
      <Words text="右？" x={600} y={720} size={48} spacing={8} font={FONT_SERIF} o={fade(t, T.lr + 1.6, T.share, 0.3, 0.3)} />
      <Words text="都“有份”" x={560} y={160} size={52} spacing={10} font={FONT_SERIF} o={fade(t, T.share + 0.2, T.known, 0.4, 0.4)} color="#ffd48a" />
      {/* 跷跷板：左还是右 */}
      <div style={{ position: "absolute", left: 1150, top: 1000, transform: `rotate(${10 * Math.sin((t - T.lr) * 3.2)}deg)`, transformOrigin: "50% 100%", opacity: seesaw }}>
        <Cut src="cut_L035.png" cx={0} by={0} h={250} shadow={0} pop={false} />
      </div>
      <Cut src="cut_L053.png" cx={1250} by={1000} h={330} t={t} tin={T.stack} shadow={0} opacity={1 - between(t, T.known, T.known + 0.4)} />
      <Words text="被谁？" y={130} size={96} spacing={20} font={FONT_SERIF} o={fade(t, T.byWho + 0.6, T.people, 0.4, 0.3)} />
      <Cut src="cut_L042.png" cx={330} by={1080} h={560} t={t} tin={T.byWho + 0.3} shadow={0} />
    </AbsoluteFill>
  );
};

// ───────── 10  1:44–2:00  被人？意识？维格纳 ─────────
export const S10: React.FC<{ t: number }> = ({ t }) => {
  const strike = between(t, T.later + 0.6, T.later + 1.4);
  return (
    <AbsoluteFill style={{ background: "#0a1640" }}>
      <Plate src="plate_L018.jpg" t={t - T.people} dur={T.care - T.people} zoom={[1.0, 1.08]} />
      <Cut src="cut_L033.png" cx={1420} by={520} h={300} t={t} tin={T.mind + 0.4} shadow={0} rot={-6} opacity={1 - between(t, T.wigner, T.wigner + 0.5)} />
      <Electron x={1268} y={612} r={9} wave={0.9} t={t} />
      <Words text="意识？" y={170} size={84} spacing={30} font={FONT_SERIF} o={fade(t, T.mind + 0.2, T.care, 0.5, 0.4)} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={790} y1={222} x2={790 + 340 * strike} y2={222 - 14 * strike} stroke="#ffcf7a" strokeWidth={6} strokeLinecap="round" style={{ filter: "drop-shadow(0 0 8px rgba(255,200,110,0.9))" }} opacity={fade(t, T.later + 0.6, T.care, 0.1, 0.4)} />
      </svg>
      <Words text="维格纳 · 1961" y={290} size={32} spacing={10} font={FONT_SERIF} o={fade(t, T.wigner + 0.6, T.care, 0.5, 0.4)} color="rgba(240,226,190,0.88)" />
      <PaperNote text="（大佬也会改主意）" x={1240} y={360} o={fade(t, T.later + 1.6, T.care, 0.3, 0.3)} rot={-3} />
    </AbsoluteFill>
  );
};
/** 没人看：屏幕照样只有条纹 */
export const S10b: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <SlitField t={t} n={7000} V={1} flying dark={0.8} />
    <Cut src="cut_L045.png" cx={1000} by={900} h={300} t={t} tin={T.care - 0.4} opacity={1 - between(t, T.care + 1.6, T.care + 2.2)} />
    <PaperNote text="没人看" x={1250} y={720} o={fade(t, T.care + 2.4, T.touch + 0.6, 0.3, 0.3)} rot={-3} />
  </AbsoluteFill>
);

// ───────── 11  2:00–2:18  总得碰点什么 → 记录 → 三翻 ─────────
const Card: React.FC<{ x: number; o: number; rot: number; children: React.ReactNode }> = ({ x, o, rot, children }) =>
  o <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: 230, width: 500, height: 560, background: "linear-gradient(160deg, #f4eddd, #e5dac4)", boxShadow: "0 18px 40px rgba(0,0,0,0.45)", transform: `rotate(${rot}deg) translateY(${(1 - o) * 40}px)`, opacity: o, overflow: "hidden" }}>{children}</div>
  );
export const S11: React.FC<{ t: number }> = ({ t }) => {
  const ex = 200 + (t - T.touch) * 230;
  const hitAt = T.rec;
  const ph = t - hitAt;
  const cards = fade(t, T.light - 0.3, T.y2003 + 0.5, 0.4, 0.4);
  const air = between(t, T.air + 0.2, T.air + 1.5);
  const r = rng(77);
  const mols = Array.from({ length: 140 }, () => [r() * 1920, r() * 1080, r() * 2 * Math.PI, 0.5 + r()]);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 45% 50%, #101c3a 0%, #04060e 100%)" }}>
      <div style={{ opacity: 1 - cards }}>
        {/* 电子和光子相撞，光子带着一道“刻痕”飞走 */}
        <Electron x={Math.min(ex, 1100)} y={540} r={10} wave={ph < 0 ? 1 : 0} t={t} />
        {ph < 0 && <Photon x={1000 + 30 * (ph + 2)} y={540 - 260 * (-ph) / 2} ang={60} />}
        {ph >= 0 && <Photon x={1000 + 360 * ph} y={540 - 200 * ph} ang={-30} mark o={1 - clamp((ph - 2.6) / 0.6)} />}
        {ph >= 0 && ph < 0.6 && <div style={{ position: "absolute", left: 1000 - 120, top: 540 - 120, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,240,200,0.9) 0%, rgba(255,200,120,0) 60%)", opacity: 1 - ph / 0.6 }} />}
        <Words text="记录" x={1330} y={250} size={40} spacing={12} font={FONT_SERIF} o={fade(t, T.rec + 0.8, T.left + 0.5, 0.4, 0.4)} color="#ffd48a" />
        {/* 只要记录留下了，哪怕没人去读 */}
        <Cut src="cut_L049.png" cx={1520} by={980} h={420} t={t} tin={T.left} shadow={0} filter={`grayscale(${between(t, T.noRead + 0.4, T.noRead + 1.4)})`} opacity={1 - 0.75 * between(t, T.noRead + 0.4, T.noRead + 1.4)} />
        <Screen x={300} y={640} w={360} h={260} n={6000} V={1 - between(t, T.noRead + 0.8, T.noRead + 2.2)} shadow={false} o={fade(t, T.left, T.light, 0.4, 0.3)} />
      </div>
      {/* 三翻：一束光 / 一个探测器 / 一屋子空气 */}
      <Card x={130} o={cards * between(t, T.light - 0.3, T.light + 0.2)} rot={-3}>
        <div style={{ position: "absolute", left: 70, top: -60, width: 140, height: 760, transform: "rotate(-18deg)", background: "linear-gradient(90deg, rgba(255,200,110,0), rgba(255,200,110,0.65), rgba(255,200,110,0))", filter: "blur(4px)" }} />
        <div style={{ position: "absolute", bottom: 30, width: "100%", textAlign: "center", fontFamily: FONT_SERIF, fontSize: 40, color: "#2b2620", letterSpacing: 8 }}>一束光</div>
      </Card>
      <Card x={710} o={cards * between(t, T.detector - 0.3, T.detector + 0.2)} rot={2}>
        <div style={{ position: "absolute", left: 90, top: 120 }}><Monolith x={0} y={0} w={320} h={260} eye={1} /></div>
        <div style={{ position: "absolute", bottom: 30, width: "100%", textAlign: "center", fontFamily: FONT_SERIF, fontSize: 40, color: "#2b2620", letterSpacing: 8 }}>一个探测器</div>
      </Card>
      <Card x={1290} o={cards * between(t, T.air - 0.3, T.air + 0.2)} rot={-2}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 40, display: "flex", justifyContent: "center" }}><Img src={ASSET("pack/cut_L031.png")} style={{ height: 380, filter: "grayscale(1) contrast(1.1)" }} /></div>
        <div style={{ position: "absolute", bottom: 30, width: "100%", textAlign: "center", fontFamily: FONT_SERIF, fontSize: 40, color: "#2b2620", letterSpacing: 8 }}>一屋子空气</div>
      </Card>
      <Stamp text="可以" x={530} y={330} t={t} at={T.light + 0.9} size={56} rot={-10} o={cards} />
      <Stamp text="可以" x={1110} y={330} t={t} at={T.detector + 1.0} size={56} rot={6} o={cards} />
      <Stamp text="也可以" x={1690} y={330} t={t} at={T.air + 1.2} size={56} rot={-6} o={cards} />
      {/* 空气分子一拥而入 */}
      {air > 0 && mols.map(([x, y, a, s], i) => {
        const k = air * (1 - clamp((t - T.y2003) / 0.6));
        const px = (x + Math.cos(a) * (t - T.air) * 380 * s + 3840) % 1920, py = (y + Math.sin(a) * (t - T.air) * 380 * s + 2160) % 1080;
        return <div key={i} style={{ position: "absolute", left: px, top: py, width: 7 * s, height: 7 * s, borderRadius: "50%", background: "rgba(200,230,255,0.85)", boxShadow: "0 0 8px rgba(160,210,255,0.8)", opacity: k }} />;
      })}
    </AbsoluteFill>
  );
};
