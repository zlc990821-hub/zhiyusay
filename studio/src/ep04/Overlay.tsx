// EP04 screen-space layer: diagrams, cards, photos, type. Colours switch to ink when the frame is xuan paper.
import React from "react";
import { AbsoluteFill } from "remotion";
import { clamp, easeInOut, easeOut, fade, rng } from "../components/anim";
import { FONT_SANS, FONT_SERIF } from "../components/theme";
import { ImageCard } from "../stylec/ImageCard";
import { BALL_R, FS, panelOf, PANEL, PRINTS, footZoom } from "./particles";
import { T, T_FWD1, T_IMPACT, T_LEAP, T_NEXT, T_REV0 } from "./timing";

const W = 1920, H = 1080, CX = 960;
const GOLD = "#f2c94c", TEXT = "#f4f1ea", DIM = "rgba(244,241,234,0.62)";
const INK = "#1b1a18", INK_GOLD = "#7a5a22", SEAL = "#a8322a";
const A = (p: string) => `EP04_时间/assets/${p}`;

type Pal = { text: string; gold: string; dim: string; halo: string };
export const palette = (paper: number): Pal => paper > 0.5
  ? { text: INK, gold: INK_GOLD, dim: "rgba(27,26,24,0.62)", halo: "0 0 14px rgba(214,199,171,0.95), 0 0 4px rgba(214,199,171,0.9)" }
  : { text: TEXT, gold: GOLD, dim: DIM, halo: "0 0 24px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.8)" };

const Txt: React.FC<{ x: number; y: number; a: number; size?: number; color: string; serif?: boolean; weight?: number; halo?: string; ls?: number; children: React.ReactNode; italic?: boolean }> =
  ({ x, y, a, size = 30, color, serif, weight = 500, halo, ls = 3, children, italic }) => a <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", whiteSpace: "nowrap", opacity: a, fontFamily: serif ? FONT_SERIF : FONT_SANS, fontWeight: weight, fontSize: size, letterSpacing: ls, color, textShadow: halo, fontStyle: italic ? "italic" : undefined }}>{children}</div>
  );

/** characters appear one by one, de-blurring */
const Reveal: React.FC<{ t: number; at: number; text: string; step?: number }> = ({ t, at, text, step = 0.07 }) => (
  <>{Array.from(text).map((ch, i) => { const p = easeOut(clamp((t - at - i * step) / 0.45)); return <span key={i} style={{ opacity: p, filter: `blur(${(1 - p) * 8}px)` }}>{ch}</span>; })}</>
);

const Big: React.FC<{ t: number; lines: [string, number][]; out: number; size?: number; pal: Pal; gold?: boolean; y?: number }> = ({ t, lines, out, size = 84, pal, gold, y = 0.5 }) => {
  const o = clamp((out - t) / 0.6);
  if (t < lines[0][1] - 0.1 || o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: H * y, transform: "translateY(-50%)", display: "flex", flexDirection: "column", gap: 22, alignItems: "center", opacity: o }}>
      {lines.map(([txt, a]) => (
        <div key={txt} style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: size, letterSpacing: size * 0.16, color: gold ? pal.gold : pal.text, textShadow: pal.halo }}><Reveal t={t} at={a} text={txt} /></div>
      ))}
    </div>
  );
};

// ───────── time-direction indicator (正放 / 倒放) ─────────
const Direction: React.FC<{ t: number }> = ({ t }) => {
  const segs: [number, number][] = [[T_IMPACT + 0.3, T.say - 0.4], [T.say - 0.2, T.same], [T.hit - 0.2, T.cantTell - 0.5]];
  const o = Math.max(...segs.map(([a, b]) => fade(t, a, b, 0.4, 0.4)));
  if (o <= 0) return null;
  const rev = (t > T_REV0 - 0.15 && t < T_LEAP + 0.3) || (t > T.say - 0.3 && t < T.why - 0.35) || (t > T.back - 0.05 && t < T.cantTell);
  const slow = t > T.say - 0.3 && t < T.why - 0.35;
  return (
    <div style={{ position: "absolute", top: 64, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o * 0.85 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: FONT_SANS, fontSize: 24, letterSpacing: 4, color: rev ? "#ffb36b" : "rgba(235,225,205,0.8)" }}>
        <svg width="220" height="20" viewBox="0 0 220 20">
          <line x1="10" y1="10" x2="210" y2="10" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
          <g transform={`translate(110 10) scale(${rev ? -1 : 1} 1)`}><path d="M -14 -8 L 10 0 L -14 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /></g>
        </svg>
        <span>{rev ? (slow ? "倒放 · 慢放" : "倒放") : "正放"}</span>
      </div>
    </div>
  );
};

// ───────── cold open: the laws the reversed film does NOT break ─────────
const LAWS: [string, number, number][] = [["牛顿运动定律", 330, 0], ["能量守恒", 330, 1], ["动量守恒", 1590, 0], ["流体力学方程", 1590, 1]];
const Laws: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, T.which - 0.2, T.why - 0.1, 0.5, 0.5);
  if (o <= 0) return null;
  return (
    <>
      {LAWS.map(([name, x, row], k) => {
        const a = T.which + k * 0.75, chk = easeOut(clamp((t - a - 0.5) / 0.4)), rev = fade(t, T.book + 0.3 + k * 0.2, 99, 0.5, 0.5);
        const y = 430 + row * 170;
        return (
          <div key={name} style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", textAlign: "center", opacity: o * easeOut(clamp((t - a) / 0.4)) }}>
            <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 38, letterSpacing: 4, color: TEXT, textShadow: "0 0 20px rgba(0,0,0,0.9)" }}>{name}</div>
            <svg width="44" height="40" viewBox="0 0 44 40" style={{ marginTop: 8 }}>
              <path d="M 6 21 L 17 32 L 38 8" fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" strokeDashoffset={60 * (1 - chk)} style={{ filter: "drop-shadow(0 0 6px rgba(242,201,76,0.8))" }} />
            </svg>
            <div style={{ fontFamily: FONT_SANS, fontSize: 22, letterSpacing: 3, color: DIM, opacity: rev }}>倒过来，照样成立</div>
          </div>
        );
      })}
    </>
  );
};

