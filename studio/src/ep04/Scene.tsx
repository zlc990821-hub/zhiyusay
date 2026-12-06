// EP04 3D layer: simulated ink (tools/ink_sim.py frames) + water/space background, particle states with
// staggered morphs, deep bokeh dust, bloom + AgX tone mapping, and the gold ↔ ink-on-xuan-paper grade.
import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { buildStates, CAM_Z, footZoom, FOV, H, hash, MOUTH, N, SEQ, State, W } from "./particles";
import { T, T_FWD1, T_IMPACT, T_LEAP, T_REV0, T_REV1 } from "./timing";

// ───────── shaders ─────────
const vert = /* glsl */ `
  attribute vec3 aCol; attribute float aB; attribute float aSeed;
  uniform float uSize, uFocus, uAperture, uPx;
  varying vec3 vC; varying float vSoft;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = max(-mv.z, 0.05);
    float base = uSize * (0.55 + 0.9 * fract(aSeed * 7.13)) * uPx / depth;
    float coc = abs(depth - uFocus) * uAperture * uPx / depth;
    float sz = max(base, 0.0) + coc;
    gl_PointSize = clamp(sz, 1.0, 90.0);
    float energy = (base * base) / max(sz * sz, 1e-3);
    vC = aCol * aB * energy * (0.8 + 0.4 * fract(aSeed * 91.7));
    vSoft = clamp(coc / max(sz, 1e-3), 0.0, 1.0);
  }`;
const frag = /* glsl */ `
  varying vec3 vC; varying float vSoft;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float g = exp(-d * d * 3.5);
    float disk = smoothstep(1.0, 0.82, d) * (0.75 + 0.25 * d);
    gl_FragColor = vec4(vC * mix(g, disk, vSoft), 1.0);
  }`;

const gradeFrag = /* glsl */ `
  uniform float uInk, uFrame; uniform vec2 uC;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 c = uv - 0.5;
    float ca = 0.0018 * dot(c, c) * 4.0;
    vec3 col = vec3(texture2D(inputBuffer, uv + c * ca).r, inputColor.g, texture2D(inputBuffer, uv - c * ca).b);
    // xuan paper soaks outward from a point (or shrinks back into one)
    vec2 sp = vec2(uv.x, 1.0 - uv.y);
    float dist = length((sp - uC) * vec2(16.0 / 9.0, 1.0));
    float edge = fbm(sp * vec2(7.0, 5.0) + 3.0) * 0.28;
    float R = uInk * 2.7 - 0.1;
    float m = 1.0 - smoothstep(R - 0.08, R + 0.02, dist + edge);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 paper = vec3(0.84, 0.78, 0.67) * (0.94 + 0.06 * fbm(uv * vec2(380.0, 240.0))) * (0.97 + 0.03 * fbm(uv * 9.0));
    vec3 ink = vec3(0.004, 0.004, 0.005);
    float k = 1.0 - exp(-lum * 3.2);
    vec3 inkCol = mix(paper, ink, k);
    float tide = smoothstep(0.0, 0.5, m) * smoothstep(1.0, 0.5, m) * 0.10;
    col = mix(col, inkCol * (1.0 - tide), m);
    float v = smoothstep(0.95, 0.25, length(c * vec2(1.0, 1.25)));
    col *= mix(0.55 + 0.45 * v, 0.86 + 0.14 * v, m);
    float g = h(uv * vec2(1920.0, 1080.0) + uFrame * 13.1) - 0.5;
    col += g * mix(0.022, 0.035, m);
    outputColor = vec4(col, 1.0);
  }`;
class GradeEffect extends Effect {
  constructor() {
    super("Grade", gradeFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([["uInk", new THREE.Uniform(0)], ["uFrame", new THREE.Uniform(0)], ["uC", new THREE.Uniform(new THREE.Vector2(0.5, 0.5))]]),
    });
  }
}

const dyeVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
const dyeFrag = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uDye; uniform vec4 uWin; uniform float uT, uOn, uDropY, uDropA, uSurfY, uSurfA, uGlow, uWater;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 sp = vec2(vUv.x, 1.0 - vUv.y);
    // space: deep blue-black with a faint glow; water: lighter at the top, with light shafts
    vec3 space = mix(vec3(0.010, 0.013, 0.026), vec3(0.003, 0.004, 0.009), smoothstep(0.0, 0.9, length((sp - vec2(0.5, 0.42)) * vec2(1.5, 1.0))));
    vec3 water = mix(vec3(0.016, 0.030, 0.054), vec3(0.004, 0.008, 0.018), smoothstep(0.0, 1.0, sp.y));
    vec2 d = sp - vec2(0.5, -0.35); float ang = atan(d.x, d.y);
    float rays = n(vec2(ang * 9.0, uT * 0.15)) * n(vec2(ang * 23.0 + 4.0, uT * 0.22 + 2.0));
    water += vec3(0.08, 0.13, 0.19) * pow(rays, 2.2) * smoothstep(1.0, 0.0, sp.y) * smoothstep(0.8, 0.0, abs(ang)) * 0.6;
    vec3 c = mix(space, water, uWater);
    vec2 su = uWin.xy + sp * uWin.zw;
    float ink = 0.0;
    if (uOn > 0.0 && su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) ink = texture2D(uDye, vec2(su.x, 1.0 - su.y)).r;
    ink *= uOn;
    vec3 thin = vec3(0.42, 0.58, 0.78), gold = vec3(1.0, 0.68, 0.30);
    vec3 ic = mix(thin, gold, smoothstep(0.04, 0.45, ink));
    c += ic * pow(ink, 1.35) * (0.75 + 0.9 * uGlow);
    vec2 q = (sp - vec2(0.5, uDropY)) * vec2(16.0 / 9.0, 1.0);
    float tear = exp(-(q.x * q.x) / 0.00012 - (q.y * q.y) / (q.y < 0.0 ? 0.0011 : 0.00016));
    c += gold * tear * 6.0 * uDropA;
    float sl = exp(-pow((sp.y - uSurfY) / 0.0018, 2.0)) * (0.35 + 0.65 * n(vec2(sp.x * 60.0, uT * 2.0)));
    float spread = exp(-pow((sp.x - 0.5) / (0.06 + 0.5 * max(uSurfA, 0.0)), 2.0));
    c += vec3(0.6, 0.75, 0.95) * sl * (0.12 + 1.2 * spread * (1.0 - max(uSurfA, 0.0))) * step(0.0, uSurfA) * 0.35 * uWater;
    gl_FragColor = vec4(c, 1.0);
  }`;

// ───────── ink timing ─────────
const SF0 = 14, SIM_FRAMES = 270, SIM_SRC: [number, number] = [0.5, 0.13], DROP_V = 0.3;
type Win = { x0: number; y0: number; w: number; h: number };
const WIN_KEYS: [number, number, number][] = [[0, 0.40, DROP_V], [30, 0.48, 0.25], [60, 0.60, 0.15], [120, 0.74, 0.02], [204, 0.84, -0.10], [270, 0.88, -0.12]];
const followWin = (sf: number, z = 1): Win => {
  let k = 0; while (k < WIN_KEYS.length - 2 && sf > WIN_KEYS[k + 1][0]) k++;
  const [f0, h0, v0] = WIN_KEYS[k], [f1, h1, v1] = WIN_KEYS[k + 1];
  const e = easeInOut(clamp((sf - f0) / (f1 - f0)));
  const h = (h0 + (h1 - h0) * e) * z, v = v0 + (v1 - v0) * e, w = h * (W / H);
  return { x0: SIM_SRC[0] - w / 2, y0: SIM_SRC[1] - v * h, w, h };
};
const centredWin = (h: number, cy = 0.52): Win => { const w = h * (W / H); return { x0: 0.5 - w / 2, y0: cy - h / 2, w, h }; };
const lerpWin = (a: Win, b: Win, e: number): Win => ({ x0: a.x0 + (b.x0 - a.x0) * e, y0: a.y0 + (b.y0 - a.y0) * e, w: a.w + (b.w - a.w) * e, h: a.h + (b.h - a.h) * e });
const impactZoom = (t: number, ti: number) => (t < ti ? 12 : t < ti + 0.5 ? 1 + 11 * Math.pow(1 - easeOut((t - ti) / 0.5), 2) : 1);

export type Dye = { on: number; sf: number; win: Win; water: number; dropY: number; dropA: number; surfA: number; glow: number };
const NONE: Dye = { on: 0, sf: SF0, win: centredWin(1), water: 0, dropY: -1, dropA: 0, surfA: -1, glow: 0 };

export const dyeAt = (t: number): Dye => {
  // ── A: cold open ──
  if (t < T.same + 1.6) {
    const water = 1 - clamp((t - T.same - 0.3) / 1.3);
    if (t < T.say - 0.3) {
      let sf = SF0;
      if (t >= T_IMPACT && t < T_REV0) sf = Math.min(SF0 + (t - T_IMPACT) * 30, SF0 + (T_FWD1 - T_IMPACT) * 30);
      else if (t >= T_REV0 && t < T_REV1) sf = SF0 + (T_FWD1 - T_IMPACT) * 30 * (1 - easeInOut((t - T_REV0) / (T_REV1 - T_REV0)));
      const zoom = t < T_REV1 ? impactZoom(t, T_IMPACT) : 1;
      const win = followWin(sf, zoom);
      const entry = (SIM_SRC[1] - win.y0) / win.h;
      const fall = clamp((t - (T.drop - 0.1)) / (T_IMPACT - T.drop + 0.1));
      let dropY = -0.08 + (entry + 0.01 + 0.08) * fall * fall, dropA = t > T.drop - 0.1 && t < T_IMPACT ? 1 : t < T_IMPACT + 0.12 && t >= T_IMPACT ? 1 - (t - T_IMPACT) / 0.12 : 0;
      if (t > T_REV1 - 0.2) { // gathered back into a drop … which leaps out of the water
        const lp = clamp((t - T_LEAP) / 0.45);
        dropY = entry + 0.01 - (entry + 0.12) * (1 - (1 - lp) * (1 - lp));
        dropA = clamp((t - T_REV1 + 0.2) / 0.2) * (1 - clamp((lp - 0.85) / 0.15));
      }
      const on = t < T_IMPACT ? 0 : t < T_REV1 ? 1 : 1 - clamp((t - T_REV1) / 0.15);
      const surfA = t < T_IMPACT ? 0 : t < T_REV1 ? clamp((t - T_IMPACT) / 2.5) : 1 - clamp((t - T_LEAP) / 0.6);
      const glow = (t > T_IMPACT ? 0.6 * Math.exp(-(t - T_IMPACT) * 5) : 0) + (t > T_REV1 - 0.6 && t < T_LEAP + 0.4 ? 0.8 * Math.sin(Math.PI * clamp((t - T_REV1 + 0.6) / 1.4)) : 0);
      return { on, sf, win, water, dropY, dropA, surfA, glow };
    }
    // slow-motion replay of the reversal while the laws are checked, then forward again, pulling back
    const SFE = SF0 + (T_FWD1 - T_IMPACT) * 30;
    let sf: number, hz = 1.05, dropA = 0, glow = 0;
    if (t < T.why - 0.35) sf = SFE - (SFE - SF0) * easeInOut(clamp((t - T.say) / (T.why - 0.45 - T.say)));
    else sf = Math.min(SIM_FRAMES - 1, SF0 + Math.max(0, t - T.why) * 22);
    if (t > T.why - 0.6 && t < T.why + 0.25) { dropA = Math.sin(Math.PI * clamp((t - T.why + 0.6) / 0.85)); glow = 0.5 * dropA; }
    hz *= 1 + 1.25 * easeInOut(clamp((t - T.bigger) / (T.mem + 1.0 - T.bigger)));
    const win = centredWin(hz, 0.5);
    const entry = (SIM_SRC[1] - win.y0) / win.h;
    const on = clamp((t - T.say + 0.3) / 0.4) * (1 - clamp((t - T.same - 0.1) / 1.1));
    return { on, sf, win, water, dropY: entry + 0.01, dropA, surfA: 1, glow };
  }
  // ── B: "墨也一样" — one drop, then countless ways to spread ──
  if (t > T.ink - 0.4 && t < T.shang + 0.2) {
    const sf = t < T.lots ? SF0 : Math.min(SIM_FRAMES - 1, SF0 + (t - T.lots) * 50);
    const h = 1.15 * impactZoom(t, T.lots), v = 0.5 - 0.34 * easeOut(clamp((sf - SF0) / 110));
    const w = h * (W / H);
    const win = { x0: 0.5 - w / 2, y0: SIM_SRC[1] - v * h, w, h };
    const dropA = t < T.lots ? clamp((t - T.ink + 0.4) / 0.4) : 1 - clamp((t - T.lots) / 0.12);
    const on = t < T.lots ? 0 : 1 - clamp((t - T.name + 0.1) / 0.8);
    return { on, sf, win, water: 0.7 * clamp((t - T.ink + 0.4) / 0.6) * (1 - clamp((t - T.name) / 1.2)), dropY: v, dropA, surfA: -1, glow: t < T.lots + 0.6 ? 0.5 : 0 };
  }
  // ── C: the ink tries to gather itself … and doesn't ──
  if (t > T.self - 0.6 && t < T.tail + 0.6) {
    const s0 = 236;
    let sf = s0 - 30 * easeInOut(clamp((t - T.self) / 1.4));
    if (t > T.sun) sf += 8 * Math.sin((t - T.sun) * 7) * (1 - clamp((t - T.sun) / 2)) + 34 * easeInOut(clamp((t - T.sun - 0.6) / 2.2));
    const on = clamp((t - T.self + 0.6) / 0.4) * (1 - clamp((t - T.tail + 0.2) / 0.6));
    return { on, sf: Math.min(SIM_FRAMES - 1, sf), win: centredWin(1.15, 0.5), water: 0.6 * on, dropY: -1, dropA: 0, surfA: -1, glow: 0 };
  }
  // ── D: back to the drop ──
  if (t > T.backInk - 0.2 && t < T.late + 1.0) {
    const ti = T.backInk + 1.0, dt = t - ti;
    const sf = dt < 0 ? SF0 : Math.min(SIM_FRAMES - 1, SF0 + 30 * Math.min(dt, 5.3) + 12 * Math.max(0, dt - 5.3));
    const fw = followWin(sf, impactZoom(t, ti));
    const win = lerpWin(fw, centredWin(1.9, 0.53), easeInOut(clamp((t - T.because) / (T.late - T.because))));
    const entry = (SIM_SRC[1] - win.y0) / win.h;
    const fall = clamp((t - (T.backInk + 0.15)) / (ti - T.backInk - 0.15));
    const dropY = -0.08 + (entry + 0.01 + 0.08) * fall * fall;
    const dropA = t > T.backInk + 0.15 && t < ti ? 1 : t >= ti ? 1 - clamp((t - ti) / 0.12) : 0;
    const on = (t < ti ? 0 : 1) * (1 - clamp((t - T.late + 0.3) / 0.8));
    const water = clamp((t - T.backInk + 0.2) / 0.5) * (1 - clamp((t - T.late) / 1.0));
    return { on, sf, win, water, dropY, dropA, surfA: t < ti ? 0 : clamp(dt / 2.5), glow: t > ti ? 0.6 * Math.exp(-dt * 5) : 0 };
  }
  return NONE;
};

/** xuan-paper mode: amount (0–1) and the point it soaks out of / shrinks into (screen fractions, y down) */
export const paperAt = (t: number): { ink: number; cx: number; cy: number } => {
  if (t > T.conf - 1.5 && t < T.more + 1) {
    const inn = easeInOut(clamp((t - T.conf + 0.6) / 2.0)), out = easeInOut(clamp((t - T.today - 2.3) / 2.0));
    return t < T.today + 2.3 ? { ink: inn, cx: 0.5, cy: 0.5 } : { ink: 1 - out, cx: MOUTH[0] / W, cy: MOUTH[1] / H };
  }
  if (t > T.seng - 1.5 && t < T.backInk + 1) {
    const inn = easeInOut(clamp((t - T.seng + 0.7) / 2.0)), out = easeInOut(clamp((t - T.argue - 2.4) / 1.8));
    return t < T.argue + 2.4 ? { ink: inn, cx: 0.5, cy: 0.48 } : { ink: 1 - out, cx: 0.5, cy: 324 / H };
  }
  return { ink: 0, cx: 0.5, cy: 0.5 };
};

/** how much a screen point (fractions, y down) is covered by paper — for picking ink or light text */
export const paperCover = (t: number, x = 0.5, y = 0.88) => {
  const p = paperAt(t);
  if (p.ink <= 0) return 0;
  const d = Math.hypot((x - p.cx) * (16 / 9), y - p.cy), R = p.ink * 2.7 - 0.1;
  return clamp((R - d) / 0.15 + 0.5);
};

// ───────── particle engine: staggered morph between consecutive states ─────────
const mkBuf = () => ({ P: new Float32Array(N * 3), B: new Float32Array(N), C: new Float32Array(N * 3) });
const A = mkBuf(), Bf = mkBuf();
const stagger = Float32Array.from({ length: N }, (_, i) => hash(i * 0.613 + 0.2));
const evalParticles = (t: number, S: Record<string, State>, out: { P: Float32Array; B: Float32Array; C: Float32Array }) => {
  let k = 0; while (k < SEQ.length - 1 && t >= SEQ[k + 1][0]) k++;
  const [t0, name, dur] = SEQ[k];
  S[name](t, out);
  if (k === 0 || dur <= 0.02 || t >= t0 + dur) return;
  // in a morph: blend from the previous state (evaluated at the current time)
  S[SEQ[k - 1][1]](t, A);
  const u = (t - t0) / dur, st = 0.35;
  for (let i = 0; i < N; i++) {
    const e = easeInOut(clamp((u - st * stagger[i]) / (1 - st)));
    const i3 = i * 3;
    for (let c = 0; c < 3; c++) { out.P[i3 + c] = A.P[i3 + c] + (out.P[i3 + c] - A.P[i3 + c]) * e; out.C[i3 + c] = A.C[i3 + c] + (out.C[i3 + c] - A.C[i3 + c]) * e; }
    out.B[i] = A.B[i] + (out.B[i] - A.B[i]) * e;
  }
};

const ND = 3500;
export const Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { gl, scene, camera, size, advance } = useThree();
  const [S, setS] = useState<Record<string, State> | null>(null);
  const [h0] = useState(() => delayRender("EP04 particle states"));
  useEffect(() => { buildStates().then((s) => setS(() => s)).catch((e) => { console.error("EP04 states", e); continueRender(h0); }); }, [h0]);
  useEffect(() => { if (S) { advance(performance.now()); continueRender(h0); } }, [S, h0, advance]);

  const { pts, dust, mat, dyeMesh, dyeMat } = useMemo(() => {
    const mk = (n: number, seedBase: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("aCol", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("aB", new THREE.BufferAttribute(new Float32Array(n), 1));
      const r = rng(seedBase);
      g.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: n }, () => r()), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
      return g;
    };
    const m = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uSize: { value: 0.02 }, uFocus: { value: CAM_Z }, uAperture: { value: 0.03 }, uPx: { value: 1080 } },
    });
    const p = mk(N, 42), d = mk(ND, 9);
    const r = rng(3);
    const dc = d.attributes.aCol.array as Float32Array;
    for (let i = 0; i < ND; i++) dc.set(r() < 0.7 ? [0.45, 0.62, 0.85] : [0.9, 0.75, 0.5], i * 3);
    const dm = new THREE.ShaderMaterial({
      vertexShader: dyeVert, fragmentShader: dyeFrag, depthTest: false, depthWrite: false,
      uniforms: { uDye: { value: null }, uWin: { value: new THREE.Vector4(0, 0, 1, 1) }, uT: { value: 0 }, uOn: { value: 0 }, uDropY: { value: -1 }, uDropA: { value: 0 }, uSurfY: { value: DROP_V }, uSurfA: { value: -1 }, uGlow: { value: 0 }, uWater: { value: 0 } },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dm);
    mesh.frustumCulled = false; mesh.renderOrder = -1;
    return { pts: p, dust: d, mat: m, dyeMesh: mesh, dyeMat: dm };
  }, []);

  const { composer, grade } = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new EffectPass(camera, new BloomEffect({ intensity: 0.9, luminanceThreshold: 0.28, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.75 }), new ToneMappingEffect({ mode: ToneMappingMode.AGX })));
    const gr = new GradeEffect();
    c.addPass(new EffectPass(camera, gr));
    return { composer: c, grade: gr };
  }, [gl, scene, camera]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);

  // ink frame streaming (only while the ink is on screen)
  const dy = dyeAt(t);
  const sfi = Math.min(SIM_FRAMES - 1, Math.round(dy.sf));
  const need = dy.on > 0;
  useEffect(() => {
    if (!need) return;
    const handle = delayRender(`ink frame ${sfi}`);
    new THREE.TextureLoader().load(staticFile(`EP04_时间/sim/ink/d${String(sfi).padStart(4, "0")}.png`), (tex) => {
      tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      const old = dyeMat.uniforms.uDye.value as THREE.Texture | null;
      dyeMat.uniforms.uDye.value = tex; old?.dispose();
      advance(performance.now());
      continueRender(handle);
    }, undefined, () => continueRender(handle));
  }, [sfi, need, dyeMat, advance]);

  const u = dyeMat.uniforms;
  u.uWin.value.set(dy.win.x0, dy.win.y0, dy.win.w, dy.win.h);
  u.uT.value = t; u.uOn.value = dy.on; u.uDropY.value = dy.dropY; u.uDropA.value = dy.dropA; u.uGlow.value = dy.glow; u.uWater.value = dy.water;
  u.uSurfY.value = (SIM_SRC[1] - 0.004 - dy.win.y0) / dy.win.h; u.uSurfA.value = dy.surfA;

  if (S) {
    const out = { P: pts.attributes.position.array as Float32Array, B: pts.attributes.aB.array as Float32Array, C: pts.attributes.aCol.array as Float32Array };
    evalParticles(t, S, out);
    void Bf;
    pts.attributes.position.needsUpdate = true; pts.attributes.aB.needsUpdate = true; pts.attributes.aCol.needsUpdate = true;
  }

  // deep dust with bokeh (dimmer on paper)
  const pa = paperAt(t);
  const dp = dust.attributes.position.array as Float32Array, db = dust.attributes.aB.array as Float32Array, ds = dust.attributes.aSeed.array as Float32Array;
  for (let i = 0; i < ND; i++) {
    const s = ds[i], s2 = hash(i * 3.3), s3 = hash(i * 7.7);
    dp[i * 3] = (s - 0.5) * 16 + 0.15 * Math.sin(t * 0.3 + s * 40);
    dp[i * 3 + 1] = ((s2 * 9 + t * 0.05 * (0.5 + s3)) % 9) - 4.5;
    dp[i * 3 + 2] = -10 + s3 * 14.5;
    db[i] = (0.05 + 0.08 * hash(i * 5.1)) * (1 - 0.6 * pa.ink);
  }
  dust.attributes.position.needsUpdate = true; dust.attributes.aB.needsUpdate = true;

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = FOV; cam.near = 0.05; cam.far = 100; cam.aspect = W / H;
  cam.position.set(0, 0, CAM_Z); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  mat.uniforms.uPx.value = size.height / (2 * Math.tan((FOV * Math.PI) / 360));
  mat.uniforms.uSize.value = 0.02 * (1 + 0.55 * (footZoom(t).z - 1) * (t > T.more && t < T.memory ? 1 : 0));

  (grade.uniforms.get("uInk") as THREE.Uniform).value = pa.ink;
  (grade.uniforms.get("uFrame") as THREE.Uniform).value = frame;
  (grade.uniforms.get("uC") as THREE.Uniform).value.set(pa.cx, pa.cy);

  useFrame(() => { composer.render(); }, 1);

  return (
    <>
      <primitive object={dyeMesh} />
      <points geometry={dust} material={mat} frustumCulled={false} />
      <points geometry={pts} material={mat} frustumCulled={false} />
    </>
  );
};
