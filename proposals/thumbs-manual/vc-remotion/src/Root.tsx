import { Composition } from "remotion";
import { VerifiedCallBadge } from "./VerifiedCallBadge";
import { EtLiveVoice } from "./EtLiveVoice";
import { EtStudioTools } from "./EtStudioTools";
import { VerifiedCallSheet } from "./VerifiedCallSheet";
import { DearlyLetter } from "./DearlyLetter";
import { EtAnalytics } from "./EtAnalytics";

export const RemotionRoot = () => (
  <>
  <Composition id="DearlyLetter" component={DearlyLetter} durationInFrames={300} fps={30} width={1920} height={1200} />
  <Composition id="EtAnalytics" component={EtAnalytics} durationInFrames={300} fps={30} width={1920} height={1200} />
  <Composition id="VerifiedCallSheet" component={VerifiedCallSheet} durationInFrames={270} fps={30} width={1920} height={1200} />
  <Composition id="EtStudioTools" component={EtStudioTools} durationInFrames={300} fps={30} width={1920} height={1200} />
  <Composition id="EtLiveVoice" component={EtLiveVoice} durationInFrames={270} fps={30} width={1920} height={1200} />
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
