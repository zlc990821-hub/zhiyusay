# 把第 06 期 vibe 版用到的全部非 ASCII 字符收集到 src/ep06v/chars.ts，字体按这个预加载（缺字会在渲染时用替代字体）。
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / "src/ep06v/Vibe.tsx").read_text() + json.dumps(json.load(open(root / "src/ep06v/cues.json")), ensure_ascii=False)
chars = sorted({c for c in src if ord(c) > 127})
chars = "".join(chars) + "0123456789:.,·-–"
(root / "src/ep06v/chars.ts").write_text("// 由 tools/ep06v_chars.py 生成，不要手改。\nexport const CHARS = " + json.dumps(chars, ensure_ascii=False) + ";\n")
print(len(chars))
