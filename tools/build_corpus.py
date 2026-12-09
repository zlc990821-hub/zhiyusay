#!/usr/bin/env python3
"""把维基文库 wikitext 清洗为 Markdown 语料（繁体原文 + OpenCC 简体）。

用法:
    python3 tools/build_corpus.py <wikitext目录> <输出corpus目录> [yangming|classics]

第三个参数选目录（默认 yangming）：
    yangming  王阳明原著 52 篇 → skills/wang-yangming/corpus
    classics  儒释道经典（金刚经、心经、坛经、道德经、庄子、论语、孟子、大学、中庸）→ skills/dunwu/corpus

wikitext 文件名为维基文库页面标题（"/" 替换为 "__"）加 .wiki 后缀，
由 tools/fetch_wikisource.py 下载得到。
"""
import os
import re
import sys

try:
    import opencc  # pip install opencc
except ImportError:  # pragma: no cover
    sys.exit("需要 OpenCC: pip install opencc")

T2S = opencc.OpenCC("t2s")

# 维基文库标题 -> (输出文件名, 简体显示名, 分类)
CATALOG = [
    ("傳習錄/卷上", "chuanxilu-1-shang", "传习录·卷上（徐爱、陆澄、薛侃录）", "语录"),
    ("傳習錄/卷中", "chuanxilu-2-zhong", "传习录·卷中（论学书信）", "语录"),
    ("傳習錄/卷下", "chuanxilu-3-xia", "传习录·卷下（陈九川、黄直、黄修易、黄省曾、钱德洪等录）", "语录"),
    ("大學問", "daxuewen", "大学问", "单篇"),
    ("教條示龍場諸生", "jiaotiao-longchang", "教条示龙场诸生", "单篇"),
    ("瘞旅文", "yilvwen", "瘗旅文", "单篇"),
    ("象祠記", "xiangci-ji", "象祠记", "单篇"),
    ("尊經閣記", "zunjingge-ji", "尊经阁记", "单篇"),
    ("觀德亭記", "guandeting-ji", "观德亭记", "单篇"),
    ("諭俗文 (王守仁)", "yusuwen", "谕俗文", "单篇"),
    ("鄊約告諭_(王守仁)", "xiangyue-gaoyu", "乡约告谕", "单篇"),
    ("告諭_(王守仁)", "gaoyu", "告谕", "单篇"),
    ("平茶寮碑", "pingchaliao-bei", "平茶寮碑", "单篇"),
    ("平浰頭碑", "pingliutou-bei", "平浰头碑", "单篇"),
]
_JUAN = {
    1: "语录一", 2: "语录二", 3: "语录三", 4: "文录一", 5: "文录二", 6: "文录三",
    7: "文录四", 8: "文录五", 9: "别录一", 10: "别录二", 11: "别录三", 12: "别录四",
    13: "别录五", 14: "别录六", 15: "别录七", 16: "别录八", 17: "别录九", 18: "别录十",
    19: "外集一", 20: "外集二", 21: "外集三", 22: "外集四", 23: "外集五", 24: "外集六",
    25: "外集七", 26: "续编一", 27: "续编二", 28: "续编三", 29: "续编四", 30: "续编五",
    31: "续编六",
}
for i in range(1, 32):
    CATALOG.append((f"王陽明集/卷{i:02d}", f"quanji-{i:02d}", f"王阳明全集（王文成公全书）卷{i}·{_JUAN[i]}", "全集"))
# 年谱、世德纪：取四库全书本《王文成全书》卷32—38（无标点）
_FULU = {32: "年谱一", 33: "年谱二", 34: "年谱三", 35: "年谱四（附录）", 36: "年谱五（附录）",
         37: "世德纪一", 38: "世德纪二"}
for i, name in _FULU.items():
    cat = "年谱" if i <= 36 else "世德纪"
    CATALOG.append((f"王文成全書 (四庫全書本)/卷{i}", f"quanji-{i}-siku",
                    f"王文成公全书（四库全书本）卷{i}·附录·{name}（原书无标点）", cat))

# 儒释道经典（顿悟技能 dunwu 的语料）
CLASSICS = [
    ("金剛般若波羅蜜經 (鳩摩羅什)", "jingang-jing", "金刚般若波罗蜜经（鸠摩罗什译）", "释"),
    ("般若波羅蜜多心經 (玄奘)", "xin-jing", "般若波罗蜜多心经（玄奘译）", "释"),
]
_TAN = ["行由品", "般若品", "疑問品", "定慧品", "坐禪品", "懺悔品", "機緣品", "頓漸品", "護法品", "付囑品"]
_TAN_HANS = ["行由品", "般若品", "疑问品", "定慧品", "坐禅品", "忏悔品", "机缘品", "顿渐品", "护法品", "付嘱品"]
for i, (t, h) in enumerate(zip(_TAN, _TAN_HANS), 1):
    CLASSICS.append((f"六祖壇經/{t}", f"tanjing-{i:02d}", f"六祖坛经（宗宝本）·{h}第{i}", "释"))
