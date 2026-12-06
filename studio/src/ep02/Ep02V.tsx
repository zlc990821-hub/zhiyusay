// 第 02 期 v7（竖屏 1080×1920）：鼓词：唱给菩萨听的，是她自己的一生
// 2026-12-06 用户：「一下子放大一下子放小……一段视频直接完整的展示就好了，剩下的用代码画好看一点，视频切来切去丑死了」。
// 所以：真实素材每段只放一次、完整、原速、不推拉不裁切（开场庙里 10 秒、第一回鼓词 35 秒，现场声同步）；
// 其余全部用代码画，画风「唱本」：宣纸、墨、一点朱砂；一页画面跟着讲述慢慢长出来，不来回切；场与场之间柔和叠化。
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
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- 颜色与字体 ----------
const DARK = "#120e0b";
const GOLD = "#d6ae68";
const RED_ON_DARK = "#cf5a48";
const INK_SOFT = "rgba(40,30,22,0.62)";
const TITLE = `${F.title}, "Source Han Serif CN for Display", "Noto Serif SC"`;
const BOOK = `${F.book}, "Noto Serif SC"`;
const NOTE = `"${F.note}", "Noto Serif SC"`;
const HAND = `"瑞美加张清平硬笔行书", "${F.note}"`;
const shadow = "0 0 24px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.5)";

// ---------- 素材：每段只放一次，完整、原速 ----------
const CLIPS: Record<string, { f: string; w: number; h: number; dur: number }> = {
  temple: { f: "ep02/v/temple.mp4", w: 1204, h: 2290, dur: 10.28 },
  drum: { f: "ep02/v/drum.mp4", w: 1080, h: 1920, dur: 35.6 },
};
const FullVideo: React.FC<{ v: string }> = ({ v }) => {
  const clip = CLIPS[v];
  const sc = Math.max(W / clip.w, H / clip.h);
  const dw = clip.w * sc, dh = clip.h * sc;
  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <OffthreadVideo src={staticFile(clip.f)} muted
        style={{ position: "absolute", left: (W - dw) / 2, top: (H - dh) / 2, width: dw, height: dh, filter: "sepia(0.12) saturate(0.86) contrast(1.04)" }} />
      <Vignette k={0.42} />
    </AbsoluteFill>
  );
};

// ---------- 小件 ----------
const Appear: React.FC<{ t: number; at: number; out?: number; d?: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, at, out, d = 0.7, dy = 14, style, children }) => {
  const o = fin(t, at, d) * (out === undefined ? 1 : 1 - fin(t, out, 0.5));
  if (o <= 0) return null;
  return <div style={{ position: "absolute", opacity: o, transform: `translateY(${(1 - fin(t, at, d)) * dy}px)`, ...style }}>{children}</div>;
};
// 竖排文字从上往下「写」出来
const Written: React.FC<{ t: number; at: number; d: number; out?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, at, d, out, style, children }) => {
  if (t < at) return null;
  const p = clamp((t - at) / d) * 112;
  const mask = `linear-gradient(180deg, #000 ${p - 12}%, transparent ${p}%)`;
  const o = out === undefined ? 1 : 1 - fin(t, out, 0.5);
  return <div style={{ position: "absolute", WebkitMaskImage: mask, maskImage: mask, opacity: o, ...style }}>{children}</div>;
};
// 印章
const Seal: React.FC<{ text: string; size: number; color?: string; fill?: boolean; font?: string }> = ({ text, size, color = CINNABAR, fill = true, font = TITLE }) => (
  <div style={{ width: size, height: size * (text.length > 1 ? text.length * 0.82 : 1), backgroundColor: fill ? color : "transparent", border: `${Math.max(3, size * 0.06)}px solid ${color}`, borderRadius: size * 0.08,
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
    {text.split("").map((c, i) => <div key={i} style={{ fontFamily: font, fontSize: size * 0.62, lineHeight: 1.12, color: fill ? "#f6ead8" : color }}>{c}</div>)}
  </div>
);
// 竖格稿纸的格线
const Rules: React.FC<{ xs: number[]; top: number; bottom: number; color?: string; o?: number }> = ({ xs, top, bottom, color = "rgba(120,90,60,0.22)", o = 1 }) => (
  <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
    {xs.map((x) => <line key={x} x1={x} y1={top} x2={x} y2={bottom} stroke={color} strokeWidth={1.5} />)}
  </svg>
);
// 一笔画出来的线（带一点手抖）
const Stroke: React.FC<{ t: number; at: number; d: number; dPath: string; color?: string; w?: number; len?: number; o?: number }> = ({ t, at, d, dPath, color = CINNABAR, w = 6, len = 1400, o = 1 }) => (
  <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: t >= at ? o : 0 }}>
    <path d={dPath} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - smooth((t - at) / d))} />
  </svg>
);
const DarkBg: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: DARK }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 45% at 50% 34%, rgba(78,52,30,0.32), rgba(0,0,0,0) 70%)" }} />
    <Vignette k={0.6} />
  </AbsoluteFill>
);

// ---------- 章回页 ----------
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

// ---------- 开场：问与答（妈妈的话只用用户亲口讲的） ----------
const QnA: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tKen = A("她说我是傻瓜", "肯定"), tStrike = A("在他们眼里", "这种质疑"), tPre = A("她还说过", "上次"), tSheng = A("她还说过", "生意");
  return (
    <>
      <Rules xs={[884, 764, 613, 462, 342, 222]} top={230} bottom={1220} />
      <Appear t={t} at={a + 0.1} d={0.4} dy={0} style={{ left: 787, top: 250 }}><Seal text="问" size={70} /></Appear>
      <Written t={t} at={a + 0.25} d={1.5} style={{ left: 772, top: 350 }}>
        <VText font={HAND} size={60} color={INK} spacing={0.1}>你怎么确定，请来的是佛祖？</VText>
      </Written>
      <Stroke t={t} at={tStrike} d={0.7} dPath="M 826 330 C 818 520, 834 760, 820 960 S 828 1140, 824 1196" w={7} len={900} />
      <Appear t={t} at={tKen - 0.15} d={0.4} dy={0} style={{ left: 665, top: 250 }}><Seal text="答" size={70} color={INK} /></Appear>
      <Written t={t} at={tKen - 0.05} d={1.0} style={{ left: 632, top: 350 }}>
        <VText font={BOOK} size={86} color={INK} spacing={0.1}>肯定是佛祖。</VText>
      </Written>
      <Written t={t} at={tPre - 0.1} d={0.9} style={{ left: 478, top: 350 }}>
        <VText font={HAND} size={52} color={INK_SOFT} spacing={0.1}>上次请过一回</VText>
      </Written>
      <Written t={t} at={tSheng - 0.1} d={0.9} style={{ left: 358, top: 350 }}>
        <VText font={HAND} size={52} color={INK_SOFT} spacing={0.1}>生意好了很多</VText>
      </Written>
    </>
  );
};

