// EP10 S11–S15：情绪不是坏东西（周二还是周三）→ 信 → 观 → 亲手试一下 → 科学能说到哪 → 结尾：门缝里的一封信
import React from "react";
import { AbsoluteFill } from "remotion";
import { T } from "./timing";
import {
  Aside, Bg, between, Big, Brain, C, CalPage, Cam, Caption, clamp, Door, ease, easeInOut, easeOut, Ecg, Envelope, FONT_KAI, FONT_NOTE, ga, Halo, Hand, ia, lerp, Ln, personPath, Src, Stamp, Strip, Svg, wa,
} from "./kit";
import { memGlyph } from "./glyphs";

type S = React.FC<{ t: number }>;

/** 日历翻页：从 t0 开始越翻越快，t1 之后慢下来，t2 停 */
const flips = (t: number, t0: number, t1: number, t2: number) => {
  if (t < t0) return 0;
  const a = Math.min(t, t1) - t0;
  let f = 0.8 * a + 0.32 * a * a; // 越来越快
  if (t > t1) {
    const v1 = 0.8 + 0.64 * (t1 - t0), d = Math.min(t, t2) - t1, D = t2 - t1;
    f += v1 * (d - (d * d) / (2 * D)); // 匀减速到停
  }
  return f;
};

// ───────── S11 “情绪 · 禁止”被拦下 → 一位病人：周二还是周三 → 日历折成一封信 ─────────
export const S11: S = ({ t }) => {
  const stampIn = easeOut(between(t, T.better + 0.3, T.opp));
  const push = easeInOut(between(t, T.opp + 0.05, T.opp + 0.7));
  const stampO = ease(t, T.better + 0.3, T.better + 0.6) * (1 - push);
  const handO = ease(t, T.opp - 0.3, T.opp) * (1 - ease(t, T.opp + 0.6, T.opp + 1.0));
  const brainP = ease(t, T.patient - 0.2, T.patient + 1.4);
  const vm = ease(t, T.vmpfc + 0.9, T.vmpfc + 1.6);
  const morph = ease(t, T.notTrouble - 0.2, T.notTrouble + 0.6);
  const toCenter = ease(t, T.notTrouble + 0.2, T.letter + 0.4);
  const f = flips(t, T.tueWed + 0.3, T.halfHr + 1.4, T.notTrouble - 0.3);
  const n = Math.floor(f), fr = f - n;
  const days = ["周二", "周三"];
  const calO = ease(t, T.tueWed - 0.3, T.tueWed + 0.3) * (1 - morph);
  const timer = easeInOut(between(t, T.tueWed + 0.4, T.halfHr + 1.6)) * (29 * 60 + 41);
  const mm = String(Math.floor(timer / 60)).padStart(2, "0"), ss = String(Math.floor(timer % 60)).padStart(2, "0");
  const lbl = (txt: string, y: number, o: number) => (
    <div style={{ position: "absolute", left: 310, top: y, fontFamily: FONT_NOTE, fontSize: 30, letterSpacing: 3, color: ia(0.8), opacity: o * (1 - morph), whiteSpace: "pre" }}>{txt}</div>
  );
  const CAL = { x: 1430, y: 500 };
  const ex = lerp(CAL.x, 960, easeInOut(toCenter)), ey = lerp(CAL.y, 560, easeInOut(toCenter));
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      {/* 一枚“情绪 · 禁止”的章正要盖下，被一只手拦住 */}
      {stampO > 0 && (
        <div style={{ position: "absolute", left: 960 + 700 * push, top: lerp(160, 470, stampIn), transform: `translate(-50%,-50%) rotate(${-6 + 40 * push}deg) scale(${lerp(1.5, 1, stampIn)})`, opacity: stampO,
          border: `5px solid ${C.warn}`, borderRadius: 10, padding: "10px 34px", fontFamily: '"Noto Serif SC", serif', fontWeight: 700, fontSize: 84, letterSpacing: 12, color: C.warn, filter: "url(#rough)" }}>情绪 · 禁止</div>
      )}
      <Svg>
        <Hand x={lerp(300, 650, ease(t, T.opp - 0.4, T.opp))} y={620} ang={-60} s={1.3} open={1} o={handO} arm={360} />
        <Brain x={700} y={470} s={1.25} p={brainP} vm={vm} o={ease(t, T.patient - 0.2, T.patient + 0.3) * (1 - morph)} />
        {vm > 0 && <text x={700 + 200 * 1.25} y={470 + 50 * 1.25 + 90} textAnchor="middle" fontFamily={FONT_NOTE} fontSize={24} fill={ia(0.6 * vm * (1 - morph))} letterSpacing={2}>受伤的一小块</text>}
      </Svg>
      {lbl("情绪：很淡", 760, ease(t, T.flat, T.flat + 0.4))}
      {lbl("智力测试：正常 ✓", 812, ease(t, T.iq, T.iq + 0.4))}
      {/* 日历：周二 / 周三，越翻越快 */}
      <div style={{ opacity: calO }}>
        <CalPage x={CAL.x} y={CAL.y} w={340} label={days[(n + 1) % 2]} sub="下次见面" />
        <CalPage x={CAL.x} y={CAL.y} w={340} label={days[n % 2]} flip={t > T.tueWed + 0.3 && t < T.notTrouble - 0.3 ? fr : 0} sub="下次见面" />
        <div style={{ position: "absolute", left: CAL.x - 160, width: 320, top: CAL.y + 230, textAlign: "center", fontFamily: '"EB Garamond", "Cormorant Garamond", serif', fontSize: 64, color: C.goldHi, letterSpacing: 4, opacity: ease(t, T.tueWed + 0.2, T.tueWed + 0.6) }}>{mm}:{ss}</div>
      </div>
      {/* 日历折成一封信 */}
      <Svg o={morph}><Envelope x={ex} y={ey} w={lerp(300, 420, toCenter)} glow={toCenter} rot={lerp(-6, 0, toCenter)} /></Svg>
      <Src text="Damasio《笛卡尔的错误》(1994)" o={ease(t, T.patient, T.patient + 0.5) * (1 - morph)} />
      <Aside text="（周二还是周三，这是个问题）" x={1210} y={150} t={t} at={T.halfHr + 0.4} out={T.notTrouble - 0.3} />
      <Aside text="（情绪：我是来送信的，不是来当家的）" x={600} y={860} t={t} at={T.letter + 0.6} out={T.how + 0.4} />
    </AbsoluteFill>
  );
};