// ───────── title ─────────
const Title: React.FC<{ t: number }> = ({ t }) => {
  const a = clamp((t - T.title + 0.1) / 1.2) * clamp((T.balls - 0.3 - t) / 0.7);
  if (a <= 0) return null;
  const e = easeOut(clamp((t - T.title + 0.1) / 1.4));
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: H * 0.6, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: a }}>
      <div style={{ fontFamily: FONT_SERIF, fontWeight: 500, fontSize: 30, letterSpacing: 10, color: GOLD, marginBottom: 26, transform: `translateY(${(1 - e) * 10}px)`, textShadow: "0 0 18px rgba(242,201,76,0.45)" }}>天元纪元 · 第4期</div>
      <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 104, letterSpacing: 6, color: TEXT, filter: `blur(${(1 - e) * 6}px)`, textShadow: "0 0 40px rgba(0,0,0,0.8)" }}>时间，为什么只能向前？</div>
      <div style={{ width: 420 * easeOut(clamp((t - T.title - 0.5) / 1.0)), height: 1.5, background: GOLD, marginTop: 30, opacity: 0.8 }} />
    </div>
  );
};

// ───────── billiards: film panels ─────────
const Billiards: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, T.balls - 0.3, T.laws + 0.9, 0.8, 0.7);
  if (o <= 0) return null;
  const split = T.cantTell - 0.4, reveal = T.cantTell + 1.7;
  const draw = easeInOut(clamp((t - T.balls + 0.3) / 1.2));
  return (
    <svg width={W} height={H} style={{ position: "absolute", opacity: o }}>
      {[0, 1].map((p) => {
        const pn = panelOf(t, p as 0 | 1);
        if (pn.a <= 0.01) return null;
        const hw = PANEL.hw * pn.s, hh = PANEL.hh * pn.s, x0 = pn.cx - hw, y0 = pn.cy - hh;
        const per = 4 * (hw + hh);
        let label = "";
        if (t < split) label = t > T.back - 0.05 ? "倒放" : t > T.hit - 0.3 ? "正放" : "";
        else label = t < reveal ? (p === 0 ? "A" : "B") : p === 0 ? "倒放" : "正放";
        const isRev = label === "倒放";
        const holes = Math.floor((2 * hw) / 46);
        return (
          <g key={p} opacity={pn.a}>
            <rect x={x0} y={y0} width={2 * hw} height={2 * hh} rx={10} fill="rgba(8,10,16,0.35)" stroke={GOLD} strokeOpacity={0.7} strokeWidth={1.6} strokeDasharray={per} strokeDashoffset={per * (1 - draw)} />
            {Array.from({ length: holes }, (_, k) => (
              <g key={k} opacity={0.35 * draw}>
                <rect x={x0 + 18 + k * 46} y={y0 - 26} width={20} height={12} rx={3} fill="none" stroke={GOLD} strokeWidth={1.2} />
                <rect x={x0 + 18 + k * 46} y={y0 + 2 * hh + 14} width={20} height={12} rx={3} fill="none" stroke={GOLD} strokeWidth={1.2} />
              </g>
            ))}
            {label && (
              <text x={pn.cx} y={y0 - 50} textAnchor="middle" fontFamily={FONT_SANS} fontSize={label.length === 1 ? 38 : 30} letterSpacing={4} fill={label.length === 1 ? TEXT : isRev ? "#ffb36b" : "rgba(235,225,205,0.85)"}>
                {label}{label.length === 1 && t > T.cantTell ? " ?" : ""}
              </text>
            )}
          </g>
        );
      })}
      <circle cx={-100} cy={-100} r={BALL_R} />
    </svg>
  );
};

// ───────── laws are blind to the direction of time ─────────
const Frac: React.FC<{ top: React.ReactNode; bot: React.ReactNode }> = ({ top, bot }) => (
  <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", verticalAlign: "middle", margin: "0 10px" }}>
    <span style={{ padding: "0 6px" }}>{top}</span><span style={{ alignSelf: "stretch", height: 3, background: "currentColor" }} /><span style={{ padding: "0 6px" }}>{bot}</span>
  </span>
);
const Laws2: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, T.laws + 0.6, T.notIn - 0.1, 0.7, 0.6);
  if (o <= 0) return null;
  const sub = easeOut(clamp((t - T.dir - 0.1) / 0.6)), same = easeOut(clamp((t - T.dir - 1.0) / 0.6));
  const neg = (s: string) => <span style={{ color: "#ffb36b" }}>{s}</span>;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", opacity: o, fontFamily: FONT_SERIF, color: TEXT, textShadow: "0 0 24px rgba(0,0,0,0.9)" }}>
      <div style={{ fontSize: 26, letterSpacing: 6, color: DIM, fontFamily: FONT_SANS, marginBottom: 26 }}>牛顿第二定律</div>
      <div style={{ fontSize: 76, fontStyle: "italic", letterSpacing: 2 }}>
        F = m <Frac top={<>d²x</>} bot={sub > 0.5 ? <>d({neg("−t")})²</> : <>dt²</>} />
      </div>
      <div style={{ marginTop: 40, fontSize: 32, fontFamily: FONT_SANS, letterSpacing: 4, opacity: sub }}>把时间倒过来：t → {neg("−t")}</div>
      <div style={{ marginTop: 18, fontSize: 32, fontFamily: FONT_SANS, letterSpacing: 4, color: GOLD, opacity: same }}>(−dt)² = dt²，方程一模一样</div>
    </div>
  );
};

