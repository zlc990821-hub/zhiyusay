// EP05 镜头 12–22（2:18–5:22）。
import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp, easeInOut, easeOut, fade, keyNum, rng } from "../components/anim";
import { FONT_SANS, FONT_SERIF } from "../components/theme";
import { Aside, Cut, Electron, Plate, Words } from "./collage";
import { ASSET, Candle, Credit, Dots, Gauge, Img, Insole, Molecule, PaperNote, Screen, Stamp, Stars } from "./fx";
import { Dust, SlitField } from "./scenesA";
import { T, T_END } from "./timing";

const between = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const FONT_KAI = '"LXGW WenKai", "Noto Serif SC", serif';
export const FONT_LATIN = '"Cormorant Garamond", "Noto Serif SC", serif';

/** 四处乱撞的小分子（光和空气）：n 个，速度 v，seed */
const Swarm: React.FC<{ t: number; n: number; o: number; seed?: number; v?: number; box?: [number, number, number, number]; color?: string; size?: number }> = ({ t, n, o, seed = 9, v = 260, box = [0, 0, 1920, 1080], color = "200,230,255", size = 6 }) => {
  if (o <= 0) return null;
  const r = rng(seed);
  const [x0, y0, w, h] = box;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = r() * w, y = r() * h, a = r() * Math.PI * 2, s = 0.5 + r();
        // 在盒子里来回反弹
        const px = Math.abs(((x + Math.cos(a) * t * v * s) % (2 * w) + 2 * w) % (2 * w) - w), py = Math.abs(((y + Math.sin(a) * t * v * s) % (2 * h) + 2 * h) % (2 * h) - h);
        return <div key={i} style={{ position: "absolute", left: x0 + (w - px), top: y0 + (h - py), width: size * s, height: size * s, borderRadius: "50%", background: `rgba(${color},0.85)`, boxShadow: `0 0 8px rgba(${color},0.8)`, opacity: o }} />;
      })}
    </>
  );
};
/** 撞上物体时的一下闪光 */
const Flashes: React.FC<{ t: number; o: number; seed?: number; rate?: number; box: [number, number, number, number]; big?: number }> = ({ t, o, seed = 21, rate = 14, box, big = 1 }) => {
  if (o <= 0) return null;
  const r = rng(seed);
  const N = 60;
  return (
    <>
      {Array.from({ length: N }, (_, i) => {
        const x = box[0] + r() * box[2], y = box[1] + r() * box[3], ph = r();
        const cyc = ((t * rate) / N + ph) % 1;
        const a = cyc < 0.12 ? 1 - cyc / 0.12 : 0;
        if (a <= 0) return null;
        const R = 18 * big;
        return <div key={i} style={{ position: "absolute", left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,250,235,1) 0%, rgba(255,220,160,0.5) 25%, rgba(255,200,120,0) 60%)", opacity: a * o }} />;
      })}
    </>
  );
};

