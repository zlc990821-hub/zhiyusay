// 第 02 期竖屏：把颗粒和宣纸预渲染成贴图（软件渲染每帧现算 feTurbulence 太慢）
// 用法（在 studio/ 下）：node tools/ep02_tex.mjs
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const outDir = "public/ep02/tex";
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const composition = await selectComposition({ serveUrl, id: "Ep02Tex", browserExecutable, chromiumOptions });
for (let f = 0; f < 8; f++) {
  const output = path.join(outDir, f < 7 ? `grain_${f}.png` : "paper.png");
  await renderStill({ composition, serveUrl, frame: f, output, imageFormat: "png", browserExecutable, chromiumOptions, scale: 1 });
  console.log("ok", output);
}
fs.rmSync(serveUrl, { recursive: true, force: true });