// 不是经，也不是求什么，是她自己的一生：一本线装唱本
const Book: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tJing = A("可我去查", "不是经"), tQiu = A("可我去查", "也不是求"), tBook = A("是菩萨她自己") - 0.2;
  const dimWords = 1 - 0.8 * fin(t, tBook, 0.6);
  const word = (c: string, at: number, left: number) => (
    <div style={{ position: "absolute", left, top: 270, opacity: fin(t, at, 0.4) * dimWords }}>
      <div style={{ fontFamily: BOOK, fontSize: 150, color: INK, lineHeight: 1, width: 150, textAlign: "center" }}>{c}</div>
      <svg width={150} height={150} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M 22 128 L 128 22" stroke={CINNABAR} strokeWidth={7} strokeLinecap="round" fill="none" strokeDasharray={160} strokeDashoffset={160 * (1 - smooth((t - at - 0.45) / 0.35))} />
      </svg>
    </div>
  );
  const ob = fin(t, tBook, 0.8);
  return (
    <>
      {word("经", tJing, 640)}
      {word("求", tQiu, 290)}
      <div style={{ position: "absolute", left: 300, top: 470 + (1 - ob) * 30, opacity: ob, transform: "rotate(-2.5deg)" }}>
        <div style={{ position: "absolute", left: 18, top: 24, width: 480, height: 690, backgroundColor: "rgba(40,28,18,0.28)", filter: "blur(14px)" }} />
        <div style={{ position: "relative", width: 480, height: 690, background: "linear-gradient(90deg, #2d3644, #364152 40%, #2f3947)", boxShadow: "inset 0 0 40px rgba(0,0,0,0.35)" }}>
          {/* 右侧装订线 */}
          {[90, 250, 440, 600].map((y) => (
            <React.Fragment key={y}>
              <div style={{ position: "absolute", right: 0, top: y, width: 54, height: 3, backgroundColor: "rgba(236,226,206,0.85)" }} />
              <div style={{ position: "absolute", right: 50, top: y - 3, width: 9, height: 9, borderRadius: 5, backgroundColor: "#1d2430" }} />
            </React.Fragment>
          ))}
          <div style={{ position: "absolute", right: 0, top: 0, width: 3, height: 690, backgroundColor: "rgba(236,226,206,0.85)" }} />
          {/* 题签 */}
          <div style={{ position: "absolute", left: 46, top: 46, width: 96, height: 420, backgroundColor: "#e9dfc8", display: "flex", justifyContent: "center", paddingTop: 30, boxSizing: "border-box", border: "1px solid rgba(80,60,40,0.4)" }}>
            <VText font={BOOK} size={50} color={INK} spacing={0.08} lh={1.2}>陈十四夫人词</VText>
          </div>
        </div>
      </div>
    </>
  );
};

// 片头：一面鼓，一记鼓声，字落下
const TitleDrum: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const hit = GAP("片头").at + 0.1, cx = 540, cy = 760, r = 230;   // 和音效里那一记鼓对齐
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: fin(t, a - 0.3, 0.5) }}>
        <defs>
          <radialGradient id="skin" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#8a6a46" /><stop offset="70%" stopColor="#5a4128" /><stop offset="100%" stopColor="#3a2818" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={r + 26} fill="#24160c" />
        <circle cx={cx} cy={cy} r={r} fill="url(#skin)" opacity={0.85} />
        {Array.from({ length: 40 }, (_, i) => {
          const th = (i / 40) * Math.PI * 2;
          return <circle key={i} cx={cx + Math.cos(th) * (r + 13)} cy={cy + Math.sin(th) * (r + 13)} r={4} fill="#b58f55" opacity={0.8} />;
        })}
        {[0, 0.22, 0.44].map((dl, i) => {
          const p = clamp((t - hit - dl) / 1.8);
          if (p <= 0 || p >= 1) return null;
          return <circle key={i} cx={cx} cy={cy} r={r + 30 + p * 700} fill="none" stroke={CREAM} strokeWidth={3 - p * 2} opacity={(1 - p) * 0.45} />;
        })}
      </svg>
      <Appear t={t} at={hit} d={0.5} dy={0} style={{ left: cx - 187, top: cy - 236 }}>
        <VText font={TITLE} size={220} spacing={0.06} lh={1.7} style={{ textShadow: "0 0 30px rgba(0,0,0,0.7)" }}>鼓词</VText>
      </Appear>
      <Appear t={t} at={hit + 0.8} d={1.0} dy={0} style={{ left: 120, top: 520 }}>
        <VText font={TITLE} size={44} spacing={0.24} color="rgba(244,236,220,0.88)">唱给菩萨听的，是她自己的一生</VText>
      </Appear>
    </>
  );
};

