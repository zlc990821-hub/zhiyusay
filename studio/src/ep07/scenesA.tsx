// EP07 镜头 S01–S20（开场 → 三个嫌疑人）。分镜：episodes/EP07_梦/SHOTLIST.md
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { clamp, easeInOut, easeOut, fade, rng } from "../components/anim";
import { Aside7, Board, CARD_X, CARD_Y, Cam, ExamPaper, FONT_EN, FONT_KAI, FONT_NOTE, Focus, GOLD, Lock, Note, Orb, P7, Plate7, Print, Say, Src, Theater, Trace, Xuan, between, lerp, wave } from "./kit";
import { T } from "./timing";

type S = React.FC<{ t: number }>;

/** 夜空小星 */
export const NightStars: React.FC<{ seed?: number; n?: number; t: number; o?: number }> = ({ seed = 5, n = 140, t, o = 1 }) => {
  const S = React.useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => [r() * 1920, r() * 1080, r() * 1.6 + 0.5, r(), r() * 6.28]); }, [seed, n]);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {S.map(([x, y, s, a, ph], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: a > 0.85 ? "#ffe6b8" : "#fff", opacity: 0.18 + 0.45 * a + 0.1 * Math.sin(t * 1.5 + ph) }} />)}
    </AbsoluteFill>
  );
};

