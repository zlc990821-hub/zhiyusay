// 第 06 期「意识」vibe 版的几何：侧脸、神经元点、俯视的左右脑、打坐的人、恒河、胶片。全部固定种子，每帧只读不写。
import { CEREBELLUM, OUT, rand, smoothClosed } from "../ep05v/geo";
export { CEREBELLUM, DUST, GYRI, STARS, brainPath, clamp, eio, eo3, lerp, nz, ramp, rand, sm, smoothClosed, win } from "../ep05v/geo";

// ---------- 侧脸（朝右）。原点在颅腔中心，单位像素（缩放 1）----------
const PROFILE: [number, number][] = [
  [-92, 335], [-88, 225], [-140, 130], [-188, 10], [-176, -125], [-95, -212], [25, -228], [128, -182],
  [182, -95], [196, -20], [200, 18], [236, 78], [214, 100], [212, 128], [203, 146], [210, 164],
  [196, 208], [150, 238], [72, 236], [78, 300], [86, 340],
];
export const headPath = () => smoothClosed(PROFILE, 1);
export const EYE = { x: 150, y: 8 };
export const HEAD_LIGHT = { x: 0, y: -70 };

// ---------- 点是否在多边形里 ----------
export const inPoly = (x: number, y: number, poly: [number, number][]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const inCb = (x: number, y: number) => {
  const c = Math.cos(-CEREBELLUM.rot), s = Math.sin(-CEREBELLUM.rot);
  const dx = x - CEREBELLUM.x, dy = y - CEREBELLUM.y;
  const u = dx * c - dy * s, v = dx * s + dy * c;
  return (u * u) / (CEREBELLUM.rx * CEREBELLUM.rx) + (v * v) / (CEREBELLUM.ry * CEREBELLUM.ry) < 0.92;
};

// ---------- 神经元：大脑里的点（归一化坐标）。小脑约占八成 ----------
export type Neuron = { x: number; y: number; cb: boolean; ph: number; f: number; o: number; i: number };
export const NEURONS: Neuron[] = (() => {
  const out: Neuron[] = [];
  let k = 0, nc = 0, nb = 0;
  while (nc < 210 && k < 20000) {
    const x = (rand(k, 1201) - 0.5) * 1.95, y = -0.8 + rand(k, 1203) * 1.3;
    k++;
    if (inPoly(x, y, OUT) && !inCb(x, y)) { out.push({ x, y, cb: false, ph: rand(k, 1205) * 6.28, f: 0.6 + rand(k, 1207) * 1.8, o: rand(k, 1209), i: out.length }); nc++; }
  }
  let m = 0;
  while (nb < 820 && m < 40000) {
    const x = CEREBELLUM.x + (rand(m, 1211) - 0.5) * 2 * CEREBELLUM.rx, y = CEREBELLUM.y + (rand(m, 1213) - 0.5) * 2 * CEREBELLUM.ry;
    m++;
    if (inCb(x, y)) { out.push({ x, y, cb: true, ph: rand(m, 1215) * 6.28, f: 0.6 + rand(m, 1217) * 1.8, o: rand(m, 1219), i: out.length }); nb++; }
  }
  return out;
})();

// ---------- 俯视的半个大脑（左右对称）：脑回线（归一化，半宽 1，半高 1）----------
export const HEMI_GYRI: [number, number][][] = (() => {
  const out: [number, number][][] = [];
  for (let k = 0; k < 46; k++) {
    let x = (rand(k, 1301) - 0.5) * 1.8, y = (rand(k, 1303) - 0.5) * 1.9;
    let h = rand(k, 1305) * Math.PI * 2;
    const line: [number, number][] = [[x, y]];
    const n = 6 + Math.floor(rand(k, 1307) * 7);
    for (let j = 0; j < n; j++) {
      h += (rand(k * 29 + j, 1309) - 0.5) * 1.7;
      x += Math.cos(h) * 0.11; y += Math.sin(h) * 0.11;
      line.push([x, y]);
    }
    out.push(line);
  }
  return out;
})();
export const FIBERS = Array.from({ length: 26 }, (_, i) => ({ y: -0.62 + (1.24 * i) / 25 + (rand(i, 1311) - 0.5) * 0.03, bow: (rand(i, 1313) - 0.5) * 0.12, cut: rand(i, 1315) }));

// ---------- 打坐的人（正面）。单位像素，原点在两腿之间的地面 ----------
const SEAT_R: [number, number][] = [
  [26, -352], [60, -330], [110, -312], [136, -280], [148, -220], [156, -160], [168, -110], [214, -76], [232, -40], [200, -12], [100, -2], [0, -6],
];
export const SEAT: [number, number][] = [...SEAT_R, ...SEAT_R.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
export const seatPath = () => smoothClosed(SEAT, 1);
export const SEAT_HEAD = { x: 0, y: -392, r: 46 };

// ---------- 恒河的水点 ----------
export const RIVER = Array.from({ length: 420 }, (_, i) => ({ u: rand(i, 1401), v: rand(i, 1403), sp: 0.5 + rand(i, 1405), r: 0.8 + rand(i, 1407) * 2.2, ph: rand(i, 1409) * 6.28 }));

// ---------- 向内的漩涡 ----------
export const SPIRAL = Array.from({ length: 340 }, (_, i) => ({ a: rand(i, 1501) * 6.28, r: 0.25 + rand(i, 1503) * 0.75, sp: 0.6 + rand(i, 1505) * 0.8, s: 0.8 + rand(i, 1507) * 2 }));
