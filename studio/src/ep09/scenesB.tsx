// EP09 S09–S17：观（光、花）→ 观不写在时间里 → 小我（往事拼成的人）→ 记忆没了，会发生什么 → 小我散掉
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { T } from "./timing";
import {
  Aside8, between, Cam, Cell, clamp, Dark, Dust, ease, easeOut, Film, Flame, FONT_KAI, Halo, Label, lerp, MEMS, Orb, P9, Plate9, Say, Src,
} from "./kit";
import { layerY, Person4 } from "./person";

type S = React.FC<{ t: number }>;

// ───────── S09 观：一束光打进暗室 ─────────
export const S09: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L181.jpg" t={t} t0={T.guan - 0.4} t1={T.flower + 0.4} zoom={[1.0, 1.12]} ox={760} oy={360} />
    <Src text="出处：天魂（不随身走的那一份）" />
  </AbsoluteFill>
);

// ───────── S10 花在前，看花的人在后（花是被看见的；看见它的，是观） ─────────
export const FLOWER = { x: 1160, y: 330 };
export const S10: S = ({ t }) => {
  const back = ease(t, T.seer - 0.6, T.seer + 1.8);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Cam s={lerp(1.9, 1.0, back)} ox={FLOWER.x} oy={FLOWER.y}>
        <Plate9 src="plate_L101.jpg" t={t} t0={0} t1={1} zoom={[1, 1]} />
      </Cam>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 55% 60% at 46% 62%, rgba(255,236,196,${0.16 * back}) 0%, rgba(255,236,196,0) 70%)`, mixBlendMode: "screen" }} />
      <Src text="出处：良知（王阳明）· 觉知（《当下的力量》）" o={back} dark />
    </AbsoluteFill>
  );
};

// ───────── S11 迹在时间里走；观不动 ─────────
export const HALO_PT = { x: 960, y: 330 };
export const S11: S = ({ t }) => {
  const cells: Cell[] = Array.from({ length: 30 }, (_, i) => ({ img: MEMS[(i * 3) % MEMS.length], fade: 0.25 }));
  const o = ease(t, T.notTime - 0.3, T.notTime + 0.6);
  return (
    <AbsoluteFill style={{ background: "#050403" }}>
      <Dark />
      <Halo x={HALO_PT.x} y={HALO_PT.y} t={t} r={420} />
      <Film x={0} y={720} fw={210} cells={cells} offset={(t - T.notTime) * 140 + 200} o={o} light={0.85} />
      <Say text="观" y={HALO_PT.y - 46} size={64} o={ease(t, T.notTime + 0.4, T.notTime + 1.2)} color="rgba(60,44,24,0.85)" shadow="none" />
      <Say text="迹" x={70} y={694} size={46} o={0.8 * ease(t, T.notTime + 0.8, T.notTime + 1.6)} color="rgba(250,236,206,0.9)" />
    </AbsoluteFill>
  );
};

// ───────── S12 举着镜子挡住脸：镜子里是远处的一个人（盯着往事，认成自己） ─────────
export const MIRROR = { x: 950, y: 460 };
export const S12: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L149.jpg" t={t} t0={T.problem - 0.3} t1={T.built + 0.6} zoom={[1.0, 1.3]} ox={MIRROR.x} oy={MIRROR.y} />
  </AbsoluteFill>
);

// ───────── 小我：往事一张张贴成一个人，火在里面 ─────────
const inFig = (x: number, y: number) => {
  const dx = Math.abs(x - 960);
  const head = Math.hypot(x - 960, y - 280) < 88;
  const half = y < 440 ? 175 - (440 - y) * 1.1 : 175 - (y - 440) * 0.22;
  const torso = y > 395 && y < 660 && dx < half;
  const legs = y >= 690 && y < 890 && dx < 112 && dx > 26;
  return head || torso || legs;
};
const TILES = (() => {
  const out: { x: number; y: number; rot: number; img: string; d: number; fx: number; fy: number }[] = [];
  let n = 0;
  for (let y = 200; y < 900; y += 54) {
    for (let x = 770; x < 1160; x += 70) {
      const jx = x + ((n * 37) % 23) - 11, jy = y + ((n * 53) % 19) - 9;
      if (inFig(jx, jy)) {
        const a = (n * 2.39996) % (Math.PI * 2);
        out.push({ x: jx, y: jy, rot: ((n * 29) % 21) - 10, img: MEMS[(n * 7) % MEMS.length], d: ((n * 0.618) % 1), fx: 960 + Math.cos(a) * 1300, fy: 540 + Math.sin(a) * 900 });
      }
      n++;
    }
  }
  return out;
})();
export const CORE = { x: 960, y: 520 };
export const Cocoon: React.FC<{ t: number; build: number; scatter: number; fade?: number; glow?: number }> = ({ t, build, scatter, fade = 0, glow = 0 }) => (
  <>
    {TILES.map((p, i) => {
      const k = easeOut(clamp((build - p.d * 0.6) / 0.4));
      const sc = clamp((scatter - p.d * 0.5) / 0.5);
      if (k <= 0 || sc >= 1) return null;
      const e = easeOut(sc);
      const x = lerp(p.fx, p.x, k) + (p.x - CORE.x) * 1.6 * e, y = lerp(p.fy, p.y, k) + (p.y - CORE.y) * 1.2 * e - 180 * e;
      return (
        <div key={i} style={{ position: "absolute", left: x - 42, top: y - 31, width: 84, height: 63, transform: `rotate(${p.rot + (1 - k) * 40 + e * 30}deg)`, opacity: (1 - e) * 0.94,
          border: "3px solid #efe6d4", boxShadow: "0 6px 14px rgba(0,0,0,0.55)", background: "#efe6d4", overflow: "hidden" }}>
          <Img src={P9(`mem_${p.img}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: `sepia(${0.3 + 0.5 * fade}) saturate(${1 - 0.7 * fade}) brightness(${0.85 - 0.2 * fade})` }} />
        </div>
      );
    })}
    <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", opacity: 0.8 + 0.2 * glow }}><Flame x={CORE.x} y={CORE.y + 70} s={1.05} t={t} glow={0.9 + glow} /></div>
    <Dust x={800} y={200} w={320} h={700} k={between(scatter, 0.05, 1)} n={160} />
  </>
);