CLASSICS.append(("道德經 (王弼本)", "daodejing", "道德经（王弼本，已删王弼注）", "道"))
_ZHUANG = ("逍遙遊 齊物論 養生主 人間世 德充符 大宗師 應帝王 駢拇 馬蹄 胠篋 在宥 天地 天道 天運 刻意 繕性 "
           "秋水 至樂 達生 山木 田子方 知北遊 庚桑楚 徐無鬼 則陽 外物 寓言 讓王 盜跖 說劍 漁父 列禦寇 天下").split()
for i, t in enumerate(_ZHUANG, 1):
    part = "内篇" if i <= 7 else ("外篇" if i <= 22 else "杂篇")
    CLASSICS.append((f"莊子/{t}", f"zhuangzi-{i:02d}", f"庄子·{part}·{t}", "道"))
_LUNYU = ("學而第一 爲政第二 八佾第三 里仁第四 公冶長第五 雍也第六 述而第七 泰伯第八 子罕第九 鄉黨第十 "
          "先進第十一 顏淵第十二 子路第十三 憲問第十四 衛靈公第十五 季氏第十六 陽貨第十七 微子第十八 子張第十九 堯曰第二十").split()
for i, t in enumerate(_LUNYU, 1):
    CLASSICS.append((f"論語/{t}", f"lunyu-{i:02d}", f"论语·{t}", "儒"))
_MENG = "梁惠王上 梁惠王下 公孫丑上 公孫丑下 滕文公上 滕文公下 離婁上 離婁下 萬章上 萬章下 告子上 告子下 盡心上 盡心下".split()
for i, t in enumerate(_MENG, 1):
    CLASSICS.append((f"孟子/{t}", f"mengzi-{i:02d}", f"孟子·{t}", "儒"))
CLASSICS += [
    ("禮記/大學", "daxue", "大学（《礼记》本）", "儒"),
    ("禮記/中庸", "zhongyong", "中庸（《礼记》本）", "儒"),
]
CATALOGS = {"yangming": CATALOG, "classics": CLASSICS}
# 个别页面的定向修正：(维基文库标题) -> [(原 wikitext 片段, 替换为)]
FIXES = {
    # 维基文库据 2023 年楚简研究把正文改作「以德報怨」（{{另|德|直}}），此处恢复通行本「以直報怨」
    "論語/憲問第十四": [("以{{另|德|直}}", "以直")],
    # 同理：维基文库据 2024 年新说改「直躬」为「德躬」，恢复通行本
    "論語/子路第十三": [("{{另|德|直}}", "直")],
}
DROP_NOTES = {"道德經 (王弼本)"}  # 只留经文，去掉注文 {{*|...}}

WIKI_DIR = None  # main() 中设置，用于展开嵌入页面 {{:页面名}}


def expand_transclusions(s: str, depth: int = 0) -> str:
    """把 {{:页面}} / {{#lst:页面|段}} 替换为该页面正文（页面需已下载）。"""
    seen = set()

    def repl(m):
        title = m.group(1).strip()
        if title in seen:  # 同一页面的多个分段只嵌入一次
            return ""
        seen.add(title)
        fn = os.path.join(WIKI_DIR, title.replace("/", "__") + ".wiki")
        if depth > 2 or not os.path.exists(fn):
            return f"（未收录嵌入页面：{title}）"
        body = open(fn, encoding="utf-8").read()
        body = re.sub(r"\{\{[Hh]eader2?\s*\|.*?\n\}\}", "", body, flags=re.S)
        body = re.sub(r"<section\s+(begin|end)=[^>]*/>", "", body)
        return expand_transclusions(body, depth + 1)

    return re.sub(r"\{\{(?::|#lst:)([^}|]+)(?:\|[^}]*)?\}\}", repl, s)


def strip_templates(s: str) -> str:
    """去掉 {{...}}（可嵌套）。少数承载正文的模板先展开。"""
    s = re.sub(r"\{\{SK anchor\|([^{}|]*)\}\}", r"\n## \1\n", s)  # 四库本分节锚点
    s = re.sub(r"\{\{(?:SK notes|\*)\|([^{}]*)\}\}", r"（\1）", s)  # 小注
    s = re.sub(r"\{\{YL\|([^{}|]*)\}\}", r"\1", s)  # 年号
    s = re.sub(r"\{\{(?:SKchar\|[^{}]*|？)\}\}", "□", s)  # 缺字/图片字
    s = re.sub(r"\{\{!\|([^|{}]*)(?:\|[^{}]*)?\}\}", r"\1", s)  # 生僻字模板
    s = re.sub(r"\{\{另\|([^|{}]*)(?:\|[^{}]*)?\}\}", r"\1", s)  # 异文模板 {{另|正|又作}}
    prev = None
    while prev != s:
        prev = s
        s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    return s


