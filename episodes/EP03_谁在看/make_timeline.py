"""Write timeline.json (duration + self-made SFX cues) for EP03 from subtitles.json.
Times mirror the at("…") anchors in studio/src/stylec/EP03.tsx.  Run: python3 -I episodes/EP03_谁在看/make_timeline.py"""
import json, os
d = os.path.dirname(os.path.abspath(__file__))
subs = json.load(open(os.path.join(d, "subtitles.json")))
def at(prefix, end=False):
    s = next(x for x in subs if x["text"].startswith(prefix)); return s["end" if end else "start"]
g0, g1 = at("准备好") + 1.35, at("好，停") - 0.15
per = (g1 - g0) / 15.4
blips = [round(g0 + per * (k + 1), 3) for k in range(15)]
who = at("那么，到底是谁在看")
cards = ["差不多四百年前", "1983 年", "佛经里记着", "一千八百多年后", "1995 年", "这道难题，庄子", "他和惠子", "五百年前，王阳明", "王阳明说"]
tl = {
    "_note": "EP03 SFX cues (self-made). Shot timing lives in EP03.tsx, anchored to subtitle lines.",
    "fps": 30, "duration": 345.0,
    "sfx": {
        "blips": blips,
        "shimmer": [round(at(c) + 0.3, 2) for c in cards] + [round(at("你来看它，它的颜色") + 1.2, 2), round(at("刚才，有一个红色的圆") + 3.8, 2)],
        "boom": [round(who + 2.4, 2)],
        "whoosh": [[round(at("可这个小人") + 0.3, 2), round(at("何况，神经科学家"), 2)], [round(at("那先反问"), 2), round(at("那先反问") + 1.2, 2)],
                   [round(at("轮子是车吗"), 2), round(at("轮子是车吗") + 0.8, 2)], [round(at("车轴是车吗"), 2), round(at("车轴是车吗") + 0.8, 2)],
                   [round(at("车厢是车吗"), 2), round(at("车厢是车吗") + 0.8, 2)], [round(at("我们感受到的一切"), 2), round(at("我们感受到的一切") + 1.6, 2)]],
        "impact": [round(at("再一眨眼") + 0.05, 2)],
    },
}
json.dump(tl, open(os.path.join(d, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print(tl["sfx"])
