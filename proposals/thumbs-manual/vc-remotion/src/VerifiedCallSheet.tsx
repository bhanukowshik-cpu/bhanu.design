import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

loadFont({ family: "Zalando Sans", url: staticFile("zalando.woff2"), weight: "200 900" });

const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const easeIn = Easing.bezier(0.55, 0, 0.75, 0.2);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GREEN = "#16845e";
const FONT = "Zalando Sans";

const BADGE = 108;
const ROW_CLOSED = 546, ROW_OPEN = 236;     // row top
const SHEET_W = 820, SHEET_GAP = 34;
export const VC_DUR = 270;


const T = {
  cursorIn: [6, 34], press: [36, 42], cursorOut: [44, 62],
  label: [42, 58], rowUp: [48, 74], sheetIn: [66, 90],
  row0: 92, rowStep: 15, allDone: [162, 174],
  sheetOut: [204, 220], rowDown: [218, 246], labelText: [228, 234], labelOut: [218, 234],
};

const ROWS: { name: string; sub?: string }[] = [
  { name: "No hidden apps" },
  { name: "Open apps", sub: "Google Chrome, Slack, WhatsApp" },
  { name: "Real camera" },
  { name: "Face match" },
  { name: "Same voice" },
];

const Shield = ({ size, outline }: { size: number; outline?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 20 20">
    <defs>
      <linearGradient id="sg" x1="0.3" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#2b9a76" /><stop offset="0.6" stopColor="#16845e" /><stop offset="1" stopColor="#0d5c41" />
      </linearGradient>
    </defs>
    {outline ? (
      <path d="M10 1.8 L16.6 3.8 V9.6 C16.6 13.6 13.9 16.4 10 18 C6.1 16.4 3.4 13.6 3.4 9.6 V3.8 Z" fill="none" stroke={GREEN} strokeWidth="1.6" strokeLinejoin="round" />
    ) : (
      <>
        <path d="M10 1.2 L17.2 3.4 V9.6 C17.2 14 14.2 17 10 18.8 C5.8 17 2.8 14 2.8 9.6 V3.4 Z" fill="url(#sg)" />
        <path d="M6.6 10.2 L9 12.5 L13.6 7.6" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
  </svg>
);

const Spinner = ({ size, f }: { size: number; f: number }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" style={{ rotate: `${(f * 14) % 360}deg` }}>
    <circle cx="11" cy="11" r="8.5" fill="none" stroke="#e3e6e8" strokeWidth="2.6" />
    <path d="M11 2.5 A8.5 8.5 0 0 1 19.5 11" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

const Check = ({ size, s }: { size: number; s: number }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" style={{ scale: String(0.7 + 0.3 * s), opacity: Math.min(1, s * 1.5) }}>
    <circle cx="11" cy="11" r="10" fill={GREEN} />
    <path d="M6.6 11.3 L9.6 14.2 L15.4 8.2" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray="16" strokeDashoffset={16 * (1 - s)} />
  </svg>
);

export const VerifiedCallSheet = () => {
  const f = useCurrentFrame();

  // label width: open for "Checking", narrow to "Verified", collapse only after its text has faded
  const labelW = interpolate(f, [T.label[0], T.label[1], T.allDone[0], T.allDone[1], T.labelOut[0], T.labelOut[1]],
    [0, 330, 330, 290, 290, 0], { ...c, easing: [out, Easing.linear, inOut, Easing.linear, inOut] });
  const allDone = interpolate(f, T.allDone, [0, 1], { ...c, easing: inOut });
  const labelText = interpolate(f, [T.label[0] + 4, T.label[1], T.labelText[0], T.labelText[1]], [0, 1, 1, 0], { ...c, easing: [out, Easing.linear, easeIn] });
  const press = interpolate(f, [T.press[0], T.press[0] + 3, T.press[1]], [1, 0.92, 1], c);
  const rowY = interpolate(f, [T.rowUp[0], T.rowUp[1], T.rowDown[0], T.rowDown[1]], [ROW_CLOSED, ROW_OPEN, ROW_OPEN, ROW_CLOSED],
    { ...c, easing: [inOut, Easing.linear, inOut] });
  const sheetIn = interpolate(f, T.sheetIn, [0, 1], { ...c, easing: out });
  const sheetOut = interpolate(f, T.sheetOut, [0, 1], { ...c, easing: easeIn });
  const sheetVis = sheetIn * (1 - sheetOut);
  const glowG = allDone * interpolate(f, [T.sheetOut[0], T.rowDown[1]], [1, 0], { ...c, easing: inOut });

  // cursor: in to the badge, click, then leave the frame so the sheet has the stage
  const badgeCx = 960 + 136, badgeCy = ROW_CLOSED + BADGE * 0.72;
  const cx = interpolate(f, [T.cursorIn[0], T.cursorIn[1], T.cursorOut[0], T.cursorOut[1]], [1560, badgeCx, badgeCx, 1640], { ...c, easing: [out, Easing.linear, easeIn] });
  const cy = interpolate(f, [T.cursorIn[0], T.cursorIn[1], T.cursorOut[0], T.cursorOut[1]], [1230, badgeCy, badgeCy, 1290], { ...c, easing: [out, Easing.linear, easeIn] });
  const CUR = 92;

  return (
    <AbsoluteFill style={{ backgroundColor: "#16171a", fontFamily: FONT }}>
      {/* backdrop: a defocused 2x2 video-call grid, no people, slowly breathing */}
      <AbsoluteFill style={{ filter: "blur(38px)", scale: String(1.06 + 0.01 * Math.sin((f / VC_DUR) * Math.PI * 2)) }}>
        {[[90, 70], [990, 70], [90, 630], [990, 630]].map(([x, y], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 840, height: 500, borderRadius: 40,
            background: ["linear-gradient(160deg,#3a3f47,#24272c)", "linear-gradient(200deg,#34383f,#212327)", "linear-gradient(20deg,#2e3238,#1f2125)", "linear-gradient(340deg,#3b3a40,#232327)"][i] }}>
            <div style={{ position: "absolute", left: "50%", top: "44%", width: 220, height: 220, marginLeft: -110, marginTop: -110, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
          </div>
        ))}
      </AbsoluteFill>
      {/* light pool behind the UI: neutral while checking, green once verified */}
      <div style={{ position: "absolute", left: 960 - 760, top: rowY + BADGE / 2 + 220 * sheetIn - 520, width: 1520, height: 1040, borderRadius: "50%",
        background: `radial-gradient(closest-side, rgba(${Math.round(120 - 98 * glowG)},${Math.round(130 + 30 * glowG)},${Math.round(140 - 46 * glowG)},${0.16 + 0.26 * glowG}), rgba(0,0,0,0))` }} />
      {/* vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
      {/* the sheet, unfolding below the badge */}
      <div style={{
        position: "absolute", left: (1920 - SHEET_W) / 2, width: SHEET_W, top: rowY + BADGE + SHEET_GAP,
        backgroundColor: "#fff", borderRadius: 32, padding: "48px 56px 52px",
        boxShadow: "0 40px 100px rgba(0,0,0,0.45)",
        opacity: Math.min(1, sheetIn * 5) * (1 - interpolate(sheetOut, [0.7, 1], [0, 1], c)),
        clipPath: `inset(0px 0px ${Math.max(1 - sheetIn, sheetOut) * 100}% 0px round 32px)`,
        translate: `0px ${-18 * (1 - sheetIn) - 10 * sheetOut}px`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, paddingBottom: 30, borderBottom: "1.5px solid #ececec" }}>
          <Shield size={40} outline />
          <div style={{ fontWeight: 620, fontSize: 38, color: "#1f1f1f", flex: 1, letterSpacing: "-0.02em" }}>Alex Chen</div>
          <div style={{ position: "relative", width: 170, height: 46 }}>
            <div style={{ position: "absolute", right: 0, top: 4, fontWeight: 460, fontSize: 32, color: "#80868b", opacity: 1 - allDone }}>Checking</div>
            <div style={{ position: "absolute", right: 0, top: 4, fontWeight: 620, fontSize: 32, color: GREEN, opacity: allDone }}>Verified</div>
          </div>
        </div>
        {ROWS.map((r, i) => {
          const at = T.row0 + i * T.rowStep;
          const s = interpolate(f, [at, at + 10], [0, 1], { ...c, easing: out });
          return (
            <div key={r.name} style={{ display: "flex", gap: 24, paddingTop: 30 }}>
              <div style={{ position: "relative", width: 42, height: 42, flexShrink: 0 }}>
                <div style={{ position: "absolute", inset: 4, opacity: 1 - s }}><Spinner size={34} f={f} /></div>
                <div style={{ position: "absolute", inset: 0 }}><Check size={42} s={s} /></div>
              </div>
              <div>
                <div style={{ fontSize: 33, lineHeight: "42px", color: "#1f1f1f", whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>
                  <span style={{ fontWeight: 620 }}>{r.name}</span>
                  <span style={{ color: "#9aa0a6", fontWeight: 460 }}>  ·  </span>
                  <span style={{ position: "relative", display: "inline-block", width: 260, height: 42, verticalAlign: "top" }}>
                    <span style={{ position: "absolute", left: 0, top: 0, color: "#80868b", fontWeight: 460, opacity: 1 - s }}>Checking</span>
                    <span style={{ position: "absolute", left: 0, top: 0, color: GREEN, fontWeight: 460, opacity: s }}>Verified{r.sub ? "" : <span style={{ color: "#80868b" }}>  ·  6s</span>}</span>
                  </span>
                </div>
                {r.sub && <div style={{ fontSize: 27, color: "#5f6368", fontWeight: 430, marginTop: 6 }}>{r.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* name + badge + attached label, always centred as one unit */}
      <div style={{ position: "absolute", left: 0, right: 0, top: rowY, height: BADGE, display: "flex", justifyContent: "center", alignItems: "center", gap: 34 }}>
        <div style={{ fontWeight: 460, fontSize: 56, color: "#fff", letterSpacing: "-0.02em" }}>Alex Chen</div>
        <div style={{ display: "flex", height: BADGE, scale: String(press), transformOrigin: `${BADGE / 2}px 50%`, filter: "drop-shadow(0 18px 40px rgba(0,0,0,0.35))" }}>
         <div style={{ display: "flex", height: BADGE, width: BADGE + labelW, overflow: "hidden", backgroundColor: "#fff",
            borderTopLeftRadius: 26, borderBottomLeftRadius: 26,
            borderTopRightRadius: interpolate(labelW, [0, 40], [26, 12], c), borderBottomRightRadius: interpolate(labelW, [0, 40], [26, 12], c) }}>
          <div style={{ width: BADGE, height: BADGE, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Shield size={74} /></div>
          <div style={{ width: labelW, height: BADGE, flexShrink: 0, overflow: "hidden", position: "relative" }}>
            <div style={{ position: "absolute", left: 0, top: 24, bottom: 24, width: 2, backgroundColor: "rgba(0,0,0,0.08)", opacity: labelText }} />
            <div style={{
              position: "absolute", left: 32, top: 0, height: BADGE, display: "flex", alignItems: "center", gap: 16,
              whiteSpace: "nowrap", fontWeight: 460, fontSize: 50, color: "#5f6368", letterSpacing: "-0.02em",
              opacity: labelText * (1 - allDone), translate: `0px ${-8 * allDone}px`,
            }}><Spinner size={38} f={f} />Checking</div>
            <div style={{
              position: "absolute", left: 36, top: 0, height: BADGE, display: "flex", alignItems: "center",
              whiteSpace: "nowrap", fontWeight: 620, fontSize: 52, color: GREEN, letterSpacing: "-0.02em",
              opacity: labelText * allDone, translate: `0px ${8 * (1 - allDone)}px`,
            }}>Verified</div>
          </div>
         </div>
        </div>
      </div>

      <Img src={staticFile("cursor.png")} style={{
        position: "absolute", width: CUR, height: CUR, left: cx - CUR * 0.2, top: cy - CUR * 0.1,
        scale: String(interpolate(f, [T.press[0], T.press[0] + 3, T.press[1]], [1, 0.88, 1], c)), transformOrigin: "20% 10%",
      }} />
    </AbsoluteFill>
  );
};