// ───────── S01 深夜里飘着一张考卷 ─────────
/** 考卷的飘动路径（S01 → S02 连续） */
export const examPos = (t: number) => {
  const k = easeInOut(between(t, 0, T.weird));
  const k2 = between(t, T.weird, T.ep);
  return {
    x: lerp(900, 1300, k) + 220 * easeInOut(k2) + 14 * Math.sin(t * 1.3),
    y: lerp(500, 700, k) + 520 * k2 * k2 + 10 * Math.sin(t * 1.7),
    rot: -8 + 10 * Math.sin(t * 0.7) + 40 * k2,
    w: lerp(430, 300, k) - 80 * k2,
  };
};
export const S01: S = ({ t }) => {
  const p = examPos(t);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 75% at 50% 45%, #13224a 0%, #050916 70%, #02040b 100%)" }}>
      <NightStars t={t} seed={4} />
      <Cam s={1 + 0.05 * between(t, 0, T.weird)}>
        <div style={{ position: "absolute", left: p.x - 380, top: p.y - 380, width: 760, height: 760, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,226,170,0.16), rgba(0,0,0,0) 65%)" }} />
        <ExamPaper x={p.x} y={p.y} w={p.w} rot={p.rot} o={between(t, 0.2, 1.4)} />
      </Cam>
      <Aside7 text="（毕业证：？）" x={1290} y={250} o={fade(t, T.grad + 0.9, T.weird, 0.4, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── S02 盘山公路正中的一张床（L210）；考卷继续飘 ─────────
export const S02: S = ({ t }) => {
  const p = examPos(t);
  return (
    <AbsoluteFill style={{ background: "#1d2a18" }}>
      <Plate7 src="plate_L210.jpg" t={t} t0={T.weird} t1={T.ep + 1} zoom={[1.0, 1.12]} ox={960} oy={600} />
      <ExamPaper x={p.x} y={p.y} w={p.w} rot={p.rot} />
    </AbsoluteFill>
  );
};

// ───────── S03 云上睡着的人 → 原来是一块银幕；台下只有一个座位 ─────────
export const S03: S = ({ t }) => {
  const k = easeInOut(between(t, T.who + 0.3, T.who + 3.0));
  const inner = 1 + 0.22 * easeInOut(between(t, T.closed - 0.4, T.who + 0.4)) - 0.22 * k;
  return (
    <AbsoluteFill>
      <Theater k={k}>
        <Cam s={inner} ox={720} oy={520}><Img src={P7("plate_L193.jpg")} style={{ width: 1920, height: 1080 }} /></Cam>
      </Theater>
      <Say text="第 7 期" y={118} size={30} spacing={10} color={GOLD} o={fade(t, T.ep + 0.2, T.first + 0.6, 0.6, 0.6)} />
      <Say text="人为什么会做梦？" y={160} size={84} spacing={16} o={fade(t, T.ep + 0.3, T.first + 0.6, 0.7, 0.6)} />
    </AbsoluteFill>
  );
};

// ───────── S05 嫌疑人软木板 → 推进卡①“身体” ─────────
export const S05: S = ({ t }) => {
  const k = easeInOut(between(t, T.s1 + 1.0, T.y1951 + 0.3));
  return (
    <AbsoluteFill>
      <Focus k={k} s={1.9} cx={CARD_X[0]} cy={CARD_Y + 80}>
        <Board t={t} at={T.one} />
      </Focus>
    </AbsoluteFill>
  );
};

// ───────── S06 走纸记录仪：眼动通道突然乱跳 ─────────
const SPEED = 170;
const PEN = 1500;
const eyeF = (time: number) => {
  const r = clamp((time - T.jump) / 0.25);
  const s = Math.sin(time * 5.3) + 0.8 * Math.sin(time * 8.9 + 1.3) + 0.5 * Math.sin(time * 13.1 + 0.4);
  return (1 - r) * wave(time, 11, [[2.1, 4], [9, 1.5]]) + r * 58 * Math.tanh(2.6 * s);
};
const eegF = (time: number) => wave(time, 21, [[47, 9], [29, 8], [83, 4], [11, 5]]);
const emgF = (time: number) => {
  const r = clamp((time - T.jump) / 0.6);
  return (1 - 0.85 * r) * wave(time, 31, [[140, 8], [97, 7], [210, 5]]);
};
export const S06: S = ({ t }) => {
  const ch: [string, number, (x: number) => number][] = [["眼动", 360, eyeF], ["脑电", 540, eegF], ["肌肉", 720, emgF]];
  const shake = t > T.jump && t < T.jump + 0.5 ? Math.sin(t * 90) * 2 * (1 - (t - T.jump) / 0.5) : 0;
  // 先是一张睡眠实验的老照片，镜头一路横移到记录仪的走纸上（连续镜头运动）
  const pan = easeInOut(between(t, T.eyes - 0.3, T.eyes + 0.9));
  return (
    <AbsoluteFill style={{ background: "#14110d" }}>
      <AbsoluteFill style={{ transform: `translateX(${-1920 * pan}px)` }}>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 70% at 50% 46%, rgba(255,214,150,0.16) 0%, rgba(0,0,0,0) 70%)" }} />
        <Cam s={1 + 0.06 * between(t, T.y1951, T.eyes)} ox={960} oy={480}>
          <Print src="print_L230.jpg" x={960} y={545} w={700} h={571} rot={-1.5} />
          <div style={{ position: "absolute", left: 622, top: 836, fontFamily: FONT_NOTE, fontSize: 20, letterSpacing: 2, color: "rgba(60,50,40,0.6)" }}>老照片 · 示意</div>
        </Cam>
        <Aside7 text={"受试者：\n儿子，8 岁"} x={1360} y={640} o={between(t, T.son + 0.6, T.son + 1.1)} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${1920 * (1 - pan)}px)` }}>
        <Cam s={1 + 0.05 * between(t, T.eyes, T.look)} ox={PEN} oy={540} y={shake}>
          <div style={{ position: "absolute", left: 0, top: 210, width: 1920, height: 660, background: "#efe6d2", boxShadow: "0 0 60px rgba(0,0,0,0.6)" }}>
            <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(90deg, rgba(190,90,70,0.18) 0 1px, transparent 1px 34px), repeating-linear-gradient(0deg, rgba(190,90,70,0.14) 0 1px, transparent 1px 34px)", backgroundPosition: `${-(t * SPEED) % 34}px 0` }} />
          </div>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            {ch.map(([, y, f], i) => <Trace key={i} t={t} x0={0} x1={PEN} y={y} speed={SPEED} f={f} color={i === 0 ? "#1d3f8a" : "#2a221a"} w={i === 0 ? 3 : 2.2} />)}
            {ch.map(([, y, f], i) => {
              const py = y + f(t);
              return <path key={i} d={`M ${PEN} ${py} L ${PEN + 34} ${py - 16} L 1920 ${py - 60}`} fill="none" stroke="#3b3128" strokeWidth={5} strokeLinecap="round" />;
            })}
          </svg>
          {ch.map(([n, y]) => <div key={n} style={{ position: "absolute", left: 70, top: y - 72, fontFamily: FONT_KAI, fontSize: 30, letterSpacing: 6, color: "rgba(42,34,26,0.72)" }}>{n}</div>)}
        </Cam>
      </AbsoluteFill>
      <Say text="1951 · 芝加哥" y={92} size={44} spacing={10} font={FONT_KAI} o={fade(t, T.y1951 + 0.2, T.look + 1, 0.5, 0.5)} />
      <Aside7 text="（机器：这次真不赖我）" x={1180} y={905} o={fade(t, T.broken + 0.7, T.look + 1, 0.4, 0.3)} />
      <Src text="Aserinsky & Kleitman, Science 1953" o={fade(t, T.aser, T.look + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S07 闭着的眼：眼皮下的眼珠在飞快地转 ─────────
/** L235 闭着的双眼：眼皮下的鼓包左右飞快地动（一团柔光在眼皮上来回） */
export const EYES: [number, number][] = [[450, 520], [1500, 520]];
const saccade = (t: number) => { const s = Math.sin(t * 4.7) + 0.7 * Math.sin(t * 7.9 + 2) + 0.4 * Math.sin(t * 12.3); return Math.tanh(2.4 * s); };
export const S07: S = ({ t }) => {
  const wake = between(t, T.wake + 0.4, T.wake + 0.7);
  const flash = fade(t, T.wake + 0.4, T.wake + 1.4, 0.15, 0.8);
  const still = 1 - wake;
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Cam s={1 + 0.06 * between(t, T.look, T.remName)} ox={960} oy={540}>
        <Img src={P7("plate_L235.jpg")} style={{ position: "absolute", width: 1920, height: 1080, filter: "contrast(1.05)" }} />
        {EYES.map(([x, y], i) => {
          const bx = x + 120 * saccade(t + i * 0.02) * still;
          return <div key={i} style={{ position: "absolute", left: bx - 130, top: y - 90, width: 260, height: 120, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,248,235,0.42), rgba(255,248,235,0) 70%)", mixBlendMode: "soft-light", opacity: still }} />;
        })}
        {/* 金色小点：眼珠的位置 */}
        {EYES.map(([x, y], i) => <div key={`d${i}`} style={{ position: "absolute", left: x + 120 * saccade(t + i * 0.02) - 6, top: y - 46, width: 12, height: 12, borderRadius: "50%", background: GOLD, boxShadow: "0 0 14px rgba(255,200,110,0.9)", opacity: 0.85 * still * between(t, T.rem, T.rem + 0.5) }} />)}
      </Cam>
      <AbsoluteFill style={{ background: "#fffaf0", opacity: 0.7 * flash }} />
    </AbsoluteFill>
  );
};

// ───────── S08 两条脑电：醒着 ≈ 快速眼动 ─────────
export const S08: S = ({ t }) => {
  const f1 = (x: number) => wave(x, 41, [[47, 13], [29, 10], [83, 6], [13, 7]]);
  const f2 = (x: number) => wave(x, 42, [[45, 12], [31, 10], [79, 6], [12, 8]]);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 75% at 50% 45%, #111c3c 0%, #050916 75%)" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 0 5px rgba(255,210,140,0.45))" }}>
        <Trace t={t} x0={620} x1={1680} y={400} speed={220} f={f1} color="rgba(240,236,226,0.9)" w={2.6} />
        <Trace t={t} x0={620} x1={1680} y={660} speed={220} f={f2} color={GOLD} w={2.6} />
      </svg>
      <Say text="醒着" x={200} y={372} size={44} spacing={6} align="left" o={between(t, T.remName + 0.3, T.remName + 0.9)} />
      <Say text="快速眼动睡眠" x={200} y={632} size={44} spacing={4} align="left" color={GOLD} o={between(t, T.remName + 0.6, T.remName + 1.2)} />
      <Say text="≈" x={1700} y={480} size={110} font={FONT_EN} align="left" color="rgba(250,246,236,0.85)" o={between(t, T.active + 1.0, T.active + 1.6)} />
    </AbsoluteFill>
  );
};

// ───────── S10 身体被锁住：四肢上落下金色小锁 ─────────
export const LOCKS: [number, number][] = [[905, 445], [1035, 548], [1098, 328], [1300, 318], [1338, 520]];
export const S10: S = ({ t }) => {
  const k = easeInOut(between(t, T.body, T.cat + 1));
  const life = fade(t, T.except + 0.2, T.cat + 2, 0.6, 0.5);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  return (
    <AbsoluteFill style={{ background: "#2b3f86" }}>
      <Cam s={1 + 0.08 * k} ox={1020} oy={460}>
        <Img src={P7("plate_L193.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
        <AbsoluteFill style={{ background: "rgba(10,20,60,0.25)", opacity: between(t, T.locked, T.locked + 1) }} />
        {LOCKS.map(([x, y], i) => <Lock key={i} x={x} y={y} p={between(t, T.locked + 0.1 + i * 0.22, T.locked + 0.9 + i * 0.22)} s={1.1} />)}
        <Orb x={712} y={528} r={5} on={life * pulse} cool />
        <Orb x={880} y={520} r={6} on={life * (0.5 + 0.5 * Math.sin(t * 1.6))} cool />
      </Cam>
    </AbsoluteFill>
  );
};

// ───────── S11 睡着的猫（L239）→ 匹配剪辑 → 扑出去的猫（L241）；前面一只虚线老鼠 ─────────
/** 睡猫 → 扑猫的切点：“站了起来”说完一半就扑出去，扑猫留足 3 秒 */
export const LEAP = T.stand + 1.2;
export const S11: S = ({ t }) => {
  const leap = t >= LEAP;
  return (
    <AbsoluteFill style={{ background: "#14100b" }}>
      {leap
        ? <Plate7 src="plate_L241.jpg" t={t} t0={LEAP} t1={T.out1 + 1.2} zoom={[1.4, 1.22]} ox={990} oy={640} />
        : <Plate7 src="plate_L239.jpg" t={t} t0={T.cat} t1={LEAP} zoom={[1.0, 1.1]} ox={885} oy={640} />}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 50% 55%, rgba(0,0,0,0) 55%, rgba(6,4,2,0.55) 100%)" }} />
      {leap && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: between(t, T.pounce, T.pounce + 0.6) }}>
          <g fill="none" stroke={GOLD} strokeWidth={5} strokeDasharray="10 9" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 8px rgba(255,200,110,0.8)) drop-shadow(0 0 2px rgba(0,0,0,0.9))" }}>
            <ellipse cx={560} cy={840} rx={50} ry={25} />
            <circle cx={506} cy={826} r={17} />
            <circle cx={510} cy={806} r={9} />
            <path d="M 610 842 Q 650 826 672 852" />
          </g>
        </svg>
      )}
      <Aside7 text="（老鼠：我不存在，谢谢）" x={360} y={720} o={fade(t, T.pounce + 0.6, T.out1 + 1.2, 0.4, 0.3)} />
      <Src text="Jouvet & Delorme 1965（示意）" o={fade(t, T.cat + 0.4, T.out1 + 1, 0.5, 0.4) * (leap ? 0 : 1)} />
      <Src text="Jouvet & Delorme 1965（示意）" o={fade(t, T.cat + 0.4, T.out1 + 1, 0.5, 0.4) * (leap ? 1 : 0)} dark />
    </AbsoluteFill>
  );
};

// ───────── S12 软木板：卡①打叉，“锁在门外” → 移到卡② ─────────
export const S12: S = ({ t }) => {
  const k = easeInOut(between(t, T.door + 1.6, T.s2 + 0.3));
  return (
    <AbsoluteFill>
      <Focus k={k} s={1.9} cx={CARD_X[1]} cy={CARD_Y + 80}>
        <Board t={t} x={[T.out1 + 1.6]} notes={[["锁在门外", T.door + 0.5]]} />
      </Focus>
    </AbsoluteFill>
  );
};

// ───────── S13 白天的你：花脸人 ─────────
export const S13: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#1e2a16" }}>
    <Plate7 src="plate_L072.jpg" t={t} t0={T.s2} t1={T.scan + 1} zoom={[1.0, 1.07]} ox={960} oy={420} />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0) 55%, rgba(5,10,5,0.55) 100%)" }} />
    <Say text="判断" x={1380} y={300} size={50} spacing={10} align="left" o={between(t, T.judge + 0.2, T.judge + 0.7)} />
    <Say text="怀疑" x={1380} y={390} size={50} spacing={10} align="left" o={between(t, T.judge + 1.0, T.judge + 1.5)} />
    <Say text="“等一下，\n  这不对吧”" x={1380} y={480} size={50} spacing={6} align="left" color={GOLD} o={between(t, T.wait + 0.2, T.wait + 0.8)} />
  </AbsoluteFill>
);

// ───────── S14 做梦的大脑：情绪区亮，前额叶暗 ─────────
const EMO = { x: 950, y: 535 }, PFC = { x: 1068, y: 415 };
export const S14: S = ({ t }) => {
  const emo = 0.25 + 0.75 * easeInOut(between(t, T.emo, T.emo + 0.8));
  const pfc = 0.8 * between(t, T.scan + 0.6, T.scan + 1.2) * (1 - 0.8 * easeInOut(between(t, T.dim - 0.2, T.dim + 0.8)));
  const plq = between(t, T.writer, T.writer + 0.5);
  return (
    <AbsoluteFill style={{ background: "#1c1c1c" }}>
      <Cam s={1 + 0.06 * between(t, T.scan, T.zz)} ox={980} oy={480}>
        <Img src={P7("plate_L100.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
        <div style={{ position: "absolute", left: EMO.x - 200, top: EMO.y - 200, width: 400, height: 400, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,170,80,${0.85 * emo}) 0%, rgba(255,120,50,${0.3 * emo}) 35%, rgba(255,120,50,0) 70%)`, mixBlendMode: "screen" }} />
        <div style={{ position: "absolute", left: PFC.x - 120, top: PFC.y - 120, width: 240, height: 240, borderRadius: "50%", background: `radial-gradient(circle, rgba(220,235,255,${pfc}) 0%, rgba(160,200,255,${0.3 * pfc}) 40%, rgba(0,0,0,0) 70%)`, mixBlendMode: "screen" }} />
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: plq }}>
          <line x1={PFC.x + 40} y1={PFC.y - 10} x2={1330} y2={365} stroke="rgba(220,225,235,0.5)" strokeWidth={1.5} />
          <line x1={EMO.x + 60} y1={EMO.y + 10} x2={1330} y2={605} stroke="rgba(242,207,138,0.7)" strokeWidth={1.5} />
        </svg>
      </Cam>
      <Say text="情绪区" x={EMO.x - 300} y={EMO.y + 120} size={34} spacing={6} align="left" color={GOLD} o={fade(t, T.emo + 0.3, T.writer, 0.4, 0.4)} />
      <Say text="前额叶" x={PFC.x - 40} y={PFC.y - 170} size={34} spacing={6} align="left" color="rgba(225,232,245,0.9)" o={fade(t, T.pfc + 0.3, T.writer, 0.4, 0.4)} />
      <Say text="审稿 · 已下班" x={1350} y={335} size={44} spacing={6} align="left" color="rgba(200,200,205,0.62)" o={plq} />
      <Say text="编剧 · 加班中" x={1350} y={575} size={44} spacing={6} align="left" color={GOLD} o={plq} />
      <Src text="Maquet et al. 1996 · Braun et al. 1997（PET 脑成像）" o={fade(t, T.scan + 0.4, T.zz + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S16 宣纸：方其梦也，不知其梦也 ─────────
export const S16: S = ({ t }) => (
  <Xuan t={t} cols={["方其梦也", "不知其梦也"]} at={[T.zzq + 0.1, T.zzq + 1.1]} src="《庄子·齐物论》" srcAt={T.zzx} zoom={1 + 0.05 * between(t, T.zz, T.out2 + 1)} />
);

// ───────── S17 软木板：卡②打叉，“下班了” → 移到卡③ ─────────
export const S17: S = ({ t }) => {
  const k = easeInOut(between(t, T.why + 2.0, T.s3 + 0.3));
  return (
    <AbsoluteFill>
      <Focus k={k} s={1.9} cx={CARD_X[2]} cy={CARD_Y + 80}>
        <Board t={t} x={[-99, T.out2 + 1.1]} notes={[["锁在门外", -99], ["下班了", T.out2 + 1.9]]} />
      </Focus>
    </AbsoluteFill>
  );
};

// ───────── S18 记忆：旧皮箱里飞出人、房间、街道 ─────────
const FLY: [string, number, number, number][] = [
  ["thumb_L049.jpg", 330, 250, -7], ["thumb_L012.jpg", 660, 150, 4], ["thumb_L118.jpg", 1260, 150, -3], ["thumb_L103.jpg", 1590, 250, 6],
  ["thumb_L005.jpg", 240, 560, 5], ["thumb_L087.jpg", 1680, 560, -6], ["thumb_L130.jpg", 430, 820, -4], ["thumb_L024.jpg", 1500, 820, 7],
];
export const S18: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate7 src="plate_L044.jpg" t={t} t0={T.s3} t1={T.riyou + 1} zoom={[1.0, 0.94]} ox={960} oy={560} />
    {FLY.map(([src, x, y, r], i) => {
      const k = easeOut(between(t, T.seen + i * 0.32, T.seen + 1.1 + i * 0.32));
      return <Print key={i} src={src} x={lerp(960, x, k)} y={lerp(560, y, k)} w={210} h={160} rot={r * k} s={0.3 + 0.7 * k} o={Math.min(1, k * 3)} />;
    })}
  </AbsoluteFill>
);

// ───────── S19 一百个梦里，原样重演的只有 1–2 个 ─────────
const LIT = [37, 82];
export const S19: S = ({ t }) => {
  const dim = between(t, T.pct, T.pct + 0.6);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #17130f 0%, #070605 100%)" }}>
      <Say text="日有所思，夜有所梦" y={150} size={54} spacing={14} o={fade(t, T.riyou + 0.2, T.replay + 0.3, 0.5, 0.5)} />
      <Say text="100 个梦" y={150} size={40} spacing={8} font={FONT_KAI} color="rgba(250,246,236,0.75)" o={between(t, T.replay + 0.3, T.replay + 0.9)} />
      {Array.from({ length: 100 }, (_, i) => {
        const r = Math.floor(i / 10), c = i % 10;
        const lit = LIT.includes(i);
        const o = easeOut(between(t, T.replay + (r + c) * 0.03, T.replay + 0.4 + (r + c) * 0.03));
        return (
          <div key={i} style={{ position: "absolute", left: 960 - 225 + c * 50 - 9, top: 250 + r * 50 - 9, width: 18, height: 18, borderRadius: "50%", background: lit && dim > 0 ? GOLD : "#efe6d2", opacity: o * (lit ? 1 : 1 - 0.7 * dim), boxShadow: lit && dim > 0 ? `0 0 ${18 * dim}px rgba(255,200,110,0.9)` : undefined }} />
        );
      })}
      <Say text="1–2%" y={780} size={84} spacing={4} font={FONT_EN} color={GOLD} o={between(t, T.pct + 0.3, T.pct + 0.9)} />
      <Src text="Fosse et al., J Cogn Neurosci 2003" o={fade(t, T.replay, T.test + 1, 0.5, 0.4)} />
    </AbsoluteFill>
  );
};