export const S13: S = ({ t }) => {
  const build = between(t, T.built - 0.4, T.built + 2.6);
  const off = ease(t, T.onlyTrace, T.onlyTrace + 0.8);
  const lab = (a: number) => ease(t, a, a + 0.35) * (1 - off);
  return (
    <AbsoluteFill style={{ background: "#050403" }}>
      <Dark />
      <Cocoon t={t} build={build} scatter={0} fade={off} glow={0.5 * off} />
      <Say text="小我" x={1210} y={300} size={64} o={ease(t, T.small + 0.5, T.small + 1.2)} color="rgba(250,236,206,0.95)" />
      <Label text="失败过的人" x={760} y={470} o={lab(T.says + 1.0)} rot={-5} />
      <Label text="被辜负过的人" x={1170} y={600} o={lab(T.betrayed)} rot={4} />
      <Label text="不够好的人" x={790} y={730} o={lab(T.notGood)} rot={-2} />
      <Aside8 text="（小我：我不听）" x={1250} y={780} o={ease(t, T.notGood + 0.9, T.notGood + 1.4) * (1 - off)} size={32} />
      <Src text="出处：唯识“末那识执藏识为我” · 《当下的力量》“小我”" />
    </AbsoluteFill>
  );
};

// ───────── S14 记忆没了，会发生什么：四层图回来，各层的状态跟着旁白变 ─────────
const OTHERS = [{ x: 170, y: 230 }, { x: 1750, y: 220 }, { x: 170, y: 700 }, { x: 1760, y: 560 }, { x: 200, y: 900 }, { x: 1730, y: 880 }];
export const S14: S = ({ t }) => {
  const H = (a: number, b: number) => ease(t, a, a + 0.6) * (1 - ease(t, b - 0.2, b + 0.4));
  // 各层高亮（观,我,迹,身）
  const hTrace = Math.max(H(T.lost - 0.2, T.piano), H(T.notAll, 1e9));
  const hSelf = H(T.selfStays, T.guanStays);
  const hGuan = H(T.guanStays, T.notAll);
  const all = Math.max(1 - ease(t, T.lost - 0.4, T.lost + 0.2), ease(t, T.share, T.share + 1.0));
  const hi = [Math.max(hGuan, all), Math.max(hSelf, all), Math.max(hTrace, all), Math.max(all, H(T.piano - 0.3, T.selfStays))];
  const blank = ease(t, T.lost + 0.3, T.lost + 1.8);
  const relit = between(t, T.others + 1.4, T.share + 0.8);
  return (
    <AbsoluteFill style={{ background: "#060505" }}>
      <Dark />
      {/* 记得你的人：四周一盏盏小灯，一根根细线连到你的胶片上 */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {OTHERS.map((p, i) => {
          const a = T.others + 0.2 + i * 0.35;
          const k = easeOut(between(t, a + 0.4, a + 1.6));
          const tx = 960 + (i % 2 ? 1 : -1) * (260 + (i % 3) * 50), ty = layerY(2) + (i < 2 ? -40 : i > 3 ? 40 : 0);
          if (k <= 0) return null;
          const u = ((t - a) * 0.6) % 1;
          return (
            <g key={i}>
              <line x1={p.x} y1={p.y} x2={lerp(p.x, tx, k)} y2={lerp(p.y, ty, k)} stroke="rgba(255,214,150,0.55)" strokeWidth={1.5} />
              {k >= 1 && <circle cx={lerp(p.x, tx, u)} cy={lerp(p.y, ty, u)} r={3} fill="rgba(255,236,196,0.9)" />}
            </g>
          );
        })}
      </svg>
      {OTHERS.map((p, i) => <Orb key={i} x={p.x} y={p.y} r={7} on={ease(t, T.others + 0.2 + i * 0.35, T.others + 0.8 + i * 0.35)} />)}
      <Person4 t={t} hi={hi} dim={0.7} filmBlank={blank} relit={relit} flameUp={hSelf} haloUp={hGuan} />
    </AbsoluteFill>
  );
};

// ───────── S15 琴键铺成的路（手还会弹琴，脚还认得回家的路） ─────────
export const S15: S = ({ t }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Plate9 src="plate_L151.jpg" t={t} t0={T.piano - 0.4} t1={T.selfStays + 0.4} zoom={[1.0, 1.35]} ox={1170} oy={240} />
  </AbsoluteFill>
);

// ───────── S16 小我散掉，火还在 ─────────
export const S16: S = ({ t }) => {
  const sc = between(t, T.scatter + 2.0, T.scatter + 4.6);
  const push = ease(t, T.notYou - 0.5, T.notYouEnd + 1.0);
  return (
    <AbsoluteFill style={{ background: "#050403" }}>
      <Dark />
      <Cam s={lerp(1, 1.18, push)} ox={CORE.x} oy={CORE.y}>
        <Cocoon t={t} build={1} scatter={sc} fade={0.4} glow={0.6 * sc} />
      </Cam>
    </AbsoluteFill>
  );
};
