// 第 02 期 v6（竖屏 1080×1920）：鼓词：唱给菩萨听的，是她自己的一生
// 画风「唱本」：真实素材当主角；每一回开头一页纸（第一回、第二回……，章回小说的「上回说到」代替线索清单）；
// 字竖排、少而准；只用一点朱砂红；不用光效和花哨转场，默认硬切。
// 时间全部来自 timeline_v6.json（tools/ep02v6_align.py 生成），按句子开头几个字取，时间轴重生成也不会错位。
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import TL from "./timeline_v6.json";
import { CINNABAR, CREAM, F, Grain, INK, Paper, VText, Vignette, W, H } from "./look/kit";

const FPS = 30;
type Line = { start: number; end: number; text: string };
const ITEMS = TL.items as any[];
const LINES = ITEMS.filter((i) => i.type === "line") as Line[];
const L = (head: string): Line => {
  const l = LINES.find((x) => x.text.startsWith(head));
  if (!l) throw new Error(`时间轴里找不到以「${head}」开头的句子`);
  return l;
};
const A = (head: string, word?: string) => {
  const l = L(head);
  if (!word) return l.start;
  const k = l.text.indexOf(word);
  if (k < 0) throw new Error(`「${l.text}」里没有「${word}」`);
  return l.start + ((l.end - l.start) * k) / l.text.length;
};
const SEC = (no: number) => ITEMS.find((i) => i.type === "section" && i.no === no).at as number;
const GAP = (key: string) => ITEMS.find((i) => i.type === "gap" && String(i.hint).includes(key)) as { at: number; len: number };
const OUTRO = 5.0;
export const EP02V_END = TL.duration + OUTRO;
export const EP02V_FRAMES = Math.round(EP02V_END * FPS);

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const v = clamp(x); return v * v * (3 - 2 * v); };
const fin = (t: number, a: number, d = 0.5) => smooth((t - a) / d);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// ---------- 素材 ----------
const CLIPS: Record<string, { f: string; w: number; h: number; dur: number }> = {
  temple: { f: "ep02/v/temple.mp4", w: 1204, h: 2290, dur: 10.28 },
  drum: { f: "ep02/v/drum.mp4", w: 1080, h: 1920, dur: 35.6 },
  incense_pot: { f: "ep02/v/incense_pot.mp4", w: 1080, h: 1920, dur: 14.9 },
  incense_door: { f: "ep02/v/incense_door.mp4", w: 1080, h: 1920, dur: 11.9 },
  beads: { f: "ep02/v/beads.mp4", w: 1080, h: 1920, dur: 9.0 },
  singer: { f: "ep02/v/singer.mp4", w: 1080, h: 1920, dur: 20.0 },
};

type Vid = { v: string; from?: number; rate?: number; z?: [number, number]; c?: [number, number]; c2?: [number, number]; dim?: number; blur?: number; desat?: [number, number] };
type Shot = { t: number; vid?: Vid; paper?: boolean; black?: boolean; Ov?: React.FC<{ t: number; a: number; b: number }>; nosub?: boolean };