// ───────── the deck ─────────
const SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const CW = 100, CH = 140, GX = 13, COLS_X0 = CX - (GX * CW + (GX - 1) * 16) / 2 + CW / 2;
const slot = (k: number) => ({ x: COLS_X0 + (k % GX) * (CW + 16), y: 270 + Math.floor(k / GX) * (CH + 22) });
const perm = (seed: number) => { const r = rng(seed), p = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; };
const P1 = perm(7);
const posOf = (perm: number[]) => { const inv = new Array(52); perm.forEach((card, k) => (inv[card] = k)); return inv as number[]; };
const INV1 = posOf(P1);
const Card: React.FC<{ id: number; x: number; y: number; rot: number; s: number; a: number; glow?: number }> = ({ id, x, y, rot, s, a, glow = 0 }) => {
  const suit = Math.floor(id / 13), red = suit === 1 || suit === 2;
  const col = red ? "#ff9a7a" : "#f2d48a";
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={a}>
      <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx={9} fill="rgba(12,13,20,0.85)" stroke={GOLD} strokeWidth={1.4} strokeOpacity={0.75 + 0.25 * glow} style={glow > 0 ? { filter: `drop-shadow(0 0 ${8 * glow}px rgba(242,201,76,0.9))` } : undefined} />
      <text x={-CW / 2 + 10} y={-CH / 2 + 28} fontFamily={FONT_SERIF} fontWeight={700} fontSize={24} fill={col}>{RANKS[id % 13]}</text>
      <text x={0} y={14} textAnchor="middle" fontFamily={FONT_SANS} fontSize={44} fill={col}>{SUITS[suit]}</text>
    </g>
  );
};
const Deck: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, T.deck - 0.1, T.onePath + 0.2, 0.6, 0.3);
  if (o <= 0) return null;
  const nShuf = t > T.life ? Math.floor((t - T.life) / 0.3) : -1;
  const collapse = easeInOut(clamp((t - T.noBan - 0.2) / 1.2));
  const dim = 1 - 0.92 * fade(t, T.num - 0.1, T.life + 0.2, 0.5, 0.5);
  const cards = Array.from({ length: 52 }, (_, id) => {
    const stack = { x: CX + (id - 26) * 0.6, y: 500 - (id - 26) * 0.4 };
    const sorted = slot(id);
    const deal = easeInOut(clamp((t - T.order - id * 0.025) / 0.9));
    let x = stack.x + (sorted.x - stack.x) * deal, y = stack.y + (sorted.y - stack.y) * deal, rot = 0;
    const sh = easeInOut(clamp((t - T.shuf - (id % 13) * 0.03) / 1.1));
    if (sh > 0) {
      const tg = slot(INV1[id]);
      x += (tg.x - x) * sh; y += (tg.y - y) * sh - Math.sin(Math.PI * sh) * 90; rot = Math.sin(Math.PI * sh) * (((id * 37) % 11) - 5) * 3;
    }
    if (nShuf >= 0) { // reshuffle again and again
      const k = nShuf, u = easeInOut(clamp(((t - T.life) - k * 0.3) / 0.22));
      const from = k === 0 ? slot(INV1[id]) : slot(posOf(perm(100 + k - 1))[id]), to = slot(posOf(perm(100 + k))[id]);
      x = from.x + (to.x - from.x) * u; y = from.y + (to.y - from.y) * u - Math.sin(Math.PI * u) * 40; rot = 0;
    }
    if (collapse > 0) { x += (CX - x) * collapse; y += (540 - y) * collapse; }
    const glow = fade(t, T.one, T.shuf, 0.3, 0.4);
    return <Card key={id} id={id} x={x} y={y} rot={rot} s={1 - 0.9 * collapse} a={dim} glow={glow} />;
  });
  return (
    <svg width={W} height={H} style={{ position: "absolute", opacity: o }}>
      {cards}
    </svg>
  );
};
const DIGITS = "80658175170943878571660636856403766975289505440883277824000000000000";
const DeckText: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => {
  const one = fade(t, T.one + 0.1, T.shuf, 0.4, 0.4);
  const num = fade(t, T.num - 0.1, T.life + 0.1, 0.4, 0.5);
  const typed = Math.floor(clamp((t - T.num) / 1.4) * DIGITS.length);
  const cmp = easeOut(clamp((t - T.earth) / 1.0));
  const life = fade(t, T.life + 0.2, T.noBan + 0.2, 0.4, 0.4);
  const n = t > T.life ? Math.floor(Math.pow(10, Math.min(6, (t - T.life) * 1.6))) : 0;
  const bar = (len: number, label: string, val: React.ReactNode, y: number, c: string) => (
    <div style={{ position: "absolute", left: 300, top: y, width: 1320 }}>
      <div style={{ fontFamily: FONT_SANS, fontSize: 26, letterSpacing: 3, color: pal.dim, marginBottom: 10 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ width: len * cmp, height: 16, borderRadius: 8, background: c, boxShadow: `0 0 18px ${c}` }} />
        <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 40, color: pal.text, opacity: cmp }}>{val}</div>
      </div>
    </div>
  );
  return (
    <>
      <Txt x={CX} y={120} a={one} size={34} color={pal.gold} serif weight={700} halo={pal.halo} ls={6}>整整齐齐的顺序：只有 1 种</Txt>
      {num > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", opacity: num }}>
          <div style={{ fontFamily: FONT_SANS, fontSize: 28, letterSpacing: 4, color: pal.dim }}>52 张牌，乱的排法</div>
          <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 110, color: pal.gold, textShadow: "0 0 30px rgba(242,201,76,0.45)", marginTop: 6 }}>8 × 10<sup style={{ fontSize: 60 }}>67</sup></div>
          <div style={{ fontFamily: "monospace", fontSize: 30, letterSpacing: 1, color: pal.dim, marginTop: 4 }}>{DIGITS.slice(0, typed)}<span style={{ opacity: 0 }}>{DIGITS.slice(typed)}</span></div>
          {cmp > 0 && <div style={{ position: "relative", height: 300, marginTop: 30 }}>
            {bar(1240 * 68 / 68, "一副牌的排法（68 位数）", <>8×10<sup>67</sup></>, 0, GOLD)}
            {bar(1240 * 51 / 68, "地球上的原子（约 51 位数）", <>约 10<sup>50</sup></>, 120, "#7fb2ff")}
          </div>}
        </div>
      )}
      {life > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center", opacity: life, fontFamily: FONT_SANS, letterSpacing: 4, color: pal.text, textShadow: pal.halo }}>
          <span style={{ fontSize: 30 }}>已洗 <b style={{ fontFamily: "monospace", color: pal.gold, fontSize: 36 }}>{n.toLocaleString("en-US")}</b> 次</span>
          <span style={{ fontSize: 30, marginLeft: 60 }}>洗回新牌 <b style={{ fontFamily: "monospace", color: "#ffb36b", fontSize: 36 }}>0</b> 次</span>
        </div>
      )}
    </>
  );
};

// one tidy path vs countless messy ones
const FanText: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => (
  <>
    <Txt x={230} y={490} a={fade(t, T.onePath + 0.6, T.ink - 0.3, 0.5, 0.5)} size={34} color={pal.gold} serif weight={700} halo={pal.halo}>整齐</Txt>
    <Txt x={230} y={540 + 50} a={fade(t, T.onePath + 0.8, T.ink - 0.3, 0.5, 0.5)} size={24} color={pal.dim} halo={pal.halo}>1 条路</Txt>
    <Txt x={1760} y={200} a={fade(t, T.many + 0.8, T.ink - 0.3, 0.5, 0.5)} size={34} color={pal.gold} serif weight={700} halo={pal.halo}>乱</Txt>
    <Txt x={1760} y={250} a={fade(t, T.many + 1.0, T.ink - 0.3, 0.5, 0.5)} size={24} color={pal.dim} halo={pal.halo}>数不清的路</Txt>
  </>
);