// ───────── 12  2:18–2:36  维也纳：大分子 + 气体 ─────────
export const S12: React.FC<{ t: number }> = ({ t }) => {
  const gas = between(t, T.gas + 0.4, T.fainter + 3);
  const V = 1 - 0.92 * gas;
  const mx = 300 + ((t - T.y2003) * 260) % 900;
  const ripple = between(t, T.tell + 0.6, T.notLook + 0.2);
  const form = fade(t, T.noEye - 0.2, T.tell + 0.8, 0.4, 0.4);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 45% 50%, #0f2430 0%, #03070a 100%)" }}>
      <div style={{ position: "absolute", left: 1180, top: 250, width: 14, height: 560, background: "repeating-linear-gradient(180deg, #d8cfbd 0 18px, rgba(0,0,0,0) 18px 30px)", opacity: 0.85 }} />
      <Molecule x={mx} y={520} r={62} t={t} o={1 - form * 0.7} />
      <Screen x={1380} y={260} w={420} h={540} n={7000} V={V} shadow={false} />
      <Swarm t={t} n={Math.round(120 * gas)} o={gas} seed={12} v={240} size={5} />
      <Gauge x={240} y={820} r={120} v={0.08 + 0.85 * gas} />
      <Words text="维也纳 · 2003" y={120} size={38} spacing={12} font={FONT_SERIF} o={fade(t, T.y2003 + 0.3, T.noEye, 0.5, 0.4)} color="rgba(240,232,210,0.9)" />
      <Credit text="Hornberger 等，维也纳大学，2003（富勒烯 C₇₀ 的气体退相干实验），示意" o={fade(t, T.y2003 + 0.5, T.noEye, 0.5, 0.3)} />
      {/* 观察者登记表 */}
      <div style={{ position: "absolute", left: 640, top: 250, width: 640, padding: "36px 44px", background: "#f3ecdd", color: "#2b2620", boxShadow: "0 20px 40px rgba(0,0,0,0.5)", transform: `rotate(-2deg) translateY(${(1 - form) * 40}px)`, opacity: form, fontFamily: FONT_SERIF }}>
        <div style={{ fontSize: 40, letterSpacing: 10, borderBottom: "2px solid #2b2620", paddingBottom: 12, marginBottom: 20 }}>观察者登记表</div>
        {[["眼睛", T.noEye + 1.3], ["脑子", T.noEye + 2.3], ["固定住址", T.noAddr + 0.6]].map(([k, at]) => (
          <div key={k as string} style={{ fontSize: 34, margin: "14px 0", display: "flex", justifyContent: "space-between" }}>
            <span>{k as string}</span>
            <span style={{ color: "#a33a2a", opacity: between(t, at as number, (at as number) + 0.2) }}>无</span>
          </div>
        ))}
      </div>
      <PaperNote text="（气体分子：在？）" x={1250} y={170} o={fade(t, T.noAddr + 1.2, T.tell + 0.6, 0.3, 0.3)} rot={3} />
      {/* 撞一下，涟漪传遍全世界 */}
      {ripple > 0 && [0, 1, 2].map((i) => {
        const R = 40 + 2200 * easeOut(clamp(ripple * 1.2 - i * 0.15));
        return <div key={i} style={{ position: "absolute", left: 960 - R, top: 560 - R, width: 2 * R, height: 2 * R, borderRadius: "50%", border: "2px solid rgba(255,220,160,0.7)", opacity: (1 - ripple) * 0.9 + 0.1 }} />;
      })}
    </AbsoluteFill>
  );
};

// ───────── 13  2:36–2:42  不是看，是碰撞，是留下记录 ─────────
export const S13: React.FC<{ t: number }> = ({ t }) => {
  const k = easeInOut(between(t, T.notLook, T.key + 0.8));
  return (
    <AbsoluteFill style={{ background: "#020409" }}>
      <Img src={ASSET("pack/earth_limb.png")} style={{ position: "absolute", width: 3000, height: 3000, left: 960 - 1500, top: 620 - 60 * k, filter: "brightness(1.05)" }} />
      <Words text="不是“看”，" y={240} size={60} spacing={14} font={FONT_SERIF} o={fade(t, T.notLook + 1.6, T.key, 0.5, 0.4)} />
      <Words text="是碰撞，是留下记录。" y={340} size={60} spacing={14} font={FONT_SERIF} o={fade(t, T.collide + 0.1, T.key, 0.5, 0.4)} color="#ffd48a" />
      <Credit text="夜晚地球：NASA Black Marble" />
    </AbsoluteFill>
  );
};