// ───────── S12 观：信往上飘，在光里被打开，不被抢走 ─────────
export const HALO_PT = { x: 960, y: 330 };
export const S12: S = ({ t }) => {
  const up = easeInOut(between(t, T.how - 0.3, T.guan + 0.2));
  const ey = lerp(880, 640, up);
  const halo = ease(t, T.how, T.up + 0.6);
  const sparks = ease(t, T.guan - 0.2, T.guan + 0.4) * (1 - ease(t, T.oh + 0.6, T.oh + 1.4));
  const flap = ease(t, T.sees, T.sees + 0.6);
  const word = ease(t, T.oh + 0.1, T.oh + 1.2);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Halo x={HALO_PT.x} y={HALO_PT.y} t={t} r={lerp(180, 360, halo)} o={halo} />
      <div style={{ position: "absolute", left: HALO_PT.x + 300, top: HALO_PT.y - 40, fontFamily: FONT_KAI, fontSize: 64, color: ia(0.92), opacity: ease(t, T.up + 0.4, T.up + 0.9), textShadow: `0 0 20px ${ga(0.6)}` }}>观</div>
      <Svg>
        {/* 情绪的火星：围着信打转，光一动不动 */}
        {sparks > 0 && [...Array(22)].map((_, j) => {
          const a = t * (2 + (j % 5) * 0.4) + j * 0.9, r = 210 + 40 * Math.sin(j * 1.7 + t);
          return <circle key={j} cx={960 + r * Math.cos(a)} cy={ey + 0.45 * r * Math.sin(a)} r={3 + (j % 3)} fill={wa(sparks * 0.85)} filter="url(#g10)" />;
        })}
        <Envelope x={960} y={ey} w={420} flap={flap} glow={0.6 + 0.4 * halo} />
      </Svg>
      {/* 信里出来的一行字：在光里，被看见 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: lerp(ey - 120, 470, word), textAlign: "center", fontFamily: FONT_KAI, fontSize: lerp(40, 76, word), letterSpacing: 10, opacity: Math.min(1, word * 3),
        color: `rgb(${lerp(224, 238, word)},${lerp(100, 231, word)},${lerp(76, 218, word)})`, textShadow: "0 0 24px rgba(5,4,4,0.9)" }}>来了一阵愤怒</div>
    </AbsoluteFill>
  );
};

// ───────── S13 亲手试一下：“我很烦” → “我注意到，有一阵 [烦]” ─────────
export const S13: S = ({ t }) => {
  const noticeK = ease(t, T.notice - 0.1, T.notice + 0.9);
  const back1 = ease(t, T.notice, T.notice + 1.6);
  const back2 = ease(t, T.step, T.stand + 1.0);
  const fig = ease(t, T.step + 0.2, T.step + 1.2);
  const frameP = ease(t, T.notice + 0.4, T.notice + 1.4);
  const glow = ease(t, T.feel, T.feel + 0.8);
  const s = lerp(1, 0.86, back1) * lerp(1, 0.78, back2);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} warm={0.6} />
      <Say6Try t={t} />
      <Cam s={s} oy={480}>
        {/* 第一句：我很烦 */}
        <div style={{ opacity: 1 - noticeK }}>
          <Big text="我很烦" t={t} at={T.dont + 0.2} y={380} size={170} color={C.ivory} />
        </div>
        {/* 换一句：我注意到，有一阵 + 挂起来的“烦” */}
        <div style={{ position: "absolute", left: 340, top: 430, fontFamily: FONT_KAI, fontSize: 92, letterSpacing: "0.08em", color: C.ivory, opacity: noticeK, filter: `blur(${(1 - noticeK) * 6}px)`, whiteSpace: "pre" }}>我注意到，有一阵</div>
        <Svg o={noticeK}>
          <Ln d="M 1270 380 L 1530 380 L 1530 640 L 1270 640 Z" p={frameP} w={3} color={C.goldHi} />
          <Ln d="M 1400 300 L 1300 380 M 1400 300 L 1500 380" p={frameP} w={1.6} color={ga(0.6)} />
          <circle cx={1400} cy={300} r={6} fill={C.goldHi} opacity={frameP} />
          {glow > 0 && <rect x={1250} y={360} width={300} height={300} fill={`rgba(255,226,170,${0.08 * glow})`} filter="url(#g10s)" />}
        </Svg>
        <div style={{ position: "absolute", left: 1270, width: 260, top: 420, textAlign: "center", fontFamily: FONT_KAI, fontSize: 150, color: C.warn, opacity: noticeK, transform: `translateY(${(1 - noticeK) * -60}px) scale(${lerp(1.2, 1, noticeK)})` }}>烦</div>
        {/* 退出来半步：一个小人站在画外，看着那个框 */}
        <Svg o={fig}>
          <path d={personPath(330, 1560, 900)} fill="rgba(10,8,6,0.9)" stroke={C.gold} strokeWidth={2.6} filter="url(#g10)" />
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};
const Say6Try: React.FC<{ t: number }> = ({ t }) => {
  const o = ease(t, T.tryIt, T.tryIt + 0.5) * (1 - ease(t, T.notice + 1.0, T.notice + 1.6));
  return o <= 0 ? null : (
    <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: FONT_KAI, fontSize: 44, letterSpacing: 14, color: C.gold, opacity: o }}>现在，试一下</div>
  );
};

