// Render a handful of stills from one composition with a single bundle.
// Usage: node scripts/stills.mjs <compId> <outDir> <scale> <t1> <t2> ...   (times in seconds)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [id, out, scale, ...times] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("../episodes") });
const composition = await selectComposition({ serveUrl, id, chromiumOptions: { gl: "swangle" } });
for (const s of times) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(Number(s) * composition.fps));
  await renderStill({ serveUrl, composition, frame, output: path.join(out, `${id}_${String(s).padStart(6, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 80, scale: Number(scale), chromiumOptions: { gl: "swangle" } });
  console.log("still", s);
}
