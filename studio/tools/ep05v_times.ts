// 把第 05 期 vibe 版的时间表（cues.ts）打印成 JSON，给混音脚本用。
// 用法（在 studio/ 下）：npx esbuild tools/ep05v_times.ts --bundle --platform=node --log-level=error | node
import { S, E, tb, BEAT, REF_S, REF_E, OUTRO_S, TOTAL, PRE } from "../src/ep05v/cues";

const bars: number[] = [];
for (let b = 1; b <= 82; b++) bars.push(tb(b));
console.log(JSON.stringify({ S, E, bars, BEAT, REF_S, REF_E, OUTRO_S, TOTAL, PRE }));