// ───────── 14  2:42–3:01  钥匙：毫无隐私 ─────────
export const S14: React.FC<{ t: number }> = ({ t }) => {
  const ghost = fade(t, T.key + 0.6, T.no + 0.3, 0.5, 0.25);
  const merge = between(t, T.no, T.no + 0.35);
  const rain = between(t, T.every, T.every + 1);
  const paps = between(t, T.privacy, T.privacy + 0.4) * (1 - between(t, T.insole - 0.4, T.insole));
  const flash = paps > 0 && t < T.privacy + 2.2;
  const kx = 1120;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 55% 50%, #2a1420 0%, #0a0509 100%)" }}>
      <AbsoluteFill style={{ background: "linear-gradient(110deg, rgba(255,210,150,0.18) 0%, rgba(255,210,150,0) 50%)" }} />
      {/* 两个口袋里各一把“可能的钥匙” */}
      {[-1, 1].map((s) => (
        <Img key={s} src={ASSET("tex/key.png")} style={{ position: "absolute", width: 560, left: 960 - 280 + s * 330 * (1 - merge), top: 430, opacity: ghost * 0.55, filter: "hue-rotate(170deg) saturate(0.5) brightness(1.3) blur(1px)" }} />
      ))}
      <Img src={ASSET("tex/key.png")} style={{ position: "absolute", width: 620, left: kx - 310 + 120, top: 420, opacity: between(t, T.no, T.no + 0.3) + (t < T.key + 0.6 ? 1 - between(t, T.key, T.key + 0.6) : 0), filter: "drop-shadow(0 20px 24px rgba(0,0,0,0.6)) brightness(1.08) contrast(1.05)" }} />
      <Stamp text="不能" x={960} y={260} t={t} at={T.no + 0.05} size={84} rot={-8} o={1 - between(t, T.other + 1.2, T.big)} />
      <Cut src="cut_L044.png" cx={420} by={900} h={330} t={t} tin={T.other + 0.4} shadow={0.5} opacity={1 - between(t, T.every, T.every + 0.6)} />
      <PaperNote text="你翻的那个：空" x={250} y={470} o={fade(t, T.other + 1.0, T.every, 0.3, 0.3)} rot={-4} size={26} />
      <Swarm t={t} n={90} o={rain} seed={31} v={420} size={5} />
      <Flashes t={t} o={rain} rate={40} box={[860, 460, 560, 200]} />
      {/* 四周探头围观的人 */}
      <Cut src="cut_L043.png" cx={1760} by={1080} h={600} t={t} tin={T.privacy} shadow={0} opacity={paps} />
      <Cut src="cut_L048.png" cx={260} by={1060} h={380} t={t} tin={T.privacy + 0.15} shadow={0} opacity={paps} />
      <Cut src="cut_L036.png" cx={980} by={420} h={330} t={t} tin={T.privacy + 0.3} shadow={0} opacity={paps} />
      {flash && <Flashes t={t} o={1} rate={70} seed={5} box={[0, 0, 1920, 1080]} big={5} />}
      <Credit text="钥匙（15 世纪）：大都会艺术博物馆 CC0" o={fade(t, T.key + 0.3, T.insole, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};

// ───────── 15  3:01–3:10  量子鞋垫 ─────────
export const S15: React.FC<{ t: number }> = ({ t }) => {
  const off = between(t, T.einstein - 0.8, T.einstein);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 50% 55% at 50% 45%, #efe6d4 0%, #b9ab92 70%, #2a241c 100%)" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 30% 40% at 50% 40%, rgba(255,250,235,0.6) 0%, rgba(255,250,235,0) 70%)" }} />
      <Insole x={960} y={560} w={230} />
      <Stamp text="量子" x={960} y={480} t={t} at={T.insole + 1.6} size={62} color="#b8862b" rot={-14} paper />
      <Swarm t={t} n={70} o={between(t, T.times, T.times + 0.8) * (1 - off)} seed={41} v={360} size={5} color="120,150,200" />
      <PaperNote text="确实很量子" x={1240} y={300} o={fade(t, T.quantum + 0.2, T.einstein - 0.5, 0.3, 0.3)} rot={4} />
      <Cut src="cut_L034.png" cx={1540} by={1080} h={420} t={t} tin={T.feet + 0.5} shadow={0} rot={-8} />
      <AbsoluteFill style={{ background: "#05070d", opacity: off * 0.96 }} />
    </AbsoluteFill>
  );
};

// ───────── 16  3:10–3:31  爱因斯坦的月亮 ─────────
export const S16a: React.FC<{ t: number }> = ({ t }) => {
  const walk = clamp((t - T.einstein - 0.5) / (T.walk + 1.2 - T.einstein - 0.5));
  const x = 280 + 300 * easeOut(walk);
  return (
    <AbsoluteFill>
      <Plate src="plate_L011.jpg" t={t - T.einstein} dur={T.today - T.einstein} zoom={[1.0, 1.1]} origin="50% 35%" />
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", inset: 0, transform: `translateY(${walk < 1 ? -Math.abs(Math.sin((t + i) * 6)) * 4 : 0}px)` }}>
          <Cut src="cut_L026.png" cx={x + i * 64} by={600} h={118 - i * 8} flip={i === 1} shadow={0} pop={false} filter="brightness(0.1) saturate(0)" />
        </div>
      ))}
      <PaperNote text="（散步散到一半，开始拷问同事）" x={160} y={380} o={fade(t, T.walk + 1.3, T.believe + 0.5, 0.3, 0.3)} rot={-2} size={26} />
      <Words text="“月亮只有在你看它的时候才存在吗？”" y={120} size={46} spacing={6} font={FONT_SERIF} o={fade(t, T.moonQ + 0.2, T.today + 0.3, 0.5, 0.4)} />
      <Credit text="爱因斯坦与派斯（剪影示意）" o={fade(t, T.walk, T.today, 0.5, 0.3)} />
    </AbsoluteFill>
  );
};
export const S16b: React.FC<{ t: number }> = ({ t }) => {
  const s = keyNum(t, [[T.today, 0.55], [T.eastWest, 0.82]]);
  const term = between(t, T.noNeed, T.eastWest);
  return (
    <AbsoluteFill style={{ background: "#020308" }}>
      <div style={{ position: "absolute", left: 960, top: 540, width: 0, height: 0, transform: `scale(${s})` }}>
        <Img src={ASSET("pack/moon_disc.png")} style={{ position: "absolute", left: -800, top: -800, width: 1600, height: 1600 }} />
        {/* 阳光扫过晨昏线 */}
        <div style={{ position: "absolute", left: -800, top: -800, width: 1600, height: 1600, borderRadius: "50%", background: `linear-gradient(${100}deg, rgba(2,3,8,0) ${20 + 70 * term}%, rgba(2,3,8,0.92) ${45 + 70 * term}%)` }} />
        <Flashes t={t} o={between(t, T.sun, T.sun + 0.6)} rate={22} box={[-560, -560, 1000, 1120]} big={1.6} />
      </div>
      <Words text="不用你看。" y={150} size={66} spacing={18} font={FONT_SERIF} o={fade(t, T.noNeed + 0.1, T.sun + 0.2, 0.4, 0.4)} />
      <PaperNote text="月亮：阳光天天照我，尘埃天天撞我，" x={1150} y={760} o={fade(t, T.sun + 0.2, T.eastWest - 0.2, 0.3, 0.3)} rot={-2} size={28} />
      <PaperNote text="我被看得够够的。" x={1260} y={850} o={fade(t, T.enough + 0.1, T.eastWest - 0.2, 0.3, 0.3)} rot={2} size={34} />
      <Credit text="月球：NASA LRO / SVS CGI Moon Kit" />
    </AbsoluteFill>
  );
};

