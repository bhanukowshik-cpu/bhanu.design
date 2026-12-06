import { AbsoluteFill, Easing, Img, interpolate, interpolateColors, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";
import { BADGE_FILL, BADGE_RIM } from "./vc-badge-paths";

loadFont({ family: "Zalando Sans", url: staticFile("zalando.woff2"), weight: "200 900" });

// Verified Call, told in three beats inside the label that grows out of the badge:
// the camera is checked, the face is matched, other windows are searched for hidden AI help. Then: Verified.
// Colour follows the product's rule: monochrome while working, and one green that only ever means verified.
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const easeIn = Easing.bezier(0.5, 0, 0.75, 0);
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GREEN = "#16845e", INK = "#1f1f1f", GREY = "#5f6368", TRACK = "#e6e8ea";
const FONT = "Zalando Sans";
export const VCS_DUR = 300;

const H0 = 128, H1 = 198;          // badge height at rest / while the checks play
const NAME_W = 262, GAP = 38;      // "Alex Chen" + gap to the badge
const LWS = [804, 814, 878];       // label width per beat (hugs each title)
const LW_DONE = 292;
const IC = 150;                    // icon stage
const T = {
  cursorIn: [4, 26], press: [28, 34], cursorOut: [34, 47],
  open: [32, 54], beats: [[42, 104], [104, 166], [166, 226]] as [number, number][],
  done: [226, 242], close: [279, 294],
};
const BEATS = [
  { title: "Checking the camera", sub: "A real camera, not camera software" },
  { title: "Matching the face", sub: "Same face on camera and in the call" },
  { title: "Looking for hidden AI help", sub: "No copilots in other windows" },
];

// the product's own badge: a grey outline at rest. Each check that lands raises the fill by a third (still pale),
// and on Verified it turns full green with its silver rim and the tick drawn in.
const Shield = ({ size, level, strength, tick }: { size: number; level: number; strength: number; tick: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" style={{ overflow: "visible" }}>
    <defs>
      <linearGradient id="vr" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#f4f5f6" /><stop offset="0.55" stopColor="#aeb3b8" /><stop offset="1" stopColor="#f4f5f6" /></linearGradient>
      <radialGradient id="vf" cx="0.5" cy="0.44" r="0.55"><stop offset="0" stopColor="#2b9a76" /><stop offset="0.6" stopColor="#16845e" /><stop offset="1" stopColor="#0d5c41" /></radialGradient>
      <clipPath id="vfill"><rect x="-1" y={19.6 - 19.4 * level} width="22" height="22" /></clipPath>
    </defs>
    <path d={BADGE_RIM} fill="none" stroke="#c6cace" strokeWidth="1.25" strokeLinejoin="round" opacity={1 - strength} style={{ scale: "0.94", transformOrigin: "10px 10px" }} />
    <g clipPath="url(#vfill)">
      <path d={BADGE_FILL} fill="url(#vf)" opacity={0.42 + 0.58 * strength} style={{ scale: String(0.9 + 0.1 * strength), transformOrigin: "10px 10px" }} />
    </g>
    <g opacity={strength}>
      <path d={BADGE_RIM} fill="url(#vr)" />
      <path d={BADGE_FILL} fill="url(#vf)" />
    </g>
    <path d="M6.3 9.26 L8.94 11.9 L13.92 6.19" fill="none" stroke="#f1f3f5" strokeWidth="2.27"
      pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - tick} opacity={tick > 0.001 ? 1 : 0} />
  </svg>
);

// ---- one icon family: 48 grid, 2.5 stroke, round caps and joins. Grey while working, ink for the moving part, green when done.
const SW = 2.5;
const line = (col: string) => ({ fill: "none", stroke: col, strokeWidth: SW, strokeLinecap: "round", strokeLinejoin: "round" } as const);
const draw = (t: number) => (t > 0.999 ? {} : { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - t, opacity: t > 0.001 ? 1 : 0 });
const tone = (d: number) => interpolateColors(d, [0, 1], [GREY, GREEN]);

const Tick = ({ d }: { d: number }) => {
  const s = interpolate(d, [0, 0.7], [0, 1], { ...c, easing: pop });
  const t = interpolate(d, [0.35, 1], [0, 1], { ...c, easing: out });
  return (
    <g style={{ scale: String(s), transformOrigin: "38.5px 38.5px" }}>
      <circle cx="38.5" cy="38.5" r="8.4" fill={GREEN} stroke="#fff" strokeWidth="2.6" />
      <path d="M34.6 38.7 L37.4 41.3 L42.4 35.9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...draw(t)} />
    </g>
  );
};

const IconCamera = ({ p, d }: { p: number; d: number }) => {
  const col = tone(d);
  const body = interpolate(p, [0, 0.26], [0, 1], { ...c, easing: inOut });
  const wedge = interpolate(p, [0.14, 0.34], [0, 1], { ...c, easing: out });
  const lens = interpolate(p, [0.2, 0.42], [0, 1], { ...c, easing: out });
  // the scan line crosses the body and comes back
  const s = interpolate(p, [0.3, 0.64, 0.98], [0, 1, 0], { ...c, easing: [inOut, inOut] });
  const dir = p < 0.64 ? 1 : -1;
  const sx = 5 + 27 * s;
  const on = interpolate(p, [0.28, 0.34], [0, 1], c) * (1 - interpolate(d, [0, 0.4], [0, 1], c));
  return (
    <svg width={IC} height={IC} viewBox="4 4 40 40" style={{ overflow: "visible" }}>
      <defs>
        <clipPath id="camb"><rect x="5" y="12.5" width="27" height="23" rx="5.5" /></clipPath>
        <linearGradient id="beamR" x1="0" x2="1"><stop offset="0" stopColor={INK} stopOpacity="0" /><stop offset="1" stopColor={INK} stopOpacity="0.22" /></linearGradient>
        <linearGradient id="beamL" x1="1" x2="0"><stop offset="0" stopColor={INK} stopOpacity="0" /><stop offset="1" stopColor={INK} stopOpacity="0.22" /></linearGradient>
      </defs>
      <g clipPath="url(#camb)" opacity={on}>
        <rect x={dir > 0 ? sx - 11 : sx} y="12" width="11" height="24" fill={dir > 0 ? "url(#beamR)" : "url(#beamL)"} />
      </g>
      <rect x="5" y="12.5" width="27" height="23" rx="5.5" {...line(col)} {...draw(body)} />
      <path d="M32 21 L42 15.5 V32.5 L32 27" {...line(col)} {...draw(wedge)} />
      <circle cx="18.5" cy="24" r="4.6" {...line(col)} {...draw(lens)} style={{ rotate: "-90deg", transformOrigin: "18.5px 24px" }} />
      <line x1={sx} y1="9" x2={sx} y2="39" stroke={INK} strokeWidth={SW} strokeLinecap="round" opacity={on} />
      <Tick d={d} />
    </svg>
  );
};

const IconFace = ({ p, d }: { p: number; d: number }) => {
  const col = tone(d);
  const head = interpolate(p, [0, 0.3], [0, 1], { ...c, easing: inOut });
  // a second, dotted outline slides in until it sits exactly on the first
  const match = interpolate(p, [0.3, 0.84], [0, 1], { ...c, easing: inOut });
  const ghostIn = interpolate(p, [0.2, 0.34], [0, 1], c) * (1 - interpolate(p, [0.84, 0.96], [0, 1], c));
  const dot = (k: number) => interpolate(p, [0.2 + k * 0.09, 0.36 + k * 0.09], [0, 1], { ...c, easing: pop });
  const mesh = interpolate(p, [0.5, 0.9], [0, 1], { ...c, easing: inOut });
  // landmarks: eyes and mouth, and the triangle measured between them
  const pts: [number, number][] = [[18, 21], [30, 21], [24, 32.5]];
  return (
    <svg width={IC} height={IC} viewBox="4 4 40 40" style={{ overflow: "visible" }}>
      <ellipse cx="24" cy="24.5" rx="14" ry="17" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="0.1 5.2"
        opacity={ghostIn} style={{ translate: `${8 * (1 - match)}px ${-4 * (1 - match)}px` }} />
      <ellipse cx="24" cy="24.5" rx="14" ry="17" {...line(col)} {...draw(head)} style={{ rotate: "-90deg", transformOrigin: "24px 24.5px" }} />
      <path d="M18 21 L30 21 L24 32.5 Z" fill="none"
        stroke={interpolateColors(d, [0, 1], [INK, GREEN])} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...draw(mesh)} opacity={mesh > 0.001 ? 0.8 - 0.2 * d : 0} />
      {pts.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.7" fill={col} style={{ scale: String(dot(k)), transformOrigin: `${x}px ${y}px` }} />)}
      <Tick d={d} />
    </svg>
  );
};

const IconWindows = ({ p, d }: { p: number; d: number }) => {
  const col = tone(d);
  const body = interpolate(p, [0, 0.22], [0, 1], { ...c, easing: inOut });
  // one window turns out to be three, stacked behind each other
  const fan = interpolate(p, [0.12, 0.36, 0.84, 1], [0, 1, 1, 0], { ...c, easing: [out, Easing.linear, inOut] });
  // the lens visits each window in turn
  const r = interpolate(p, [0.3, 0.42, 0.54, 0.66, 0.78], [0, 0, 1, 1, 2], { ...c, easing: [Easing.linear, inOut, Easing.linear, inOut] });
  const ringIn = interpolate(p, [0.22, 0.34], [0, 1], { ...c, easing: pop }) * (1 - interpolate(p, [0.84, 0.94], [0, 1], { ...c, easing: easeIn }));
  const rx = 15.5 + 8.5 * r, ry = 20.5 + 5.5 * r - 2.5 * Math.sin((r % 1) * Math.PI);
  const win = (k: number) => {
    const on = k === 0 ? 1 : Math.min(1, fan * 5);
    return (
      <g key={k} style={{ translate: `${k * 8.5 * fan}px ${k * 5.5 * fan}px` }}>
        <rect x="12.5" y="16" width="23" height="18" rx="4.2" fill="#fff" stroke={col} strokeWidth={SW} strokeLinejoin="round" {...draw(k === 0 ? body : 1)} opacity={on} />
        <line x1="13" y1="21.6" x2="35" y2="21.6" stroke={col} strokeWidth="2" strokeLinecap="round" {...draw(k === 0 ? body : 1)} opacity={k === 0 ? (body > 0.001 ? 1 : 0) : on} />
      </g>
    );
  };
  return (
    <svg width={IC} height={IC} viewBox="4 4 40 40" style={{ overflow: "visible" }}>
      {[-1, 0, 1].map(win)}
      <g style={{ scale: String(ringIn), transformOrigin: `${rx}px ${ry}px` }}>
        <circle cx={rx} cy={ry} r="6.6" fill="rgba(255,255,255,0.78)" stroke={INK} strokeWidth={SW} />
        <line x1={rx + 5} y1={ry + 5} x2={rx + 9.2} y2={ry + 9.2} stroke={INK} strokeWidth={SW + 0.5} strokeLinecap="round" />
      </g>
      <Tick d={d} />
    </svg>
  );
};
const ICONS = [IconCamera, IconFace, IconWindows];

export const VerifiedCallScan = () => {
  const f = useCurrentFrame();
  const B = T.beats;

  const labelW = interpolate(f,
    [T.open[0], T.open[1], B[1][0] - 8, B[1][0] + 8, B[2][0] - 8, B[2][0] + 8, T.done[0] - 4, T.done[1], T.close[0], T.close[1]],
    [0, LWS[0], LWS[0], LWS[1], LWS[1], LWS[2], LWS[2], LW_DONE, LW_DONE, 0],
    { ...c, easing: [out, Easing.linear, inOut, Easing.linear, inOut, Easing.linear, inOut, Easing.linear, inOut] });
  const H = interpolate(f, [T.open[0], T.open[1], T.done[0] - 4, T.done[1]], [H0, H1, H1, H0], { ...c, easing: [out, Easing.linear, inOut] });
  const openness = (H - H0) / (H1 - H0);

  // progress: each beat adds a third, and the third completes as that beat's tick lands
  const progress = B.reduce((a, [s, e]) => a + interpolate(f, [s + 5, e - 14], [0, 1], { ...c, easing: inOut }) / 3, 0);
  // the shield fills a third as each tick lands
  const thirds = B.reduce((a, [, e]) => a + interpolate(f, [e - 22, e - 8], [0, 1], { ...c, easing: out }) / 3, 0);
  const done = interpolate(f, T.done, [0, 1], c);
  const closing = interpolate(f, [T.close[0] + 2, T.close[1] + 3], [0, 1], { ...c, easing: inOut });
  const strength = interpolate(f, [T.done[0], T.done[0] + 10], [0, 1], { ...c, easing: out }) * (1 - interpolate(f, [T.close[0] + 2, T.close[0] + 10], [0, 1], c));
  const level = thirds * (1 - closing);
  const tick = interpolate(f, [T.done[0] + 6, T.done[0] + 17], [0, 1], { ...c, easing: out }) * (1 - interpolate(f, [T.close[0], T.close[0] + 8], [0, 1], c));
  const bump = 1 + 0.08 * interpolate(f, [T.done[0], T.done[0] + 7, T.done[0] + 20], [0, 1, 0], { ...c, easing: [out, inOut] });
  const press = interpolate(f, [T.press[0], T.press[0] + 3, T.press[1] + 4], [1, 0.93, 1], { ...c, easing: [Easing.linear, pop] });
  const barVis = interpolate(f, [B[0][0] + 2, B[0][0] + 12], [0, 1], c) * (1 - interpolate(f, [T.done[0] - 6, T.done[0]], [0, 1], c));
  const verifiedIn = interpolate(f, [T.done[0], T.done[0] + 15], [0, 1], { ...c, easing: out });
  const glow = interpolate(f, [T.done[0] + 2, T.done[1] + 10, T.close[0], T.close[1] + 5], [0, 1, 1, 0], { ...c, easing: [out, Easing.linear, inOut] });

  const unitW = NAME_W + GAP + H + labelW;       // name + gap + badge + label, kept centred as one unit
  const left = (1920 - unitW) / 2, top = 600 - H / 2;
  const restLeft = (1920 - (NAME_W + GAP + H0)) / 2;
  const badgeCx = restLeft + NAME_W + GAP + H0 / 2 + 12, badgeCy = 600 + 20;
  const cx = interpolate(f, [T.cursorIn[0], T.cursorIn[1], T.cursorOut[0], T.cursorOut[1]], [1500, badgeCx, badgeCx, 1640], { ...c, easing: [out, Easing.linear, easeIn] });
  const cy = interpolate(f, [T.cursorIn[0], T.cursorIn[1], T.cursorOut[0], T.cursorOut[1]], [1260, badgeCy, badgeCy, 1300], { ...c, easing: [out, Easing.linear, easeIn] });
  const CUR = 92;

  // while the camera is checked, one soft band of light crosses the call grid behind
  const scan = interpolate(f, [B[0][0] + 6, B[0][1] - 8], [-260, 1300], { ...c, easing: inOut });
  const scanVis = interpolate(f, [B[0][0] + 6, B[0][0] + 16, B[0][1] - 16, B[0][1] - 8], [0, 1, 1, 0], c);
  const rr = interpolate(labelW, [0, 44], [34, 12], c);

  return (
    <AbsoluteFill style={{ backgroundColor: "#16171a", fontFamily: FONT }}>
      <AbsoluteFill style={{ filter: "blur(38px)", scale: String(1.06 + 0.01 * Math.sin((f / VCS_DUR) * Math.PI * 2)) }}>
        {[[90, 70], [990, 70], [90, 630], [990, 630]].map(([x, y], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 840, height: 500, borderRadius: 40,
            background: ["linear-gradient(160deg,#3a3f47,#24272c)", "linear-gradient(200deg,#34383f,#212327)", "linear-gradient(20deg,#2e3238,#1f2125)", "linear-gradient(340deg,#3b3a40,#232327)"][i] }}>
            <div style={{ position: "absolute", left: "50%", top: "44%", width: 220, height: 220, marginLeft: -110, marginTop: -110, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
          </div>
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, top: scan, height: 200, opacity: scanVis, background: "linear-gradient(rgba(255,255,255,0), rgba(255,255,255,0.13), rgba(255,255,255,0))" }} />
      </AbsoluteFill>
      {/* light pool behind the badge: neutral while checking, green once verified */}
      <div style={{ position: "absolute", left: 960 - 760, top: 600 - 520, width: 1520, height: 1040, borderRadius: "50%",
        background: `radial-gradient(closest-side, rgba(${Math.round(120 - 98 * glow)},${Math.round(130 + 30 * glow)},${Math.round(140 - 46 * glow)},${0.14 + 0.3 * glow}), rgba(0,0,0,0))` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />

      <div style={{ position: "absolute", left, top, height: H, display: "flex", alignItems: "center", gap: GAP }}>
        <div style={{ width: NAME_W, textAlign: "right", fontWeight: 460, fontSize: 58, color: "#fff", letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>Alex Chen</div>
        <div style={{ display: "flex", height: H, scale: String(press), transformOrigin: `${H / 2}px 50%` }}>
          <div style={{ position: "relative", display: "flex", height: H, width: H + labelW, overflow: "hidden", backgroundColor: "#fff",
            borderTopLeftRadius: 34, borderBottomLeftRadius: 34, borderTopRightRadius: rr, borderBottomRightRadius: rr }}>
            <div style={{ width: H, height: H, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", scale: String(bump) }}>
              <Shield size={86 + 18 * openness} level={level} strength={strength} tick={tick} />
            </div>
            <div style={{ width: labelW, height: H, flexShrink: 0, overflow: "hidden", position: "relative" }}>
              <div style={{ position: "absolute", left: 0, top: "22%", bottom: "22%", width: 2, backgroundColor: "rgba(0,0,0,0.09)" }} />
              {BEATS.map((b, i) => {
                const [s, e] = B[i];
                const d = interpolate(f, [e - 24, e - 12], [0, 1], c);
                const p = interpolate(f, [s + 5, e - 23], [0, 1], c);
                const Icon = ICONS[i];
                // a clean vertical roll: the finished beat leaves upwards and is gone before the next one rises
                const part = (k: number) => {
                  const a = interpolate(f, [s + k * 2, s + 14 + k * 2], [0, 1], { ...c, easing: out });
                  const z = interpolate(f, [e - 9, e - 1], [0, 1], { ...c, easing: easeIn });
                  return { opacity: interpolate(a, [0, 0.5], [0, 1], c) * (1 - interpolate(z, [0.4, 1], [0, 1], c)), translate: `0px ${(1 - a) * 96 - z * 96}px` };
                };
                if (f < s || f >= e) return null;
                return (
                  <div key={i} style={{ position: "absolute", left: 34, top: 0, height: H1, display: "flex", alignItems: "center", gap: 34, whiteSpace: "nowrap" }}>
                    <div style={{ width: IC, height: IC, ...part(0) }}><Icon p={p} d={d} /></div>
                    <div>
                      <div style={{ fontWeight: 560, fontSize: 52, color: INK, letterSpacing: "-0.022em", lineHeight: "60px", ...part(1) }}>{b.title}</div>
                      <div style={{ fontWeight: 440, fontSize: 33, color: interpolateColors(d, [0.3, 1], [GREY, GREEN]), letterSpacing: "-0.005em", lineHeight: "42px", marginTop: 2, ...part(2) }}>{b.sub}</div>
                    </div>
                  </div>
                );
              })}
              <div style={{ position: "absolute", left: 30, top: 0, height: H, display: "flex", alignItems: "center", whiteSpace: "nowrap",
                fontWeight: 620, fontSize: 60, color: GREEN, letterSpacing: "-0.02em", opacity: interpolate(verifiedIn, [0, 0.5], [0, 1], c), translate: `0px ${96 * (1 - verifiedIn)}px` }}>Verified</div>
              {/* progress: one hairline that fills across the three checks, ink until the result is in */}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 6, backgroundColor: TRACK, opacity: barVis }}>
                <div style={{ width: `${progress * 100}%`, height: "100%", backgroundColor: interpolateColors(done, [0, 0.4], [INK, GREEN]) }} />
              </div>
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