// ───────── entropy ─────────
const Entropy: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => (
  <>
    <Txt x={CX} y={800} a={fade(t, T.shang + 0.4, T.boltz - 0.3, 0.6, 0.5)} size={30} color={pal.dim} halo={pal.halo} ls={6}>熵 = 乱的方式有多少</Txt>
  </>
);

// ───────── Boltzmann & Loschmidt ─────────
const Boltz: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => {
  const bx = t < T.losch ? CX : CX - 330 * easeInOut(clamp((t - T.losch) / 0.9));
  const dimP = 1 - 0.9 * fade(t, T.step - 0.2, T.ans + 0.2, 0.6, 0.6);
  const ansX = CX - 330 + 0 * dimP;
  const showB = t < T.ans ? 1 : 1;
  void showB;
  const chain = fade(t, T.step, T.ans - 0.1, 0.6, 0.6);
  const q = easeOut(clamp((t - T.how - 0.4) / 0.6)), pulse = t > T.hitk ? 1 + 0.08 * Math.sin((t - T.hitk) * 9) : 1;
  const formula = fade(t, T.ans + 0.5, T.howSmall - 0.1, 0.8, 0.6);
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", opacity: dimP }}>
        <ImageCard t={t} src={A("boltzmann_1902.jpg")} p={{ cx: t < T.ans ? bx : ansX, cy: 450, w: 360, aspect: 2048 / 1632 }} develop={T.boltz + 0.2} out={T.howSmall - 0.1} credit="玻尔兹曼（1902）· 公有领域" />
      </svg>
      <Txt x={t < T.ans ? bx : ansX} y={770} a={fade(t, T.boltz + 0.8, T.howSmall - 0.1, 0.6, 0.6) * dimP} size={30} color={pal.text} serif weight={700} halo={pal.halo}>玻尔兹曼（1844–1906）</Txt>
      {/* Loschmidt: no free portrait found — a nameplate with his question */}
      <div style={{ position: "absolute", left: CX + 330, top: 450, transform: "translate(-50%,-50%)", opacity: fade(t, T.losch + 0.3, T.ans - 0.1, 0.7, 0.6) * dimP, textAlign: "center" }}>
        <div style={{ width: 360, height: 450, border: `1.5px solid ${GOLD}`, borderRadius: 4, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, background: "rgba(8,10,16,0.5)" }}>
          <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 40, color: TEXT, letterSpacing: 4 }}>洛施密特</div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 24, color: DIM, letterSpacing: 3 }}>1821–1895 · 维也纳</div>
          <div style={{ width: 120, height: 1, background: GOLD, opacity: 0.7 }} />
          <div style={{ fontFamily: FONT_SANS, fontSize: 24, color: DIM, letterSpacing: 3 }}>可逆性佯谬（1876）</div>
        </div>
      </div>
      {chain > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", opacity: chain }}>
          {Array.from({ length: 5 }, (_, k) => {
            const x = 420 + k * 210, a = easeOut(clamp((t - T.step - 0.2 - k * 0.3) / 0.4));
            return (
              <g key={k} opacity={a} transform={`translate(${x} 470)`}>
                <circle r={52} fill="rgba(8,10,16,0.6)" stroke={GOLD} strokeWidth={1.5} />
                <path d="M -26 -8 L 26 -8 M 18 -16 L 26 -8 L 18 0 M 26 10 L -26 10 M -18 2 L -26 10 L -18 18" fill="none" stroke={TEXT} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                {k < 4 && <line x1={56} y1={0} x2={154} y2={0} stroke={GOLD} strokeOpacity={0.5} strokeDasharray="4 6" />}
              </g>
            );
          })}
          <g opacity={easeOut(clamp((t - T.how) / 0.5))} transform="translate(1500 470)">
            <line x1={-120} y1={0} x2={0} y2={0} stroke={GOLD} strokeWidth={4} /><path d="M -14 -14 L 4 0 L -14 14" fill="none" stroke={GOLD} strokeWidth={4} />
            <text x={60} y={14} fontFamily={FONT_SERIF} fontWeight={700} fontSize={44} fill={TEXT}>熵 ↑</text>
          </g>
          <text x={CX} y={360} textAnchor="middle" fontFamily={FONT_SANS} fontSize={26} letterSpacing={4} fill={DIM} opacity={easeOut(clamp((t - T.step - 0.1) / 0.5))}>每一步：正着、倒着都成立</text>
          <text x={1440} y={640} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={700} fontSize={120 * pulse} fill="#ffb36b" opacity={q} style={{ filter: "drop-shadow(0 0 16px rgba(255,160,90,0.7))" }}>?</text>
        </svg>
      )}
      {formula > 0 && (
        <div style={{ position: "absolute", left: CX + 330, top: 440, transform: "translate(-50%,-50%)", textAlign: "center", opacity: formula }}>
          <div style={{ fontFamily: FONT_SERIF, fontSize: 96, fontStyle: "italic", color: GOLD, textShadow: "0 0 30px rgba(242,201,76,0.5)" }}>S = k log W</div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 24, letterSpacing: 3, color: DIM, marginTop: 18 }}>W：乱的方式有多少 · 刻在玻尔兹曼的墓碑上</div>
        </div>
      )}
      <Txt x={1480} y={470} a={fade(t, T.sun + 0.8, T.tail - 0.2, 0.6, 0.5)} size={24} color={DIM} halo={pal.halo}>太阳：约 50 亿年后熄灭</Txt>
    </>
  );
};

// ───────── the new deck again (fanned, sorted) ─────────
const NewDeck: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, T.shuffle - 0.2, T.uni + 0.7, 0.4, 0.5);
  if (o <= 0) return null;
  const open = easeOut(clamp((t - T.shuffle) / 1.4)), close = easeInOut(clamp((t - T.uni + 0.7) / 0.9));
  const glow = fade(t, T.first + 0.3, T.uni, 0.5, 0.5);
  return (
    <svg width={W} height={H} style={{ position: "absolute", opacity: o }}>
      {Array.from({ length: 52 }, (_, id) => {
        const ang = (id - 25.5) * 1.6 * open * (1 - close);
        const r = 700, rad = (ang * Math.PI) / 180;
        const x = CX + Math.sin(rad) * r, y = 1200 - Math.cos(rad) * r;
        const s = (0.35 + 0.65 * open) * (1 - 0.1 * close);
        return <Card key={id} id={id} x={x} y={y} rot={ang} s={s} a={1} glow={glow} />;
      })}
    </svg>
  );
};

