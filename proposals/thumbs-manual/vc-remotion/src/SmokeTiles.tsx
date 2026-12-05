import { AbsoluteFill, OffthreadVideo, staticFile } from "remotion";
import { PAL, Smoke } from "./Smoke";

// Stressie: the real simulator check-in card (cropped from its own recording) floats smaller on lilac-peach smoke.
// Source card in stressie-v2.mp4: x 564..1356, y 50..1150 (792 x 1100), radius 44.
const SK = 0.74;
export const StressieSmoke = () => (
  <AbsoluteFill>
    <Smoke pal={PAL.stressie} />
    <div style={{ position: "absolute", left: 960 - (792 * SK) / 2, top: 600 - (1100 * SK) / 2, width: 792 * SK, height: 1100 * SK,
      borderRadius: 44 * SK, overflow: "hidden", boxShadow: "0 0 0 1px rgba(80,60,140,0.08)" }}>
      <OffthreadVideo src={staticFile("src-stressie.mp4")} muted
        style={{ position: "absolute", width: 1920 * SK, height: 1200 * SK, left: -564 * SK, top: -50 * SK, maxWidth: "none" }} />
    </div>
  </AbsoluteFill>
);

// Golden Gate: the live page as one framed view on drifting fog.
const GW = 1360, GH = 850;
export const GoldenGateSmoke = () => (
  <AbsoluteFill>
    <Smoke pal={PAL.fog} />
    <div style={{ position: "absolute", left: (1920 - GW) / 2, top: (1200 - GH) / 2, width: GW, height: GH, borderRadius: 14, overflow: "hidden",
      boxShadow: "0 0 0 1px rgba(30,40,50,0.10)" }}>
      <OffthreadVideo src={staticFile("src-gg.mp4")} muted style={{ width: "100%", height: "100%" }} />
    </div>
  </AbsoluteFill>
);
