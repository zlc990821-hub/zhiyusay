// EP04 style test v2 — "一滴墨".
// The ink is a real 2D fluid simulation (tools/ink_sim.py: stable fluids + vorticity confinement + ink
// buoyancy), streamed in as frames and lit as HDR "gold smoke". On top: a 3D dust volume with per-particle
// depth of field, bloom, filmic tone mapping, light shafts, grain, and a gold → ink-on-paper grade.
// Playing the simulation backwards is exact (same frames), which is the point of the episode.
import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { FONT_SERIF, FONT_SANS, loadFonts } from "../components/theme";

const W = 1920, H = 1080, FPS = 30;
export const INKTEST_FRAMES = 16 * FPS;

// ---------------- timeline (seconds) ----------------
const T_IMPACT = 1.4;               // drop reaches the water: simulation frame 0
const T_FWD1 = 8.2;                 // forward playback ends
const T_REV0 = 8.4, T_REV1 = 10.8;  // played backwards to frame 0
const T_RIV0 = 11.2, T_RIV1 = 13.4; // the drop releases a river of time
const T_INK0 = 12.6, T_INK1 = 14.2; // gold-on-dark → ink-on-paper
const SIM_FRAMES = 270;
const SIM_SRC: [number, number] = [0.5, 0.13]; // drop entry point in simulation uv (y down)
const DROP_V = 0.3;                 // where the entry point sits on screen (from top)

const hash = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

/** Which simulation frame (float) is on screen at film time t. */
const SF0 = 14; // first shown simulation frame (the injected dye before this is a featureless blob)
const simFrame = (t: number) => {
  if (t < T_IMPACT) return SF0;
  const fwdEnd = SF0 + (T_FWD1 - T_IMPACT) * FPS;
  if (t < T_REV0) return Math.min(SF0 + (t - T_IMPACT) * FPS, fwdEnd);
  if (t < T_REV1) return SF0 + (fwdEnd - SF0) * (1 - easeInOut((t - T_REV0) / (T_REV1 - T_REV0)));
  return SF0;
};
/** Window zoom about the entry point: the ink blooms out of the drop, and shrinks back into it. */
const inkZoom = (t: number) => {
  if (t < T_IMPACT) return 12;
  if (t < T_IMPACT + 0.5) return 1 + 11 * Math.pow(1 - easeOut((t - T_IMPACT) / 0.5), 2);
  if (t < T_REV1) return 1;
  return 1 + 11 * easeInOut(clamp((t - T_REV1) / 0.45));
};

/** Camera window onto the simulation (uv, y down): follows the ink down and widens as it grows. */
const WIN_KEYS: [number, number, number][] = [ // [sim frame, window height, entry-point screen v]
  [0, 0.40, DROP_V], [30, 0.48, 0.25], [60, 0.60, 0.15], [120, 0.74, 0.02], [204, 0.84, -0.10], [270, 0.88, -0.12],
];
const simWin = (sf: number, z = 1) => {
  let k = 0; while (k < WIN_KEYS.length - 2 && sf > WIN_KEYS[k + 1][0]) k++;
  const [f0, h0, v0] = WIN_KEYS[k], [f1, h1, v1] = WIN_KEYS[k + 1];
  const e = easeInOut(clamp((sf - f0) / (f1 - f0)));
  const h = (h0 + (h1 - h0) * e) * z, v = v0 + (v1 - v0) * e;
  const w = h * (W / H);
  return { x0: SIM_SRC[0] - w / 2, y0: SIM_SRC[1] - v * h, w, h };
};

// ---------------- shaders ----------------
const vert = /* glsl */ `
  attribute vec3 aCol; attribute float aB; attribute float aSeed;
  uniform float uSize, uFocus, uAperture, uPx;
  varying vec3 vC; varying float vSoft;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    float base = uSize * (0.55 + 0.9 * fract(aSeed * 7.13)) * uPx / depth;
    float coc = abs(depth - uFocus) * uAperture * uPx / depth;   // circle of confusion, px
    float sz = max(base, 0.0) + coc;
    gl_PointSize = clamp(sz, 1.0, 90.0);
    float energy = (base * base) / max(sz * sz, 1e-3);              // conserve light as bokeh grows
    vC = aCol * aB * energy * (0.8 + 0.4 * fract(aSeed * 91.7));
    vSoft = clamp(coc / max(sz, 1e-3), 0.0, 1.0);
  }`;
