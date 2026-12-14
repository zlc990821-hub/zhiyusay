// 四维正多胞体（施莱夫利找全的六种）：顶点坐标 + 边；4D 旋转 → 透视投影到 3D → 投影到屏幕。
// 坐标来自标准构造（Coxeter, Regular Polytopes）；边 = 最短顶点距离的顶点对。
export type V4 = [number, number, number, number];
const PHI = (1 + Math.sqrt(5)) / 2;

const perms = (a: number[]): number[][] => {
  if (a.length <= 1) return [a.slice()];
  const out: number[][] = [];
  a.forEach((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).forEach((p) => out.push([x, ...p])));
  return out;
};
const parity = (p: number[]) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s++;
  return s % 2;
};
/** 所有符号组合（0 不取负） */
const signs = (v: number[]): number[][] => {
  let out: number[][] = [[]];
  v.forEach((x) => { out = out.flatMap((o) => (x === 0 ? [[...o, 0]] : [[...o, x], [...o, -x]])); });
  return out;
};
/** 全排列（去重） */
const allPerm = (v: number[]) => perms([0, 1, 2, 3]).map((p) => p.map((i) => v[i]));
/** 偶排列 */
const evenPerm = (v: number[]) => perms([0, 1, 2, 3]).filter((p) => parity(p) === 0).map((p) => p.map((i) => v[i]));
const uniq = (vs: number[][]) => {
  const m = new Map<string, number[]>();
  vs.forEach((v) => m.set(v.map((x) => x.toFixed(5)).join(","), v));
  return [...m.values()];
};
const edgesOf = (vs: number[][]) => {
  let dmin = Infinity;
  const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
  for (let i = 1; i < vs.length; i++) dmin = Math.min(dmin, d2(vs[0], vs[i]));
  const E: [number, number][] = [];
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (Math.abs(d2(vs[i], vs[j]) - dmin) < 1e-4 * dmin) E.push([i, j]);
  return E;
};
const norm = (vs: number[][]) => {
  const r = Math.max(...vs.map((v) => Math.hypot(...v)));
  return vs.map((v) => v.map((x) => x / r) as V4);
};

export type Poly = { name: string; cells: number; V: V4[]; E: [number, number][] };
const make = (name: string, cells: number, raw: number[][]): Poly => {
  const V = norm(uniq(raw));
  return { name, cells, V, E: edgesOf(V) };
};

const s5 = 1 / Math.sqrt(5);
const P5 = make("五胞体", 5, [[1, 1, 1, -s5], [1, -1, -1, -s5], [-1, 1, -1, -s5], [-1, -1, 1, -s5], [0, 0, 0, 4 * s5]]);
const P8 = make("超立方体", 8, signs([1, 1, 1, 1]));
const P16 = make("十六胞体", 16, allPerm([1, 0, 0, 0]).flatMap(signs));
const P24 = make("二十四胞体", 24, allPerm([1, 1, 0, 0]).flatMap(signs));
const P600 = make("六百胞体", 600, [
  ...allPerm([1, 0, 0, 0]).flatMap(signs),
  ...signs([0.5, 0.5, 0.5, 0.5]),
  ...evenPerm([PHI / 2, 0.5, 1 / (2 * PHI), 0]).flatMap(signs),
]);
const s = Math.sqrt(5), p2 = PHI * PHI, pm1 = 1 / PHI, pm2 = 1 / p2;
const P120 = make("一百二十胞体", 120, [
  ...allPerm([0, 0, 2, 2]).flatMap(signs),
  ...allPerm([1, 1, 1, s]).flatMap(signs),
  ...allPerm([pm2, PHI, PHI, PHI]).flatMap(signs),
  ...allPerm([pm1, pm1, pm1, p2]).flatMap(signs),
  ...evenPerm([0, pm2, 1, p2]).flatMap(signs),
  ...evenPerm([0, pm1, PHI, s]).flatMap(signs),
  ...evenPerm([pm1, 1, PHI, 2]).flatMap(signs),
]);
export const POLYS: Poly[] = [P5, P8, P16, P24, P120, P600];
export const TESSERACT = P8;

/** 4D 旋转（xw 平面 a，yz 平面 b，zw 平面 c）→ 4D 透视到 3D → 3D 旋转 ry → 透视到 2D。返回屏幕坐标与深度（0..1，越大越近） */
export const project = (V: V4[], a: number, b: number, c = 0, ry = 0.35, d4 = 2.6, d3 = 3.2) =>
  V.map(([x, y, z, w]) => {
    let X = x * Math.cos(a) - w * Math.sin(a), W = x * Math.sin(a) + w * Math.cos(a);
    let Y = y * Math.cos(b) - z * Math.sin(b), Z = y * Math.sin(b) + z * Math.cos(b);
    const Z2 = Z * Math.cos(c) - W * Math.sin(c); W = Z * Math.sin(c) + W * Math.cos(c); Z = Z2;
    const k4 = d4 / (d4 - W);
    X *= k4; Y *= k4; Z *= k4;
    const X2 = X * Math.cos(ry) + Z * Math.sin(ry), Z3 = -X * Math.sin(ry) + Z * Math.cos(ry);
    const k3 = d3 / (d3 - Z3);
    return { x: X2 * k3, y: Y * k3, depth: (W + 1) / 2, z: Z3 };
  });