// ───────── universe ─────────
const Universe: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => (
  <>
    <Txt x={CX} y={130} a={fade(t, T.uni + 0.7, T.even + 1.2, 0.6, 0.6)} size={40} color={pal.gold} serif weight={700} halo={pal.halo} ls={8}>138 亿年前</Txt>
    <Txt x={CX} y={120} a={fade(t, T.ripple + 0.2, T.grav - 0.1, 0.6, 0.5)} size={30} color={pal.text} halo={pal.halo}>起伏：约十万分之一</Txt>
    <Txt x={CX} y={170} a={fade(t, T.ep1, T.grav - 0.1, 0.5, 0.5)} size={22} color={pal.dim} halo={pal.halo}>↩ 第1期讲过的数字</Txt>
    <Txt x={CX} y={130} a={fade(t, T.grav + 0.2, T.since + 0.4, 0.6, 0.6)} size={36} color={pal.gold} serif weight={700} halo={pal.halo} ls={6}>对引力来说：均匀 = 整齐 = 低熵</Txt>
  </>
);

// ───────── Confucius (paper) ─────────
const Vertical: React.FC<{ t: number; at: number; text: string; x: number; y: number; size: number; color: string; a?: number; step?: number }> = ({ t, at, text, x, y, size, color, a = 1, step = 0.12 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translateX(-50%)", writingMode: "vertical-rl", fontFamily: FONT_SERIF, fontWeight: 700, fontSize: size, letterSpacing: size * 0.22, color, opacity: a, textShadow: "0 0 10px rgba(214,199,171,0.9)" }}>
    <Reveal t={t} at={at} text={text} step={step} />
  </div>
);
const Seal: React.FC<{ x: number; y: number; a: number; text: string }> = ({ x, y, a, text }) => a <= 0 ? null : (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,0)", opacity: a, border: `2px solid ${SEAL}`, color: SEAL, padding: "6px 4px", fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 20, writingMode: "vertical-rl", letterSpacing: 4, borderRadius: 3 }}>{text}</div>
);
const Confucius: React.FC<{ t: number }> = ({ t }) => {
  const qa = fade(t, T.quote - 0.2, T.why2 + 0.4, 0.3, 0.7);
  const lbl = (txt: string, x: number, y: number, a0: number, a1: number, big = true) => (
    <Txt x={x} y={y} a={fade(t, a0, a1, 0.6, 0.6)} size={big ? 34 : 24} color={big ? INK : "rgba(27,26,24,0.7)"} serif={big} weight={big ? 700 : 500} halo="0 0 12px rgba(214,199,171,0.95)">{txt}</Txt>
  );
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", mixBlendMode: "multiply" }}>
        <ImageCard t={t} src={A("confucius_life_met60773.jpg")} p={{ cx: 620, cy: 420, w: 430, aspect: 1396 / (0.53 * 2000) }} crop={[0.25, 0.78]} develop={T.conf + 0.5} out={T.why2 + 0.3} frame={false} dur={1.4} />
      </svg>
      <Txt x={620} y={735} a={fade(t, T.conf + 1.0, T.why2 + 0.3, 0.8, 0.6)} size={18} color="rgba(27,26,24,0.6)" halo="none" ls={1}>《孔子生平》图册（局部）· 大都会艺术博物馆 · CC0</Txt>
      <Vertical t={t} at={T.quote} text="逝者如斯夫" x={1330} y={150} size={70} color={INK} a={qa} />
      <Vertical t={t} at={T.quote + 1.2} text="不舍昼夜" x={1210} y={240} size={70} color={INK} a={qa} />
      <Seal x={1110} y={500} a={qa * easeOut(clamp((t - T.quote - 2.2) / 0.5))} text="论语·子罕" />
      {lbl("高处", 260, 330, T.drop2 - 0.4, T.tdrop + 0.2)}
      {lbl("低处", 1560, 740, T.drop2 - 0.2, T.tdrop + 0.2)}
      {lbl("新牌 · 低熵", 300, 330, T.tdrop + 0.4, T.today + 2.4)}
      {lbl("今天 · 高熵", 1520, 740, T.today, T.today + 2.4)}
    </>
  );
};

// ───────── footprints ─────────
const footPath = "M -48 -25 A 30 25 0 1 0 -48 25 A 30 25 0 1 0 -48 -25 Z M 30 -28 A 30 30 0 1 1 30 32 A 30 30 0 1 1 30 -28 Z";
const Beach: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => {
  const fz = footZoom(t);
  const ghost = fade(t, T.tomorrow + 0.4, T.stepIn - 0.8, 0.6, 0.5);
  const strike = easeOut(clamp((t - T.tomorrow - 1.6) / 0.5));
  const arrow = fade(t, T.record + 1.2, T.memory, 0.6, 0.5);
  return (
    <>
      <Txt x={430} y={380} a={fade(t, T.someone + 0.2, T.tomorrow + 0.3, 0.5, 0.5)} size={28} color={pal.gold} halo={pal.halo}>← 刚才有人走过</Txt>
      {ghost > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", opacity: ghost }}>
          {[6, 7].map((k) => (
            <g key={k} transform={`translate(${330 + k * 210} ${540 + (k % 2 ? 70 : -70)}) rotate(${(k % 2 ? 0.06 : -0.06) * 57}) scale(${FS})`} fill="none" stroke={GOLD} strokeWidth={1.3} strokeDasharray="4 5" opacity={0.85}>
              <ellipse cx={-48} cy={0} rx={30} ry={25} /><ellipse cx={-5} cy={-4} rx={40} ry={20} /><ellipse cx={30} cy={2} rx={30} ry={30} />
              {Array.from({ length: 5 }, (_, j) => <circle key={j} cx={70 - Math.abs(j - 1) * 5 - j * 2} cy={-22 + j * 11.5} r={j === 0 ? 10 : 7 - j * 0.6} />)}
            </g>
          ))}
          <text x={1690} y={380} textAnchor="middle" fontFamily={FONT_SANS} fontSize={30} letterSpacing={4} fill={GOLD}>明天的脚印？</text>
          <line x1={1570} y1={370} x2={1570 + 240 * strike} y2={370} stroke="#ffb36b" strokeWidth={3} />
        </svg>
      )}
      <Txt x={CX + 300} y={300} a={fade(t, T.up, T.record + 0.8, 0.4, 0.5) * fz.e} size={46} color={pal.gold} serif weight={700} halo={pal.halo}>熵 ↑</Txt>
      {arrow > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", opacity: arrow }}>
          <line x1={250} y1={760} x2={1560} y2={760} stroke={GOLD} strokeWidth={2} />
          <path d="M 1544 748 L 1564 760 L 1544 772" fill="none" stroke={GOLD} strokeWidth={2.5} />
          <text x={905} y={810} textAnchor="middle" fontFamily={FONT_SANS} fontSize={28} letterSpacing={4} fill={TEXT}>熵增加的方向 = 留下记录的方向</text>
        </svg>
      )}
    </>
  );
};

