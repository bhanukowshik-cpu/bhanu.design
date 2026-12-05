import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

// Dearly's own faces: Caveat for the letter (the copy Dearly ships), Instrument Serif for its headings
loadFont({ family: "Caveat", url: staticFile("caveat.ttf"), weight: "400 700" });

const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const lin = Easing.bezier(0.45, 0, 0.55, 1);
export const DEARLY_DUR = 300;

const P = { x: 430, y: 200, w: 1060, h: 760 };     // the paper
const LINE = 64, TOP = 118, LEFT = 96;
const INK = "#2C2A28", ORANGE = "#F08A3C";

// the landing page's own sample letter (Dearly hero), shortened to three lines
const LINES = [
  { t: "Hi Sarah,", y: 0 },
  { t: "Still thinking about what you said last session.", y: 1.25 },
  { t: "I wanted to say something more than \"great talk\".", y: 2.25 },
  { t: "— Claire", y: 3.5 },
];
const HL = { line: 2, from: "I wanted to say something ".length, to: LINES[2].t.length - 1 };
const W0 = 14, CPF = 1.15;                          // write start, chars per frame
const starts: number[] = []; { let f = W0; LINES.forEach((l) => { starts.push(f); f += l.t.length / CPF + 6; }); }
const WRITE_END = starts[3] + LINES[3].t.length / CPF; // ~132

const T = { hl: [starts[2] + LINES[2].t.length / CPF + 2, 0], rec: [138, 176], pill: [176, 186], click: 198, play: [200, 244], lift: [252, 284], back: [284, 299] };
const CUR: [number, number, number][] = [[166, 1980, 1260], [196, 0, 0], [222, 0, 0], [248, 2000, 1280]];

// voice pill position (paper coords)
const VP = { x: 520, y: 580, w: 470 };
const DOTS = 30;
const bar = (i: number) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.63 + 1));