// ───────── S20 梦 = 昨天的碎片拆碎重剪 ─────────
const IMGS = ["plate_L012.jpg", "plate_L024.jpg", "plate_L118.jpg"];
const NS = 12;
const MIX_A = [0, 1, 2, 1, 0, 2, 2, 0, 1, 0, 2, 1];
const MIX_C = [2, 0, 1, 2, 1, 0, 1, 2, 0, 2, 1, 0];
const FR = { x: 360, y: 150, w: 1200, h: 675 };
const SRC_CX = [380, 960, 1540], SRC_W = 520, SRC_Y = 520;
const BADGES = [1, 5, 9];
export const S20: S = ({ t }) => {
  const kB = (i: number) => easeInOut(between(t, T.material + 0.2 + i * 0.04, T.material + 1.4 + i * 0.04));
  const kC = (i: number) => easeInOut(between(t, T.recut + 0.4 + i * 0.07, T.recut + 1.8 + i * 0.07));
  const sw = FR.w / NS, sh = FR.h;
  const bw = SRC_W / NS, bh = (SRC_W * 9) / 16;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #15161d 0%, #06070b 100%)" }}>
      <Say text="刚才的梦" x={FR.x} y={FR.y - 66} size={34} spacing={8} align="left" color="rgba(250,246,236,0.7)" o={fade(t, T.test + 0.3, T.material + 0.6, 0.5, 0.4)} />
      {IMGS.map((im, k) => Array.from({ length: NS }, (_, i) => {
        const inA = MIX_A[i] === k, inC = MIX_C[i] === k;
        const b = kB(i), c = kC(i);
        const A = { x: FR.x + i * sw, y: FR.y, w: sw, h: sh };
        const B = { x: SRC_CX[k] - SRC_W / 2 + i * bw, y: SRC_Y - bh / 2, w: bw, h: bh };
        const g1 = inA ? A : B;
        const g2 = inC ? A : B;
        const g = c > 0 ? { x: lerp(B.x, g2.x, c), y: lerp(B.y, g2.y, c), w: lerp(B.w, g2.w, c), h: lerp(B.h, g2.h, c) } : { x: lerp(g1.x, B.x, b), y: lerp(g1.y, B.y, b), w: lerp(g1.w, B.w, b), h: lerp(g1.h, B.h, b) };
        const o = c > 0 ? (inC ? 1 : 1 - c) : inA ? 1 : b;
        if (o <= 0) return null;
        const gap = c > 0 || b < 1 ? 2 : 0;
        return (
          <div key={`${k}-${i}`} style={{ position: "absolute", left: g.x, top: g.y, width: g.w - gap, height: g.h, opacity: o, backgroundImage: `url(${P7(im)})`, backgroundSize: `${g.w * NS}px ${g.h}px`, backgroundPosition: `${-i * g.w}px 0px`, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }} />
        );
      }))}
      {BADGES.map((i, j) => {
        const o = fade(t, T.count + 0.3 + j * 0.5, T.material + 0.3, 0.25, 0.3);
        if (o <= 0) return null;
        return <div key={j} style={{ position: "absolute", left: FR.x + i * sw + sw / 2 - 30, top: FR.y + 40, width: 60, height: 60, borderRadius: "50%", border: "4px solid #d2301f", color: "#fff", fontFamily: FONT_EN, fontSize: 38, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(210,48,31,0.55)", opacity: o, transform: `scale(${1.4 - 0.4 * clamp(o * 2)})` }}>{j + 1}</div>;
      })}
      <Note text="素材" x={960} y={760} o={fade(t, T.material + 1.0, T.recut + 0.5, 0.4, 0.4) * 1} size={40} />
    </AbsoluteFill>
  );
};