// ───────── Einstein & Besso ─────────
const LETTER: [string, string][] = [["“他比我早一步，", "l1"], ["离开了这个奇怪的世界。", "l1b"], ["这没什么。", "l2"], ["对我们这些虔诚的物理学家来说，", "l3"], ["过去、现在和未来的分别，", "l4"], ["只是一种顽固的幻觉。”", "l5"]];
const Einstein: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => {
  const atOf: Record<string, number> = { l1: T.l1, l1b: T.l1 + 1.5, l2: T.l2, l3: T.l3, l4: T.l4, l5: T.l5 };
  const ex = t < T.month ? 560 : 560 + 400 * easeInOut(clamp((t - T.month) / 1.0));
  const gray = t > T.month ? easeOut(clamp((t - T.month - 0.4) / 1.4)) : 0;
  const lo = fade(t, T.l1 - 0.3, T.month + 0.1, 0.5, 0.7);
  return (
    <>
      <Txt x={CX} y={110} a={fade(t, T.y1955, T.letter + 0.2, 0.6, 0.6)} size={40} color={pal.gold} serif weight={700} halo={pal.halo} ls={8}>1955 年 3 月</Txt>
      <div style={{ position: "absolute", left: CX, top: 480, transform: "translate(-50%,-50%)", opacity: fade(t, T.besso + 0.2, T.letter + 0.4, 0.7, 0.6), textAlign: "center" }}>
        <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 52, color: TEXT, letterSpacing: 6, textShadow: pal.halo }}>米凯莱·贝索</div>
        <div style={{ fontFamily: FONT_SANS, fontSize: 26, color: DIM, letterSpacing: 4, marginTop: 14 }}>1873–1955 · 爱因斯坦的老朋友</div>
        <div style={{ width: 180, height: 1, background: GOLD, margin: "22px auto 0", opacity: 0.7 }} />
        <div style={{ fontFamily: FONT_SANS, fontSize: 24, color: DIM, letterSpacing: 4, marginTop: 18 }}>1955 年 3 月 15 日去世</div>
      </div>
      <svg width={W} height={H} style={{ position: "absolute", opacity: 1 - 0.55 * gray }}>
        <ImageCard t={t} src={A("einstein_turner1947.jpg")} p={{ cx: ex, cy: 480, w: 420, aspect: 2560 / 1920 }} develop={T.letter + 0.2} out={T.rel + 0.6} credit="爱因斯坦（1947）· O. J. Turner 摄 · 美国国会图书馆 · 无已知版权限制" />
      </svg>
      {lo > 0 && (
        <div style={{ position: "absolute", left: 960, top: 230, width: 820, opacity: lo }}>
          {LETTER.map(([line, k]) => {
            const p = easeOut(clamp((t - atOf[k]) / 0.6));
            const key = line.includes("幻觉");
            return <div key={k} style={{ fontFamily: FONT_SERIF, fontWeight: key ? 700 : 500, fontSize: 44, lineHeight: 1.75, letterSpacing: 3, color: key ? GOLD : TEXT, opacity: p, filter: `blur(${(1 - p) * 6}px)`, textShadow: "0 0 20px rgba(0,0,0,0.85)" }}>{line}</div>;
          })}
          <div style={{ fontFamily: FONT_SANS, fontSize: 22, letterSpacing: 2, color: DIM, marginTop: 22 }}>—— 爱因斯坦致贝索家人的信，1955 年 3 月 21 日（中译）</div>
        </div>
      )}
      <Txt x={ex} y={800} a={fade(t, T.month + 0.8, T.rel + 0.4, 0.6, 0.5)} size={30} color={pal.text} serif weight={700} halo={pal.halo}>1955 年 4 月 18 日</Txt>
    </>
  );
};