// ---------- 第一回：鼓词视频上的字，写在小纸条上（墨字、纸色，任何画面上都看得清），放在画面右边空处，不挡先生 ----------
const PaperSlip: React.FC<{ t: number; at: number; out?: number; text: string; left: number; top: number; size?: number; rot?: number }> = ({ t, at, out, text, left, top, size = 54, rot = 0 }) => {
  const o = fin(t, at, 0.45) * (out === undefined ? 1 : 1 - fin(t, out, 0.5));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left, top: top + (1 - fin(t, at, 0.45)) * 14, opacity: o, transform: `rotate(${rot}deg)`, width: size * 1.85, padding: `${size * 0.55}px 0 ${size * 0.65}px`,
      backgroundColor: "#ece0c6", boxShadow: "0 8px 24px rgba(0,0,0,0.45)", display: "flex", justifyContent: "center" }}>
      <VText font={TITLE} size={size} color={INK} spacing={0.12} lh={1.2}>{text}</VText>
    </div>
  );
};
const DrumWords: React.FC<{ t: number }> = ({ t }) => {
  const l = "过去，人这", out = A("连邻里") - 0.3;
  const ev: [string, number][] = [["满月", 400], ["周岁", 290], ["结婚", 180], ["出殡", 70]];
  return (
    <>
      {ev.map(([w, x], i) => <PaperSlip key={w} t={t} at={A(l, w) - 0.1} out={out} text={w} left={x} top={250} rot={[-2, 1.5, -1, 2][i]} />)}
      <PaperSlip t={t} at={A("连邻里", "罚唱词") - 0.1} out={A("一场词") + 1.4} text="罚唱词" left={150} top={250} size={66} rot={-1.5} />
      <PaperSlip t={t} at={A("对菩萨，也一样", "许下") - 0.1} text="许愿" left={300} top={250} size={66} rot={-2} />
      <PaperSlip t={t} at={A("对菩萨，也一样", "还愿") - 0.1} text="还愿" left={130} top={250} size={66} rot={1.5} />
    </>
  );
};

// 人情账：许一本词（欠），唱一场（还，盖「讫」），最后盖一方「人情」
const LEDGER_X = [900, 790, 680, 570, 460, 350, 240, 130];
const LedgerPaper: React.FC = () => (
  <>
    <Rules xs={LEDGER_X} top={220} bottom={1190} color="rgba(178,58,42,0.32)" />
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
      {[214, 222, 1188, 1196].map((y) => <line key={y} x1={130} y1={y} x2={900} y2={y} stroke="rgba(178,58,42,0.4)" strokeWidth={y % 2 ? 1.5 : 3} />)}
    </svg>
  </>
);
const Ledger: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tQian = A("先欠着"), tHuan = A("先欠着", "再还"), tRen = A("这不太像拜神", "人情");
  const stamp = (at: number) => { const p = clamp((t - at) / 0.22); return { opacity: p, transform: `scale(${1.3 - 0.3 * p}) rotate(-5deg)` }; };
  return (
    <>
      <LedgerPaper />
      <Appear t={t} at={a + 0.1} d={0.4} dy={0} style={{ left: 818, top: 250 }}><Seal text="许" size={64} /></Appear>
      <Written t={t} at={a + 0.3} d={0.8} style={{ left: 801, top: 350 }}><VText font={HAND} size={58} color={INK} spacing={0.1}>一本词</VText></Written>
      <Appear t={t} at={a + 0.7} d={0.4} dy={0} style={{ left: 708, top: 250 }}><Seal text="还" size={64} color={INK} /></Appear>
      <Written t={t} at={a + 0.9} d={0.8} style={{ left: 691, top: 350 }}><VText font={HAND} size={58} color={INK} spacing={0.1}>唱一场</VText></Written>
      <Appear t={t} at={tQian} d={0.4} dy={0} style={{ left: 806, top: 590 }}>
        <div style={{ fontFamily: HAND, fontSize: 64, color: CINNABAR }}>欠</div>
      </Appear>
      <div style={{ position: "absolute", left: 690, top: 600, ...stamp(tHuan) }}><Seal text="讫" size={92} fill={false} /></div>
      <div style={{ position: "absolute", left: 250, top: 640, ...stamp(tRen) }}><Seal text="人情" size={170} /></div>
    </>
  );
};
// 第四回开头：账上那一笔
const Ledger2: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tWho = A("那生意", "到底");
  return (
    <>
      <LedgerPaper />
      <Written t={t} at={a + 0.1} d={0.8} style={{ left: 801, top: 280 }}><VText font={HAND} size={58} color={INK} spacing={0.1}>上次请过一回</VText></Written>
      <Written t={t} at={a + 0.5} d={0.8} style={{ left: 691, top: 280 }}><VText font={HAND} size={58} color={INK} spacing={0.1}>生意好了很多</VText></Written>
      <Written t={t} at={tWho} d={0.8} style={{ left: 530, top: 280 }}><VText font={HAND} size={92} color={CINNABAR} spacing={0.1}>谁帮的？</VText></Written>
    </>
  );
};

// ---------- 第二回：陈十四的一生，一列一列写出来 ----------
const ChenLife: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const l = "传说她本来";
  const cols: [string, number][] = [
    ["普通女人", A(l, "普通")], ["怀子祈雨", A(l, "怀着")], ["廿四而殁", A(l, "二十四")], ["受人供奉", A("后来被人供")], ["护佑妇孺", A("后来被人供", "专门")],
  ];
  const xs = [600, 505, 410, 315, 220];
  return (
    <>
      <Rules xs={[655, 552, 457, 362, 267, 172]} top={280} bottom={860} o={fin(t, a + 0.2, 0.8)} />
      <Written t={t} at={A("唱得最多", "陈十四") - 0.1} d={0.9} style={{ left: 731, top: 250 }}>
        <VText font={TITLE} size={128} color={INK} spacing={0.08}>陈十四</VText>
      </Written>
      <Appear t={t} at={A("唱得最多", "陈十四") + 0.6} d={0.6} dy={0} style={{ left: 811, top: 700 }}>
        <VText font={NOTE} size={34} color={INK_SOFT} spacing={0.2}>临水夫人 · 陈靖姑</VText>
      </Appear>
      {cols.map(([c, at], i) => (
        <Written key={c} t={t} at={at - 0.1} d={0.8} style={{ left: xs[i] - 49, top: 330 }}>
          <VText font={BOOK} size={58} color={INK} spacing={0.12}>{c}</VText>
        </Written>
      ))}
      <Appear t={t} at={A("后来被人供") - 0.3} d={0.4} dy={0} style={{ left: 304, top: 292 }}>
        <div style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: CINNABAR }} />
      </Appear>
    </>
  );
};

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