// 视频：按「看哪里」（原画面里的相对坐标 c）和放大倍数 z 取景，镜头里缓慢推近
const VideoShot: React.FC<{ s: Vid; len: number }> = ({ s, len }) => {
  const f = useCurrentFrame() / FPS;
  const clip = CLIPS[s.v];
  const from = s.from ?? 0;
  const want = s.rate ?? 1;
  const rate = Math.min(want, Math.max(0.2, (clip.dur - from - 0.1) / Math.max(0.1, len)));
  const u = smooth(f / Math.max(0.1, len)) * 0.6 + (f / Math.max(0.1, len)) * 0.4;
  const [z0, z1] = s.z ?? [1, 1.05];
  const c0 = s.c ?? [0.5, 0.5], c1 = s.c2 ?? c0;
  const z = lerp(z0, z1, u), cx = lerp(c0[0], c1[0], u), cy = lerp(c0[1], c1[1], u);
  const sc = Math.max(W / clip.w, H / clip.h);
  const dw = clip.w * sc * z, dh = clip.h * sc * z;
  const x = clamp(W / 2 - cx * dw, W - dw, 0), y = clamp(H / 2 - cy * dh, H - dh, 0);
  const ds = s.desat ? lerp(s.desat[0], s.desat[1], clamp(f / len)) : 0;
  const filter = `sepia(${0.18 * (1 - ds)}) saturate(${0.8 * (1 - ds)}) contrast(1.05) brightness(0.95)${s.blur ? ` blur(${s.blur}px)` : ""}`;
  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <OffthreadVideo src={staticFile(clip.f)} muted playbackRate={rate} startFrom={Math.round(from * FPS)}
        style={{ position: "absolute", left: x, top: y, width: dw, height: dh, filter }} />
      {s.dim ? <AbsoluteFill style={{ backgroundColor: `rgba(16,12,9,${s.dim})` }} /> : null}
      <Vignette k={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 文字小件 ----------
const TITLE = `${F.title}, "Source Han Serif CN for Display", "Noto Serif SC"`;
const BOOK = `${F.book}, "Noto Serif SC"`;
const NOTE = `"${F.note}", "Noto Serif SC"`;
const HAND = `"瑞美加张清平硬笔行书", "${F.note}"`;
const shadow = "0 0 24px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.5)";

const Appear: React.FC<{ t: number; at: number; d?: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, at, d = 0.7, dy = 14, style, children }) => {
  const o = fin(t, at, d);
  return <div style={{ position: "absolute", opacity: o, transform: `translateY(${(1 - o) * dy}px)`, ...style }}>{children}</div>;
};
// 竖排文字从上往下「写」出来
const Written: React.FC<{ t: number; at: number; d: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, at, d, style, children }) => {
  const p = clamp((t - at) / d) * 110;
  const mask = `linear-gradient(180deg, #000 ${p - 10}%, transparent ${p}%)`;
  return <div style={{ position: "absolute", WebkitMaskImage: mask, maskImage: mask, opacity: t >= at ? 1 : 0, ...style }}>{children}</div>;
};
const SmallNote: React.FC<{ t: number; at: number; text: string; sub?: string }> = ({ t, at, text, sub }) => (
  <Appear t={t} at={at} d={0.6} dy={6} style={{ left: 72, top: 210 }}>
    <div style={{ fontFamily: NOTE, fontSize: 36, color: "rgba(244,236,220,0.82)", letterSpacing: "0.06em", textShadow: shadow }}>{text}</div>
    {sub ? <div style={{ fontFamily: NOTE, fontSize: 32, color: "rgba(244,236,220,0.6)", marginTop: 8, letterSpacing: "0.06em", textShadow: shadow }}>{sub}</div> : null}
  </Appear>
);

// ---------- 版式 ----------
const NUM = ["", "第一回", "第二回", "第三回", "第四回", "尾声"];
const RECAP: Record<number, string> = { 2: "先欠着，成了再还", 3: "唱给菩萨的，是她自己的一生", 4: "求神，像在问台下还有人么", 5: "人养着菩萨，菩萨养着人" };
const Chapter = (no: number, title: string): React.FC<{ t: number; a: number }> => ({ t, a }) => (
  <>
    <Appear t={t} at={a + 0.1} d={0.6} dy={10} style={{ right: 300, top: 400 }}>
      <VText font={TITLE} size={52} color={CINNABAR} spacing={0.32}>{NUM[no]}</VText>
    </Appear>
    <Appear t={t} at={a + 0.4} d={0.8} dy={16} style={{ right: 300 + 116, top: 520 }}>
      <VText font={TITLE} size={104} color={INK} spacing={0.16}>{title}</VText>
    </Appear>
    {RECAP[no] ? (
      <Appear t={t} at={a + 0.9} d={0.8} dy={0} style={{ left: 150, top: 560 }}>
        <VText font={NOTE} size={36} color="rgba(40,30,22,0.55)" spacing={0.2}>{`上回说到：${RECAP[no]}`}</VText>
      </Appear>
    ) : null}
  </>
);

const TitleOv: React.FC<{ t: number; a: number }> = ({ t, a }) => (
  <>
    <Appear t={t} at={a + 0.15} d={1.0} dy={0} style={{ right: 200, top: 380 }}>
      <VText font={TITLE} size={260} spacing={0.06} style={{ textShadow: shadow }}>鼓词</VText>
    </Appear>
    <Appear t={t} at={a + 0.9} d={1.0} dy={0} style={{ right: 200 + 370, top: 500 }}>
      <VText font={TITLE} size={56} spacing={0.24} color="rgba(244,236,220,0.92)" style={{ textShadow: shadow }}>唱给菩萨听的，是她自己的一生</VText>
    </Appear>
  </>
);

const Words: React.FC<{ t: number; list: [string, number][]; x0: number; dx: number; top: number; size?: number; font?: string; color?: string }> = ({ t, list, x0, dx, top, size = 66, font = TITLE, color = CREAM }) => (
  <>
    {list.map(([w, at], i) => (
      <Appear key={w} t={t} at={at} d={0.5} dy={10} style={{ left: x0 + i * dx, top }}>
        <VText font={font} size={size} color={color} spacing={0.14} style={{ textShadow: shadow }}>{w}</VText>
      </Appear>
    ))}
  </>
);

