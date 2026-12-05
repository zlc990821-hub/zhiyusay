// EP04 style test — "一滴墨": a real (toy) fluid simulation of an ink drop forming a vortex ring,
// rendered as 3D particles with per-particle depth of field, HDR bloom, filmic tone mapping,
// and a "gold → ink-on-paper" grade. Purpose: judge the upgraded look before building the episode.
import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { clamp, easeInOut, easeOut, rng } from "../components/anim";
import { FONT_SERIF, FONT_SANS, loadFonts } from "../components/theme";

const W = 1920, H = 1080, FPS = 30;
export const INKTEST_FRAMES = 16 * FPS;

// ---------------- timeline (seconds) ----------------
const T_IMPACT = 1.6;      // drop hits the water
const SIM_LEN = 6.4;       // forward diffusion shown 1.6 → 8.0
const T_REV0 = 8.2, T_REV1 = 10.8; // played backwards
const T_RIV0 = 11.2, T_RIV1 = 13.4; // drop → river of time
const T_INK0 = 12.6, T_INK1 = 14.2; // gold-on-dark → ink-on-paper
const SURF_Y = 0.6;

// ---------------- simulation ----------------
const N = 50000;            // ink particles
const ND = 3500;            // background dust (depth layers)
const NR = 2600;            // surface ripple ring
const SIM_FRAMES = Math.round(SIM_LEN * FPS);
const SNAP_EVERY = 2;

type Sim = { snaps: Float32Array[]; seed: Float32Array; drop: Float32Array };
let SIM: Sim | null = null;

const hash = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

function simulate(): Sim {
  const r = rng(7);
  const seed = new Float32Array(N), drop = new Float32Array(N * 3);
  const p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    seed[i] = r();
    // point in a sphere, radius 0.11 (denser core)
    let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
    const rad = 0.11 * Math.pow(x * x + y * y + z * z, 0.15);
    const n = Math.hypot(x, y, z) || 1;
    drop[i * 3] = (x / n) * rad; drop[i * 3 + 1] = (y / n) * rad; drop[i * 3 + 2] = (z / n) * rad;
    p[i * 3] = drop[i * 3]; p[i * 3 + 1] = SURF_Y + drop[i * 3 + 1]; p[i * 3 + 2] = drop[i * 3 + 2];
  }
  const snaps: Float32Array[] = [p.slice()];
  const dt = 1 / FPS;
  for (let f = 1; f <= SIM_FRAMES; f++) {
    const tau = f * dt;
    // primary vortex ring: descends and widens, decelerating
    const yc = SURF_Y - 0.15 - 1.55 * (1 - Math.exp(-tau / 1.9));
    const vyc = -1.55 / 1.9 * Math.exp(-tau / 1.9);
    const R0 = 0.12 + 0.42 * (1 - Math.exp(-tau / 1.4));
    const G = 1.25 * Math.exp(-tau / 3.2) + 0.15;
    const lobe = 0.22 * clamp((tau - 1.2) / 2.0);       // azimuthal instability → fingers
    const turb = 0.05 + 0.32 * clamp((tau - 0.8) / 4.5);  // turbulence grows
    const diff = 0.004 + 0.022 * clamp((tau - 2.5) / 3.9); // molecular-ish diffusion grows at the end
    const ph = tau * 0.35;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      let x = p[k], y = p[k + 1], z = p[k + 2];
      const rr = Math.hypot(x, z) + 1e-6;
      const cx = x / rr, cz = z / rr;
      // lobes: 6 fingers, rotated per particle seed band
      const s6 = Math.sin(6 * Math.atan2(z, x) + seed[i] * 0.6);
      const R = R0 * (1 + lobe * s6);
      const dr = rr - R, dy = y - yc;
      const d2 = dr * dr + dy * dy + 0.004;
      const kk = G / (2 * Math.PI * d2);
      let vr = -dy * kk, vy = dr * kk;
      // carry the ink bundle with the ring
      const carry = Math.exp(-d2 / (2 * (R * 0.9) * (R * 0.9)));
      vy += vyc * carry * (1 + 0.25 * s6);
      // ABC turbulence (divergence-free), two octaves
      const a = 2.3, b = 4.7;
      const tx = Math.sin(a * z + ph) + Math.cos(a * y - ph * 0.7) + 0.5 * (Math.sin(b * z - ph) + Math.cos(b * y + ph));
      const ty = Math.sin(a * x - ph * 0.5) + Math.cos(a * z + ph) + 0.5 * (Math.sin(b * x + ph) + Math.cos(b * z - ph * 1.3));
      const tz = Math.sin(a * y + ph * 0.8) + Math.cos(a * x - ph) + 0.5 * (Math.sin(b * y - ph) + Math.cos(b * x + ph * 0.6));
      let vx = vr * cx + turb * 0.5 * tx;
      let vz = vr * cz + turb * 0.5 * tz;
      vy += turb * 0.5 * ty - 0.03;
      // diffusion: deterministic pseudo-random walk
      const h1 = hash(i * 1.37 + f * 91.1) - 0.5, h2 = hash(i * 2.11 + f * 53.7) - 0.5, h3 = hash(i * 0.73 + f * 17.3) - 0.5;
      x += vx * dt + diff * h1 * 2;
      y += vy * dt + diff * h2 * 2;
      z += vz * dt + diff * h3 * 2;
      if (y > SURF_Y - 0.02) y = SURF_Y - 0.02 - (y - SURF_Y + 0.02) * 0.5; // stay under the surface
      p[k] = x; p[k + 1] = y; p[k + 2] = z;
    }
    if (f % SNAP_EVERY === 0) snaps.push(p.slice());
  }
  return { snaps, seed, drop };
}