// 一千多个人，听一个盲人：一千个墨点围着一个红点；唱一遍，声音一圈圈传过去
const STAGE = { x: 540, y: 300 };
// 一排排围着台坐（露天戏台前的扇形），从前排坐到后排
const CROWD = (() => {
  const pts: { x: number; y: number; d: number; r: number; o: number; born: number }[] = [];
  for (let k = 0; k < 24; k++) {
    const rho = 190 + 30 * k, n = Math.floor((0.86 * Math.PI * rho) / 25);
    for (let j = 0; j < n; j++) {
      const i = k * 200 + j;
      const th = (0.07 + (0.86 * (j + 0.5)) / n) * Math.PI + (rnd(i * 3 + 1) - 0.5) * 0.012;
      const rr = rho + (rnd(i * 3 + 2) - 0.5) * 6;
      const x = STAGE.x + Math.cos(th) * rr, y = STAGE.y + Math.sin(th) * rr;
      if (x < 90 || x > 900 || y < 400 || y > 1210) continue;
      pts.push({ x, y, d: rr, r: 3.4 + 1.8 * rnd(i * 7 + 5), o: 0.5 + 0.35 * rnd(i * 5 + 3), born: (0.9 * k) / 24 + 0.25 * rnd(i * 11 + 7) });
    }
  }
  return pts;
})();
const Crowd: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const l = "唱给她听";
  const waves = [A(l), A(l, "也唱给"), A(l, "唱一遍"), A(l, "再记住")];
  const tRed = A("一千多个人", "一个盲人");
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
      {waves.map((w, i) => {
        const p = (t - w) / 2.0;
        if (p <= 0 || p >= 1) return null;
        return <circle key={i} cx={STAGE.x} cy={STAGE.y} r={30 + p * 950} fill="none" stroke={CINNABAR} strokeWidth={2.5} opacity={(1 - p) * 0.4} />;
      })}
      {CROWD.map((c, i) => {
        const o = fin(t, a + 0.2 + c.born * 1.4, 0.3);
        if (o <= 0) return null;
        let k = 0;
        for (const w of waves) { const R = 30 + ((t - w) / 2.0) * 950; if (t > w) k = Math.max(k, Math.exp(-(((c.d - R) / 55) ** 2))); }
        return <circle key={i} cx={c.x} cy={c.y} r={c.r * (1 + 0.7 * k)} fill={INK} opacity={o * Math.min(1, c.o + 0.5 * k)} />;
      })}
      <circle cx={STAGE.x} cy={STAGE.y} r={13} fill={CINNABAR} opacity={fin(t, tRed - 0.1, 0.4)} />
    </svg>
  );
};