const LifeEvents: React.FC<{ t: number }> = ({ t }) => (
  <Words t={t} x0={560} dx={-120} top={230} list={[["满月", A("过去，人这", "满月")], ["周岁", A("过去，人这", "周岁")], ["结婚", A("过去，人这", "结婚")], ["出殡", A("过去，人这", "出殡")]]} />
);
const FaChang: React.FC<{ t: number }> = ({ t }) => (
  <Appear t={t} at={A("连邻里", "罚唱词") - 0.1} d={0.6} style={{ right: 240, top: 250 }}>
    <VText font={TITLE} size={110} spacing={0.14} style={{ textShadow: shadow }}>罚唱词</VText>
  </Appear>
);
const XuHuan: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Appear t={t} at={A("对菩萨，也一样", "许下") - 0.1} style={{ right: 250, top: 230 }}>
      <VText font={NOTE} size={36} color="rgba(244,236,220,0.75)" spacing={0.2} style={{ textShadow: shadow }}>遇到难事</VText>
    </Appear>
    <Appear t={t} at={A("对菩萨，也一样", "许下") - 0.1} style={{ right: 330, top: 230 }}>
      <VText font={TITLE} size={100} spacing={0.14} style={{ textShadow: shadow }}>许愿</VText>
    </Appear>
    <Appear t={t} at={A("对菩萨，也一样", "还愿") - 0.1} style={{ right: 560, top: 230 }}>
      <VText font={NOTE} size={36} color="rgba(244,236,220,0.75)" spacing={0.2} style={{ textShadow: shadow }}>事情成了</VText>
    </Appear>
    <Appear t={t} at={A("对菩萨，也一样", "还愿") - 0.1} style={{ right: 640, top: 230 }}>
      <VText font={TITLE} size={100} spacing={0.14} style={{ textShadow: shadow }}>还愿</VText>
    </Appear>
  </>
);
const ChenShisi: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Appear t={t} at={A("唱得最多", "陈十四") - 0.1} style={{ right: 230, top: 240 }}>
      <VText font={TITLE} size={116} spacing={0.12} style={{ textShadow: shadow }}>陈十四</VText>
    </Appear>
    <Appear t={t} at={A("唱得最多", "陈十四") + 0.5} style={{ right: 380, top: 250 }}>
      <VText font={NOTE} size={38} color="rgba(244,236,220,0.78)" spacing={0.2} style={{ textShadow: shadow }}>临水夫人 · 陈靖姑</VText>
    </Appear>
  </>
);

// 日记一页：四列古文随讲述一列列写出来
const DIARY: [string, string, string][] = [
  ["雇一盲人唱陈十四收妖故事", "一百年前", "雇一个"], ["台下男女环坐", "一百年前", "台下男男"], ["听者不下千余人", "一百年前", "不下一千"], ["露坐至五更始返", "一百年前", "五更天"],
];
const Diary: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const colW = 118, top = 236, height = 900, n = DIARY.length;
  const left0 = W / 2 + (n * colW) / 2 - 40;
  return (
    <>
      <Appear t={t} at={a} d={0.5} dy={0} style={{ left: W / 2 - (n * colW) / 2 - 64, top: top - 44 }}>
        <div style={{ width: n * colW + 48, height: height + 88, border: "2px solid rgba(60,45,30,0.5)" }} />
      </Appear>
      {DIARY.map(([c, head, word], i) => (
        <React.Fragment key={i}>
          <Appear t={t} at={a} d={0.5} dy={0} style={{ left: left0 - (i + 1) * colW, top: top - 44 }}>
            <div style={{ width: 1, height: height + 88, backgroundColor: "rgba(60,45,30,0.3)" }} />
          </Appear>
          <Written t={t} at={A(head, word) - 0.1} d={1.4} style={{ left: left0 - (i + 1) * colW + 24, top }}>
            <VText font={BOOK} size={66} color={INK} spacing={0.1}>{c}</VText>
          </Written>
        </React.Fragment>
      ))}
      <Appear t={t} at={a + 0.6} d={0.6} dy={0} style={{ left: 0, width: W, top: top + height + 74, textAlign: "center" }}>
        <div style={{ fontFamily: NOTE, fontSize: 40, color: "rgba(40,30,22,0.8)", letterSpacing: "0.1em" }}>张棡《杜隐园日记》</div>
        <div style={{ fontFamily: NOTE, fontSize: 34, color: "rgba(40,30,22,0.55)", letterSpacing: "0.1em", marginTop: 10 }}>瑞安 · 清末民初</div>
      </Appear>
    </>
  );
};