const frag = /* glsl */ `
  varying vec3 vC; varying float vSoft;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float g = exp(-d * d * 3.5);                          // in-focus: soft gaussian point
    float disk = smoothstep(1.0, 0.82, d) * (0.75 + 0.25 * d); // out-of-focus: bokeh disk with rim
    float a = mix(g, disk, vSoft);
    gl_FragColor = vec4(vC * a, 1.0);
  }`;

// final grade: chromatic aberration, gold→ink-on-paper, paper fibre, vignette, grain
const gradeFrag = /* glsl */ `
  uniform float uInk, uFrame, uRiverY;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 c = uv - 0.5;
    float ca = 0.0018 * dot(c, c) * 4.0;
    vec3 col = vec3(texture2D(inputBuffer, uv + c * ca).r, inputColor.g, texture2D(inputBuffer, uv - c * ca).b);
    // ink mask grows outward from the river like ink soaking into xuan paper
    float dist = abs(uv.y - uRiverY) * 1.6 + abs(c.x) * 0.35;
    float edge = fbm(uv * vec2(7.0, 5.0) + 3.0) * 0.28;
    float m = smoothstep(uInk * 1.4 - 0.08, uInk * 1.4 + 0.02, dist + edge);
    m = 1.0 - m; // 1 = ink mode
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 paper = vec3(0.84, 0.78, 0.67) * (0.94 + 0.06 * fbm(uv * vec2(380.0, 240.0))) * (0.97 + 0.03 * fbm(uv * 9.0));
    vec3 ink = vec3(0.004, 0.004, 0.005);
    float k = 1.0 - exp(-lum * 3.2);
    vec3 inkCol = mix(paper, ink, k);
    // the wet edge of the soaking mask gets a faint darker tide line
    float tide = smoothstep(0.0, 0.5, m) * smoothstep(1.0, 0.5, m) * 0.10;
    col = mix(col, inkCol * (1.0 - tide), m);
    // vignette (lighter on paper)
    float v = smoothstep(0.95, 0.25, length(c * vec2(1.0, 1.25)));
    col *= mix(0.55 + 0.45 * v, 0.86 + 0.14 * v, m);
    // grain
    float g = h(uv * vec2(1920.0, 1080.0) + uFrame * 13.1) - 0.5;
    col += g * mix(0.022, 0.035, m);
    outputColor = vec4(col, 1.0);
  }`;

class GradeEffect extends Effect {
  constructor() {
    super("Grade", gradeFrag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([["uInk", new THREE.Uniform(0)], ["uFrame", new THREE.Uniform(0)], ["uRiverY", new THREE.Uniform(0.43)]]),
    });
  }
}