// ---------- 第三回：一片黑里的台（唱的人看不见） ----------
const Gu: React.FC<{ t: number; out: number; color: string; accent: string }> = ({ t, out, color, accent }) => {
  const tGu0 = A("过去唱词的先生"), tMu = A("过去唱词的先生", "盲人"), tGu = A("过去唱词的先生", "瞽词"), tMang = A("过去唱词的先生", "盲词");
  const merge = fin(t, tGu - 0.1, 0.9), o = 1 - fin(t, out, 0.5);
  const cx = W / 2 - 20;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <div style={{ position: "absolute", left: cx - 150, top: 420 - merge * 40, width: 300, textAlign: "center", fontFamily: BOOK, fontSize: 300, color, opacity: fin(t, tGu0, 0.6) * (1 - merge), lineHeight: 1 }}>鼓</div>
      <div style={{ position: "absolute", left: cx - 150, top: 760 - merge * 200, width: 300, textAlign: "center", fontFamily: BOOK, fontSize: 300, color, opacity: fin(t, tMu - 0.1, 0.6) * (1 - merge), lineHeight: 1 }}>目</div>
      <div style={{ position: "absolute", left: cx - 260, top: 420, width: 520, textAlign: "center", fontFamily: BOOK, fontSize: 520, color, opacity: merge, lineHeight: 1 }}>瞽</div>
      <Appear t={t} at={tGu + 0.4} d={0.6} dy={0} style={{ left: 0, width: W, top: 1010, textAlign: "center" }}>
        <span style={{ fontFamily: TITLE, fontSize: 60, color: accent, letterSpacing: "0.3em" }}>瞽词</span>
        <span style={{ fontFamily: TITLE, fontSize: 60, color, opacity: 0.6 * fin(t, tMang - 0.1, 0.5), letterSpacing: "0.3em" }}>　盲词</span>
      </Appear>
    </div>
  );
};
const AUD = (() => {
  const pts: { x: number; y: number; r: number }[] = [];
  for (let row = 0; row < 5; row++) {
    const n = 26 + row * 3, y = 1000 + row * 46;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = 110 + u * 790 + (rnd(row * 50 + i) - 0.5) * 14;
      pts.push({ x, y: y + Math.sin(u * Math.PI) * -38 + (rnd(row * 70 + i) - 0.5) * 10, r: 5 + rnd(row * 90 + i) * 2.5 });
    }
  }
  return pts;
})();
// 「人多险！」：一声大的，周围几声小的回响
const SHOUTS = [
  { x: 270, y: 930, s: 132, rot: -3, dl: 0, o: 1 },
  { x: 110, y: 1110, s: 56, rot: -6, dl: 0.35, o: 0.5 }, { x: 640, y: 1120, s: 60, rot: 5, dl: 0.5, o: 0.5 },
  { x: 330, y: 830, s: 50, rot: 4, dl: 0.7, o: 0.4 }, { x: 680, y: 850, s: 52, rot: -4, dl: 0.85, o: 0.4 }, { x: 400, y: 1160, s: 48, rot: 2, dl: 1.0, o: 0.38 },
];
const DarkStage: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tEye = A("你可能没注意", "唱的人"), tGu = A("过去唱词的先生"), tLiu = A("温州作家");
  const tQ1 = A("台下还有人么？"), tShout = A("台下就一起喊", "人多险"), tZhe = A("台下就一起喊", "人多着");
  const tBig = A("喊声大"), tSmall = A("喊声大", "喊声小"), tOne = A("一个看不见台下"), tOut = A("一个看不见台下", "要靠"), tBack = A("一个看不见台下", "回应"), tHear = A("一个看不见台下", "有人在听");
  const tFlip = A("可台下的人"), tHalo = A("可台下的人", "看不见"), tQ2 = A("求神，也许", "台下");
  const stageO = fin(t, tLiu - 0.2, 0.9) * (1 - 0.85 * fin(t, tFlip, 0.9));
  const amp = clamp(1 + 0.4 * fin(t, tBig, 0.4) - 0.8 * fin(t, tSmall, 0.5), 0, 2);
  const glow = stageO * (0.55 + 0.25 * (amp - 1) * (t < tOne ? 1 : 0) + 0.35 * fin(t, tHear, 0.8));
  const shoutO = fin(t, tShout - 0.1, 0.3) * (1 - fin(t, tOne - 0.4, 0.6));
  const beats: number[] = [];
  for (let b = tBig; b < tOne - 0.3; b += 0.62) beats.push(b);
  const ring = (key: string, cx: number, cy: number, at: number, dur: number, r0: number, r1: number, color: string, o: number) => {
    const p = (t - at) / dur;
    if (p <= 0 || p >= 1) return null;
    return <circle key={key} cx={cx} cy={cy} r={lerp(r0, r1, p)} fill="none" stroke={color} strokeWidth={3} opacity={(1 - p) * o} />;
  };
  return (
    <>
      {/* 闭着的眼睛 */}
      <Stroke t={t} at={tEye - 0.1} d={0.8} dPath="M 350 640 Q 540 770 730 640" color={CREAM} w={6} len={460} o={1 - fin(t, tGu - 0.4, 0.4)} />
      {[0.18, 0.34, 0.5, 0.66, 0.82].map((u, i) => {
        const x = lerp(350, 730, u), y = 640 + 130 * 2 * u * (1 - u) * 1.0;
        return <Stroke key={i} t={t} at={tEye + 0.5 + i * 0.06} d={0.25} dPath={`M ${x} ${y} L ${x + (u - 0.5) * 30} ${y + 34}`} color={CREAM} w={5} len={60} o={1 - fin(t, tGu - 0.4, 0.4)} />;
      })}
      {t > tGu - 0.5 && t < tLiu + 0.5 ? <Gu t={t} out={tLiu - 0.4} color={CREAM} accent={RED_ON_DARK} /> : null}
      {/* 台：一束光，一面鼓 */}
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <radialGradient id="spot" cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor="rgba(255,214,150,0.55)" /><stop offset="100%" stopColor="rgba(255,214,150,0)" />
          </radialGradient>
        </defs>
        <polygon points="470,170 610,170 760,760 320,760" fill="url(#spot)" opacity={glow} />
        <g opacity={stageO}>
          <rect x={455} y={620} width={170} height={110} rx={10} fill="#5a3b22" />
          <ellipse cx={540} cy={620} rx={85} ry={24} fill="#8a6440" />
          <ellipse cx={540} cy={730} rx={85} ry={22} fill="#3e2716" />
          {[650, 700].map((y) => <line key={y} x1={457} y1={y} x2={623} y2={y} stroke="rgba(30,18,10,0.6)" strokeWidth={3} />)}
        </g>
        {beats.map((b, i) => ring(`b${i}`, 540, 660, b, 1.4, 90, 760, CREAM, 0.32 * amp * stageO))}
        {ring("q1", 540, 660, tQ1, 1.8, 90, 700, CREAM, 0.4)}
        {ring("out", 540, 660, tOut, 1.3, 90, 520, CREAM, 0.55)}
        {ring("back", 540, 1100, tBack, 1.3, 40, 520, RED_ON_DARK, 0.7)}
        {/* 台下的人 */}
        {AUD.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={CREAM} opacity={fin(t, tLiu + 0.3 + rnd(i) * 0.8, 0.4) * (0.24 + 0.18 * fin(t, tFlip, 0.8)) * (1 - 0.7 * shoutO)} />
        ))}
        {/* 菩萨的位置：一个空着的光环 */}
        <circle cx={540} cy={330} r={110} fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="6 10" opacity={0.6 * fin(t, tHalo, 0.9)} />
      </svg>
      <Appear t={t} at={tLiu + 0.3} out={tQ1 - 0.5} d={0.6} dy={6} style={{ left: 72, top: 210 }}>
        <div style={{ fontFamily: NOTE, fontSize: 34, color: "rgba(244,236,220,0.7)", letterSpacing: "0.06em" }}>刘文起《温州人的鼓词情结》</div>
      </Appear>
      <Appear t={t} at={tQ1 - 0.1} out={tOne - 0.3} d={0.8} dy={0} style={{ left: 110, top: 300 }}>
        <VText font={TITLE} size={76} spacing={0.2} style={{ opacity: 1 - 0.45 * fin(t, tShout, 0.5) }}>台下还有人么？</VText>
      </Appear>
      {/* 人多险！ */}
      {shoutO > 0 ? SHOUTS.map((s, i) => {
        const o = fin(t, tShout - 0.05 + s.dl, 0.2) * shoutO * s.o * clamp(amp, 0.3, 1);
        const sc = (0.6 + 0.4 * amp) * (0.88 + 0.12 * fin(t, tShout + s.dl, 0.25));
        return <div key={i} style={{ position: "absolute", left: s.x, top: s.y, opacity: o, transform: `rotate(${s.rot}deg) scale(${sc})`, transformOrigin: "50% 50%", fontFamily: HAND, fontSize: s.s, color: CREAM, whiteSpace: "nowrap" }}>人多险！</div>;
      }) : null}
      <Appear t={t} at={tZhe - 0.1} out={tOne - 0.4} d={0.5} dy={0} style={{ left: 72, top: 210 }}>
        <div style={{ fontFamily: NOTE, fontSize: 34, color: "rgba(244,236,220,0.75)", letterSpacing: "0.06em" }}>温州话：人多着呢</div>
      </Appear>
      {/* 许愿的纸条，从台下往上飘 */}
      {([["病好了", 640, -2.5], ["孩子来了", 470, 1.5], ["生意好了", 300, -1]] as [string, number, number][]).map(([w, x, rot]) => {
        const at = A("他们也在等", w) - 0.1, p = smooth((t - at) / 1.8);
        if (t < at) return null;
        return (
          <div key={w} style={{ position: "absolute", left: x, top: lerp(1080, 470, p), opacity: fin(t, at, 0.4), transform: `rotate(${rot}deg)`, width: 104, padding: "30px 0 36px", backgroundColor: "#e9dcc0", boxShadow: "0 8px 24px rgba(0,0,0,0.45)", display: "flex", justifyContent: "center" }}>
            <VText font={TITLE} size={52} color={INK} spacing={0.12}>{w}</VText>
          </div>
        );
      })}
      <Appear t={t} at={tQ2 - 0.1} d={1.0} dy={0} style={{ left: 110, top: 300 }}>
        <VText font={TITLE} size={76} spacing={0.2}>台下还有人么？</VText>
      </Appear>
    </>
  );
};