// 瞽 = 鼓 ＋ 目
const Gu: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tMu = A("过去唱词的先生", "盲人"), tGu = A("过去唱词的先生", "瞽词"), tMang = A("过去唱词的先生", "盲词");
  const merge = fin(t, tGu - 0.1, 0.9);
  const cx = W / 2 - 20;
  return (
    <>
      <div style={{ position: "absolute", left: cx - 150, top: 420 - merge * 40, width: 300, textAlign: "center", fontFamily: BOOK, fontSize: 300, color: INK, opacity: fin(t, a + 0.2, 0.6) * (1 - merge), lineHeight: 1 }}>鼓</div>
      <div style={{ position: "absolute", left: cx - 150, top: 760 - merge * 200, width: 300, textAlign: "center", fontFamily: BOOK, fontSize: 300, color: INK, opacity: fin(t, tMu - 0.1, 0.6) * (1 - merge), lineHeight: 1 }}>目</div>
      <div style={{ position: "absolute", left: cx - 260, top: 420, width: 520, textAlign: "center", fontFamily: BOOK, fontSize: 520, color: INK, opacity: merge, lineHeight: 1 }}>瞽</div>
      <Appear t={t} at={tGu + 0.4} d={0.6} dy={0} style={{ left: 0, width: W, top: 1010, textAlign: "center" }}>
        <span style={{ fontFamily: TITLE, fontSize: 60, color: CINNABAR, letterSpacing: "0.3em" }}>瞽词</span>
        <span style={{ fontFamily: TITLE, fontSize: 60, color: "rgba(40,30,22,0.6)", letterSpacing: "0.3em", opacity: fin(t, tMang - 0.1, 0.5) }}>　盲词</span>
      </Appear>
    </>
  );
};

// 一句话：留白
const BigQ: React.FC<{ t: number; at: number; text?: string; left?: number; top?: number }> = ({ t, at, text = "台下还有人么？", left = W / 2 - 60, top = 360 }) => (
  <Appear t={t} at={at} d={1.0} dy={0} style={{ left, top }}>
    <VText font={TITLE} size={96} spacing={0.22} style={{ textShadow: shadow }}>{text}</VText>
  </Appear>
);

const RenDuoXian: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Appear t={t} at={A("台下就一起喊", "人多险") - 0.1} d={0.4} style={{ left: 250, top: 240 }}>
      <VText font={TITLE} size={116} spacing={0.12} style={{ textShadow: shadow }}>人多险！</VText>
    </Appear>
    <Appear t={t} at={A("台下就一起喊", "人多着") - 0.1} style={{ left: 150, top: 250 }}>
      <VText font={NOTE} size={38} color="rgba(244,236,220,0.78)" spacing={0.2} style={{ textShadow: shadow }}>温州话：人多着呢</VText>
    </Appear>
  </>
);

// 三张许愿的纸条
const Slips: React.FC<{ t: number }> = ({ t }) => (
  <>
    {([["病好了", "病好了", 640, -2.5], ["孩子来了", "孩子来了", 470, 1.5], ["生意好了", "生意好了", 300, -1]] as [string, string, number, number][]).map(([w, key, x, rot]) => {
      const at = A("他们也在等", key) - 0.1;
      const o = fin(t, at, 0.5);
      return (
        <div key={w} style={{ position: "absolute", left: x, top: 220 + (1 - o) * 18, opacity: o, transform: `rotate(${rot}deg)`, width: 104, padding: "34px 0 40px", backgroundColor: "#e9dcc0", boxShadow: "0 8px 24px rgba(0,0,0,0.45)", display: "flex", justifyContent: "center" }}>
          <VText font={TITLE} size={56} color={INK} spacing={0.12}>{w}</VText>
        </div>
      );
    })}
  </>
);