// the simulated ink + the falling drop + the water surface, drawn as one full-screen HDR layer
const dyeVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
const dyeFrag = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uDye; uniform vec4 uWin; uniform float uEarly, uT, uDye_on, uDropY, uDropA, uSurfY, uSurfA, uGlow;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 sp = vec2(vUv.x, 1.0 - vUv.y);                  // screen, y down
    // deep water + light shafts from the surface
    vec3 deep = vec3(0.004, 0.008, 0.018), top = vec3(0.016, 0.030, 0.054);
    vec3 c = mix(top, deep, smoothstep(0.0, 1.0, sp.y));
    vec2 d = sp - vec2(0.5, -0.35); float ang = atan(d.x, d.y);
    float rays = n(vec2(ang * 9.0, uT * 0.15)) * n(vec2(ang * 23.0 + 4.0, uT * 0.22 + 2.0));
    c += vec3(0.08, 0.13, 0.19) * pow(rays, 2.2) * smoothstep(1.0, 0.0, sp.y) * smoothstep(0.8, 0.0, abs(ang)) * 0.6;
    // ink
    vec2 su = uWin.xy + sp * uWin.zw;
    float ink = 0.0;
    if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) ink = texture2D(uDye, vec2(su.x, 1.0 - su.y)).r;
    ink *= uDye_on;
    vec3 thin = vec3(0.42, 0.58, 0.78), gold = vec3(1.0, 0.68, 0.30);
    vec3 ic = mix(thin, gold, smoothstep(0.04, 0.45, ink));
    c += ic * pow(ink, 1.35) * (0.75 + 0.9 * uGlow);
    // falling drop (teardrop, stretched by speed)
    vec2 q = (sp - vec2(0.5, uDropY)) * vec2(16.0 / 9.0, 1.0);
    float tear = exp(-(q.x * q.x) / 0.00012 - (q.y * q.y) / (q.y < 0.0 ? 0.0011 : 0.00016));
    c += gold * tear * 6.0 * uDropA;
    // water surface: a thin shimmering line, brightest at the impact
    float sl = exp(-pow((sp.y - uSurfY) / 0.0018, 2.0)) * (0.35 + 0.65 * n(vec2(sp.x * 60.0, uT * 2.0)));
    float spread = exp(-pow((sp.x - 0.5) / (0.06 + 0.5 * uSurfA), 2.0));
    c += vec3(0.6, 0.75, 0.95) * sl * (0.12 + 1.2 * spread * (1.0 - uSurfA)) * step(0.0, uSurfA) * 0.35;
    gl_FragColor = vec4(c, 1.0);
  }`;

// ---------------- scene ----------------
const NP = 60000, ND = 3500;
const GOLD: [number, number, number] = [1.0, 0.70, 0.30];
const FOV = 34, CAM_Z = 6;
const HALF_H = CAM_Z * Math.tan((FOV * Math.PI) / 360), HALF_W = HALF_H * (W / H);
const DROP_WORLD: [number, number] = [0, (0.5 - DROP_V) * 2 * HALF_H];

const Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { gl, scene, camera, size, advance } = useThree();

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
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uSize: { value: 0.02 }, uFocus: { value: CAM_Z }, uAperture: { value: 0.03 }, uPx: { value: 1080 } },
    });
    const p = mk(NP, 42), d = mk(ND, 9);
    const r = rng(3);
    const pc = p.attributes.aCol.array as Float32Array;
    for (let i = 0; i < NP; i++) pc.set(r() < 0.08 ? [0.55, 0.72, 1.0] : [GOLD[0], GOLD[1] * (0.9 + 0.2 * r()), GOLD[2] * (0.8 + 0.5 * r())], i * 3);
    const dc = d.attributes.aCol.array as Float32Array;
    for (let i = 0; i < ND; i++) dc.set(r() < 0.7 ? [0.45, 0.62, 0.85] : [0.9, 0.75, 0.5], i * 3);
    const dm = new THREE.ShaderMaterial({
      vertexShader: dyeVert, fragmentShader: dyeFrag, depthTest: false, depthWrite: false,
      uniforms: { uDye: { value: null }, uEarly: { value: 1 }, uWin: { value: new THREE.Vector4(0, 0, 1, 1) }, uT: { value: 0 }, uDye_on: { value: 0 },
        uDropY: { value: -1 }, uDropA: { value: 0 }, uSurfY: { value: DROP_V }, uSurfA: { value: -1 }, uGlow: { value: 0 } },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dm);
    mesh.frustumCulled = false; mesh.renderOrder = -1;
    return { pts: p, dust: d, mat: m, dyeMesh: mesh, dyeMat: dm };
  }, []);

  const { composer, grade } = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    c.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({ intensity: 0.9, luminanceThreshold: 0.28, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.75 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    c.addPass(new EffectPass(camera, bloom, tone));
    const gr = new GradeEffect();
    c.addPass(new EffectPass(camera, gr));
    return { composer: c, grade: gr };
  }, [gl, scene, camera]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);

  // ---------- simulation frame (texture streamed per frame) ----------
  const sf = simFrame(t);
  const sfi = Math.min(SIM_FRAMES - 1, Math.round(sf));
  useEffect(() => {
    const handle = delayRender(`ink frame ${sfi}`);
    const url = staticFile(`EP04_时间/sim/ink/d${String(sfi).padStart(4, "0")}.png`);
    new THREE.TextureLoader().load(url, (tex) => {
      tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      const old = dyeMat.uniforms.uDye.value as THREE.Texture | null;
      dyeMat.uniforms.uDye.value = tex; old?.dispose();
      advance(performance.now());
      continueRender(handle);
    }, undefined, () => continueRender(handle));
  }, [sfi, dyeMat, advance]);

  const win = simWin(sf, inkZoom(t));
  dyeMat.uniforms.uWin.value.set(win.x0, win.y0, win.w, win.h);
  dyeMat.uniforms.uT.value = t;
  dyeMat.uniforms.uEarly.value = 1 - clamp(sf / 20);
  dyeMat.uniforms.uDye_on.value = t < T_IMPACT ? 0 : t < T_RIV0 ? 1 : 1 - clamp((t - T_RIV0) / 0.5);
  // drop: falls into the entry point; reappears (gathered) at the end of the reversal
  const fall = clamp(t / T_IMPACT);
  dyeMat.uniforms.uDropY.value = -0.08 + (DROP_V + 0.01 + 0.08) * fall * fall;
  // the drop: falling; then, after the reversal, the ink gathered back into one bright drop
  const gathered = t > T_REV1 ? clamp((t - T_REV1 - 0.15) / 0.3) * (1 - clamp((t - T_RIV0 - 0.3) / 1.2)) : 0;
  dyeMat.uniforms.uDropA.value = t < T_IMPACT ? 1 : t < T_IMPACT + 0.12 ? 1 - (t - T_IMPACT) / 0.12 : gathered;
  if (t > T_REV1) dyeMat.uniforms.uDropY.value = DROP_V + 0.01;
  // the surface line scrolls up with the camera window
  const surfV = (SIM_SRC[1] - 0.004 - win.y0) / win.h;
  dyeMat.uniforms.uSurfY.value = surfV;
  dyeMat.uniforms.uSurfA.value = t < T_IMPACT ? 0 : clamp((t - T_IMPACT) / 2.5);
  const revGlow = t > T_REV1 - 0.5 && t < T_RIV0 + 0.4 ? Math.sin(Math.PI * clamp((t - T_REV1 + 0.5) / 1.3)) : 0;
  dyeMat.uniforms.uGlow.value = 0.8 * revGlow + (t > T_IMPACT ? 0.6 * Math.exp(-(t - T_IMPACT) * 5) : 0);

  // ---------- river particles: released from the gathered drop ----------
  const pos = pts.attributes.position.array as Float32Array;
  const br = pts.attributes.aB.array as Float32Array;
  const seed = pts.attributes.aSeed.array as Float32Array;
  const riv = clamp((t - T_RIV0) / (T_RIV1 - T_RIV0));
  for (let i = 0; i < NP; i++) {
    const k = i * 3, s = seed[i];
    const u = hash(i * 0.917 + 3.1);
    const xr = -HALF_W * 1.6 + HALF_W * 3.2 * ((u + t * 0.05 + s * 0.03) % 1);
    // the thread grows outward from the drop: near particles leave first
    const e = easeInOut(clamp(riv * 2.2 - (Math.abs(xr) / (HALF_W * 1.6)) * 1.2 - s * 0.15));
    const gx = hash(i * 1.13) - 0.5, gy = (hash(i * 2.71) + hash(i * 3.97) + hash(i * 5.3) - 1.5) * 0.8, gz = (hash(i * 4.41) + hash(i * 6.1) - 1) * 1.2;
    const sx = DROP_WORLD[0] + gx * 0.08, sy = DROP_WORLD[1] + gy * 0.08, sz = gz * 0.08;
    const yr = -0.55 + 0.11 * Math.sin(xr * 0.9 + t * 1.1) + gy * 0.07 * (1 + 0.6 * Math.sin(xr * 1.7 + 1)) + 0.03 * Math.sin(xr * 3.1 - t * 2.0 + s * 6);
    const zr = gz * 0.3;
    pos[k] = sx + (xr - sx) * e; pos[k + 1] = sy + (yr - sy) * e; pos[k + 2] = sz + (zr - sz) * e;
    br[i] = t < T_RIV0 ? 0 : 0.26 * clamp(e * 3);
  }
  pts.attributes.position.needsUpdate = true; pts.attributes.aB.needsUpdate = true;

  // ---------- dust: slow drift through a deep volume (depth layers + bokeh) ----------
  const dp = dust.attributes.position.array as Float32Array, db = dust.attributes.aB.array as Float32Array;
  const ds = dust.attributes.aSeed.array as Float32Array;
  for (let i = 0; i < ND; i++) {
    const s = ds[i], s2 = hash(i * 3.3), s3 = hash(i * 7.7);
    dp[i * 3] = (s - 0.5) * 16 + 0.15 * Math.sin(t * 0.3 + s * 40);
    dp[i * 3 + 1] = ((s2 * 9 + t * 0.05 * (0.5 + s3)) % 9) - 4.5;
    dp[i * 3 + 2] = -10 + s3 * 14.5;
    db[i] = 0.05 + 0.08 * hash(i * 5.1);
  }
  dust.attributes.position.needsUpdate = true; dust.attributes.aB.needsUpdate = true;

  // ---------- camera: fixed, with a slow breathing dolly ----------
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = FOV; cam.near = 0.05; cam.far = 100; cam.aspect = W / H;
  cam.position.set(0, 0, CAM_Z); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  mat.uniforms.uFocus.value = CAM_Z;
  mat.uniforms.uPx.value = size.height / (2 * Math.tan((FOV * Math.PI) / 360));

  const ink = easeInOut(clamp((t - T_INK0) / (T_INK1 - T_INK0)));
  (grade.uniforms.get("uInk") as THREE.Uniform).value = ink;
  (grade.uniforms.get("uFrame") as THREE.Uniform).value = frame;
  (grade.uniforms.get("uRiverY") as THREE.Uniform).value = (-0.55 + HALF_H) / (2 * HALF_H);

  useFrame(() => { composer.render(); }, 1);

  return (
    <>
      <primitive object={dyeMesh} />
      <points geometry={dust} material={mat} frustumCulled={false} />
      <points geometry={pts} material={mat} frustumCulled={false} />
    </>
  );
};

// ---------------- overlay (screen-space UI) ----------------
const SUBS: [number, number, string][] = [
  [2.3, 5.2, "墨水在水里散开，"],
  [5.2, 8.2, "从少数的整齐，走向多数的混乱。"],
  [8.5, 10.9, "倒过来放：它不违反任何定律，只是几乎不可能。"],
];

export const InkTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => loadFonts("墨水在里散开，从少数的整齐走向多混乱。倒过来放：它不违反任何定律只是几乎可能时间为什么向前？天元纪第4期正放"), []);
  const rev = t > T_REV0 - 0.2 && t < T_REV1 + 0.3;
  const uiOn = clamp((t - 1.0) / 0.5) * (1 - clamp((t - T_RIV0) / 0.6));
  const ink = easeInOut(clamp((t - T_INK0) / (T_INK1 - T_INK0)));
  const title = clamp((t - 13.3) / 1.4);
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const subA = sub ? Math.min(clamp((t - sub[0]) / 0.25), clamp((sub[1] - t) / 0.25)) : 0;
  return (
    <AbsoluteFill style={{ background: "#05070c" }}>
      <ThreeCanvas flat width={W} height={H} camera={{ fov: 34, position: [0, 0, 5] }} gl={{ antialias: false, powerPreference: "high-performance" }}>
        <Scene t={t} frame={frame} />
      </ThreeCanvas>
      {/* time-direction indicator: a visible element that flips during the reversal */}
      <div style={{ position: "absolute", top: 64, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: uiOn * 0.85 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: FONT_SANS, fontSize: 24, letterSpacing: 4, color: rev ? "#ffb36b" : "rgba(235,225,205,0.8)" }}>
          <svg width="220" height="20" viewBox="0 0 220 20">
            <line x1="10" y1="10" x2="210" y2="10" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
            <g transform={`translate(110 10) scale(${rev ? -1 : 1} 1)`}>
              <path d="M -14 -8 L 10 0 L -14 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </svg>
          <span>{rev ? "倒放" : "正放"}</span>
        </div>
      </div>
      {sub && (
        <div style={{ position: "absolute", bottom: 92, left: 0, right: 0, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 500, fontSize: 46, color: "#f4f1ea", opacity: subA, textShadow: "0 2px 12px rgba(0,0,0,0.85)", letterSpacing: 2 }}>
          {sub[2]}
        </div>
      )}
      {/* title: ink on paper, centred */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: H * 0.62, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: title * ink }}>
        <div style={{ fontFamily: FONT_SERIF, fontWeight: 500, fontSize: 30, letterSpacing: 10, color: "#9a7a3c", marginBottom: 26, transform: `translateY(${(1 - easeOut(title)) * 10}px)` }}>天元纪元 · 第4期</div>
        <div style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 104, letterSpacing: 6, color: "#141416", filter: `blur(${(1 - easeOut(title)) * 6}px)` }}>时间，为什么只能向前？</div>
        <div style={{ width: 420 * easeOut(clamp((t - 13.9) / 1.0)), height: 1.5, background: "#9a7a3c", marginTop: 30, opacity: 0.8 }} />
      </div>
    </AbsoluteFill>
  );
};