// ---------- 第四回：实验，一页手写笔记 ----------
const Experiment: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const steps: [string, string][] = [["① 画下心情", "画下"], ["② 撒点盐", "撒点盐"], ["③ 数到五", "数到五"], ["④ 把纸揉掉", "揉成"]];
  const tA = A("她告诉一组人"), tB = A("告诉另一组人"), tSame = A("动作，一模一样"), tRes = A("结果，相信", "心跳"), tCalm = A("心定了");
  const draw = clamp((t - tRes) / 2.2);
  const hand = (s: number, c = INK): React.CSSProperties => ({ fontFamily: HAND, fontSize: s, color: c, letterSpacing: "0.04em", whiteSpace: "nowrap" });
  const path = (down: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = i * 5, base = down ? 20 + 70 * smooth(i / 60) : 20;
      const y = base + (i % 6 === 3 ? -26 : i % 6 === 4 ? 14 : 0) * (down ? 1 - 0.6 * (i / 60) : 1);
      pts.push(`${i ? "L" : "M"}${x},${y}`);
    }
    return pts.join(" ");
  };
  // 讲实验是谁做的、上台唱歌时，先用墨线画一支话筒；开始列动作时淡出，把版面让给清单
  const mic = 1 - fin(t, A("让人上台", "画下") - 0.6, 0.6);
  return (
    <>
      {mic > 0 ? (
        <AbsoluteFill style={{ opacity: mic }}>
          <Stroke t={t} at={a + 0.5} d={1.6} color={INK} w={4} len={700} dPath="M 465 640 A 75 75 0 0 1 615 640 L 615 690 A 75 75 0 0 1 465 690 Z" />
          <Stroke t={t} at={a + 1.5} d={0.8} color={INK} w={3} len={500} o={0.55} dPath="M 476 646 L 604 646 M 470 672 L 610 672 M 478 698 L 602 698" />
          <Stroke t={t} at={a + 1.9} d={0.9} color={INK} w={4} len={400} dPath="M 425 690 A 115 115 0 0 0 655 690" />
          <Stroke t={t} at={a + 2.5} d={0.7} color={INK} w={4} len={400} dPath="M 540 805 L 540 1000 M 455 1010 Q 540 985 625 1010" />
          <Stroke t={t} at={A("让人上台") + 0.2} d={1.2} color={CINNABAR} w={3} len={500} o={0.8} dPath="M 690 600 Q 720 665 690 730 M 735 570 Q 780 665 735 760 M 390 600 Q 360 665 390 730 M 345 570 Q 300 665 345 760" />
        </AbsoluteFill>
      ) : null}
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
      <Stroke t={t} at={tCalm} d={0.8} dPath="M 104 708 C 96 760, 98 800, 112 830 C 300 850, 700 846, 940 820 C 952 760, 950 730, 936 700 C 700 690, 300 690, 104 708 Z" w={4} len={2400} />
      <Appear t={t} at={a + 0.6} d={0.5} dy={0} style={{ left: 0, width: W - 140, top: 1205, textAlign: "right" }}>
        <div style={{ fontFamily: NOTE, fontSize: 32, color: "rgba(40,30,22,0.55)", letterSpacing: "0.06em" }}>Brooks et al., 2016</div>
      </Appear>
    </>
  );
};