// ───────── 17  3:31–3:52  王阳明：此花颜色一时明白起来 ─────────
const Paper: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 45%, #efe5cf 0%, #d9caa8 100%)" }}>
    <AbsoluteFill style={{ opacity: 0.35, background: "repeating-linear-gradient(90deg, rgba(120,90,50,0.05) 0 2px, rgba(0,0,0,0) 2px 7px)" }} />
    {children}
  </AbsoluteFill>
);
const Vert: React.FC<{ text: string; x: number; y: number; o: number; size?: number; color?: string }> = ({ text, x, y, o, size = 44, color = "#2b2018" }) =>
  o <= 0 ? null : <div style={{ position: "absolute", left: x, top: y, writingMode: "vertical-rl", fontFamily: FONT_KAI, fontSize: size, letterSpacing: size * 0.28, color, opacity: o, filter: `blur(${(1 - o) * 4}px)` }}>{text}</div>;
export const S17a: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Plate src="plate_L023.jpg" t={t - T.eastWest} dur={T.wang - T.eastWest + 1} zoom={[1.0, 1.08]} pan={[30, 0, -30, 0]} />
  </AbsoluteFill>
);
export const S17b: React.FC<{ t: number }> = ({ t }) => {
  const ink = easeInOut(between(t, T.wang, T.wang + 3));
  const up = easeInOut(between(t, T.wang, T.wangSaid));
  return (
    <Paper>
      <div style={{ position: "absolute", left: 960 - 280, top: -740 * up, width: 560, height: 1820, WebkitMaskImage: `radial-gradient(circle at 50% ${30 + 40 * up}%, black ${ink * 120}%, transparent ${ink * 140}%)`, maskImage: `radial-gradient(circle at 50% ${30 + 40 * up}%, black ${ink * 120}%, transparent ${ink * 140}%)` }}>
        <Img src={ASSET("tex/scholar_plum.jpg")} style={{ width: 560, height: 1820, filter: "contrast(1.05)", mixBlendMode: "multiply" }} />
      </div>
      <Vert text="这花自开自落" x={1320} y={200} o={fade(t, T.flower + 0.2, T.wangSaid, 0.6, 0.4)} size={48} />
      <Vert text="于我心亦何相关" x={1250} y={240} o={fade(t, T.flower + 1.4, T.wangSaid, 0.6, 0.4)} size={48} />
      <Credit text="宋人《雪中观梅》（13 世纪）：大都会艺术博物馆 CC0" dark o={fade(t, T.wang + 0.3, T.wangSaid, 0.5, 0.3)} />
    </Paper>
  );
};
export const S17c: React.FC<{ t: number }> = ({ t }) => {
  const dull = between(t, T.q1 + 1.0, T.q1 + 3);
  const bloom = easeOut(between(t, T.q2 + 1.4, T.q2 + 4.6));
  const pan = easeInOut(between(t, T.wangSaid, T.berk));
  return (
    <Paper>
      <div style={{ position: "absolute", left: 420, top: 20 - 110 * pan, width: 520 }}>
        <Img src={ASSET("tex/plum_wangmian.jpg")} style={{ width: 520, display: "block", filter: `grayscale(${dull * (1 - bloom)}) brightness(${1 - 0.25 * dull * (1 - bloom)}) contrast(${1 - 0.2 * dull * (1 - bloom)})`, mixBlendMode: "multiply" }} />
        {/* 颜色从中心一圈圈“明白起来” */}
        {bloom > 0 && bloom < 1 && <div style={{ position: "absolute", left: 210 - 700 * bloom, top: 760 - 700 * bloom, width: 1400 * bloom, height: 1400 * bloom, borderRadius: "50%", boxShadow: `0 0 60px 30px rgba(255,220,150,${0.35 * (1 - bloom)})` }} />}
      </div>
      <Vert text="你未看此花时" x={1460} y={130} o={fade(t, T.q1 + 0.1, T.berk, 0.6, 0.4)} />
      <Vert text="此花与汝心同归于寂" x={1390} y={130} o={fade(t, T.q1 + 1.3, T.berk, 0.6, 0.4)} />
      <Vert text="你来看此花时" x={1260} y={130} o={fade(t, T.q2 + 0.1, T.berk, 0.6, 0.4)} />
      <Vert text="则此花颜色一时明白起来" x={1190} y={130} o={fade(t, T.q2 + 1.3, T.berk, 0.6, 0.4)} color="#7a2a1a" />
      <Vert text="《传习录》" x={1100} y={700} o={fade(t, T.q2 + 2, T.berk, 0.6, 0.4)} size={28} color="#5a4a3a" />
      <div style={{ position: "absolute", left: 1088, top: 880, width: 66, height: 66, border: "4px solid #b03a28", color: "#b03a28", fontFamily: FONT_KAI, fontSize: 26, lineHeight: "29px", textAlign: "center", opacity: between(t, T.q2 + 2.6, T.q2 + 2.9), filter: "url(#rough)" }}>阳明</div>
      <Credit text="王冕《香雪断桥》（14 世纪）：大都会艺术博物馆 CC0" dark o={fade(t, T.wangSaid + 0.3, T.berk, 0.5, 0.3)} />
    </Paper>
  );
};

