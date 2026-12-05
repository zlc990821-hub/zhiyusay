"""配音还没生成完时，用估算时长先出一份临时时间轴，方便先做画面（格式与 ep02v6_align.py 输出相同，之后会被覆盖）。
用法（在 studio/ 下）：python3 tools/ep02v6_provisional.py ../episodes/02_求神不问真假/voice_v6.json src/ep02/timeline_v6.json
"""
import sys, json
plan = json.load(open(sys.argv[1], encoding="utf-8"))
items, t = [], 0.3
for it in plan["items"]:
    if "sec" in it:
        if it["no"] > 0: t += 2.6
        items.append({"type": "section", "at": round(t - (2.6 if it["no"] > 0 else 0), 3), "title": it["sec"], "no": it["no"]}); continue
    if "gap" in it:
        items.append({"type": "gap", "at": round(t, 3), "len": it["gap"], "hint": it["hint"]}); t += it["gap"]; continue
    n = sum(1 for c in it["say"] if c not in "，。？！；：、「」 ")
    d = (it["at"][1] - it["at"][0]) if it.get("src") == "real" else n / 4.6 / it["speed"]
    items.append({"type": "line", "start": round(t, 3), "end": round(t + d, 3), "text": it["say"], "src": it.get("src", "clone"), "ref": it.get("ref", "")})
    t += d + it.get("after", 0.5)
json.dump({"duration": round(t + 0.5, 3), "voice": "临时估算", "items": items}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(round(t, 1))