// ---------- 天元：无数人的声音聚到一处，聚成一圈光；两边是对联，横批「互相」 ----------
const HALO = { x: 540, y: 700, r: 170 };
const VOICE = "香愿求谢唱词安福平病好子来灵佑心念盼保";
const Halo: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tMany = A("几百年来"), tGather = A("这些声音", "聚在"), tMore = A("这些声音", "唱的人越多"), tReal = A("这些声音", "越真");
  const core = fin(t, a + 0.3, 1.2) * (0.35 + 0.45 * fin(t, tMore, 1.2) + 0.2 * fin(t, tReal, 0.8));
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${HALO.x}px ${HALO.y}px, rgba(255,210,140,${0.42 * core}) 0px, rgba(255,190,120,${0.16 * core}) 150px, rgba(0,0,0,0) 420px)` }} />
      {Array.from({ length: 140 }, (_, i) => {
        const born = tMany + rnd(i * 3 + 1) * 4.6;
        if (t < born) return null;
        const th0 = rnd(i * 5 + 2) * Math.PI * 2, rho0 = 620 + rnd(i * 7 + 3) * 520;
        const drift = (x: number) => rho0 - 70 * Math.max(0, x - born);
        const tc = tGather - 0.6 + rnd(i * 11 + 4) * 1.4;
        const u = smooth((t - tc) / 2.4);
        const rhoT = HALO.r * (0.78 + 0.5 * rnd(i * 13 + 5));
        const rho = lerp(drift(Math.min(t, tc)), rhoT, u);
        const th = th0 + 0.035 * (t - tMany) + u * 0.4;
        const x = HALO.x + Math.cos(th) * rho, y = HALO.y + Math.sin(th) * rho;
        const o = fin(t, born, 1.2) * lerp(0.28 + 0.3 * rnd(i * 17 + 6), 0.85, u);
        const size = lerp(30 + rnd(i * 19 + 7) * 26, 26 + rnd(i * 19 + 7) * 10, u);
        return <div key={i} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, fontFamily: BOOK, fontSize: size, lineHeight: 1, color: u > 0.5 ? GOLD : CREAM, opacity: o }}>{VOICE[i % VOICE.length]}</div>;
      })}
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        <circle cx={HALO.x} cy={HALO.y} r={HALO.r + 60} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray={1460} strokeDashoffset={1460 * (1 - smooth((t - tMore) / 1.6))} opacity={t > tMore ? 0.85 : 0} transform={`rotate(-90 ${HALO.x} ${HALO.y})`} />
        <circle cx={HALO.x} cy={HALO.y} r={HALO.r + 76} fill="none" stroke={GOLD} strokeWidth={1.4} opacity={0.5 * fin(t, tReal, 0.8)} />
      </svg>
    </>
  );
};
const Board: React.FC<{ t: number; at: number; d: number; text: string; left: number; top: number }> = ({ t, at, d, text, left, top }) => (
  <Appear t={t} at={at - 0.15} d={0.5} dy={0} style={{ left, top }}>
    <div style={{ width: 112, padding: "38px 0", background: "linear-gradient(90deg, #7d1e16, #9a2a1e 50%, #7d1e16)", border: "2px solid #c49a52", boxShadow: "0 10px 40px rgba(0,0,0,0.6)", display: "flex", justifyContent: "center" }}>
      <Written t={t} at={at} d={d} style={{ position: "relative" }}>
        <VText font={TITLE} size={58} color="#f1d08a" spacing={0.08}>{text}</VText>
      </Written>
    </div>
  </Appear>
);
const HaloCouplet: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const l1 = L("人用香火"), l2 = L("菩萨用一颗"), l3 = L("互相");
  return (
    <>
      <Halo t={t} a={a} />
      <Board t={t} at={l1.start} d={l1.end - l1.start} text="人用香火和唱词养着菩萨" left={792} top={330} />
      <Board t={t} at={l2.start} d={l2.end - l2.start} text="菩萨用一颗定下来的心养着人" left={176} top={330} />
      <Appear t={t} at={l3.start - 0.1} d={0.6} dy={0} style={{ left: W / 2 - 190, top: 180 }}>
        <div style={{ width: 380, height: 116, background: "linear-gradient(180deg, #9a2a1e, #7d1e16)", border: "2px solid #c49a52", boxShadow: "0 10px 40px rgba(0,0,0,0.6)", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <span style={{ fontFamily: TITLE, fontSize: 74, color: "#f1d08a", letterSpacing: "0.5em", marginRight: "-0.5em" }}>互相</span>
        </div>
      </Appear>
    </>
  );
};

// ---------- 尾声：一百面鼓剩下一二十面；先生和老人坐着公交，从一个村到另一个村；然后一个个暗下去 ----------
const GRID = Array.from({ length: 120 }, (_, i) => ({ x: 170 + (i % 10) * 76, y: 290 + Math.floor(i / 10) * 74, r: rnd(i * 31 + 9) }));
const SURV = [7, 15, 22, 31, 38, 44, 53, 61, 66, 74, 82, 89, 97, 104, 113];
const VILLAGE: [number, number][] = [[200, 330], [360, 300], [540, 350], [710, 420], [830, 540], [740, 660], [580, 700], [410, 730], [250, 810], [220, 940], [360, 1020], [540, 1040], [710, 1090], [840, 1170], [640, 1190]];
const ROAD = (() => {
  const p = VILLAGE;
  let d = `M ${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
  }
  return d;
})();
const Dwindle: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tFew = A("只是现在", "越来越少"), tOnly = A("只是现在", "只剩"), tMap = A("来听的"), tBus = A("来听的", "坐着"), tGo = A("来听的", "从一个村"), tEnd = A("来听的", "另一个村") + 0.8, tOff = A("等有一天");
  const toMap = smooth((t - tMap + 0.2) / 1.4);
  const roadO = fin(t, tMap + 0.4, 0.9) * (1 - fin(t, tOff + 1.6, 1.0));
  // 公交：沿村 3→7 的路走
  const busU = smooth((t - tGo) / Math.max(0.5, tEnd - tGo));
  const seg = 3 + busU * 4, si = Math.min(6, Math.floor(seg)), sf = seg - si;
  const bx = lerp(VILLAGE[si][0], VILLAGE[si + 1][0], sf), by = lerp(VILLAGE[si][1], VILLAGE[si + 1][1], sf);
  const busO = fin(t, tBus - 0.2, 0.5) * (1 - fin(t, tOff + 0.4, 0.6));
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={ROAD} fill="none" stroke="rgba(40,30,22,0.55)" strokeWidth={3} strokeDasharray="10 12" opacity={roadO} />
        {GRID.map((g, i) => {
          const s = SURV.indexOf(i);
          if (s < 0) {
            const o = fin(t, a + 0.1 + g.r * 0.8, 0.4) * (1 - fin(t, tFew + g.r * 2.4, 0.5));
            if (o <= 0) return null;
            return (
              <g key={i} opacity={o}>
                <circle cx={g.x} cy={g.y} r={20} fill="none" stroke={INK} strokeWidth={2.2} />
                <circle cx={g.x} cy={g.y} r={12} fill="rgba(40,30,22,0.16)" />
              </g>
            );
          }
          const [vx, vy] = VILLAGE[s];
          const x = lerp(g.x, vx, toMap), y = lerp(g.y, vy, toMap);
          const red = fin(t, tOnly, 0.6);
          const off = 1 - fin(t, tOff + 0.25 + s * 0.16, 0.35);
          return (
            <g key={i} opacity={fin(t, a + 0.1 + g.r * 0.8, 0.4) * off}>
              <circle cx={x} cy={y} r={20} fill="none" stroke={red > 0.5 ? CINNABAR : INK} strokeWidth={2.6} />
              <circle cx={x} cy={y} r={12} fill={CINNABAR} opacity={0.2 + 0.6 * red} />
            </g>
          );
        })}
        <g opacity={busO} transform={`translate(${bx - 30} ${by - 46})`}>
          <rect x={0} y={0} width={60} height={28} rx={8} fill={INK} />
          <rect x={6} y={5} width={13} height={9} rx={2} fill="#efe6d4" /><rect x={23} y={5} width={13} height={9} rx={2} fill="#efe6d4" /><rect x={40} y={5} width={13} height={9} rx={2} fill="#efe6d4" />
          <circle cx={14} cy={29} r={5} fill={INK} /><circle cx={46} cy={29} r={5} fill={INK} />
        </g>
      </svg>
      <Appear t={t} at={tOnly} out={tMap} d={0.5} dy={0} style={{ left: 120, top: 1180 }}>
        <div style={{ fontFamily: NOTE, fontSize: 32, color: "rgba(40,30,22,0.6)", letterSpacing: "0.06em" }}>温州瓯海：全区词师一二十人（2025）</div>
      </Appear>
    </>
  );
};

