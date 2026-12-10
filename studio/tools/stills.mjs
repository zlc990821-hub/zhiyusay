// 一次打包，渲染同一合成的多个关键帧，用于截帧检查
// 用法：node tools/stills.mjs 合成ID 输出目录 帧1,帧2,...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
// 注意：每次打包会在临时目录里复制一份 public（几百 MB），用完必须删掉，否则磁盘会满
const [id, outDir, frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
// PUBLIC_DIR=空目录 可以避免复制整个 public（第 05 期不用 public 里的文件）
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), ...(process.env.PUBLIC_DIR ? { publicDir: path.resolve(process.env.PUBLIC_DIR) } : {}) });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
for (const f of frames.split(",").map(Number)) {
  await renderStill({ composition, serveUrl, frame: f, output: path.join(outDir, `${id}_${String(f).padStart(5, "0")}.jpg`), imageFormat: "jpeg", browserExecutable, chromiumOptions, scale: Number(process.env.SCALE || 0.5) });
  console.log("ok", f);
}
fs.rmSync(serveUrl, { recursive: true, force: true });