// 实验：一页手写笔记
const Experiment: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const steps: [string, string][] = [["① 画下心情", "画下"], ["② 撒点盐", "撒点盐"], ["③ 数到五", "数到五"], ["④ 把纸揉掉", "揉成"]];
  const tA = A("她告诉一组人"), tB = A("告诉另一组人"), tSame = A("动作，一模一样"), tRes = A("结果，相信", "心跳");
  const draw = clamp((t - tRes) / 2.2);
  const hand = (s: number, c = INK): React.CSSProperties => ({ fontFamily: HAND, fontSize: s, color: c, letterSpacing: "0.04em", whiteSpace: "nowrap" });
  // 心跳曲线：A 组降下来，B 组不变
  const path = (down: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = i * 5, base = down ? 20 + 70 * smooth(i / 60) : 20;
      const y = base + (i % 6 === 3 ? -26 : i % 6 === 4 ? 14 : 0) * (down ? 1 - 0.6 * (i / 60) : 1);
      pts.push(`${i ? "L" : "M"}${x},${y}`);
    }
    return pts.join(" ");
  };
  return (
    <>
      <Appear t={t} at={a + 0.2} d={0.6} dy={0} style={{ left: 120, top: 190 }}>
        <div style={{ fontFamily: NOTE, fontSize: 36, color: "rgba(40,30,22,0.6)", letterSpacing: "0.04em" }}>Alison Wood Brooks · 哈佛商学院</div>
      </Appear>
      <Appear t={t} at={A("让人上台") - 0.1} d={0.5} dy={0} style={{ left: 120, top: 250 }}>
        <div style={hand(46, "rgba(40,30,22,0.7)")}>上台唱歌之前……</div>
      </Appear>
      {steps.map(([s, w], i) => (
        <Appear key={s} t={t} at={A("让人上台", w) - 0.1} d={0.4} dy={6} style={{ left: 150, top: 330 + i * 92 }}>
          <div style={hand(62)}>{s}</div>
        </Appear>
      ))}
      <Appear t={t} at={tA} d={0.5} dy={6} style={{ left: 120, top: 730 }}>
        <div style={hand(58, CINNABAR)}>A 组：「这是仪式」</div>
      </Appear>
      <Appear t={t} at={tB} d={0.5} dy={6} style={{ left: 120, top: 990 }}>
        <div style={hand(58)}>B 组：「随便做做」</div>
      </Appear>
      <Appear t={t} at={tSame} d={0.5} dy={0} style={{ left: 600, top: 430 }}>
        <div style={{ ...hand(54, "rgba(40,30,22,0.75)") }}>动作一模一样</div>
      </Appear>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        <g transform="translate(150,830)" opacity={t >= tRes ? 1 : 0}>
          <path d={path(true)} fill="none" stroke={CINNABAR} strokeWidth={4} strokeDasharray={1200} strokeDashoffset={1200 * (1 - draw)} strokeLinecap="round" />
        </g>
        <g transform="translate(150,1090)" opacity={t >= tRes ? 1 : 0}>
          <path d={path(false)} fill="none" stroke={INK} strokeWidth={4} strokeDasharray={1200} strokeDashoffset={1200 * (1 - draw)} strokeLinecap="round" />
        </g>
      </svg>
      <Appear t={t} at={tRes + 1.6} d={0.5} dy={0} style={{ left: 480, top: 880 }}>
        <div style={hand(50, CINNABAR)}>心跳降下来，唱得更好</div>
      </Appear>
      <Appear t={t} at={a + 0.6} d={0.5} dy={0} style={{ left: 0, width: W - 140, top: 1205, textAlign: "right" }}>
        <div style={{ fontFamily: NOTE, fontSize: 32, color: "rgba(40,30,22,0.55)", letterSpacing: "0.06em" }}>Brooks et al., 2016</div>
      </Appear>
    </>
  );
};

// 天元：极轻的火星，从香上往上走，慢慢聚到一处
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const Embers: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const u = clamp((t - a) / (b - a));
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {Array.from({ length: 70 }, (_, i) => {
        const born = a + rnd(i) * (b - a) * 0.8, life = 5 + rnd(i + 9) * 4, p = (t - born) / life;
        if (p < 0 || p > 1) return null;
        const x0 = 200 + rnd(i + 3) * 680, y0 = 1500 + rnd(i + 5) * 300;
        const gx = W / 2, gy = 460;
        const pull = smooth(p) * (0.35 + 0.6 * u);
        const x = lerp(x0 + Math.sin(p * 6 + i) * 30, gx, pull), y = lerp(y0 - p * 900, gy, pull);
        const o = Math.sin(Math.PI * p) * 0.75, r = 2 + rnd(i + 7) * 3;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: "50%", backgroundColor: "#ffd59a", opacity: o, boxShadow: `0 0 ${r * 4}px ${r}px rgba(255,190,110,0.55)` }} />;
      })}
    </AbsoluteFill>
  );
};