// ───────── relativity of simultaneity → the block universe → a book ─────────
const Spacetime: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => {
  const o = fade(t, T.rel + 0.8, T.seng - 0.4, 0.8, 0.6);
  if (o <= 0) return null;
  const O = [CX, 500], Ax = 560, Bx = 1360;
  const axes = easeInOut(clamp((t - T.rel - 0.8) / 1.2));
  const flash = (t0: number) => { const d = t - t0; return d < 0 ? 0 : Math.exp(-d * 2.2) + 0.25; };
  const fA = flash(T.simul + 0.6), fB = flash(T.simul + 0.6);
  const now1 = easeOut(clamp((t - T.simul - 1.0) / 0.8));
  const tilt = easeInOut(clamp((t - T.obs - 0.2) / 1.2)) * 0.26;
  const fanA = easeInOut(clamp((t - T.noNow) / 1.6));
  const slices = easeInOut(clamp((t - T.all - 0.2) / 1.6));
  const book = easeInOut(clamp((t - T.bookP) / 1.4));
  const page = easeOut(clamp((t - T.page - 0.2) / 0.8));
  const lineAt = (slope: number, op: number, c = GOLD, w = 2, key?: string) => (
    <line key={key} x1={O[0] - 760} y1={O[1] + slope * 760} x2={O[0] + 760} y2={O[1] - slope * 760} stroke={c} strokeWidth={w} opacity={op} />
  );
  const diag = 1 - slices;
  return (
    <svg width={W} height={H} style={{ position: "absolute", opacity: o }}>
      <defs><radialGradient id="flash"><stop offset="0" stopColor="#fff6dc" /><stop offset="0.35" stopColor="#f2c94c" stopOpacity="0.8" /><stop offset="1" stopColor="#f2c94c" stopOpacity="0" /></radialGradient></defs>
      <g opacity={diag * (1 - book)}>
        <line x1={300} y1={860} x2={300 + 1320 * axes} y2={860} stroke={TEXT} strokeOpacity={0.5} strokeWidth={1.5} />
        <line x1={300} y1={860} x2={300} y2={860 - 700 * axes} stroke={TEXT} strokeOpacity={0.5} strokeWidth={1.5} />
        <text x={1630} y={900} textAnchor="end" fontFamily={FONT_SANS} fontSize={24} fill={DIM} opacity={axes}>空间 →</text>
        <text x={270} y={170} textAnchor="end" fontFamily={FONT_SANS} fontSize={24} fill={DIM} opacity={axes} style={{ writingMode: "vertical-rl" }}>时间</text>
        {[Ax, Bx].map((x, k) => (
          <g key={k}>
            <circle cx={x} cy={O[1]} r={60 * (k ? fB : fA)} fill="url(#flash)" opacity={Math.min(1, k ? fB : fA)} />
            <circle cx={x} cy={O[1]} r={7} fill={TEXT} opacity={t > T.simul + 0.6 ? 1 : 0} />
            <text x={x} y={O[1] + 58} textAnchor="middle" fontFamily={FONT_SANS} fontSize={26} fill={TEXT} opacity={t > T.simul + 0.7 ? 1 : 0}>{k ? "B 处闪光" : "A 处闪光"}</text>
          </g>
        ))}
        {lineAt(0, now1 * (1 - 0.6 * fanA), GOLD, 2.5)}
        <text x={O[0] - 740} y={O[1] - 16} fontFamily={FONT_SANS} fontSize={24} fill={GOLD} opacity={now1 * (1 - fanA)}>静止的人的“现在”：同时</text>
        {tilt > 0 && lineAt(tilt, 1 - 0.6 * fanA, "#7fb2ff", 2.5)}
        <text x={O[0] + 300} y={O[1] - tilt * 300 - 70} fontFamily={FONT_SANS} fontSize={24} fill="#7fb2ff" opacity={clamp(tilt / 0.2) * (1 - fanA)}>运动的人的“现在”：B 先于 A</text>
        {fanA > 0 && Array.from({ length: 13 }, (_, k) => lineAt((k - 6) * 0.06 * fanA, 0.35 * fanA, k % 2 ? "#7fb2ff" : GOLD, 1.5, `f${k}`))}
      </g>
      {/* the block: every "now" at once, stacked like slices */}
      <g opacity={slices * (1 - book)}>
        {Array.from({ length: 15 }, (_, k) => { const y = 200 + k * 46; return <line key={k} x1={360} y1={y} x2={1560} y2={y} stroke={k === 7 ? GOLD : TEXT} strokeOpacity={k === 7 ? 0.9 : 0.35} strokeWidth={k === 7 ? 2.5 : 1.2} />; })}
        <text x={1600} y={220} fontFamily={FONT_SANS} fontSize={26} fill={DIM}>未来</text>
        <text x={1600} y={530} fontFamily={FONT_SANS} fontSize={26} fill={GOLD}>现在</text>
        <text x={1600} y={850} fontFamily={FONT_SANS} fontSize={26} fill={DIM}>过去</text>
      </g>
      {/* …a book whose every page is already printed */}
      {book > 0 && (
        <g opacity={book}>
          {Array.from({ length: 14 }, (_, k) => {
            const side = k < 7 ? -1 : 1, j = k < 7 ? k : k - 7, off = j * 5;
            const x0 = CX, top = 300 - off * 0.3, bot = 800 - off * 0.3, w = 560 - j * 6;
            const d = `M ${x0} ${bot} Q ${x0 + side * w * 0.5} ${bot + 30} ${x0 + side * w} ${bot - 10 - off} L ${x0 + side * w} ${top - 10 - off} Q ${x0 + side * w * 0.5} ${top + 30} ${x0} ${top} Z`;
            return <path key={k} d={d} fill="rgba(10,12,18,0.55)" stroke={TEXT} strokeOpacity={0.18 + 0.03 * j} strokeWidth={1} />;
          })}
          {[-1, 1].map((side) => (
            <path key={side} d={`M ${CX} 800 Q ${CX + side * 280} 830 ${CX + side * 560} 790 L ${CX + side * 560} 290 Q ${CX + side * 280} 330 ${CX} 300 Z`}
              fill={side === 1 ? `rgba(242,201,76,${0.06 + 0.1 * page})` : "rgba(10,12,18,0.7)"} stroke={side === 1 ? GOLD : TEXT} strokeOpacity={side === 1 ? 0.5 + 0.5 * page : 0.4} strokeWidth={side === 1 ? 2 : 1.2}
              style={side === 1 && page > 0 ? { filter: `drop-shadow(0 0 ${14 * page}px rgba(242,201,76,0.8))` } : undefined} />
          ))}
          {Array.from({ length: 9 }, (_, k) => [-1, 1].map((side) => (
            <line key={`${k}${side}`} x1={CX + side * 70} y1={370 + k * 44} x2={CX + side * (480 - (k % 3) * 40)} y2={370 + k * 44 - side * 0} stroke={side === 1 ? GOLD : TEXT} strokeOpacity={side === 1 ? 0.25 + 0.35 * page : 0.15} strokeWidth={3} strokeLinecap="round" />
          )))}
          <text x={CX - 300} y={250} textAnchor="middle" fontFamily={FONT_SANS} fontSize={28} fill={DIM}>← 过去的页</text>
          <text x={CX + 300} y={250} textAnchor="middle" fontFamily={FONT_SANS} fontSize={28} fill={GOLD} opacity={page}>你正读到的这一页</text>
        </g>
      )}
    </svg>
  );
};

