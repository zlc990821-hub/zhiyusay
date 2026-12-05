"""把 Noto Serif CJK SC Bold（SIL OFL 1.1）裁成只含本工具用到的字的 woff2。
用法：python3 scripts/subset_font.py [字体路径]
输出：public/static/zyserif.woff2 与 scripts/font-chars.txt（构建时校验字集是否覆盖）。
"""
import os, re, sys, glob
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'

# iztro 输出中会以宋体显示的字：星曜、亮度、五行局、生肖、干支、农历日期、时辰等
EXTRA = (
    '紫微天机太阳武曲同廉贞府阴贪狼巨门相梁七杀破军'
    '左辅右弼文昌天魁钺禄存马擎羊陀罗火星铃地空劫'
    '庙旺得利平不陷'
    '水二局木三金四土五六'
    '鼠牛虎兔龙蛇马羊猴鸡狗猪'
    '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥'
    '〇一二三四五六七八九十廿初正冬腊闰年月日时早晚'
    '命兄弟夫妻女财帛疾厄迁移仆役交友官田宅福德父母宫身主'
    '化权科忌'
    '壹贰叁肆伍陆柒捌玖拾'
)
ASCII = ''.join(chr(c) for c in range(0x20, 0x7f))
PUNCT = '，。、；：？！…—–·「」『』《》（）“”‘’→←↑↓○●◎·／％'

def collect():
    chars = set(EXTRA + ASCII + PUNCT)
    files = glob.glob(os.path.join(ROOT, 'src', '*.js')) + [os.path.join(ROOT, 'public', 'index.html')]
    for f in files:
        text = open(f, encoding='utf-8').read()
        chars.update(ch for ch in text if ord(ch) >= 0x2000)
    return ''.join(sorted(chars))

def main():
    text = collect()
    if SRC.lower().endswith('.ttc'):
        coll = TTCollection(SRC)
        font = next(f for f in coll.fonts if 'SC' in f['name'].getDebugName(1))
    else:
        font = TTFont(SRC)
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['kern', 'palt', 'halt', 'locl']
    opts.name_IDs = ['*']          # 保留版权与 OFL 许可说明（name ID 0/13/14）
    opts.name_languages = ['*']
    opts.notdef_outline = True
    opts.hinting = False
    opts.desubroutinize = True
    sub = subset.Subsetter(opts)
    sub.populate(text=text)
    sub.subset(font)
    out = os.path.join(ROOT, 'public', 'static', 'zyserif.woff2')
    font.flavor = 'woff2'
    font.save(out)
    with open(os.path.join(ROOT, 'scripts', 'font-chars.txt'), 'w', encoding='utf-8') as fh:
        fh.write(text)
    print('chars', len(text), 'size', round(os.path.getsize(out) / 1024, 1), 'KiB')

if __name__ == '__main__':
    main()
