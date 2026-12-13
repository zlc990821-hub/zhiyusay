// EP07 镜头 S22–S36（为什么做梦 → 谁在看 → 三魂七魄猜想 → 结尾）。分镜：episodes/EP07_梦/SHOTLIST.md
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { clamp, easeInOut, easeOut, fade, rng } from "../components/anim";
import { Stamp } from "../ep05/fx";
import { Aside7, Board, CARD_X, CARD_Y, Cam, ExamPaper, FONT_EN, FONT_KAI, Focus, GOLD, Lecture, Lock, Orb, P7, Plate7, Print, SEAT, Say, Src, Stroke, Theater, Xuan, between, lerp } from "./kit";
import { LOCKS, NightStars } from "./scenesA";
import { T, T_END } from "./timing";

type S = React.FC<{ t: number }>;

const BIG = (text: string, o: number) => <Say text={text} y={96} size={96} spacing={0} color={GOLD} o={o} shadow="0 0 30px rgba(255,190,100,0.35)" />;

// ───────── S22 讲义卡：剪来干什么？存 / 练 / 消 ─────────
export const LEC_TITLE = "人为什么会做梦？";
export const S22: S = ({ t }) => {
  const z = 1 + 0.6 * easeInOut(between(t, T.three + 1.8, T.store + 0.3));
  return (
    <Lecture t={t} title={LEC_TITLE} titleAt={T.what + 0.3} zoom={z} ox={490} oy={375}
      rows={[{ big: "存", at: T.three + 0.5 }, { big: "练", at: T.three + 0.9 }, { big: "消", at: T.three + 1.3 }]} />
  );
};