const getSim = () => (SIM ??= simulate());

/** Ink positions at simulation time tau (seconds since impact). */
function inkAt(tau: number, out: Float32Array) {
  const s = getSim();
  const fl = clamp(tau, 0, SIM_LEN) * FPS / SNAP_EVERY;
  const a = Math.min(Math.floor(fl), s.snaps.length - 1), b = Math.min(a + 1, s.snaps.length - 1), e = fl - a;
  const A = s.snaps[a], B = s.snaps[b];
  for (let k = 0; k < N * 3; k++) out[k] = A[k] + (B[k] - A[k]) * e;
}

/** Map film time → simulation time (forward, then played backwards). */
const simTime = (t: number) => {
  if (t < T_IMPACT) return 0;
  if (t < T_REV0) return Math.min(t - T_IMPACT, SIM_LEN);
  if (t < T_REV1) return SIM_LEN * (1 - easeInOut((t - T_REV0) / (T_REV1 - T_REV0)));
  return 0;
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

// background: deep water with soft light shafts from the surface
const bgVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
const bgFrag = /* glsl */ `
  varying vec2 vUv; uniform float uT, uOn;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 uv = vUv;
    vec3 deep = vec3(0.006, 0.010, 0.022), top = vec3(0.018, 0.034, 0.060);
    vec3 c = mix(deep, top, smoothstep(0.0, 1.0, uv.y));
    // rays fan out from above the frame
    vec2 src = vec2(0.5, 1.35);
    vec2 d = uv - src; float ang = atan(d.x, -d.y);
    float rays = n(vec2(ang * 9.0, uT * 0.15)) * n(vec2(ang * 23.0 + 4.0, uT * 0.22 + 2.0));
    rays = pow(rays, 2.2) * smoothstep(0.0, 1.0, uv.y) * smoothstep(0.75, 0.0, abs(ang));
    c += vec3(0.10, 0.16, 0.22) * rays * 0.55 * uOn;
    gl_FragColor = vec4(c, 1.0);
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

// ---------------- scene ----------------
const GOLD: [number, number, number] = [1.0, 0.70, 0.30];

const Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { gl, scene, camera, size } = useThree();

  const { geom, mat, dust, ring, bg } = useMemo(() => {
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
      uniforms: { uSize: { value: 0.016 }, uFocus: { value: 6 }, uAperture: { value: 0.022 }, uPx: { value: 1080 } },
    });
    const g = mk(N, 42), d = mk(ND, 9), rg = mk(NR, 5);
    // colours
    const r = rng(3);
    const col = g.attributes.aCol.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const cool = r() < 0.08;
      const c = cool ? [0.55, 0.72, 1.0] : [GOLD[0], GOLD[1] * (0.9 + 0.2 * r()), GOLD[2] * (0.8 + 0.5 * r())];
      col.set(c, i * 3);
    }
    const dc = d.attributes.aCol.array as Float32Array;
    for (let i = 0; i < ND; i++) dc.set(r() < 0.7 ? [0.45, 0.62, 0.85] : [0.9, 0.75, 0.5], i * 3);
    const rc = rg.attributes.aCol.array as Float32Array;
    for (let i = 0; i < NR; i++) rc.set([0.75, 0.85, 1.0], i * 3);
    const bgm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: bgVert, fragmentShader: bgFrag, depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uOn: { value: 1 } },
    }));
    bgm.frustumCulled = false; bgm.renderOrder = -1;
    return { geom: g, mat: m, dust: d, ring: rg, bg: bgm };
  }, []);

  const { composer, grade } = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    c.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({ intensity: 1.35, luminanceThreshold: 0.22, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.78 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    c.addPass(new EffectPass(camera, bloom, tone));
    const gr = new GradeEffect();
    c.addPass(new EffectPass(camera, gr));
    return { composer: c, grade: gr };
  }, [gl, scene, camera]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);

  // ---------- per-frame state ----------
  const sim = getSim();
  const pos = geom.attributes.position.array as Float32Array;
  const br = geom.attributes.aB.array as Float32Array;
  const seed = sim.seed;

  if (t < T_IMPACT) {
    // falling drop: gravity ease-in, stretched into a teardrop
    const u = t / T_IMPACT;
    const yc = 2.7 - (2.7 - SURF_Y) * u * u;
    const stretch = 1 + 1.4 * u * u;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      const dy = sim.drop[k + 1];
      pos[k] = sim.drop[k] * (1 - 0.25 * u);
      pos[k + 1] = yc + (dy > 0 ? dy * stretch * 1.6 : dy * 0.9);
      pos[k + 2] = sim.drop[k + 2] * (1 - 0.25 * u);
    }
  } else {
    inkAt(simTime(t), pos);
    if (t > T_REV1) {
      // drop → river of time, particles released one by one (staggered by seed)
      const riv = clamp((t - T_RIV0) / (T_RIV1 - T_RIV0));
      for (let i = 0; i < N; i++) {
        const k = i * 3, s = seed[i];
        const e = easeInOut(clamp(riv * 1.6 - s * 0.6));
        if (e <= 0) continue;
        const u = hash(i * 0.917 + 3.1);
        const flow = t * 0.32;
        const xr = -6 + 12 * ((u + flow + s * 0.03) % 1);
        const lane = hash(i * 1.733) - 0.5, lane2 = hash(i * 2.91) - 0.5;
        const yr = -0.55 + 0.11 * Math.sin(xr * 0.9 + t * 1.1) + lane * 0.22 + 0.05 * Math.sin(xr * 3.1 - t * 2.0 + s * 6);
        const zr = lane2 * 1.6;
        pos[k] += (xr - pos[k]) * e;
        pos[k + 1] += (yr - pos[k + 1]) * e;
        pos[k + 2] += (zr - pos[k + 2]) * e;
      }
    }
  }
  const impactFlash = t > T_IMPACT ? Math.exp(-(t - T_IMPACT) * 3.5) : 0;
  const revGlow = t > T_REV1 - 0.4 && t < T_RIV0 + 0.3 ? Math.sin(Math.PI * clamp((t - T_REV1 + 0.4) / 1.1)) : 0;
  for (let i = 0; i < N; i++) br[i] = 0.17 * (1 + 2.5 * impactFlash + 1.2 * revGlow);
  geom.attributes.position.needsUpdate = true; geom.attributes.aB.needsUpdate = true;

  // dust: slow drift through a deep volume (gives the eye depth layers + bokeh)
  const dp = dust.attributes.position.array as Float32Array, db = dust.attributes.aB.array as Float32Array;
  const ds = dust.attributes.aSeed.array as Float32Array;
  for (let i = 0; i < ND; i++) {
    const s = ds[i], s2 = hash(i * 3.3), s3 = hash(i * 7.7);
    dp[i * 3] = (s - 0.5) * 16 + 0.15 * Math.sin(t * 0.3 + s * 40);
    dp[i * 3 + 1] = ((s2 * 9 + t * 0.05 * (0.5 + s3)) % 9) - 5.5;
    dp[i * 3 + 2] = -10 + s3 * 14.5;
    db[i] = 0.05 + 0.08 * hash(i * 5.1);
  }
  dust.attributes.position.needsUpdate = true; dust.attributes.aB.needsUpdate = true;

  // impact ripple on the surface plane
  const rp = ring.attributes.position.array as Float32Array, rb = ring.attributes.aB.array as Float32Array;
  const rt = t - T_IMPACT;
  for (let i = 0; i < NR; i++) {
    const a = (i / NR) * Math.PI * 2, wave = Math.floor(hash(i * 1.1) * 3);
    const rr = rt > 0 ? 0.05 + (0.9 + wave * 0.35) * Math.sqrt(rt) * (1 - wave * 0.18) : 0;
    rp[i * 3] = Math.cos(a) * rr; rp[i * 3 + 1] = SURF_Y + 0.002 * Math.sin(i); rp[i * 3 + 2] = Math.sin(a) * rr;
    rb[i] = rt > 0 && t < T_REV0 ? 0.5 * Math.exp(-rt * 0.9) * Math.exp(-wave * 0.8) : 0;
  }
  ring.attributes.position.needsUpdate = true; ring.attributes.aB.needsUpdate = true;

  // ---------- camera ----------
  const cam = camera as THREE.PerspectiveCamera;
  const st = simTime(t);
  let tx = 0, ty: number, dist: number, yaw: number, pitch: number;
  if (t < T_IMPACT) { const u = t / T_IMPACT; ty = 2.0 - 1.4 * u * u; dist = 4.6; yaw = 0; pitch = 0.05; }
  else if (t < T_REV1 + 0.2) { // follows the sim (so the camera also runs backwards during the reversal)
    const u = st / SIM_LEN;
    ty = SURF_Y - 1.25 * easeOut(u); dist = 4.6 + 2.6 * easeOut(u); yaw = 0.42 * Math.sin(u * 1.6); pitch = 0.05 + 0.12 * u;
  } else {
    const u = easeInOut(clamp((t - T_REV1 - 0.2) / 2.4));
    ty = SURF_Y + (-0.15 - SURF_Y) * u; dist = 4.6 + (6.2 - 4.6) * u; yaw = 0; pitch = 0.05 * (1 - u);
  }
  cam.fov = 34; cam.near = 0.05; cam.far = 100; cam.aspect = W / H;
  cam.position.set(tx + Math.sin(yaw) * dist, ty + Math.sin(pitch) * dist, Math.cos(yaw) * dist);
  cam.lookAt(tx, ty, 0);
  cam.updateProjectionMatrix();
  mat.uniforms.uFocus.value = dist;
  mat.uniforms.uPx.value = size.height / (2 * Math.tan((cam.fov * Math.PI) / 360));

  (bg.material as THREE.ShaderMaterial).uniforms.uT.value = t;
  const ink = easeInOut(clamp((t - T_INK0) / (T_INK1 - T_INK0)));
  (grade.uniforms.get("uInk") as THREE.Uniform).value = ink;
  (grade.uniforms.get("uFrame") as THREE.Uniform).value = frame;

  useFrame(() => { composer.render(); }, 1);

  return (
    <>
      <primitive object={bg} />
      <points geometry={dust} material={mat} frustumCulled={false} />
      <points geometry={ring} material={mat} frustumCulled={false} />
      <points geometry={geom} material={mat} frustumCulled={false} />
    </>
  );
};

// ---------------- overlay (screen-space UI) ----------------
const SUBS: [number, number, string][] = [
  [2.3, 5.0, "墨水在水里散开，"],
  [5.0, 8.0, "从少数的整齐，走向多数的混乱。"],
  [8.3, 10.9, "倒过来放：它不违反任何定律，只是几乎不可能。"],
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
