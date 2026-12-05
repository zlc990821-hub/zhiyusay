// 第 02 期画风样张：每一帧是一种版式，给用户挑方向用
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CINNABAR, CREAM, F, Footage, Grain, INK, Note, Paper, Sub, VText, Vignette, W, H } from "./kit";

export const LOOK_FRAMES = 5;
export { W as LOOK_W, H as LOOK_H };

const Bottom: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(12,9,6,0.55) 100%)" }} />
);

// 0 片头：本期主题（烛火虚焦打底）
const TitleFrame = () => (
  <>
    <Footage src="ep02/v/candles.jpg" scale={1.08} blur={7} dim={0.42} />
    <Vignette k={0.6} />
    <div style={{ position: "absolute", right: 190, top: 380, display: "flex", flexDirection: "row-reverse", gap: 52, alignItems: "flex-start" }}>
      <VText font={F.title} size={260} spacing={0.06} style={{ textShadow: "0 0 30px rgba(0,0,0,0.35)" }}>鼓词</VText>
      <VText font={F.title} size={56} spacing={0.24} style={{ marginTop: 330, color: "rgba(244,236,220,0.9)" }}>
        唱给菩萨听的，是她自己的一生
      </VText>
    </div>
  </>
);

// 1 章回卡：唱本的一页
const ChapterFrame = () => (
  <>
    <Paper />
    <div style={{ position: "absolute", right: 300, top: 420, display: "flex", flexDirection: "row-reverse", gap: 70 }}>
      <VText font={F.title} size={52} color={CINNABAR} spacing={0.32}>第一回</VText>
      <VText font={F.title} size={120} color={INK} spacing={0.16} style={{ marginTop: 150 }}>
        先欠着，成了再还
      </VText>
    </div>
  </>
);

// 2 讲述＋字幕
const NarrFrame = () => (
  <>
    <Footage src="ep02/v/temple_singer.jpg" />
    <Bottom />
    <Vignette k={0.4} />
    <Note text="还愿唱词 · 庙里" x={64} y={96} />
    <Sub text={"先生对着菩萨唱的，\n不是经，也不是求什么。"} />
  </>
);

// 3 古籍引文：日记一页，带界栏
const COLS = ["雇一盲人唱陈十四收妖故事", "台下男女环坐", "听者不下千余人", "露坐至五更始返"];
const DiaryFrame = () => {
  const colW = 128, top = 300, height = 1080;
  const left0 = W / 2 + (COLS.length * colW) / 2;
  return (
    <>
      <Paper />
      <div style={{ position: "absolute", left: W / 2 - (COLS.length * colW) / 2 - 24, top: top - 40, width: COLS.length * colW + 48, height: height + 80, border: `2px solid rgba(60,45,30,0.55)` }} />
      {COLS.map((c, i) => (
        <React.Fragment key={i}>
          <div style={{ position: "absolute", left: left0 - (i + 1) * colW, top: top - 40, width: 1, height: height + 80, backgroundColor: "rgba(60,45,30,0.35)" }} />
          <VText font={F.book} size={76} color={INK} spacing={0.12} style={{ position: "absolute", left: left0 - (i + 1) * colW + 22, top }}>
            {c}
          </VText>
        </React.Fragment>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: top + height + 120, textAlign: "center", fontFamily: F.note, fontSize: 40, color: "rgba(40,30,22,0.8)", letterSpacing: "0.1em" }}>
        张棡《杜隐园日记》
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: top + height + 184, textAlign: "center", fontFamily: F.note, fontSize: 34, color: "rgba(40,30,22,0.55)", letterSpacing: "0.1em" }}>
        瑞安 · 清末
      </div>
    </>
  );
};

// 4 一句话：留白
const QuestionFrame = () => (
  <>
    <Footage src="ep02/v/drum.jpg" scale={1.15} x={180} y={-40} dim={0.72} />
    <Vignette k={0.7} />
    <VText font={F.title} size={96} spacing={0.22} style={{ position: "absolute", left: 230, top: 560 }}>台下还有人么？</VText>
  </>
);

const FRAMES = [TitleFrame, ChapterFrame, NarrFrame, DiaryFrame, QuestionFrame];

export const Look: React.FC = () => {
  const f = useCurrentFrame();
  const Fr = FRAMES[f % FRAMES.length];
  return (
    <AbsoluteFill style={{ backgroundColor: INK, width: W, height: H }}>
      <Fr />
      <Grain opacity={[1, 3].includes(f % FRAMES.length) ? 0.05 : 0.1} />
    </AbsoluteFill>
  );
};