// ───────── S14 科学能说到哪：身体信号 + 过去 → 大脑“猜”；说出名字，警报安静 → 观：今天还说不清 ─────────
export const S14: S = ({ t }) => {
  const inSig = ease(t, T.brainSig - 0.2, T.brainSig + 1.2);
  const inPast = ease(t, T.pastExp - 0.2, T.pastExp + 1.0);
  const guess = ease(t, T.pastExp + 1.1, T.pastExp + 1.6) * (1 - ease(t, T.exp - 0.3, T.exp + 0.2));
  const inputsOut = ease(t, T.exp - 0.3, T.exp + 0.3);
  const amy = ease(t, T.amy - 0.2, T.amy + 0.4);
  const dim = ease(t, T.quiet, T.quiet + 1.2);
  const up = ease(t, T.what - 0.3, T.what + 1.4);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Bg t={t} />
      <Cam s={1} y={lerp(0, 760, up)}>
        <Svg>
          <Ecg x0={0} x1={lerp(0, 660, inSig)} y={600} amp={50} period={240} t={t} speed={260} hot={0.2} o={1 - inputsOut} />
          <Strip x={lerp(1920, 1260, inPast)} y={600} fw={120} n={8} offset={0} o={inPast * (1 - inputsOut)} cell={(i, w, h) => memGlyph(i, w, h)} />
          <Brain x={960} y={560} s={1.35} p={ease(t, T.sci - 0.3, T.sci + 1.4)} amy={amy} amyDim={dim} />
        </Svg>
        <div style={{ position: "absolute", left: 960 - 90, top: 420, width: 180, textAlign: "center", fontFamily: FONT_KAI, fontSize: 120, color: C.goldHi, opacity: guess, transform: `scale(${lerp(1.3, 1, guess)})`, textShadow: `0 0 30px ${ga(0.7)}` }}>猜</div>
        <Caption text="愤怒" x={480} y={330} t={t} at={T.name + 0.6} size={64} color={C.ivory} o={1 - up} />
        {amy > 0 && <div style={{ position: "absolute", left: 960 + 60 * 1.35 + 40, top: 560 + 56 * 1.35 + 30, fontFamily: FONT_NOTE, fontSize: 24, color: ia(0.65 * amy * (1 - up)), letterSpacing: 2 }}>拉警报的那一块</div>}
        {/* 镜头往上：上面那片光 */}
        <Halo x={960} y={-420} t={t} r={300} o={up} />
      </Cam>
      <Src text="Barrett《情绪》(2017)" o={ease(t, T.school, T.school + 0.5) * (1 - ease(t, T.exp - 0.3, T.exp))} />
      <Src text="Lieberman et al., Psychological Science (2007)" o={ease(t, T.exp, T.exp + 0.5) * (1 - up)} />
      <Stamp text="今天还说不清" x={960} y={760} t={t} at={T.noOne + 0.2} size={56} color={C.gold} rot={-4} />
    </AbsoluteFill>
  );
};

