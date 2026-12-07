// EP05 style test — "one arc" grammar: every shot is built on the same great arc across the frame
// (moon limb → detector screen → Earth's limb), match-cut on the arc, one centred serif word above it.
// Moon: NASA SVS CGI Moon Kit (LRO colour + LOLA elevation, public domain), lit analytically.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, easeInOut, easeOut } from "../components/anim";
import { FONT_SERIF, loadFonts } from "../components/theme";

export const ARCTEST_FRAMES = 300;
const SHOT_B = 3.4, SHOT_C = 6.8;

const frag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uMoon, uHeight, uEarth;
  uniform float uT, uR, uApex, uMix1, uMix2, uSweep, uSweep2, uRot, uDots;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<6;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
  const float PI = 3.14159265;
  vec2 ll(vec3 q, float rot){ return vec2(atan(q.x, q.z) / (2.0*PI) + 0.5 + rot, 0.5 - asin(clamp(q.y, -1.0, 1.0)) / PI); }
  vec3 tilt(vec3 v, float tl){ return mat3(1,0,0, 0,cos(tl),-sin(tl), 0,sin(tl),cos(tl)) * v; }
  void main(){
    float asp = 16.0/9.0;
    vec2 p = vec2((vUv.x - 0.5) * asp, vUv.y);           // y up, 0 = bottom
    vec2 c = vec2(0.0, uApex - uR);
    vec2 d = (p - c) / uR; float r = length(d);
    float edge = 1.5 / (1080.0 * uR);                      // ~1.5 px anti-alias
    float inside = smoothstep(1.0 + edge, 1.0 - edge, r);
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 nrm = vec3(d, z);
    // tilt so we look at the moon's equator region, slightly from above
    vec2 uv = ll(tilt(nrm, -0.55), uRot);
    // ── A: the moon ──
    vec3 alb = texture2D(uMoon, uv).rgb;
    float e = 1.0/1440.0;
    float hc = texture2D(uHeight, uv).r, hx = texture2D(uHeight, uv + vec2(e,0)).r, hy = texture2D(uHeight, uv + vec2(0,e)).r;
    vec3 bn = normalize(nrm + vec3((hc - hx), (hc - hy), 0.0) * 14.0);
    vec3 L = normalize(vec3(-0.85, 0.30, 0.42));
    float mu0 = max(dot(bn, L), 0.0), mu = max(z, 0.05);
    float lunar = mu0 * (2.0 / (mu0 + mu + 1e-3)) * 0.5 + 0.12 * mu0;   // Lommel–Seeliger-ish: flat full-moon look with relief
    vec3 moon = pow(alb, vec3(1.15)) * lunar * vec3(1.06, 1.0, 0.92) * 1.75;
    moon += vec3(0.02, 0.025, 0.04) * (1.0 - mu0);                       // earthshine-ish lift
    float ang = atan(d.x, d.y);                                          // 0 at the apex
    // ── B: the detector screen (dark glass); electrons land one by one, accepted with the two-slit probability ──
    vec3 glass = mix(vec3(0.006, 0.008, 0.014), vec3(0.02, 0.024, 0.04), pow(z, 0.6));
    glass += vec3(0.5, 0.6, 0.9) * exp(-pow((r - 0.965) / 0.012, 2.0)) * 0.05;         // a reflection along the curve
    vec2 g = p * vec2(540.0, 540.0);
    vec2 gi = floor(g), gf = fract(g) - 0.5;
    float x0 = (gi.x + 0.5) / 540.0;
    float I = pow(cos(x0 * 27.0), 2.0) * exp(-x0 * x0 * 2.2);
    float arrive = h(gi * 1.37 + 4.1);
    float acc = step(h(gi * 2.91 + 7.7), I) * step(arrive, uDots) * inside;
    vec2 jit = vec2(h(gi + 1.3), h(gi + 5.1)) - 0.5;
    float dot1 = acc * exp(-dot(gf - jit * 0.5, gf - jit * 0.5) * 18.0);
    float fresh = acc * exp(-(uDots - arrive) * 30.0);
    vec3 screen = glass + vec3(1.0, 0.74, 0.36) * dot1 * (0.9 + 3.0 * fresh) * (0.55 + 0.45 * z);
    screen += vec3(1.0, 0.75, 0.4) * smoothstep(0.006, 0.0, abs(r - 1.0)) * 0.9;     // gilded rim
    // ── C: Earth's night limb with a thin atmosphere and the sunrise at the apex ──
    vec2 euv = ll(tilt(nrm, -0.62), 0.30 + uT * 0.002);
    vec3 night = texture2D(uEarth, euv).rgb;
    vec3 earth = vec3(0.003, 0.006, 0.014) + night * vec3(0.05, 0.07, 0.12) + pow(night, vec3(2.2)) * vec3(1.3, 0.92, 0.55) * 3.2;
    earth += vec3(0.15, 0.32, 0.6) * pow(1.0 - z, 4.0) * 0.45;
    vec3 body = mix(moon, screen, uMix1);
    body = mix(body, earth, uMix2);
    // ── outside: sky ──
    float out_ = 1.0 - inside;
    float hd = (r - 1.0) * uR;                                           // height above the limb (screen heights)
    vec3 sky = vec3(0.0);
    sky += mix(vec3(0.02, 0.035, 0.08), vec3(0.06, 0.10, 0.20), smoothstep(0.9, 0.0, p.y)) * (1.0 - uMix2 * 0.7);
    float stars = step(0.9965, h(floor(p * 900.0))) * (0.5 + 0.5 * sin(uT * 2.0 + h(floor(p * 900.0)) * 30.0));
    sky += vec3(0.8, 0.85, 1.0) * stars * 0.5;
    // atmosphere for Earth: thin blue shell + sunrise glow at the apex
    float atm = exp(-max(hd, 0.0) / 0.012) * smoothstep(-0.003, 0.0, hd);
    float sun = exp(-length(vec2(p.x, max(hd, 0.0) * 3.0)) / 0.06);
    sky += uMix2 * (vec3(0.25, 0.55, 1.0) * atm * 1.4 + vec3(1.0, 0.7, 0.4) * sun * 0.9 * exp(-abs(p.x) * 1.5));
    // light sweeping along the rim (the visible element carrying each match cut)
    float sweepA = exp(-pow((ang - uSweep) / 0.05, 2.0)) * smoothstep(0.02, 0.0, abs(r - 1.0));
    float sweepB = exp(-pow((ang - uSweep2) / 0.05, 2.0)) * smoothstep(0.02, 0.0, abs(r - 1.0));
    vec3 col = mix(sky, body, inside) + vec3(1.0, 0.8, 0.5) * (sweepA + sweepB) * 2.5;
    // grade: soft vignette + grain
    float v = smoothstep(1.15, 0.35, length((vUv - 0.5) * vec2(1.0, 1.2)));
    col *= 0.55 + 0.45 * v;
    col = col / (1.0 + col * 0.6);
    col = pow(col, vec3(0.92));
    col += (h(vUv * vec2(1920.0, 1080.0) + uT * 31.0) - 0.5) * 0.025;
    gl_FragColor = vec4(col, 1.0);
  }`;

const Plane: React.FC<{ t: number }> = ({ t }) => {
  const { advance } = useThree();
  const [h0] = useState(() => delayRender("moon textures"));
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: frag, depthTest: false, depthWrite: false,
    uniforms: { uMoon: { value: null }, uHeight: { value: null }, uEarth: { value: null }, uT: { value: 0 }, uR: { value: 2.2 }, uApex: { value: 0.42 }, uMix1: { value: 0 }, uMix2: { value: 0 }, uSweep: { value: -9 }, uSweep2: { value: -9 }, uRot: { value: 0 }, uDots: { value: 0 } },
  }), []);
  useEffect(() => {
    const L = new THREE.TextureLoader();
    let k = 0;
    const done = () => { if (++k === 3) { advance(performance.now()); continueRender(h0); } };
    L.load(staticFile("EP05_观察/assets/style/moon_color.jpg"), (tx) => { tx.wrapS = THREE.RepeatWrapping; tx.colorSpace = THREE.NoColorSpace; mat.uniforms.uMoon.value = tx; done(); });
    L.load(staticFile("EP05_观察/assets/style/earth_night.jpg"), (tx) => { tx.wrapS = THREE.RepeatWrapping; tx.colorSpace = THREE.NoColorSpace; tx.flipY = false; tx.needsUpdate = true; mat.uniforms.uEarth.value = tx; done(); });
    L.load(staticFile("EP05_观察/assets/style/moon_height.png"), (tx) => { tx.wrapS = THREE.RepeatWrapping; mat.uniforms.uHeight.value = tx; done(); });
  }, [mat, h0, advance]);
  const u = mat.uniforms;
  u.uT.value = t;
  // slow push-in on each shot; the arc stays put across the cuts
  const push = (t0: number) => 1 + 0.05 * easeInOut(clamp((t - t0) / 3.6));
  u.uR.value = t < SHOT_B ? 2.2 * push(0) : t < SHOT_C ? 2.2 * push(SHOT_B) : 2.2 * push(SHOT_C);
  u.uApex.value = 0.42;
  u.uRot.value = 0.13 + t * 0.004;
  u.uSweep.value = -1.2 + 2.4 * easeInOut(clamp((t - SHOT_B + 0.6) / 0.9));
  u.uSweep2.value = -1.2 + 2.4 * easeInOut(clamp((t - SHOT_C + 0.6) / 0.9));
  u.uMix1.value = easeInOut(clamp((t - SHOT_B + 0.25) / 0.5));
  u.uMix2.value = easeInOut(clamp((t - SHOT_C + 0.25) / 0.5));
  u.uDots.value = clamp((t - SHOT_B - 0.1) / 3.0) ** 1.6 * 0.995;
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

const WORDS: [string, number, number][] = [["你一看，", 0.5, SHOT_B - 0.35], ["现实", SHOT_B + 0.35, SHOT_C - 0.35], ["就变了？", SHOT_C + 0.35, 10]];

export const ArcTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useMemo(() => loadFonts("你一看，现实就变了？天元纪元第5期"), []);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas flat width={1920} height={1080} gl={{ antialias: false }}>
        <Plane t={t} />
      </ThreeCanvas>
      {WORDS.map(([w, a, b]) => {
        const o = Math.min(easeOut(clamp((t - a) / 0.7)), clamp((b - t) / 0.35));
        if (o <= 0) return null;
        return (
          <div key={w} style={{ position: "absolute", left: 0, right: 0, top: 1080 * (1 - 0.42) - 150, textAlign: "center", fontFamily: FONT_SERIF, fontWeight: 500, fontSize: 70, letterSpacing: 22, color: "rgba(246,240,228,0.96)", opacity: o, filter: `blur(${(1 - o) * 6}px)`, textShadow: "0 0 30px rgba(0,0,0,0.6)" }}>{w}</div>
        );
      })}
    </AbsoluteFill>
  );
};