// ───────── S23 存：挑重要的，存进长期记忆 ─────────
const DOTS = (() => { const r = rng(23); return Array.from({ length: 26 }, (_, i) => ({ x: 1120 + r() * 600, y: 380 + r() * 420, s: 5 + r() * 5, pick: [3, 8, 12, 17, 22].includes(i) })); })();
export const S23: S = ({ t }) => {
  const sel = between(t, T.store + 1.4, T.store + 1.9);
  const fly = (i: number) => easeInOut(between(t, T.store2 - 0.2 + i * 0.12, T.store2 + 0.9 + i * 0.12));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 80% at 40% 55%, #2b2016 0%, #0d0906 100%)" }}>
      <Cam s={1 + 0.05 * between(t, T.store, T.practice + 1)} ox={760} oy={560}>
        <Print src="print_L145.jpg" x={700} y={570} w={520} h={560} rot={-3} />
        {DOTS.map((d, i) => {
          const j = DOTS.filter((q, k) => q.pick && k < i).length;
          const f = d.pick ? fly(j) : 0;
          const x = lerp(d.x, 640 + j * 26, f), y = lerp(d.y, 700 - j * 10, f);
          const o = d.pick ? 1 - 0.6 * between(t, T.store2 + 1.2, T.store2 + 1.8) : 0.55 * (1 - between(t, T.store + 1.6, T.store + 2.6));
          return <Orb key={i} x={x} y={y} r={d.pick ? d.s * (1 + 0.3 * sel) : d.s * 0.7} on={o} />;
        })}
      </Cam>
      {BIG("存", between(t, T.store + 0.1, T.store + 0.6))}
      <Say text="挑重要的 → 长期记忆" x={1120} y={850} size={36} spacing={6} align="left" color="rgba(250,246,236,0.82)" o={between(t, T.store2, T.store2 + 0.6)} />
      <Src text="Diekelmann & Born, Nat Rev Neurosci 2010" o={fade(t, T.store + 0.4, T.practice + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S24 练：被追 / 往下掉 / 迟到 / 考试 ─────────
const CARDS4: { name: string; src: string; x: number }[] = [
  { name: "被追", src: "plate_L152.jpg", x: 300 }, { name: "往下掉", src: "plate_L041.jpg", x: 740 }, { name: "迟到", src: "card_L223.jpg", x: 1180 }, { name: "考试", src: "", x: 1620 },
];
export const S24: S = ({ t }) => {
  const frame = between(t, T.sim + 0.2, T.sim + 1.4);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #191b24 0%, #07080c 100%)" }}>
      {BIG("练", between(t, T.practice + 0.1, T.practice + 0.6))}
      {CARDS4.map((c, i) => {
        const k = easeOut(between(t, T.list + i * 0.6, T.list + 0.5 + i * 0.6));
        return (
          <React.Fragment key={i}>
            <Print src={c.src} x={c.x} y={540} w={380} h={250} rot={[-3, 2, -2, 3][i]} o={k} s={0.85 + 0.15 * k} bg={c.src ? undefined : "#262a35"}>
              {i === 3 && <ExamPaper x={198} y={133} w={170} rot={-5} />}
            </Print>
            <Say text={c.name} x={c.x - 200} w={400} y={700} size={42} spacing={6} align="center" o={k} />
          </React.Fragment>
        );
      })}
      <Stamp text="危机" x={960} y={540} t={t} at={T.crisis + 0.3} size={96} color="#d2301f" rot={-8} font={FONT_KAI} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <rect x={80} y={360} width={1760} height={430} rx={18} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray={4400} strokeDashoffset={4400 * (1 - easeInOut(frame))} style={{ filter: "drop-shadow(0 0 8px rgba(255,200,110,0.6))" }} />
      </svg>
      <Say text="安全模拟 · 先练一遍" y={815} size={42} spacing={10} color={GOLD} o={between(t, T.sim + 1.0, T.sim + 1.6)} />
      <Src text="Revonsuo, Behav Brain Sci 2000" o={fade(t, T.practice + 0.4, T.digest + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S25 消：紧张的化学物质停了，刺痛被抚平 ─────────
export const S25: S = ({ t }) => {
  const needle = 1 - easeInOut(between(t, T.chem + 0.6, T.chem + 1.8));
  const calm = easeInOut(between(t, T.again + 0.6, T.sting + 1.4));
  const pts: string[] = [];
  for (let x = 0; x <= 560; x += 6) {
    const tri = ((x / 34 + t * 2) % 2) - 1; // 锯齿
    const y = 40 * (1 - calm) * (Math.abs(tri) * 2 - 1) + 10 * calm * Math.sin(x / 60 + t * 1.5);
    pts.push(`${160 + x},${760 + y}`);
  }
  const ang = -120 + 240 * (0.85 * needle + 0.03);
  return (
    <AbsoluteFill style={{ background: "#120c07" }}>
      <Plate7 src="plate_L181.jpg" t={t} t0={T.digest} t1={T.far + 1} zoom={[1.0, 1.06]} ox={1300} oy={500} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(8,5,2,0.6) 0%, rgba(8,5,2,0.2) 45%, rgba(0,0,0,0) 60%)" }} />
      <Say text="消" x={260} w={400} align="center" y={100} size={96} spacing={0} color={GOLD} o={between(t, T.digest + 0.1, T.digest + 0.6)} shadow="0 0 30px rgba(255,190,100,0.35)" />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: between(t, T.chem, T.chem + 0.5) }}>
        <path d="M 330 450 A 150 150 0 1 1 590 450" fill="none" stroke="rgba(242,207,138,0.45)" strokeWidth={6} strokeLinecap="round" transform="rotate(0)" />
        <line x1={460} y1={400} x2={460 + 120 * Math.sin((ang * Math.PI) / 180)} y2={400 - 120 * Math.cos((ang * Math.PI) / 180)} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
        <circle cx={460} cy={400} r={10} fill={GOLD} />
      </svg>
      <Say text="去甲肾上腺素" x={260} y={500} w={400} align="center" size={34} spacing={4} color="rgba(250,246,236,0.85)" o={between(t, T.chem + 0.2, T.chem + 0.7)} />
      <Say text="（让人紧张的那种）" x={260} y={548} w={400} align="center" size={26} spacing={2} color="rgba(250,246,236,0.6)" o={between(t, T.chem + 0.4, T.chem + 0.9)} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: between(t, T.again, T.again + 0.4) }}>
        <polyline points={pts.join(" ")} fill="none" stroke={`rgb(${lerp(220, 242, calm)},${lerp(60, 207, calm)},${lerp(50, 138, calm)})`} strokeWidth={4} strokeLinejoin="round" />
      </svg>
      <Aside7 text="（夜班兼职：心理咨询）" x={1250} y={180} o={fade(t, T.digest + 1.4, T.far + 1, 0.4, 0.3)} />
      <Src text="Walker & van der Helm, Psychol Bull 2009" o={fade(t, T.digest + 0.4, T.far + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S26 熟路 / 远路：记忆点网 ─────────
const NET = (() => {
  const r = rng(26);
  const N = Array.from({ length: 64 }, () => ({ x: 220 + r() * 1480, y: 200 + r() * 620 }));
  const near: [number, number][] = [];
  N.forEach((a, i) => {
    const d = N.map((b, j) => [j, (a.x - b.x) ** 2 + (a.y - b.y) ** 2]).filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]);
    for (const [j] of d.slice(0, 2)) if (!near.some(([p, q]) => (p === i && q === j) || (p === j && q === i))) near.push([i, j as number]);
  });
  const far: [number, number][] = [[2, 40], [11, 57], [23, 5], [33, 61], [47, 14], [52, 29]];
  return { N, near, far };
})();
export const S26: S = ({ t }) => {
  const z = 1.08 - 0.08 * easeInOut(between(t, T.far, T.loewi + 1));
  const run = (t * 0.9) % 1;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 75% at 50% 45%, #101b3d 0%, #040713 100%)" }}>
      <NightStars t={t} seed={26} n={90} o={0.6} />
      <Cam s={z}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {NET.near.map(([i, j], n) => {
            const a = NET.N[i], b = NET.N[j];
            const k = between(t, T.far + 0.3 + n * 0.012, T.far + 0.9 + n * 0.012);
            const hot = t > T.road ? 0.25 + 0.5 * Math.max(0, 1 - Math.abs(((n * 0.37) % 1) - run) * 6) : 0.25;
            return <line key={n} x1={a.x} y1={a.y} x2={lerp(a.x, b.x, k)} y2={lerp(a.y, b.y, k)} stroke={`rgba(235,240,255,${hot})`} strokeWidth={1.6} />;
          })}
          {NET.far.map(([i, j], n) => {
            const a = NET.N[i], b = NET.N[j];
            const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 220;
            const p = between(t, T.road + 1.5 + n * 0.22, T.road + 2.3 + n * 0.22);
            return <Stroke key={n} d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`} p={p} color={GOLD} w={3} len={2400} />;
          })}
        </svg>
        {NET.N.map((a, i) => {
          const sp = NET.far.some(([p, q]) => p === i || q === i) && t > T.road + 1.5;
          return <div key={i} style={{ position: "absolute", left: a.x - 5, top: a.y - 5, width: 10, height: 10, borderRadius: "50%", background: sp ? GOLD : "#e8ecf6", boxShadow: sp ? "0 0 14px rgba(255,200,110,0.9)" : "0 0 6px rgba(200,220,255,0.5)", opacity: between(t, T.far, T.far + 0.6) }} />;
        })}
      </Cam>
      <Say text="醒着：熟路" x={220} y={880} size={36} spacing={6} align="left" color="rgba(235,240,255,0.8)" o={between(t, T.road + 0.2, T.road + 0.7)} />
      <Say text="做梦：远路" x={1430} y={880} size={36} spacing={6} align="left" color={GOLD} o={between(t, T.road + 1.6, T.road + 2.1)} />
      <Src text="Zadra & Stickgold 2021（NEXTUP 模型）" o={fade(t, T.far + 0.4, T.loewi + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S27 勒维：半夜写下的字，早上看不懂 ─────────
const SCRIBBLE = [0, 1, 2].map((j) => {
  const r = rng(70 + j);
  const pts: string[] = [];
  const x0 = 700, w = 470 + r() * 60, y0 = 410 + j * 78;
  for (let s = 0; s <= 1; s += 0.004) {
    const x = x0 + s * w + 15 * Math.cos(s * 70 + r() * 0.3);
    const y = y0 + 13 * Math.sin(s * 70) + 6 * Math.sin(s * 11 + j) + (r() - 0.5) * 3;
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M ${pts.join(" L ")}`;
});
export const S27: S = ({ t }) => {
  const morning = fade(t, T.morning - 0.1, T.night2 + 0.2, 0.7, 0.7);
  return (
    <AbsoluteFill style={{ background: "#0a0508" }}>
      {/* 半夜：黑里一盏台灯（L224）；早上：冷白的晨光盖过来 */}
      <Plate7 src="plate_L224.jpg" t={t} t0={T.loewi} t1={T.nobel + 2} zoom={[1.0, 1.08]} ox={1150} oy={420} />
      <AbsoluteFill style={{ background: "linear-gradient(120deg, #dfe6ec 0%, #b9c6d2 60%, #93a3b4 100%)", opacity: morning }} />
      <div style={{ position: "absolute", left: 1470 - 400, top: 690 - 270, width: 800, height: 540, transform: `rotate(-3deg) scale(${lerp(0.6, 0.66, morning)})`, overflow: "hidden", boxShadow: "0 20px 44px rgba(0,0,0,0.55)", opacity: between(t, T.wrote, T.wrote + 0.5) }}>
        <Img src={P7("paper_card.jpg")} style={{ position: "absolute", width: 1920, height: 1080, left: -500, top: -200 }} />
        <AbsoluteFill style={{ background: `rgba(10,16,40,${0.35 * (1 - morning)})` }} />
        <svg width={800} height={540} viewBox="560 250 800 540" style={{ position: "absolute", inset: 0 }}>
          {SCRIBBLE.map((d, j) => <Stroke key={j} d={d} p={between(t, T.wrote + 0.5 + j * 0.8, T.wrote + 1.4 + j * 0.8)} color="#2a2a3a" w={3} len={6000} />)}
        </svg>
        <div style={{ position: "absolute", left: 140, top: 400, fontFamily: FONT_KAI, fontSize: 38, letterSpacing: 4, color: "#1f2f5a", clipPath: `inset(0 ${100 - 100 * easeOut(between(t, T.lab + 0.2, T.lab + 1.4))}% 0 0)`, whiteSpace: "pre" }}>实验：两颗青蛙心脏</div>
        <div style={{ position: "absolute", left: 670, top: 70, fontFamily: FONT_KAI, fontSize: 90, color: "#c0392b", opacity: between(t, T.morning + 1.2, T.morning + 1.5) }}>？</div>
      </div>
      <Stamp text="1936 诺贝尔奖" x={1590} y={785} t={t} at={T.nobel + 0.6} size={38} color="#b8452e" rot={-8} font={FONT_KAI} paper />
      <Orb x={1150} y={130} r={10} on={fade(t, T.night2 + 0.5, T.nobel + 3, 0.5, 0.5) * (0.75 + 0.25 * Math.sin(t * 4))} />
      <Say text="1921" x={260} y={120} size={52} spacing={8} font={FONT_EN} align="left" color={morning > 0.5 ? "rgba(30,34,44,0.8)" : "rgba(250,246,236,0.85)"} o={fade(t, T.loewi + 0.2, T.morning + 0.1, 0.5, 0.3)} />
      <Aside7 text="（本人：这写的啥？）" x={1300} y={370} o={fade(t, T.morning + 1.0, T.night2, 0.4, 0.3)} dark />
      <Src text="Loewi 1921（本人回忆）· 1936 诺贝尔生理学或医学奖" o={fade(t, T.loewi + 0.4, T.sum + 1, 0.5, 0.4)} dark={morning > 0.5} />
    </AbsoluteFill>
  );
};

// ───────── S28 讲义卡回来：打勾；洗衣机的响声 ─────────
/** L222 旧洗衣机：一张照片，转起来时整张轻轻抖 */
const Washer: React.FC<{ t: number; o: number }> = ({ t, o }) => {
  const run = fade(t, T.washer + 0.2, T.debate + 0.4, 0.3, 0.6);
  return <Print src="print_L222.jpg" x={1615 + 2.5 * run * Math.sin(t * 47)} y={480 + 2 * run * Math.sin(t * 61 + 1)} w={240} h={360} rot={3 + 0.6 * run * Math.sin(t * 33)} o={o} s={0.9 + 0.1 * o} />;
};
export const S28: S = ({ t }) => (
  <Lecture t={t} title={LEC_TITLE} titleAt={-99} zoom={1 + 0.04 * between(t, T.sum, T.back)}
    rows={[
      { big: "存", at: -99, small: "挑重要的，存进长期记忆", smallAt: T.sum3, tick: T.sum3 + 0.2 },
      { big: "练", at: -99, small: "危机，先练一遍", smallAt: T.sum3 + 0.7, tick: T.sum3 + 0.9 },
      { big: "消", at: -99, small: "难受再过一遍，不再刺痛", smallAt: T.sum3 + 1.4, tick: T.sum3 + 1.6 },
      { big: "远路", at: T.farRoad, small: "试试平时不走的连接", smallAt: T.farRoad + 0.3, tick: T.farRoad + 0.6 },
    ]}>
    <Stamp text="加工现场" x={1330} y={180} t={t} at={T.scene + 0.6} size={54} color="#b8452e" rot={6} font={FONT_KAI} paper />
    <Washer t={t} o={between(t, T.leak + 0.4, T.leak + 1.0)} />
    <div style={{ position: "absolute", left: 1520, top: 690, fontFamily: FONT_KAI, fontSize: 30, letterSpacing: 4, color: "rgba(42,34,26,0.7)", opacity: between(t, T.washer + 0.6, T.washer + 1.0) }}>（咕噜咕噜）</div>
    <div style={{ position: "absolute", left: 1450, top: 800, fontFamily: FONT_KAI, fontSize: 40, letterSpacing: 4, color: "#b3261e", transform: "rotate(-3deg)", clipPath: `inset(0 ${100 - 100 * easeOut(between(t, T.debate + 0.2, T.debate + 1.0))}% 0 0)`, whiteSpace: "pre" }}>哪种对？还在争</div>
  </Lecture>
);

// ───────── S29 软木板：三个都排除了，只剩“？” ─────────
export const S29: S = ({ t }) => {
  const k = easeInOut(between(t, T.onlyMat + 0.7, T.movie + 0.35));
  return (
    <AbsoluteFill>
      <Focus k={k} s={2.6} cx={CARD_X[3]} cy={CARD_Y}>
        <Board t={t} x={[-99, -99, T.onlyMat + 0.1]} notes={[["锁在门外", -99], ["下班了", -99], ["只是素材", T.onlyMat + 0.5]]} qGlow={between(t, T.onlyMat + 0.6, T.movie)} />
      </Focus>
    </AbsoluteFill>
  );
};

// ───────── S29b 放映厅：那这场电影，是谁在看？ ─────────
export const S29b: S = ({ t }) => (
  <Theater k={1 - 0.08 * easeInOut(between(t, T.movie, T.y2017 + 0.5))}>
    <Img src={P7("plate_L212.jpg")} style={{ width: 1920, height: 1080 }} />
  </Theater>
);

// ───────── S30 2017：后脑一块区域，亮 = 在做梦，暗 = 什么都没有 ─────────
const HOT = { x: 905, y: 470 };
export const S30: S = ({ t }) => {
  const on = Math.max(fade(t, T.hot + 0.5, T.no + 0.6, 0.4, 0.3), between(t, T.sw + 0.4, T.sw + 0.8));
  return (
    <AbsoluteFill style={{ background: "#1c1c1c" }}>
      <Cam s={1 + 0.05 * between(t, T.y2017, T.watcher)} ox={900} oy={470}>
        <Img src={P7("plate_L100.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
        <div style={{ position: "absolute", left: HOT.x - 190, top: HOT.y - 190, width: 380, height: 380, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,140,${0.95 * on}) 0%, rgba(255,170,80,${0.35 * on}) 35%, rgba(255,150,60,0) 70%)`, mixBlendMode: "screen" }} />
      </Cam>
      <Say text="大脑后部" x={HOT.x - 470} y={HOT.y - 30} size={34} spacing={6} align="left" color={GOLD} o={fade(t, T.hot + 0.6, T.sw, 0.4, 0.4)} />
      <Say text="“我在做梦。”" x={1300} y={420} size={46} spacing={6} align="left" color={GOLD} o={fade(t, T.yes + 0.3, T.no + 0.5, 0.4, 0.3)} />
      <Say text="“什么都没有。”" x={1300} y={420} size={46} spacing={6} align="left" color="rgba(200,200,205,0.75)" o={fade(t, T.no + 0.6, T.sw + 0.2, 0.4, 0.3)} />
      {/* “灯的开关”：L218 天上一只手按下开关 */}
      <Print src="print_L218.jpg" x={1460} y={470} w={330} h={469} rot={3} o={easeOut(between(t, T.sw + 0.2, T.sw + 0.7))} s={0.9 + 0.1 * easeOut(between(t, T.sw + 0.2, T.sw + 0.7))} />
      <Src text="Siclari et al., Nature Neuroscience 2017" o={fade(t, T.y2017 + 0.4, T.watcher + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};
export const HOT_XY = HOT;

// ───────── S31 揭开盖子：什么都没有 ─────────
export const S31: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#f1ddd8" }}>
    <Plate7 src="plate_L207.jpg" t={t} t0={T.watcher} t1={T.zz2 + 0.8} zoom={[1.0, 1.25]} ox={960} oy={690} />
  </AbsoluteFill>
);

// ───────── S32 宣纸：其寐也魂交，其觉也形开 ─────────
export const S32: S = ({ t }) => (
  <Xuan t={t} cols={["其寐也魂交", "其觉也形开"]} at={[T.zz2q + 0.1, T.zz2q + 1.2]} src="《庄子·齐物论》" srcAt={T.zz2a} zoom={1 + 0.05 * between(t, T.zz2, T.hun + 1)} />
);

// ───────── S33 三魂七魄：画在同一个睡着的人身上 ─────────
const PO: [number, number][] = [[705, 548], [850, 522], [905, 445], [962, 550], [1035, 548], [1098, 330], [1310, 320]];
const REN = { x: 640, y: 470 };
const TIAN0 = { x: 880, y: 505 }, TIAN1 = { x: 960, y: -60 };
export const tianPos = (t: number) => {
  const k = easeInOut(between(t, T.notBody - 0.6, T.maybe + 0.2));
  return { x: lerp(TIAN0.x, TIAN1.x, k), y: lerp(TIAN0.y, TIAN1.y, k) - 30 * Math.sin(Math.PI * k) };
};
export const S33: S = ({ t }) => {
  const push = easeInOut(between(t, T.hun, T.tian));
  const tilt = easeInOut(between(t, T.notBody - 0.4, T.maybe + 0.2));
  const po = between(t, T.po, T.po + 0.6);
  const ren = between(t, T.ren, T.ren + 0.6) * (1 - 0.75 * between(t, T.editor + 0.4, T.editor + 1.2));
  const tian = between(t, T.tian, T.tian + 0.8);
  const tp = tianPos(t);
  const beat = Math.max(0, Math.sin(t * 7.5)) ** 6;
  return (
    <AbsoluteFill style={{ background: "#050a1c" }}>
      <Cam s={1 + 0.1 * push} ox={1000} oy={470} y={380 * tilt}>
        <div style={{ position: "absolute", left: -400, top: -1100, width: 2720, height: 1150, background: "linear-gradient(to bottom, #02040c 0%, #0a1430 100%)" }}>
          <NightStars t={t} seed={33} n={120} />
        </div>
        <Img src={P7("plate_L193.jpg")} style={{ position: "absolute", width: 1920, height: 1080, filter: "brightness(0.42) saturate(0.55) hue-rotate(8deg)" }} />
        <AbsoluteFill style={{ background: "rgba(8,16,48,0.35)", mixBlendMode: "multiply" }} />
        <AbsoluteFill style={{ background: "linear-gradient(to bottom, #0a1430 0%, rgba(10,20,48,0.85) 8%, rgba(10,20,48,0) 26%)" }} />
        {PO.map(([x, y], i) => <Orb key={i} x={x} y={y} r={4.5} on={between(t, T.hun + 0.6 + i * 0.15, T.hun + 1.0 + i * 0.15) * (0.55 + 0.45 * po) * (i === 1 ? 1 + 0.6 * beat * between(t, T.heart, T.heart + 0.3) : 1)} />)}
        {LOCKS.map(([x, y], i) => <Lock key={i} x={x} y={y} p={between(t, T.heart + 1.4 + i * 0.12, T.heart + 2.2 + i * 0.12)} s={0.9} o={0.85 * (1 - between(t, T.tian, T.tian + 1))} />)}
        <Say text="七魄" x={980} y={620} size={44} spacing={10} align="left" color={GOLD} o={fade(t, T.po + 0.2, T.ren + 0.2, 0.5, 0.5)} />
        <Say text="心跳 · 呼吸 · 那把锁" x={980} y={685} size={30} spacing={4} align="left" color="rgba(242,207,138,0.8)" o={fade(t, T.heart + 0.3, T.ren + 0.2, 0.5, 0.5)} />
        <Orb x={REN.x} y={REN.y} r={9} on={ren} />
        <Say text={t > T.editor + 0.6 ? "人魂 · 审稿人（下班）" : "人魂"} x={REN.x - 90} y={REN.y - 120} size={40} spacing={8} align="left" color="rgba(250,236,210,0.9)" o={fade(t, T.ren + 0.3, T.tian + 0.6, 0.5, 0.5)} />
        <Orb x={tp.x} y={tp.y} r={13} on={tian} cool />
        <Say text="天魂" x={tp.x + 50} y={tp.y - 30} size={44} spacing={10} align="left" color="rgba(235,242,255,0.95)" o={fade(t, T.tian + 0.5, T.maybe + 0.2, 0.5, 0.5)} />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── S34–S35 放映厅：那颗光坐在台下 → 惊醒 → 空座位 ─────────
/** 银幕上一部又一部的梦。换片像胶片过片：下一格从下面顶上来，中间一道黑片框，带一下放映机的闪 */
const REELS: [string, number][] = [["plate_L214.jpg", -99], ["plate_L213.jpg", T.seat + 0.4], ["plate_L215.jpg", T.cut + 0.3], ["plate_L212.jpg", T.untestable + 0.2], ["EXAM", T.next + 0.3]];
const ADV = 0.6;
const ReelFrame: React.FC<{ src: string; at: number; t: number; y: number }> = ({ src, at, t, y }) => {
  const z = 1 + 0.035 * clamp((t - at) / 3.5);
  return src === "EXAM" ? (
    <AbsoluteFill style={{ transform: `translateY(${y}px)`, background: "radial-gradient(ellipse at 50% 45%, #13224a 0%, #050916 100%)" }}>
      <ExamPaper x={960} y={540} w={520} rot={-5 + 2 * Math.sin(t)} />
    </AbsoluteFill>
  ) : (
    <Img src={P7(src)} style={{ position: "absolute", left: 0, top: y, width: 1920, height: 1080, transform: `scale(${z})` }} />
  );
};
const Reel: React.FC<{ t: number }> = ({ t }) => {
  let i = 0;
  REELS.forEach(([, a], j) => { if (t >= a) i = j; });
  const p = i > 0 ? easeInOut(clamp((t - REELS[i][1]) / ADV)) : 1;
  const H = 1180; // 一格 + 片框
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      {p < 1 && <ReelFrame src={REELS[i - 1][0]} at={REELS[i - 1][1]} t={t} y={-H * p} />}
      {p < 1 && <div style={{ position: "absolute", left: 0, top: 1080 - H * p, width: 1920, height: 100, background: "#050505" }} />}
      <ReelFrame src={REELS[i][0]} at={REELS[i][1]} t={t} y={p < 1 ? H * (1 - p) : 0} />
      {p < 1 && <AbsoluteFill style={{ background: "#fff8ea", opacity: 0.22 * Math.sin(Math.PI * p) }} />}
    </AbsoluteFill>
  );
};
export const REEL_TIMES = REELS.slice(1).map(([, a]) => a);

/** 结尾：那粒光从座位上升起，变成 L209 里的月亮 */
export const MOON = { x: 1118, y: 295 };
export const END_IRIS = T.dunno + 1.1;
const PUSH = { s: 1.3, cx: SEAT.x, cy: SEAT.y - 60 };
const focusPt = (k: number, x: number, y: number) => {
  const sc = 1 + (PUSH.s - 1) * k;
  return { x: PUSH.cx + (x - PUSH.cx) * sc + (960 - PUSH.cx) * k, y: PUSH.cy + (y - PUSH.cy) * sc + (540 - PUSH.cy) * k };
};
export const S34: S = ({ t }) => {
  const flash = fade(t, T.jolt + 0.75, T.jolt + 1.35, 0.06, 0.6);
  const off = 1 - easeOut(between(t, T.jolt + 0.85, T.jolt + 1.6));
  const land = easeInOut(between(t, T.maybe + 0.1, T.seat + 0.6));
  const ox = lerp(956, SEAT.x, land), oy = lerp(270, SEAT.y - 8, land);
  const orb = 1 - between(t, T.jolt + 0.85, T.jolt + 1.3);
  const push = easeInOut(between(t, T.whoLast - 0.5, T.dunno + 1.0));
  const dark = easeInOut(between(t, T.whoLast + 1.6, T.dunno + 0.6));
  // 空座位上那一点余光：问“是谁”时慢慢亮起；“继续探索”时升起来，飞到月亮的位置
  const ember = between(t, T.whoLast + 0.6, T.whoLast + 2.0) * (0.75 + 0.25 * Math.sin((t - T.whoLast) * 3));
  const rise = easeInOut(between(t, T.dunno + 0.05, END_IRIS + 0.1));
  const seat = focusPt(push, SEAT.x, SEAT.y - 8);
  const ex = lerp(seat.x, MOON.x, rise), ey = lerp(seat.y, MOON.y, rise);
  return (
    <AbsoluteFill style={{ background: "#040509" }}>
      <Focus k={push} s={PUSH.s} cx={PUSH.cx} cy={PUSH.cy}>
        <Theater k={1} on={off} seatGlow={orb * between(t, T.seat, T.seat + 0.8)}
          extra={<>
            <div style={{ position: "absolute", left: -400, top: -400, width: 2720, height: 1880, background: "#000", opacity: 0.88 * dark }} />
            <Orb x={ox} y={oy} r={12} on={orb} cool={land < 0.6} />
          </>}>
          <Reel t={t} />
        </Theater>
      </Focus>
      <Orb x={ex} y={ey} r={lerp(4, 11, rise)} on={ember} />
      <Say text="猜想 · 今天还无法检验" y={60} size={32} spacing={8} color="rgba(242,207,138,0.85)" o={fade(t, T.untestable + 0.3, T.next + 0.6, 0.5, 0.5)} />
      <AbsoluteFill style={{ background: "#fffaf0", opacity: flash * 0.8 }} />
    </AbsoluteFill>
  );
};

// ───────── S36 不知道，所以继续探索：月光照进夜海（L209），慢慢推近，最后一秒半沉入黑 ─────────
export const S36: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#05070c" }}>
    <Plate7 src="plate_L209.jpg" t={t} t0={END_IRIS} t1={T_END + 1} zoom={[1.0, 1.1]} ox={MOON.x} oy={MOON.y + 160} />
    <Orb x={MOON.x} y={MOON.y} r={11} on={1 - between(t, END_IRIS + 0.6, END_IRIS + 2.4)} />
    <AbsoluteFill style={{ background: "#000", opacity: easeInOut(between(t, T_END - 0.5, T_END + 0.95)) }} />
  </AbsoluteFill>
);