// ───────── S15 结尾：门没有摔；门缝里塞出一封信，一只手接住，没有急着拆 ─────────
export const S15: S = ({ t }) => {
  const slide = easeOut(between(t, T.deliver - 0.1, T.deliver + 1.3));
  const take = easeOut(between(t, T.reply - 0.2, T.reply + 1.0));
  const lift = easeInOut(between(t, T.reply + 0.6, T.reply + 1.8));
  const dun = ease(t, T.dunno, T.dunno + 1.0);
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Cam s={lerp(1.0, 1.08, ease(t, T.next, T.dunno + 2))} oy={520}>
        <Bg t={t} />
        <Door x={960} y={400} w={300} h={520} open={0} crack={0.7 + 0.3 * Math.sin(t * 1.3) ** 2} />
        <Svg>
          <Envelope x={960} y={lerp(640, 770, slide) - 50 * lift} w={lerp(220, 300, slide)} glow={0.4 + 0.6 * slide} o={ease(t, T.deliver - 0.1, T.deliver + 0.3)} />
          <Hand x={lerp(1420, 1150, take)} y={lerp(1000, 800, take) - 50 * lift} ang={-150} s={1.2} open={1 - 0.6 * between(t, T.reply + 0.4, T.reply + 0.8)} o={ease(t, T.reply - 0.2, T.reply + 0.2)} arm={360} />
        </Svg>
      </Cam>
      <AbsoluteFill style={{ background: `rgba(5,4,4,${0.55 * dun})` }} />
    </AbsoluteFill>
  );
};
