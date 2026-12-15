#!/bin/bash
# 新会话先跑：把思源宋体 300、500 两个字重从 npm 包拷到 fonts/serif/（系统里没有 Noto Serif CJK SC）。
set -e
cd "$(dirname "$0")/.."
D=fonts/serif
[ -f $D/300.css ] && exit 0
TMP=$(mktemp -d); (cd $TMP && npm init -y >/dev/null && npm install --no-audit --no-fund @fontsource/noto-serif-sc@5 >/dev/null)
F=$TMP/node_modules/@fontsource/noto-serif-sc
mkdir -p $D/files; cp $F/300.css $F/500.css $D/; cp $F/files/*-300-normal.woff2 $F/files/*-500-normal.woff2 $D/files/
sed -i 's/, url(\.\/files\/[^)]*\.woff) format(.woff.)//' $D/300.css $D/500.css
rm -rf $TMP; echo "字体就绪：$D"