// ---------- 结尾 ----------
const BigQ: React.FC<{ t: number; at: number; text?: string; left?: number; top?: number }> = ({ t, at, text = "台下还有人么？", left = W / 2 - 60, top = 360 }) => (
  <Appear t={t} at={at} d={1.0} dy={0} style={{ left, top }}>
    <VText font={TITLE} size={96} spacing={0.22} style={{ textShadow: shadow }}>{text}</VText>
  </Appear>
);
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

// ---------- 场次（按信息单元；一场里的画面跟着讲述长出来；场与场之间叠化） ----------
type Bg = "video" | "paper" | "dark" | "black";
type Scene = { t: number; bg: Bg; vid?: string; Ov?: React.FC<{ t: number; a: number; b: number }>; nosub?: boolean };
const TITLECARD = GAP("片头"), BLACK = GAP("黑底");
const DRUM_AT = A("这叫鼓词") - 0.3;
const SCENES: Scene[] = [
  { t: 0, bg: "video", vid: "temple" },                                   // 庙里正在唱：完整 10 秒
  { t: CLIPS.temple.dur - 0.55, bg: "paper", Ov: QnA },                    // 问与答
  { t: A("可我去查", "不是经") - 0.7, bg: "paper", Ov: Book },   // 「可我去查了才发现」时问答页还在，不留空页
  { t: TITLECARD.at - 0.25, bg: "dark", Ov: TitleDrum, nosub: true },
  { t: SEC(1), bg: "paper", Ov: Chapter(1, "先欠着，成了再还") },
  { t: DRUM_AT, bg: "video", vid: "drum", Ov: DrumWords },                 // 先生打鼓开唱：完整 35 秒
  { t: DRUM_AT + CLIPS.drum.dur - 0.55, bg: "paper", Ov: Ledger },
  { t: SEC(2), bg: "paper", Ov: Chapter(2, "唱她的一生") },
  { t: A("唱得最多") - 0.3, bg: "paper", Ov: ChenLife },
  { t: A("一百年前") - 0.3, bg: "paper", Ov: Diary },
  { t: A("一千多个人") - 0.3, bg: "paper", Ov: Crowd },
  { t: SEC(3), bg: "paper", Ov: Chapter(3, "台下还有人么") },
  { t: A("你可能没注意") - 0.4, bg: "dark", Ov: DarkStage },
  { t: SEC(4), bg: "paper", Ov: Chapter(4, "那到底是谁帮的") },
  { t: A("那生意") - 0.3, bg: "paper", Ov: Ledger2 },
  { t: A("哈佛商学院") - 0.3, bg: "paper", Ov: Experiment },
  { t: A("我愿意再往前") - 0.2, bg: "dark", Ov: HaloCouplet },
  { t: SEC(5), bg: "paper", Ov: Chapter(5, "唱的人少了") },
  { t: A("只是现在") - 0.4, bg: "paper", Ov: Dwindle },
  { t: A("她会不会") - 0.4, bg: "black", Ov: ({ t }) => <BigQ t={t} at={A("她会不会", "台下") - 0.1} /> },
  { t: BLACK.at, bg: "black" },
  { t: A("你家") - 0.6, bg: "black", Ov: Final, nosub: true },
  { t: TL.duration, bg: "black", Ov: Outro, nosub: true },
];
const FADE = 0.55;
const sceneAt = (t: number) => { let k = 0; for (let i = 0; i < SCENES.length; i++) if (SCENES[i].t <= t) k = i; return k; };

const SceneView: React.FC<{ s: Scene; b: number; t: number }> = ({ s, b, t }) => (
  <AbsoluteFill>
    {s.bg === "paper" ? <Paper /> : s.bg === "dark" ? <DarkBg /> : s.bg === "black" ? <AbsoluteFill style={{ backgroundColor: "#0b0907" }} /> : null}
    {s.vid ? (
      <Sequence from={Math.round(s.t * FPS)} durationInFrames={Math.max(1, Math.round((b - s.t + FADE) * FPS))} layout="none">
        <FullVideo v={s.vid} />
      </Sequence>
    ) : null}
    {s.vid ? <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(12,9,7,0.5) 0%, rgba(12,9,7,0) 28%, rgba(0,0,0,0) 60%, rgba(10,8,6,0.45) 78%, rgba(10,8,6,0.15) 100%)" }} /> : null}
    {s.Ov ? <s.Ov t={t} a={s.t} b={b} /> : null}
  </AbsoluteFill>
);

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
  const k = sceneAt(t);
  const s = SCENES[k];
  const b = k + 1 < SCENES.length ? SCENES[k + 1].t : EP02V_END;
  const prev = k > 0 && t < s.t + FADE ? SCENES[k - 1] : null;
  const o = prev ? smooth((t - s.t) / FADE) : 1;
  const shown = o > 0.5 || !prev ? s : prev;
  const nosub = shown.nosub;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0907", width: W, height: H }}>
      {prev ? <SceneView s={prev} b={s.t} t={t} /> : null}
      <AbsoluteFill style={{ opacity: o }}><SceneView s={s} b={b} t={t} /></AbsoluteFill>
      {nosub ? null : <Subs t={t} onPaper={shown.bg === "paper"} />}
      <Grain opacity={shown.bg === "paper" ? 0.05 : 0.09} />
    </AbsoluteFill>
  );
};
