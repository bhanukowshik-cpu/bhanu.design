import {
  AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame,
} from "remotion";
import { loadFont } from "@remotion/fonts";

loadFont({ family: "Manrope", url: staticFile("manrope-500.woff2"), weight: "500" });
loadFont({ family: "Manrope", url: staticFile("manrope-700.woff2"), weight: "700" });

const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Card = the Meet tile, same grammar as the Stressie loop.
const CARD = { x: 0, y: 0, w: 1920, h: 1200 };
const BADGE = 132; // badge square, px
// badge position inside the card
const BX = 840, BY = 534;

// Timeline (frames @30fps)
const T = {
  cursorIn: [12, 44], press: [46, 52], open: [52, 70],
  verify: [98, 110], cursorOut: [118, 142], close: [126, 146],
};

const Shield = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20">
    <defs>
      <linearGradient id="sg" x1="0.3" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#2b9a76" />
        <stop offset="0.6" stopColor="#16845e" />
        <stop offset="1" stopColor="#0d5c41" />
      </linearGradient>
    </defs>
    <path d="M10 1.2 L17.2 3.4 V9.6 C17.2 14 14.2 17 10 18.8 C5.8 17 2.8 14 2.8 9.6 V3.4 Z" fill="url(#sg)" />
    <path d="M6.6 10.2 L9 12.5 L13.6 7.6" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const VerifiedCallBadge = () => {
  const f = useCurrentFrame();

  const openW = 470;  // "Checking" width
  const verW = 420;   // "Verified" width
  const labelW = interpolate(
    f, [T.open[0], T.open[1], T.verify[0], T.verify[1], T.close[0], T.close[1]],
    [0, openW, openW, verW, verW, 0],
    { ...c, easing: [out, Easing.linear, inOut, Easing.linear, inOut] },
  );
  const press = interpolate(f, [T.press[0], T.press[0] + 3, T.press[1]], [1, 0.9, 1], c);
  const verified = interpolate(f, T.verify, [0, 1], { ...c, easing: inOut });

  // spinner angle while checking
  const spin = (f * 14) % 360;

  // cursor path: from lower-right off the card, to the badge, then away
  const tx = CARD.x + BX + BADGE * 0.74, ty = CARD.y + BY + BADGE * 0.8;
  const cx = interpolate(f, [T.cursorIn[0], T.cursorIn[1], T.cursorOut[0], T.cursorOut[1]],
    [1500, tx, tx, 1560], { ...c, easing: [out, Easing.linear, inOut] });
  const cy = interpolate(f, [T.cursorIn[0], T.cursorIn[1], T.cursorOut[0], T.cursorOut[1]],
    [1020, ty, ty, 1080], { ...c, easing: [out, Easing.linear, inOut] });
  const CUR = 104;

  // slow breathing push-in on the portrait (loops: 0 -> 0 over 150 frames)
  const push = 1.02 + 0.012 * Math.sin((f / 150) * Math.PI * 2);

  return (
    <AbsoluteFill style={{ backgroundColor: "#202124" }}>
      <div style={{
        position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h,
        overflow: "hidden",
      }}>
                        {/* name */}
        <div style={{
          position: "absolute", right: CARD.w - BX + 40, top: BY, height: BADGE, display: "flex", alignItems: "center",
          fontFamily: "Manrope", fontWeight: 500, fontSize: 64, color: "#fff", letterSpacing: -0.2,
          textShadow: "0 1px 3px rgba(0,0,0,0.35)",
        }}>Alex Chen</div>

        {/* badge + attached label */}
        <div style={{
          position: "absolute", left: BX, top: BY, height: BADGE, display: "flex",
          scale: String(press), transformOrigin: `${BADGE / 2}px 50%`,
          filter: "drop-shadow(0 18px 40px rgba(0,0,0,0.35))",
        }}>
          <div style={{
            width: BADGE, height: BADGE, backgroundColor: "#fff", display: "flex",
            alignItems: "center", justifyContent: "center",
            borderTopLeftRadius: 30, borderBottomLeftRadius: 30, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.06)',
            borderTopRightRadius: interpolate(labelW, [0, 30], [30, 0], c),
            borderBottomRightRadius: interpolate(labelW, [0, 30], [30, 0], c),
          }}>
            <Shield size={92} />
          </div>
          <div style={{
            width: labelW, height: BADGE, overflow: "hidden", backgroundColor: "#fff",
            borderTopLeftRadius: 0, borderBottomLeftRadius: 0,
            borderTopRightRadius: 12, borderBottomRightRadius: 12,
            position: "relative",
          }}>
            {/* hairline seam where the label grows out of the badge */}
            <div style={{ position: "absolute", left: 0, top: 26, bottom: 26, width: 2, backgroundColor: "rgba(0,0,0,0.08)" }} />
            {/* Checking */}
            <div style={{
              position: "absolute", left: 40, top: 0, height: BADGE, display: "flex", alignItems: "center", gap: 22,
              whiteSpace: "nowrap", fontFamily: "Manrope", fontWeight: 500, fontSize: 62, color: "#5f6368",
              opacity: 1 - verified, translate: `0px ${-10 * verified}px`,
            }}>
              <svg width={46} height={46} viewBox="0 0 22 22" style={{ rotate: `${spin}deg` }}>
                <circle cx="11" cy="11" r="8.5" fill="none" stroke="#e3e6e8" strokeWidth="3" />
                <path d="M11 2.5 A8.5 8.5 0 0 1 19.5 11" fill="none" stroke="#16845e" strokeWidth="3" strokeLinecap="round" />
              </svg>
              Checking
            </div>
            {/* Verified */}
            <div style={{
              position: "absolute", left: 44, top: 0, height: BADGE, display: "flex", alignItems: "center",
              whiteSpace: "nowrap", fontFamily: "Manrope", fontWeight: 700, fontSize: 64, color: "#16845e",
              opacity: verified, translate: `0px ${10 * (1 - verified)}px`,
            }}>
              Verified
            </div>
          </div>
        </div>
      </div>

      {/* cursor */}
      <Img src={staticFile("cursor.png")} style={{
        position: "absolute", width: CUR, height: CUR,
        left: cx - CUR * 0.2, top: cy - CUR * 0.1,
        scale: String(interpolate(f, [T.press[0], T.press[0] + 3, T.press[1]], [1, 0.88, 1], c)),
        transformOrigin: "20% 10%",
      }} />
    </AbsoluteFill>
  );
};