export const DearlyLetter = () => {
  const f = useCurrentFrame();
  const loop = (f / DEARLY_DUR) * Math.PI * 2;

  // paper life: lifts away into the clouds, a fresh sheet settles in (frame 299 == frame 0)
  const lift = interpolate(f, T.lift, [0, 1], { ...c, easing: Easing.bezier(0.5, 0, 0.75, 0) });
  const back = interpolate(f, T.back, [0, 1], { ...c, easing: out });
  const fresh = f >= T.back[0];
  const paperO = fresh ? back : 1 - lift;
  const paperT = fresh ? `0px ${24 * (1 - back)}px` : `0px ${-260 * lift}px`;
  const paperS = fresh ? 0.985 + 0.015 * back : 1 - 0.28 * lift;
  const paperR = fresh ? -1.2 : -1.2 + 5 * lift;

  const rec = interpolate(f, T.rec, [0, 1], c);
  const pillIn = interpolate(f, [T.rec[0], T.rec[0] + 10], [0, 1], { ...c, easing: out });
  const toPlay = interpolate(f, T.pill, [0, 1], { ...c, easing: inOut });
  const play = interpolate(f, T.play, [0, 1], { ...c, easing: lin });
  const secs = f < T.pill[0] ? Math.floor(rec * 4.0) : Math.floor(play * 4.0);

  const [cx, cy] = (() => {
    const tgt: [number, number] = [P.x + VP.x + 34, P.y + VP.y + 34];
    const pts = CUR.map(([k, x, y]) => [k, x || tgt[0], y || tgt[1]] as [number, number, number]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [f0, x0, y0] = pts[i], [f1, x1, y1] = pts[i + 1];
      if (f >= f0 && f <= f1) { const e = interpolate(f, [f0, f1], [0, 1], { ...c, easing: inOut }); return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * e]; }
    }
    return [2000, 1280];
  })();
  const press = f >= T.click && f < T.click + 6 ? interpolate(f, [T.click, T.click + 2, T.click + 6], [1, 0.86, 1], c) : 1;

  return (
    <AbsoluteFill style={{ background: "#4F93E6", overflow: "hidden" }}>
      {/* Dearly's own sky, drifting */}
      <Img src={staticFile("dearly-sky.jpg")} style={{ position: "absolute", left: -120, top: -80, width: 2160, height: 1360, objectFit: "cover",
        translate: `${40 * Math.sin(loop)}px ${14 * Math.cos(loop)}px`, scale: String(1.04 + 0.02 * Math.sin(loop + 1)) }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,255,255,0.06), rgba(10,40,100,0.16))" }} />

      {/* the paper */}
      <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, background: "#FBF7EF", borderRadius: 6,
        boxShadow: "0 30px 70px rgba(18,48,96,0.28), 0 2px 6px rgba(18,48,96,0.12)", opacity: paperO, translate: paperT, scale: String(paperS), rotate: `${paperR}deg`,
        filter: `blur(${(fresh ? 0 : 6 * lift).toFixed(2)}px)`, overflow: "hidden" }}>
        {/* ruled lines */}
        {Array.from({ length: 11 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: TOP + 30 + i * LINE, height: 2, background: "rgba(44,42,40,0.07)" }} />
        ))}
        {!fresh && (
          <>
            {LINES.map((l, li) => (
              <div key={li} style={{ position: "absolute", left: LEFT, top: TOP + l.y * LINE, fontFamily: "Caveat", fontWeight: 500, fontSize: 44, letterSpacing: "0.035em",
                color: INK, whiteSpace: "pre", lineHeight: "64px" }}>
                {l.t.split("").map((chr, i) => {
                  const on = interpolate(f, [starts[li] + i / CPF, starts[li] + i / CPF + 3], [0, 1], c);
                  const inHl = li === HL.line && i >= HL.from && i < HL.to;
                  const hk = inHl ? interpolate(f, [T.hl[0] + (i - HL.from) * 0.8, T.hl[0] + (i - HL.from) * 0.8 + 3], [0, 1], c) : 0;
                  return <span key={i} style={{ opacity: on, display: "inline-block", translate: `0px ${2 * (1 - on)}px`, minWidth: chr === " " ? "0.3em" : undefined,
                    background: inHl ? `rgba(246,170,190,${0.6 * hk})` : undefined, borderRadius: 3, padding: inHl ? "0 2px" : undefined, margin: inHl ? "0 -2px" : undefined }}>{chr}</span>;
                })}
              </div>
            ))}
            {/* voice note: recording, then the orange play pill Dearly pins to the letter */}
            <div style={{ position: "absolute", left: VP.x, top: VP.y, width: VP.w, height: 68, borderRadius: 34, opacity: pillIn, scale: String(0.9 + 0.1 * pillIn),
              background: "rgba(255,236,222,0.95)", boxShadow: "0 6px 18px rgba(240,138,60,0.18)", display: "flex", alignItems: "center", gap: 16, padding: "0 26px" }}>
              <div style={{ width: 22, height: 22, display: "grid", placeItems: "center" }}>
                {toPlay < 0.5
                  ? <div style={{ width: 16, height: 16, borderRadius: 8, background: "#E5484D", opacity: 0.55 + 0.45 * Math.abs(Math.sin(f / 5)) }} />
                  : <svg width="22" height="22" viewBox="0 0 22 22"><path d="M5 3 L19 11 L5 19 Z" fill={ORANGE} /></svg>}
              </div>
              <div style={{ flex: 1, height: 44, display: "flex", alignItems: "center", gap: 5 }}>
                {Array.from({ length: DOTS }).map((_, i) => {
                  const p = i / DOTS;
                  const recorded = p < rec;
                  const live = toPlay < 1 ? (recorded ? bar(i + Math.floor(f / 3)) : 0) : 0;
                  const played = toPlay >= 1 && p < play;
                  const playing = toPlay >= 1 && Math.abs(p - play) < 0.08 && play > 0 && play < 1;
                  const h = toPlay < 1 ? 4 + 34 * live * (1 - toPlay) : playing ? 6 + 26 * bar(i + Math.floor(f / 2)) : 4;
                  return <div key={i} style={{ width: 5, height: h, borderRadius: 3,
                    background: toPlay < 1 ? (recorded ? ORANGE : "rgba(240,138,60,0.35)") : played || playing ? ORANGE : "rgba(240,138,60,0.38)" }} />;
                })}
              </div>
              <div style={{ fontFamily: "Caveat", fontWeight: 600, fontSize: 34, color: ORANGE, width: 56, textAlign: "right" }}>0:0{secs}</div>
            </div>
          </>
        )}
      </div>

      {f > T.click && f < T.click + 16 && (() => {
        const r = interpolate(f, [T.click, T.click + 16], [0, 1], { ...c, easing: out });
        return <div style={{ position: "absolute", left: cx - 36 * r, top: cy - 36 * r, width: 72 * r, height: 72 * r, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.95)", opacity: 1 - r }} />;
      })()}
      <Img src={staticFile("cursor.png")} style={{ position: "absolute", width: 96, height: 96, left: cx - 19, top: cy - 10, scale: String(press), transformOrigin: "20% 10%" }} />
    </AbsoluteFill>
  );
};