def clean(wikitext: str, drop_notes: bool = False) -> str:
    s = wikitext
    if drop_notes:
        prev = None
        while prev != s:
            prev = s
            s = re.sub(r"\{\{\*\|(?:[^{}]|\{[^{}]*\})*\}\}", "", s)  # 注文里可能有 {造字}
    s = re.sub(r"(?m)^\[\[(?:File|Image|文件):.*$", "", s)  # 图片行（说明里可能嵌套链接）
    s = re.sub(r'<div id="([^"]+)"[^>]*>.*?</div>', r"\n==== \1 ====\n", s)  # 论语章号「一之一」
    s = re.sub(r"(?m)^\*\[\[[^\]]*註疏[^\]]*\]\]\s*$", "", s)
    s = re.sub(r"<ref[^>/]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = expand_transclusions(s)
    s = re.sub(r"<ref[^>/]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"-\{(?:[^{}|]*\|)?([^{}]*)\}-", r"\1", s)  # 繁简转换标记 -{X}-
    s = strip_templates(s)
    s = re.sub(r"\{\|.*?\|\}", "", s, flags=re.S)  # 表格
    s = re.sub(r"\[\[(?:Category|分類|分类|File|Image|文件):[^\]]*\]\]", "", s)
    s = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", s)
    s = re.sub(r"'''?", "", s)
    s = re.sub(r"</?br\s*/?>", "\n", s)
    s = re.sub(r"</?[a-zA-Z][^>]*>", "", s)
    out = []
    for line in s.splitlines():
        line = line.rstrip()
        m = re.match(r"^(=+)\s*(.*?)\s*\1$", line)
        if m:
            level, title = len(m.group(1)), m.group(2).strip()
            if title in ("註釋", "注释", "注釋", "參考文獻"):
                continue
            if re.fullmatch(r"\d+", title):
                out.append(f"\n**〔{title}〕**")  # 传习录条目编号（维基文库本）
            else:
                out.append("\n" + "#" * min(level + 0, 6) + " " + title)
            continue
        line = re.sub(r"^[:*#;]+\s*", "", line).lstrip("\u3000 ")
        out.append(line)
    text = "\n".join(out)
    if "SKQS header" in wikitext:  # 四库本 <poem> 每行一段，补空行便于分段检索
        text = text.replace("\n", "\n\n")
    text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"
    if drop_notes:  # 删注后经文碎成一句一段，按章合回
        text = re.sub(r"\n\n(?!#)", "", text)
    return text


def main():
    global WIKI_DIR
    src, dst = sys.argv[1], sys.argv[2]
    catalog = CATALOGS[sys.argv[3] if len(sys.argv) > 3 else "yangming"]
    WIKI_DIR = src
    rows = []
    for title, slug, name_hans, cat in catalog:
        fn = os.path.join(src, title.replace("/", "__") + ".wiki")
        if not os.path.exists(fn):
            print("缺失:", title)
            continue
        raw = open(fn, encoding="utf-8").read()
        for a, b in FIXES.get(title, []):
            raw = raw.replace(a, b)
        body = clean(raw, drop_notes=title in DROP_NOTES)
        url = "https://zh.wikisource.org/wiki/" + title.replace(" ", "_")
        for variant, text in (("hant", body), ("hans", T2S.convert(body))):
            os.makedirs(os.path.join(dst, variant), exist_ok=True)
            head_name = T2S.convert(name_hans) if variant == "hans" else title.replace("/", "·")
            header = f"# {head_name}\n\n> 来源：维基文库《{title}》 {url} （原文公有领域；维基文库录入文本依 CC BY-SA 4.0 授权）\n\n"
            open(os.path.join(dst, variant, slug + ".md"), "w", encoding="utf-8").write(header + text)
        rows.append((cat, slug, T2S.convert(name_hans), len(body), url))
    with open(os.path.join(dst, "INDEX.md"), "w", encoding="utf-8") as f:
        f.write("# 语料目录\n\n`hans/` 为简体（OpenCC 自动转换，引用重要文句时请对照 `hant/` 繁体原文），`hant/` 为维基文库繁体原文。\n\n")
        f.write("| 分类 | 文件 | 篇目 | 字数(约) | 来源 |\n|---|---|---|---|---|\n")
        for cat, slug, name, n, url in rows:
            f.write(f"| {cat} | `{slug}.md` | {name} | {n} | [维基文库]({url}) |\n")
    print("完成", len(rows), "篇")


if __name__ == "__main__":
    main()
