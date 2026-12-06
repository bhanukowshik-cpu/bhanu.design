import { Composition } from "remotion";
import { VerifiedCallBadge } from "./VerifiedCallBadge";
import { EtLiveVoice } from "./EtLiveVoice";
import { EtStudioTools } from "./EtStudioTools";
import { VerifiedCallSheet } from "./VerifiedCallSheet";
import { VerifiedCallScan } from "./VerifiedCallScan";
import { DearlyLetter } from "./DearlyLetter";
import { EtAnalytics } from "./EtAnalytics";
import { DearlyLetterV2 } from "./DearlyLetterV2";
import { StressieSmoke, GoldenGateSmoke } from "./SmokeTiles";

export const RemotionRoot = () => (
  <>
  <Composition id="StressieSmoke" component={StressieSmoke} durationInFrames={239} fps={30} width={1920} height={1200} />
  <Composition id="GoldenGateSmoke" component={GoldenGateSmoke} durationInFrames={318} fps={30} width={1920} height={1200} />
  <Composition id="DearlyLetterV2" component={DearlyLetterV2} durationInFrames={360} fps={30} width={1920} height={1200} />
  <Composition id="DearlyLetter" component={DearlyLetter} durationInFrames={300} fps={30} width={1920} height={1200} />
  <Composition id="EtAnalytics" component={EtAnalytics} durationInFrames={300} fps={30} width={1920} height={1200} />
  <Composition id="VerifiedCallScan" component={VerifiedCallScan} durationInFrames={300} fps={30} width={1920} height={1200} />
  <Composition id="VerifiedCallSheet" component={VerifiedCallSheet} durationInFrames={270} fps={30} width={1920} height={1200} />
  <Composition id="EtStudioTools" component={EtStudioTools} durationInFrames={486} fps={30} width={1920} height={1200} />
  <Composition id="EtLiveVoice" component={EtLiveVoice} durationInFrames={345} fps={30} width={1920} height={1200} />
  <Composition
    id="VerifiedCallBadge"
    component={VerifiedCallBadge}
    durationInFrames={150}
    fps={30}
    width={1920}
    height={1200}
  />
  </>
);
