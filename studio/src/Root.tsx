import React from "react";
import { Composition } from "remotion";
import { ArcTest, ARCTEST_FRAMES } from "./ep05/ArcTest";
import { Mock, MOCK_FRAMES } from "./ep05/Mock";
import { EP05, EP05_FULL } from "./ep05/EP05";
import { Stills, STILL_TIMES } from "./ep05/Stills";
import { EP00 } from "./ep00/EP00";
import { Cover } from "./ep00/Cover";
import { EP01 } from "./ep01/EP01";
import { Cover01 } from "./ep01/Cover";
import { EP01StyleB, STYLEB_DURATION } from "./styleb/EP01StyleB";
import { EP01StyleC, STYLEC_DURATION } from "./stylec/EP01StyleC";
import { CoverC, CoverC2, CoverC3 } from "./stylec/CoverC";
import { ImgTest } from "./stylec/ImgTest";
import { EP02, EP02_DURATION } from "./stylec/EP02";
import { EP03, EP03_DURATION } from "./stylec/EP03";
import { InkTest, INKTEST_FRAMES } from "./ep04/InkTest";
import { EP04, EP04_DURATION } from "./ep04/EP04";
import { Cover04 } from "./ep04/Cover04";
import { Cover05 } from "./ep05/Cover05";
import { EP06, EP06_FULL } from "./ep06/EP06";
import { Stills06, STILL_TIMES_06 } from "./ep06/Stills";
import { Cover06 } from "./ep06/Cover06";
import { EP07, EP07_FULL } from "./ep07/EP07";
import { Stills07, STILL_TIMES_07 } from "./ep07/Stills";
import { Cover07 } from "./ep07/Cover07";
import { EP08, EP08_FULL } from "./ep08/EP08";
import { EP09, EP09_FULL } from "./ep09/EP09";
import { EP10, EP10_FULL } from "./ep10/EP10";
import { Stills10, STILL_TIMES_10 } from "./ep10/Stills";
import { Cover10 } from "./ep10/Cover10";
import { Stills09, STILL_TIMES_09 } from "./ep09/Stills";
import { Stills08, STILL_TIMES_08 } from "./ep08/Stills";
import { Cover08 } from "./ep08/Cover08";
import { Cover09 } from "./ep09/Cover09";
import tl01 from "../../episodes/EP01_存在/timeline.json";
import timeline from "../../episodes/EP00_人类/timeline.json";

export const Root: React.FC = () => (
  <>
    <Composition id="EP04" component={EP04} durationInFrames={Math.round(EP04_DURATION * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP05-Cover-16x9" component={Cover05} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP05-Cover-4x3" component={Cover05} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP05-Cover-3x4" component={Cover05} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP05-Cover-9x16" component={Cover05} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP04-Cover-16x9" component={Cover04} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP04-Cover-4x3" component={Cover04} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP04-Cover-3x4" component={Cover04} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP04-Cover-9x16" component={Cover04} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP05" component={EP05} durationInFrames={Math.round(EP05_FULL * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP06-Cover-16x9" component={Cover06} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP06-Cover-4x3" component={Cover06} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP06-Cover-3x4" component={Cover06} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP06-Cover-9x16" component={Cover06} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP06" component={EP06} durationInFrames={Math.round(EP06_FULL * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP07-Cover-16x9" component={Cover07} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP07-Cover-4x3" component={Cover07} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP07-Cover-3x4" component={Cover07} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP07-Cover-9x16" component={Cover07} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP07" component={EP07} durationInFrames={Math.round(EP07_FULL * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP07-Stills" component={Stills07} durationInFrames={STILL_TIMES_07.length} fps={30} width={1920} height={1080} />
    <Composition id="EP08-Cover-16x9" component={Cover08} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP08-Cover-4x3" component={Cover08} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP08-Cover-3x4" component={Cover08} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP08-Cover-9x16" component={Cover08} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP08" component={EP08} durationInFrames={Math.round(EP08_FULL * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP09-Cover-16x9" component={Cover09} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP09-Cover-4x3" component={Cover09} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP09-Cover-3x4" component={Cover09} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP09-Cover-9x16" component={Cover09} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP09" component={EP09} durationInFrames={Math.round(EP09_FULL * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP09-Stills" component={Stills09} durationInFrames={STILL_TIMES_09.length} fps={30} width={1920} height={1080} />
    <Composition id="EP10-Cover-16x9" component={Cover10} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP10-Cover-4x3" component={Cover10} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP10-Cover-3x4" component={Cover10} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP10-Cover-9x16" component={Cover10} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP10" component={EP10} durationInFrames={Math.round(EP10_FULL * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP10-Stills" component={Stills10} durationInFrames={STILL_TIMES_10.length} fps={30} width={1920} height={1080} />
    <Composition id="EP08-Stills" component={Stills08} durationInFrames={STILL_TIMES_08.length} fps={30} width={1920} height={1080} />
    <Composition id="EP06-Stills" component={Stills06} durationInFrames={STILL_TIMES_06.length} fps={30} width={1920} height={1080} />
    <Composition id="EP05-Stills" component={Stills} durationInFrames={STILL_TIMES.length} fps={30} width={1920} height={1080} />
    <Composition id="EP05-Mock" component={Mock} durationInFrames={MOCK_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="EP05-ArcTest" component={ArcTest} durationInFrames={ARCTEST_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="EP04-StyleTest" component={InkTest} durationInFrames={INKTEST_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="EP00" component={EP00} durationInFrames={Math.round(timeline.duration * timeline.fps)} fps={timeline.fps} width={1920} height={1080} />
    <Composition id="EP01" component={EP01} durationInFrames={Math.round(tl01.duration * tl01.fps)} fps={tl01.fps} width={1920} height={1080} />
    <Composition id="EP00-Cover-16x9" component={Cover} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP00-Cover-4x3" component={Cover} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP00-Cover-3x4" component={Cover} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP00-Cover-9x16" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP01-Cover-16x9" component={Cover01} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP01-Cover-4x3" component={Cover01} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP01-Cover-3x4" component={Cover01} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP01-Cover-9x16" component={Cover01} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP01-StyleB" component={EP01StyleB} durationInFrames={Math.round(STYLEB_DURATION * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP01-StyleC" component={EP01StyleC} durationInFrames={Math.round(STYLEC_DURATION * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP01C-Cover-16x9" component={CoverC} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP01C-Cover-4x3" component={CoverC} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP01C-Cover-3x4" component={CoverC} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP01C-Cover-9x16" component={CoverC} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP02" component={EP02} durationInFrames={Math.round(EP02_DURATION * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP03" component={EP03} durationInFrames={Math.round(EP03_DURATION * 30)} fps={30} width={1920} height={1080} />
    <Composition id="EP03-Cover-16x9" component={CoverC3} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP03-Cover-4x3" component={CoverC3} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP03-Cover-3x4" component={CoverC3} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP03-Cover-9x16" component={CoverC3} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EP02-Cover-16x9" component={CoverC2} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="EP02-Cover-4x3" component={CoverC2} durationInFrames={1} fps={30} width={1440} height={1080} />
    <Composition id="EP02-Cover-3x4" component={CoverC2} durationInFrames={1} fps={30} width={1080} height={1440} />
    <Composition id="EP02-Cover-9x16" component={CoverC2} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="ImgTest" component={ImgTest} durationInFrames={150} fps={30} width={1920} height={1080} />
  </>
);
