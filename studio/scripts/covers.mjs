// Render the four cover ratios for an episode with one bundle. Usage: node scripts/covers.mjs EP03 <outDir>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [ep, out] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("../episodes") });
for (const r of ["16x9", "4x3", "3x4", "9x16"]) {
  const composition = await selectComposition({ serveUrl, id: `${ep}-Cover-${r}`, chromiumOptions: { gl: "swangle" } });
  await renderStill({ serveUrl, composition, frame: 0, output: path.join(out, `${ep}_cover_${r}.png`), imageFormat: "png", chromiumOptions: { gl: "swangle" } });
  console.log("cover", r);
}