// ───────── Sengzhao (paper) ─────────
const Sengzhao: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, T.seng + 0.6, T.argue + 2.2, 0.6, 0.6);
  const jh = fade(t, T.jh - 0.2, T.argue + 2.2, 0.3, 0.6);
  const tl = fade(t, T.apart, T.argue + 2.0, 0.6, 0.6), ln = easeInOut(clamp((t - T.apart - 0.2) / 1.2));
  const halo = "0 0 12px rgba(214,199,171,0.95)";
  return (
    <>
      <Txt x={CX} y={230} a={fade(t, T.seng + 0.6, T.jh - 0.4, 0.6, 0.5)} size={44} color={INK} serif weight={700} halo={halo} ls={8}>僧肇（384–414）</Txt>
      <Txt x={CX} y={300} a={fade(t, T.seng + 1.2, T.jh - 0.4, 0.6, 0.5)} size={26} color="rgba(27,26,24,0.7)" halo={halo}>《肇论 · 物不迁论》</Txt>
      <Vertical t={t} at={T.opp + 0.3} text="逝者如斯夫" x={380} y={200} size={46} color="rgba(27,26,24,0.45)" a={fade(t, T.opp + 0.2, T.argue + 2.2, 0.5, 0.6)} step={0.06} />
      <Txt x={380} y={160} a={fade(t, T.opp + 0.2, T.argue + 2.2, 0.5, 0.6)} size={22} color="rgba(27,26,24,0.55)" halo={halo}>孔子</Txt>
      <Vertical t={t} at={T.jh} text="江河竞注而不流" x={1540} y={150} size={74} color={INK} a={jh} step={0.16} />
      <Seal x={1430} y={640} a={jh * easeOut(clamp((t - T.jh - 1.6) / 0.5))} text="物不迁论" />
      {tl > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", opacity: tl }}>
          <line x1={560} y1={300} x2={560 + 800 * ln} y2={300} stroke={INK} strokeWidth={2} />
          <circle cx={560} cy={300} r={7} fill={INK} /><circle cx={1360} cy={300} r={7} fill={INK} opacity={ln} />
          <text x={560} y={260} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={700} fontSize={30} fill={INK}>僧肇 · 约 400 年</text>
          <text x={1360} y={260} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={700} fontSize={30} fill={INK} opacity={ln}>爱因斯坦 · 1955 年</text>
          <text x={CX} y={345} textAnchor="middle" fontFamily={FONT_SANS} fontSize={24} fill="rgba(27,26,24,0.7)" opacity={ln}>相隔约 1500 年</text>
        </svg>
      )}
      <Txt x={CX} y={160} a={fade(t, T.argue + 0.2, T.argue + 2.2, 0.5, 0.5)} size={26} color="rgba(27,26,24,0.7)" halo={halo}>“时间在流”还是“一切都在”？——至今仍在争论</Txt>
      {void a}
    </>
  );
};

// ───────── ending ─────────
const Ending: React.FC<{ t: number; pal: Pal }> = ({ t, pal }) => (
  <>
    <svg width={W} height={H} style={{ position: "absolute" }}>
      <ImageCard t={t} src={A("augustine_beach_met770481.jpg")} p={{ cx: CX, cy: 470, w: 400, aspect: 3459 / 2441 }} develop={T.aug0 + 0.4} out={T.today2 + 0.8} dur={1.4} credit="J. 内夫斯《圣奥古斯丁在海边》约 1640–60 · 大都会艺术博物馆 · CC0" />
    </svg>
    <Txt x={CX} y={110} a={fade(t, T.q1 + 0.2, T.today2 + 0.6, 0.8, 0.6)} size={34} color={pal.gold} serif italic halo={pal.halo} ls={2}>Quid est ergo tempus?</Txt>
    <Txt x={CX + 420} y={330} a={fade(t, T.aug + 0.1, T.today2 + 0.6, 0.6, 0.6)} size={28} color={pal.text} serif weight={700} halo={pal.halo}>奥古斯丁</Txt>
    <Txt x={CX + 420} y={375} a={fade(t, T.aug + 0.4, T.today2 + 0.6, 0.6, 0.6)} size={22} color={pal.dim} halo={pal.halo}>354–430 · 《忏悔录》卷十一</Txt>
    <Big t={t} lines={[["不知道，", T.dunno], ["所以，继续探索。", T.explore]]} out={T_NEXT - 0.2} pal={pal} size={80} />
    {t > T_NEXT - 0.3 && (() => {
      const a = easeOut(clamp((t - T_NEXT) / 0.9));
      return (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: a }}>
          <div style={{ fontFamily: FONT_SERIF, fontWeight: 500, fontSize: 30, letterSpacing: 10, color: GOLD }}>下一期</div>
          <div style={{ width: 300 * a, height: 1.5, background: GOLD, margin: "24px 0 30px", opacity: 0.8 }} />
          <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 66, letterSpacing: 4, color: TEXT, textShadow: "0 0 30px rgba(0,0,0,0.9)" }}><Reveal t={t} at={T_NEXT + 0.2} text="量子力学里，“观察”到底改变了什么？" step={0.045} /></div>
        </div>
      );
    })()}
  </>
);

export const Overlay: React.FC<{ t: number; paper: number }> = ({ t, paper }) => {
  const pal = palette(paper);
  return (
    <AbsoluteFill>
      {t < T.balls && <><Direction t={t} /><Laws t={t} /><Title t={t} /></>}
      {t > T.balls - 1 && t < T.deck && <><Direction t={t} /><Billiards t={t} /><Laws2 t={t} /><Big t={t} lines={[["时间的方向，不在定律里。", T.notIn]]} out={T.where - 0.1} pal={pal} size={64} /></>}
      {t > T.deck - 1 && t < T.ink + 1 && <><Deck t={t} /><DeckText t={t} pal={pal} /><FanText t={t} pal={pal} /></>}
      {t > T.shang - 1 && t < T.tail + 1 && <><Entropy t={t} pal={pal} /><Boltz t={t} pal={pal} /></>}
      {t > T.shuffle - 1 && t < T.conf && <><NewDeck t={t} /><Universe t={t} pal={pal} /></>}
      {t > T.conf - 1 && t < T.more + 1 && <Confucius t={t} />}
      {t > T.more && t < T.flow + 2 && <Beach t={t} pal={pal} />}
      {t > T.flow && t < T.seng + 1 && <><Einstein t={t} pal={pal} /><Spacetime t={t} pal={pal} /></>}
      {t > T.seng - 1 && t < T.backInk + 1 && <Sengzhao t={t} />}
      {t > T.aug0 - 1 && <Ending t={t} pal={pal} />}
      {void PRINTS}
    </AbsoluteFill>
  );
};

// lines shown elsewhere as big type (hidden from the subtitle track)
export const HIDE_SUBS = ["时间，为什么只能向前？", "时间的方向，不在定律里。", "“逝者如斯夫，不舍昼夜。”", "“江河竞注而不流。”", "不知道，", "所以，继续探索。",
  "“他比我早一步，离开了这个奇怪的世界。", "这没什么。", "对我们这些虔诚的物理学家来说，", "过去、现在和未来的分别，", "只是一种顽固的幻觉。”"];
void T_FWD1;