// 对联：上联在右，下联在左，横批「互相」
const Board: React.FC<{ t: number; at: number; d: number; text: string; left: number; top: number }> = ({ t, at, d, text, left, top }) => (
  <Appear t={t} at={at - 0.15} d={0.5} dy={0} style={{ left, top }}>
    <div style={{ width: 116, padding: "40px 0", background: "linear-gradient(90deg, #1d120b, #2b1b10 50%, #1d120b)", border: "2px solid #8a6a3d", boxShadow: "0 10px 40px rgba(0,0,0,0.6)", display: "flex", justifyContent: "center" }}>
      <Written t={t} at={at} d={d} style={{ position: "relative" }}>
        <VText font={TITLE} size={62} color="#dcb873" spacing={0.08}>{text}</VText>
      </Written>
    </div>
  </Appear>
);
const Couplet: React.FC<{ t: number }> = ({ t }) => {
  const l1 = L("人用香火"), l2 = L("菩萨用一颗"), l3 = L("互相");
  return (
    <>
      <Board t={t} at={l1.start} d={l1.end - l1.start} text="人用香火和唱词养着菩萨" left={760} top={330} />
      <Board t={t} at={l2.start} d={l2.end - l2.start} text="菩萨用一颗定下来的心养着人" left={210} top={330} />
      <Appear t={t} at={l3.start - 0.1} d={0.6} dy={0} style={{ left: W / 2 - 190 - 20, top: 190 }}>
        <div style={{ width: 380, height: 120, background: "linear-gradient(180deg, #2b1b10, #1d120b)", border: "2px solid #8a6a3d", boxShadow: "0 10px 40px rgba(0,0,0,0.6)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <span style={{ fontFamily: TITLE, fontSize: 76, color: "#e3c27e", letterSpacing: "0.5em", marginRight: "-0.5em" }}>互相</span>
        </div>
      </Appear>
    </>
  );
};

const Final: React.FC<{ t: number }> = ({ t }) => {
  const l = L("你家");
  return (
    <Appear t={t} at={l.start - 0.2} d={1.0} dy={0} style={{ left: 0, width: W, top: 820, textAlign: "center" }}>
      <div style={{ fontFamily: TITLE, fontSize: 76, color: CREAM, letterSpacing: "0.12em" }}>你家，</div>
      <div style={{ fontFamily: TITLE, fontSize: 76, color: CREAM, letterSpacing: "0.12em", marginTop: 26 }}>有没有灵过的事？</div>
    </Appear>
  );
};

const Outro: React.FC<{ t: number; a: number }> = ({ t, a }) => (
  <>
    <Appear t={t} at={a + 0.3} d={1.2} dy={0} style={{ left: W / 2 - 40, top: 560 }}>
      <VText font={TITLE} size={150} spacing={0.1}>离心力</VText>
    </Appear>
    <Appear t={t} at={a + 1.3} d={1.2} dy={0} style={{ left: W / 2 - 160, top: 700 }}>
      <VText font={NOTE} size={44} spacing={0.22} color="rgba(244,236,220,0.75)">不知道，所以继续探索</VText>
    </Appear>
  </>
);

// ---------- 分镜（按信息单元；t 是这一场开始的时刻，到下一场开始为止） ----------
const OPEN = GAP("鼓词原声"), TITLECARD = GAP("片头"), BLACK = GAP("黑底");
const SHOTS: Shot[] = [
  // 开场：鼓一响，庙里正在唱
  { t: 0, vid: { v: "temple", from: 0, rate: 1, z: [1.0, 1.03], c: [0.5, 0.42] } },
  { t: A("家里又要"), vid: { v: "temple", from: 3.3, rate: 0.5, z: [1.04, 1.1], c: [0.5, 0.45] } },
  { t: A("我问我妈"), vid: { v: "temple", from: 5.2, rate: 0.35, z: [1.55, 1.65], c: [0.33, 0.7] } },
  // 妈妈的回答（用户 12-05 亲口讲的）：供桌、红烛
  { t: A("她说我是傻瓜"), vid: { v: "temple", from: 7.6, rate: 0.35, z: [1.3, 1.36], c: [0.5, 0.62] } },
  { t: A("在他们眼里"), vid: { v: "incense_pot", from: 8, rate: 0.5, z: [1.1, 1.18], c: [0.5, 0.45], dim: 0.1 } },
  { t: A("她还说过"), vid: { v: "temple", from: 8.4, rate: 0.3, z: [1.6, 1.7], c: [0.86, 0.55] } },
  { t: A("可我去查"), vid: { v: "temple", from: 0.2, rate: 0.45, z: [1.6, 1.7], c: [0.72, 0.3] } },
  { t: A("是菩萨她自己"), vid: { v: "temple", from: 6.5, rate: 0.3, z: [1.9, 2.0], c: [0.27, 0.52], blur: 2, dim: 0.15 } },
  { t: TITLECARD.at, vid: { v: "temple", from: 7.2, rate: 0.3, z: [2.0, 2.06], c: [0.27, 0.52], blur: 11, dim: 0.5 }, Ov: TitleOv, nosub: true },
  // 第一回
  { t: SEC(1), paper: true, Ov: Chapter(1, "先欠着，成了再还") },
  { t: A("这叫鼓词"), vid: { v: "drum", from: 4, rate: 1, z: [1.0, 1.05], c: [0.5, 0.45] } },
  { t: A("过去，人这"), vid: { v: "drum", from: 12, rate: 1, z: [1.08, 1.14], c: [0.55, 0.45], dim: 0.32 }, Ov: LifeEvents },
  { t: A("连邻里"), vid: { v: "drum", from: 20, rate: 0.8, z: [1.7, 1.8], c: [0.32, 0.56], dim: 0.25 }, Ov: FaChang },
  { t: A("对菩萨，也一样"), vid: { v: "temple", from: 5.5, rate: 0.35, z: [1.45, 1.55], c: [0.36, 0.66], dim: 0.48 }, Ov: XuHuan },
  { t: A("先欠着，成了"), vid: { v: "incense_pot", from: 1, rate: 0.8, z: [1.0, 1.08] } },
  // 第二回
  { t: SEC(2), paper: true, Ov: Chapter(2, "唱她的一生") },
  { t: A("唱得最多"), vid: { v: "temple", from: 6, rate: 0.35, z: [1.5, 1.55], c: [0.22, 0.55], dim: 0.25 }, Ov: ChenShisi },
  { t: A("传说她本来"), vid: { v: "temple", from: 7, rate: 0.3, z: [2.0, 2.1], c: [0.27, 0.52], blur: 3, dim: 0.3 } },
  { t: A("后来被人供"), vid: { v: "beads", from: 0, rate: 0.8, z: [1.0, 1.06] } },
  { t: A("一百年前"), paper: true, Ov: Diary },
  { t: A("一千多个人"), vid: { v: "temple", from: 1.0, rate: 0.4, z: [1.7, 1.8], c: [0.22, 0.45] } },
  { t: A("唱给她听"), vid: { v: "temple", from: 3.6, rate: 0.5, z: [1.0, 1.06], c: [0.5, 0.5] } },
  // 第三回
  { t: SEC(3), paper: true, Ov: Chapter(3, "台下还有人么") },
  { t: A("你可能没注意"), vid: { v: "drum", from: 16, rate: 0.6, z: [1.9, 2.0], c: [0.42, 0.56], dim: 0.45 } },
  { t: A("过去唱词的先生"), paper: true, Ov: Gu },
  { t: A("温州作家"), vid: { v: "drum", from: 22, rate: 1, z: [1.08, 1.14], c: [0.55, 0.45] }, Ov: ({ t, a }) => <SmallNote t={t} at={a + 0.3} text="刘文起《温州人的鼓词情结》" /> },
  { t: A("台下还有人么？"), vid: { v: "drum", from: 28, rate: 0.6, z: [1.15, 1.2], c: [0.75, 0.4], dim: 0.68 }, Ov: ({ t, a }) => <BigQ t={t} at={a - 0.1} left={230} />, nosub: true },
  { t: A("台下就一起喊"), vid: { v: "temple", from: 2, rate: 0.45, z: [1.6, 1.7], c: [0.28, 0.45] }, Ov: RenDuoXian },
  { t: A("喊声大"), vid: { v: "drum", from: 25, rate: 1, z: [1.05, 1.1], c: [0.55, 0.45] } },
  { t: A("一个看不见台下"), vid: { v: "drum", from: 30, rate: 0.6, z: [1.5, 1.7], c: [0.6, 0.33], dim: 0.25 } },
  { t: A("可台下的人"), vid: { v: "incense_door", from: 0, rate: 0.8, z: [1.0, 1.06], c: [0.5, 0.5], dim: 0.15 }, Ov: Slips },
  { t: A("求神，也许"), vid: { v: "incense_pot", from: 5, rate: 0.6, z: [1.1, 1.2], c: [0.5, 0.5], dim: 0.45 }, Ov: ({ t }) => <BigQ t={t} at={A("求神，也许", "台下") - 0.1} left={230} /> },
  // 第四回
  { t: SEC(4), paper: true, Ov: Chapter(4, "那到底是谁帮的") },
  { t: A("那生意"), vid: { v: "temple", from: 4.5, rate: 0.5, z: [1.0, 1.05], c: [0.5, 0.5] } },
  { t: A("哈佛商学院"), paper: true, Ov: Experiment },
  { t: A("心定了"), vid: { v: "drum", from: 8, rate: 1, z: [1.0, 1.05], c: [0.5, 0.45] } },
  { t: A("我愿意再往前"), vid: { v: "temple", from: 7, rate: 0.3, z: [2.0, 2.1], c: [0.27, 0.52], blur: 5, dim: 0.45 } },
  { t: A("几百年来"), vid: { v: "incense_door", from: 3, rate: 0.7, z: [1.0, 1.08], c: [0.5, 0.55] } },
  { t: A("这些声音"), vid: { v: "incense_pot", from: 0, rate: 0.5, z: [1.15, 1.3], c: [0.5, 0.4], dim: 0.25 }, Ov: Embers },
  { t: A("人用香火"), vid: { v: "temple", from: 6, rate: 0.3, z: [1.25, 1.3], c: [0.3, 0.55], dim: 0.5 }, Ov: Couplet, nosub: true },
  // 尾声
  { t: SEC(5), paper: true, Ov: Chapter(5, "唱的人少了") },
  { t: A("只是现在"), vid: { v: "drum", from: 10, rate: 1, z: [1.0, 1.06], c: [0.5, 0.45], desat: [0, 0.6] }, Ov: ({ t, a }) => <SmallNote t={t} at={A("只是现在", "温州") } text="温州瓯海：全区词师一二十人" sub="（2025）" /> },
  { t: A("来听的"), vid: { v: "temple", from: 1.5, rate: 0.4, z: [1.6, 1.7], c: [0.22, 0.45], desat: [0.6, 0.8] } },
  { t: A("等有一天"), vid: { v: "drum", from: 3, rate: 0.5, z: [1.9, 2.0], c: [0.28, 0.58], desat: [0.8, 0.95], dim: 0.2 } },
  { t: A("她会不会"), black: true, Ov: ({ t }) => <BigQ t={t} at={A("她会不会", "台下") - 0.1} /> },
  { t: BLACK.at, black: true },
  { t: A("你家") - 0.6, black: true, Ov: Final, nosub: true },
  { t: TL.duration, black: true, Ov: Outro, nosub: true },
];
SHOTS.sort((p, q) => p.t - q.t);
const shotAt = (t: number) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (SHOTS[i].t <= t) k = i; return k; };

// ---------- 字幕：一句一屏，长句在标点处拆；纸页上用墨色 ----------
const MAXC = 13;
const SUB_TEXT: Record<string, string> = { "求神，也许": "求神，也许就是在问那一句：", "她会不会": "她会不会也在问：" };
type Cue = { a: number; b: number; rows: string[] };
const split = (text: string): string[][] => {
  const parts = text.split(/(?<=[，。？！；：、])/).map((s) => s.trim()).filter(Boolean);
  const screens: string[][] = [];
  let rows: string[] = [], cur = "";
  const push = (r: string) => { rows.push(r); if (rows.length === 2) { screens.push(rows); rows = []; } };
  for (const p of parts) {
    if ((cur + p).replace(/[，。；：、]$/, "").length <= MAXC) { cur += p; continue; }
    if (cur) push(cur);
    cur = p;
    while (cur.length > MAXC + 1) { push(cur.slice(0, MAXC)); cur = cur.slice(MAXC); }
  }
  if (cur) push(cur);
  if (rows.length) screens.push(rows);
  return screens.map((s) => s.map((r) => r.replace(/[，。；：、]$/, "")));
};
const NOSUB_HEADS = ["人用香火", "菩萨用一颗", "互相", "你家", "台下还有人么？"];
const CUES: Cue[] = LINES.filter((l) => !NOSUB_HEADS.some((h) => l.text.startsWith(h))).flatMap((l) => {
  const key = Object.keys(SUB_TEXT).find((k) => l.text.startsWith(k));
  const text = key ? SUB_TEXT[key] : l.text;
  const screens = split(text);
  const n = screens.reduce((s, x) => s + x.join("").length, 0);
  let a = l.start;
  return screens.map((rows) => {
    const d = ((l.end - l.start) * rows.join("").length) / n;
    const c = { a, b: a + d, rows }; a += d; return c;
  });
});
const Subs: React.FC<{ t: number; onPaper: boolean }> = ({ t, onPaper }) => {
  const c = CUES.filter((x) => t >= x.a - 0.05 && t < x.b + 0.25).pop();
  if (!c) return null;
  return (
    <div style={{ position: "absolute", left: 60, width: 900, top: 1290, textAlign: "center", fontFamily: `"${F.sub}", "Noto Serif SC"`, fontSize: 62, lineHeight: 1.5, letterSpacing: "0.05em",
      color: onPaper ? "rgba(30,22,16,0.92)" : CREAM, textShadow: onPaper ? "none" : "0 0 18px rgba(0,0,0,0.8), 0 2px 4px rgba(0,0,0,0.65)" }}>
      {c.rows.map((r, i) => <div key={i}>{r}</div>)}
    </div>
  );
};

export const Ep02V: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const k = shotAt(t);
  const s = SHOTS[k];
  const b = k + 1 < SHOTS.length ? SHOTS[k + 1].t : EP02V_END;
  const bottom = !s.paper && !s.black;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0907", width: W, height: H }}>
      {s.vid ? (
        <Sequence key={k} from={Math.round(s.t * FPS)} durationInFrames={Math.max(1, Math.round((b - s.t) * FPS))} layout="none">
          <VideoShot s={s.vid} len={b - s.t} />
        </Sequence>
      ) : null}
      {s.paper ? <Paper /> : null}
      {bottom ? <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 58%, rgba(10,8,6,0.5) 76%, rgba(10,8,6,0.2) 100%)" }} /> : null}
      {bottom && s.Ov ? <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(12,9,7,0.72) 0%, rgba(12,9,7,0.5) 26%, rgba(12,9,7,0) 50%)" }} /> : null}
      {s.Ov ? <s.Ov t={t} a={s.t} b={b} /> : null}
      {s.nosub ? null : <Subs t={t} onPaper={Boolean(s.paper)} />}
      <Grain opacity={s.paper ? 0.05 : 0.09} />
    </AbsoluteFill>
  );
};