// ───────── 18  3:52–3:57  贝克莱 ─────────
export const S18: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 60% at 50% 55%, #1c140c 0%, #050302 100%)" }}>
    <Cut src="cut_L037.png" cx={960} by={1010} h={560} shadow={0} pop={false} filter="brightness(0.75)" opacity={0.9} />
    <Candle x={960} y={790} s={0.8} t={t} />
    <Words text="Esse est percipi." y={140} size={64} spacing={4} font={FONT_LATIN} weight={400} o={fade(t, T.berk + 0.6, T.phys, 0.6, 0.4)} color="rgba(250,236,205,0.95)" />
    <Words text="存在，就是被感知。" y={240} size={44} spacing={14} font={FONT_SERIF} o={fade(t, T.esse, T.phys, 0.5, 0.4)} />
    <Words text="乔治·贝克莱 · 1710" y={318} size={26} spacing={8} font={FONT_SERIF} o={fade(t, T.berk + 1.2, T.phys, 0.6, 0.4)} color="rgba(240,226,190,0.7)" />
  </AbsoluteFill>
);

// ───────── 19  3:57–4:25  花在不在 / 花美不美；没人看的时候世界还在吗 ─────────
export const S19a: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Plate src="plate_L003.jpg" t={t - T.phys} dur={T.same - T.phys} zoom={[1.0, 1.1]} origin="50% 70%" />
    <Swarm t={t} n={50} o={fade(t, T.lit, T.another + 0.5, 0.6, 0.6)} seed={51} v={200} size={5} color="255,225,160" />
    <Words text="花在不在，不归你管。" y={140} size={56} spacing={12} font={FONT_SERIF} o={fade(t, T.notYours + 0.2, T.same, 0.5, 0.4)} />
    <Words text="花美不美，归你管。" y={230} size={56} spacing={12} font={FONT_SERIF} o={fade(t, T.beauty + 0.2, T.same, 0.5, 0.4)} color="#ffd48a" />
    <PaperNote text="心学 ≠ 物理" x={1400} y={720} o={fade(t, T.heart + 0.3, T.same, 0.3, 0.3)} rot={-3} />
  </AbsoluteFill>
);
export const S19b: React.FC<{ t: number }> = ({ t }) => {
  const rise = easeOut(between(t, T.same, T.world));
  const cliff = between(t, T.world - 0.3, T.world + 0.6);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - cliff }}>
        <Paper>
          <Img src={ASSET("tex/landscape_fankuan.jpg")} style={{ position: "absolute", left: 960 - 330, top: 120, width: 660, mixBlendMode: "multiply" }} />
          <div style={{ position: "absolute", left: 1020, top: 420 - 230 * rise, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, #fffaf0 0%, #f6ead0 60%, rgba(246,234,208,0) 72%)", boxShadow: "0 0 50px 18px rgba(255,240,205,0.45)", opacity: 0.95 * clamp(rise * 3) }} />
          <Credit text="宋人《仿范宽山水》（12 世纪初）：大都会艺术博物馆 CC0" dark />
        </Paper>
      </div>
      {/* 悬崖外是透明的空白——放进夜空 */}
      <AbsoluteFill style={{ opacity: cliff, background: "radial-gradient(ellipse at 70% 40%, #0d1838 0%, #03050c 100%)" }}>
        <Stars t={t} n={360} seed={71} />
        <Img src={ASSET("pack/cut_L040.png")} style={{ position: "absolute", left: 0, top: -40, height: 1160 }} />
        <Words text="没人看的时候，世界还在吗？" x={980} y={460} size={50} spacing={10} font={FONT_SERIF} o={between(t, T.world + 0.4, T.world + 1.2)} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────── 20  4:25–4:53  解开了一半；塌缩 / 多世界；感谢这一支的你 ─────────
export const S20a: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 50% 50%, #233c74 0%, #0b1534 100%)" }}>
    <Cut src="cut_L055.png" cx={960} by={900} h={620} t={t} tin={T.solved + 0.2} shadow={0.5} rot={-6} />
    <Words text="解开了吗？" y={110} size={60} spacing={16} font={FONT_SERIF} o={fade(t, T.solved + 0.4, T.knew, 0.4, 0.3)} />
    <Stamp text="一半" x={1420} y={320} t={t} at={T.half2 + 0.4} size={90} rot={10} />
  </AbsoluteFill>
);
export const S20b: React.FC<{ t: number }> = ({ t }) => {
  const mark = between(t, T.here + 1.2, T.here + 1.8);
  return (
    <AbsoluteFill>
      <SlitField t={t} n={7000} V={1} flying={false} dark={0.5} />
      <div style={{ position: "absolute", left: 1180 + 10 + 0.47 * 470 + 0.12 * 470, top: 300 + 10 + 0.38 * 360, width: 0, height: 0, opacity: mark }}>
        <div style={{ position: "absolute", left: -26, top: -26, width: 52, height: 52, borderRadius: "50%", border: "3px solid #ffd48a", boxShadow: "0 0 14px #ffbf6b" }} />
        <div style={{ position: "absolute", left: 34, top: -60, fontFamily: FONT_SERIF, fontSize: 34, color: "#ffd48a", whiteSpace: "nowrap" }}>这儿？</div>
      </div>
      <div style={{ position: "absolute", left: 1180 + 10 + 0.5 * 470 - 0.1 * 470, top: 300 + 10 + 0.62 * 360, width: 0, height: 0, opacity: between(t, T.here + 2.3, T.here + 2.8) }}>
        <div style={{ position: "absolute", left: -22, top: -22, width: 44, height: 44, borderRadius: "50%", border: "3px dashed rgba(160,210,240,0.9)" }} />
        <div style={{ position: "absolute", left: -140, top: 26, fontFamily: FONT_SERIF, fontSize: 30, color: "rgba(170,215,240,0.95)", whiteSpace: "nowrap" }}>那儿？</div>
      </div>
    </AbsoluteFill>
  );
};
export const S20c: React.FC<{ t: number }> = ({ t }) => {
  const swirl = between(t, T.collapse, T.all);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${-8 * swirl}deg) scale(${1.05 + 0.25 * swirl})` }}>
        <Plate src="plate_L027.jpg" t={0} dur={1} zoom={[1, 1]} />
      </div>
      <Electron x={960} y={560} r={10 + 6 * swirl} glow={1 + swirl} t={t} wave={1 - swirl} />
      <PaperNote text="说法一：塌缩" x={140} y={150} o={fade(t, T.collapse + 0.3, T.all, 0.3, 0.3)} rot={-3} />
    </AbsoluteFill>
  );
};
export const S20d: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Plate src="plate_L025.jpg" t={t - T.all} dur={T.otherW - T.all} zoom={[1.15, 1.0]} />
    <PaperNote text="说法二：多世界" x={140} y={150} o={fade(t, T.all + 0.3, T.otherW, 0.3, 0.3)} rot={2} />
  </AbsoluteFill>
);
export const S20e: React.FC<{ t: number }> = ({ t }) => {
  const sw = easeInOut(between(t, T.swipe + 0.6, T.swipe + 1.2));
  return (
    <AbsoluteFill>
      <Plate src="plate_L017.jpg" t={t - T.otherW} dur={T.argue - T.otherW} zoom={[1.0, 1.12]} origin="52% 46%" />
      {/* 另一支世界里的你：在电脑上把这期视频划走 */}
      <div style={{ position: "absolute", left: 1290, top: 520, width: 380 }}>
        <Cut src="cut_L047.png" cx={190} by={360} h={330} t={t} tin={T.swipe - 0.4} shadow={0.4} />
        <div style={{ position: "absolute", left: 52, top: 78, width: 172, height: 126, overflow: "hidden", opacity: between(t, T.swipe, T.swipe + 0.2) }}>
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${-130 * sw}px)`, background: "linear-gradient(160deg, #0d2a5c, #1d3e7a)" }}>
            <div style={{ position: "absolute", left: 60, top: 46, width: 52, height: 36, background: "#0b0f18", border: "1px solid rgba(255,255,255,0.3)" }} />
            <div style={{ position: "absolute", left: 82, top: 60, width: 6, height: 6, borderRadius: "50%", background: "#ffd48a" }} />
          </div>
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${130 * (1 - sw)}px)`, background: "linear-gradient(160deg, #c84a6a, #f0a060)" }} />
        </div>
      </div>
      <Words text="感谢这一支的你。" y={150} size={60} spacing={14} font={FONT_SERIF} o={fade(t, T.thanks + 0.1, T.argue, 0.4, 0.3)} color="#fff6e6" />
      <PaperNote text="（另一支的你：？）" x={1300} y={420} o={fade(t, T.thanks + 0.8, T.argue, 0.3, 0.3)} rot={-3} />
    </AbsoluteFill>
  );
};
export const S20f: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#151515" }}>
    <div style={{ position: "absolute", inset: 0, transform: `rotate(${2 * (t - T.argue)}deg) scale(1.15)` }}>
      <Plate src="plate_L032.jpg" t={0} dur={1} zoom={[1, 1]} filter="grayscale(1) contrast(1.05)" />
      <div style={{ position: "absolute", left: 470, top: 130, width: 980, height: 700, background: "linear-gradient(170deg, #f3ecdd, #e2d8c4)", boxShadow: "0 4px 12px rgba(0,0,0,0.25)", fontFamily: FONT_KAI, color: "#2b2620" }}>
        {[["塌缩？", 120, 120, -6], ["多世界？", 560, 170, 4], ["退相干", 170, 380, 3], ["隐变量？", 600, 430, -5], ["……", 420, 560, 0]].map(([w, x, y, r]) => (
          <div key={w as string} style={{ position: "absolute", left: x as number, top: y as number, fontSize: 64, transform: `rotate(${r}deg)`, opacity: 0.85 }}>{w as string}</div>
        ))}
      </div>
    </div>
    <Stamp text="还在争" x={960} y={540} t={t} at={T.argue + 1.4} size={96} rot={-6} />
    <Words text="一百年了" y={140} size={44} spacing={16} font={FONT_SERIF} o={fade(t, T.argue + 0.3, T.back, 0.4, 0.3)} />
  </AbsoluteFill>
);

// ───────── 21–22  4:53–5:22  回到屏幕；继续探索 ─────────
export const S21: React.FC<{ t: number }> = ({ t }) => {
  const push = easeInOut(between(t, T.each, T.so - 0.3));
  const words = fade(t, T.so, T.dust, 0.4, 0.4);
  const half = between(t, T.right, T.right + 0.6), wrong = between(t, T.wrong, T.wrong + 0.6);
  const beam = between(t, T.dust - 0.2, T.dust + 1.4);
  return (
    <AbsoluteFill style={{ background: "#04060c" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${1 + 2.6 * push})`, transformOrigin: "1426px 466px", opacity: Math.max(0, 1 - 0.75 * words - beam * 0.7) }}>
        <SlitField t={t} n={7000} V={1} flying={false} dark={0.6} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontFamily: FONT_SERIF, fontSize: 80, letterSpacing: 16, opacity: words }}>
        <span style={{ color: wrong > 0 ? `rgba(${250 - 90 * wrong},${244 - 30 * wrong},${230 + 20 * wrong},${1 - 0.45 * wrong})` : "#faf4e6", textDecoration: wrong > 0.5 ? "line-through" : undefined, textDecorationColor: "rgba(160,210,240,0.8)" }}>你一看，</span>
        <span style={{ color: half > 0 ? `rgb(255,${244 - 32 * half},${230 - 92 * half})` : "#faf4e6", textShadow: `0 0 ${24 * half}px rgba(255,200,110,0.6)` }}>现实就变了。</span>
      </div>
      <Words text="对的一半：观察，确实改变了结果" y={500} size={34} spacing={6} font={FONT_SERIF} o={fade(t, T.right + 0.4, T.dust, 0.4, 0.4)} color="#ffd48a" />
      <Words text="错的一半：观察者，不需要是你" y={566} size={34} spacing={6} font={FONT_SERIF} o={fade(t, T.wrong + 0.4, T.dust, 0.4, 0.4)} color="rgba(170,215,240,0.95)" />
      {beam > 0 && <div style={{ position: "absolute", left: 760, top: -200, width: 420, height: 1600, transform: "rotate(-22deg)", transformOrigin: "50% 0", background: "linear-gradient(90deg, rgba(255,214,150,0) 0%, rgba(255,226,170,0.26) 50%, rgba(255,214,150,0) 100%)", filter: "blur(6px)", mixBlendMode: "screen", opacity: beam }} />}
      <Dust x={1210} y={640} t={t} o={beam} s={1.4} />
    </AbsoluteFill>
  );
};
export const S22: React.FC<{ t: number }> = ({ t }) => {
  const back = easeInOut(between(t, T.whyThis, T.explore + 1));
  const next = fade(t, T.explore + 3.2, T_END + 3.2, 0.8, 0.5);
  return (
    <AbsoluteFill style={{ background: "#020308" }}>
      {/* 屏上的亮点拉远，变成满天星 */}
      <div style={{ position: "absolute", inset: 0, transform: `scale(${1.6 - 1.25 * back})`, transformOrigin: "50% 50%", opacity: 0.85 * (1 - clamp(back * 1.6 - 0.3)) }}>
        <Dots w={1920} h={1080} n={3600} V={1} seed={91} size={0.55} maxN={3600} />
      </div>
      <Stars t={t} n={520} seed={92} o={clamp(back * 1.4 - 0.2)} scale={1.25 - 0.25 * back} />
      <Dust x={960} y={540} t={t} o={1 - between(t, T.whyThis, T.whyThis + 2)} s={1.4} />
      <Words text="不知道，" y={380} size={52} spacing={18} font={FONT_SERIF} o={fade(t, T.dunno, T.explore + 2.6, 0.5, 0.6)} color="rgba(240,232,210,0.85)" />
      <Words text="继续探索。" y={470} size={84} spacing={26} font={FONT_SERIF} o={fade(t, T.explore + 0.1, T.explore + 2.9, 0.6, 0.6)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 440, textAlign: "center", opacity: next }}>
        <div style={{ fontFamily: FONT_SANS, fontSize: 28, letterSpacing: 10, color: "rgba(240,226,190,0.8)" }}>下一期</div>
        <div style={{ fontFamily: FONT_SERIF, fontSize: 60, letterSpacing: 12, color: "#faf4e6", marginTop: 18 }}>宇宙，会不会是一台计算机？</div>
      </div>
    </AbsoluteFill>
  );
};
