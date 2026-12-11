// 第 05 期「死亡」vibe 版：把 cues.json 的小节和拍换算成成片时间（秒）。
import { BARS } from "../ep05/bars";
import CUES from "./cues.json";

export const PRE: number = CUES.pre;
const BAR_DUR = 2.3338;

// 第 bar 小节第 beat 拍（从 0 数）在成片里的时间
export const tb = (bar: number, beat = 0) => {
  const total = bar - 1 + beat / 3;
  const i = Math.max(0, Math.floor(total));
  const f = total - i;
  const last = BARS.length - 1;
  const s = i <= last ? BARS[i] : BARS[last] + (i - last) * BAR_DUR;
  const e = i + 1 <= last ? BARS[i + 1] : s + BAR_DUR;
  return PRE + s + f * (e - s);
};
export const BEAT = BAR_DUR / 3;

type At = number[] | { t?: number; after78?: number };
const atT = (a: At): number => {
  if (Array.isArray(a)) return tb(a[0], a[1] ?? 0);
  if (a.after78 !== undefined) return tb(78) + a.after78;
  return a.t ?? 0;
};

export type Sub = { id: string; s: number; e: number; zh: string; en: string; hl?: string; quote?: boolean };
const RAW = CUES.subs as { id: string; at: At; end?: At; zh: string; en: string; hl?: string; quote?: boolean }[];
export const SUBS: Sub[] = RAW.map((r, i) => {
  const s = atT(r.at);
  const e = r.end ? atT(r.end) : i + 1 < RAW.length ? atT(RAW[i + 1].at) - 0.12 : s + 4;
  return { id: r.id, s, e, zh: r.zh, en: r.en, hl: r.hl, quote: r.quote };
});
export const S: Record<string, number> = {};
export const E: Record<string, number> = {};
for (const x of SUBS) { S[x.id] = x.s; E[x.id] = x.e; }

export type Chapter = { s: number; n: string; zh: string; en: string };
export const CHAPTERS: Chapter[] = (CUES.chapters as { at: At; n: string; zh: string; en: string }[]).map((c) => ({ s: atT(c.at), n: c.n, zh: c.zh, en: c.en }));

export const REF_S = tb(78) + CUES.refsAfter78;
export const REF_E = REF_S + CUES.refsDur;
export const OUTRO_S = REF_E;
export const OUTRO_DUR: number = CUES.outroDur;
export const TOTAL = OUTRO_S + OUTRO_DUR;
