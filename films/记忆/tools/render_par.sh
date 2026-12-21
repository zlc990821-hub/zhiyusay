#!/bin/bash
# 全片分 4 段同时渲（4 核机器），渲完再跑 tools/finish.sh 拼接、混 BGM。
cd "$(dirname "$0")/.."
mkdir -p exports
SEGS=("0 40" "40 80" "80 120" "120 159.7")
for k in 0 1 2 3; do
  set -- ${SEGS[$k]}
  node tools/render.mjs --fps 30 --start $1 --end $2 --out exports/seg$k.mp4 > exports/seg$k.log 2>&1 &
done
wait
grep -h "^done" exports/seg*.log
echo ALLDONE
