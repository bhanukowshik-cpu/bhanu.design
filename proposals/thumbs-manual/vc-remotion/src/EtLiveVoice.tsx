import { PAL, Smoke } from "./Smoke";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

loadFont({ family: "Zalando Sans", url: staticFile("zalando.woff2"), weight: "200 900" });
// EverTutor's own board face: the real tutor writes in Shantell Sans (same file the Studio loop loads)
loadFont({ family: "Shantell Sans", weight: "600",
  url: "https://fonts.gstatic.com/s/shantellsans/v13/FeVhS0pCoLIo-lcdY7kjvNoQg2xkycTqsuA6bi9pTt8YiT-NXidjb_ee-maigL6R8nKVh8BbE1mv4wwMP21l.woff2" });

const W = 1920, H = 1200, CY = 690;
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const lin = Easing.bezier(0.4, 0, 0.6, 1);
export const LIVE_DUR = 345;

const WORDS = ["Hey,", "can", "you", "teach", "me", "Pythagoras'", "theorem?"];
const W0 = 10, STEP = 8;
const ASK_END = W0 + STEP * WORDS.length + 4;   // 70
const ANS = [78, 312];                           // tutor answering + drawing

// the tutor's reply, one line per drawing beat. start = first word lights, step = frames per word,
// fin / fout = caption crossfade windows
type Line = { words: string[]; start: number; step: number; fin: [number, number]; fout: [number, number] };
const LINES: Line[] = [
  { words: ["Sure.", "Let's", "look", "at", "a", "right", "triangle."], start: 82, step: 5, fin: [76, 86], fout: [122, 130] },
  { words: ["These", "two", "sides,", "a", "and", "b,", "meet", "at", "the", "right", "angle."], start: 132, step: 5, fin: [130, 138], fout: [190, 198] },
  { words: ["The", "long", "side", "across", "from", "it", "is", "c."], start: 200, step: 5, fin: [198, 206], fout: [244, 252] },
  { words: ["Square", "a,", "add", "b", "squared,", "and", "you", "get", "c", "squared."], start: 254, step: 5, fin: [252, 260], fout: [318, 336] },
];
const wordAt = (l: number, i: number) => LINES[l].start + LINES[l].step * i;

// triangle (right angle at A)
const A = [520, 450], B = [880, 450], C = [520, 160];
const SEG = (p: number[], q: number[]) => `M ${p[0]} ${p[1]} L ${q[0]} ${q[1]}`;

// ribbon: flat at rest, one S-shaped pulse near the centre; strands nearly in phase so they read as one thick bundle
const ribbon = (loop: number, amp: number, s: number) => {
  const pts: string[] = [];
  const cx = W / 2 + 70 * Math.sin(loop), sig = W * (0.03 + 0.0025 * s);
  for (let i = 0; i <= 320; i++) {
    const x = 130 + (i / 320) * (W - 260), d = (x - cx) / sig, e = Math.exp(-d * d / 2);
    const y = CY - amp * (1 - 0.07 * s) * d * e * 1.65 * Math.cos(loop * 4 + s * 0.35) + 7 * Math.sin((x / W) * 22 + loop * 3 + s * 2.1) * (1 - e);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return "M" + pts.join(" L");
};
const strand = (t: number, amp: number, k: number[], ph: number[], sp: number[]) => {
  const pts: string[] = [];
  for (let i = 0; i <= 240; i++) {
    const x = 120 + (i / 240) * (W - 240);
    const u = (x - W / 2) / 540;
    const env = Math.exp(-u * u * 1.5);
    let y = 0;
    for (let j = 0; j < k.length; j++) y += Math.sin(x * k[j] + t * sp[j] + ph[j]) / k.length;
    pts.push(`${x.toFixed(1)},${(CY + y * amp * env).toFixed(1)}`);
  }
  return "M" + pts.join(" L");
};

// colour mix (student voice -> tutor voice)
const hx = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`; };
const rgba = (a: string, b: string, k: number, o: number) => mix(a, b, k).replace("rgb", "rgba").replace(")", `,${o})`);

// deterministic pseudo-random
const rnd = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

const Glow = ({ d, col, w, o = 1 }: { d: string; col: string; w: number; o?: number }) => (
  <g opacity={o}>
    <path d={d} stroke={col} strokeWidth={w * 5} fill="none" opacity={0.3} filter="url(#glow)" strokeLinecap="round" />
    <path d={d} stroke={col} strokeWidth={w * 1.8} fill="none" opacity={0.55} filter="url(#soft)" strokeLinecap="round" />
    <path d={d} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

export const EtLiveVoice = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const loop = (f / LIVE_DUR) * Math.PI * 2;

  // voice energy: student asks, short pause, tutor answers, settle
  const energy = interpolate(f, [0, W0 - 4, W0 + 8, ASK_END - 6, ASK_END + 6, ANS[0] + 8, ANS[1] - 16, ANS[1] + 24, LIVE_DUR],
    [0.06, 0.08, 1, 0.9, 0.25, 0.62, 0.55, 0.07, 0.06], { ...c, easing: [lin, out, lin, inOut, out, lin, inOut, lin] });
  const talking = (f > W0 && f < ASK_END) || (f > ANS[0] && f < ANS[1]);
  const flutter = talking ? 0.72 + 0.28 * Math.sin(t * 17) * Math.sin(t * 5.3) : 1;
  const Amp = 150 * energy * flutter + 4;
  const tutor = interpolate(f, [ASK_END, ANS[0] + 6, ANS[1], ANS[1] + 30], [0, 1, 1, 0], { ...c, easing: inOut });

  const strands = [
    { col: mix("#E9EEF2", "#2EE6A6", tutor), w: 5, k: [0.011, 0.019, 0.006], ph: [0, 1.2, 2.1], sp: [3.1, -2.2, 1.4], a: 1.0 },
    { col: mix("#B9C4CC", "#7CF7D4", tutor), w: 3.5, k: [0.013, 0.008, 0.021], ph: [2.0, 0.4, 1.0], sp: [-2.6, 1.8, 2.9], a: 0.85 },
    { col: mix("#8C98A2", "#1FB58A", tutor), w: 4, k: [0.009, 0.016, 0.012], ph: [4.1, 2.6, 0.3], sp: [2.2, 3.3, -1.7], a: 0.7 },
    { col: mix("#FFFFFF", "#F3FFF9", tutor), w: 2.4, k: [0.012, 0.017, 0.007], ph: [1.1, 3.4, 5.0], sp: [-3.4, 2.4, 1.1], a: 0.6 + 0.3 * tutor },
  ];

  // drawing the theorem
  // line 1: the triangle draws; line 2: a, b land on their words; line 3: c lands, hypotenuse brightens; line 4: equation writes word by word
  const dA = interpolate(f, [82, 96], [0, 1], { ...c, easing: lin });
  const dB = interpolate(f, [96, 110], [0, 1], { ...c, easing: lin });
  const dC = interpolate(f, [110, 124], [0, 1], { ...c, easing: lin });
  const dR = interpolate(f, [124, 130], [0, 1], { ...c, easing: out });
  const LAB = [wordAt(1, 3), wordAt(1, 5), wordAt(2, 7)];
  const lab = (k: number) => interpolate(f, [LAB[k], LAB[k] + 12], [0, 1], { ...c, easing: out });
  const EQ_AT = [wordAt(3, 1), wordAt(3, 2), wordAt(3, 3), wordAt(3, 6), wordAt(3, 8)];
  const eq = (k: number) => interpolate(f, [EQ_AT[k], EQ_AT[k] + 14], [0, 1], { ...c, easing: out });
  // legs swell while "these two sides" is said; hypotenuse while "the long side"
  const legPulse = interpolate(f, [wordAt(1, 0), wordAt(1, 2) + 6, wordAt(1, 10), wordAt(1, 10) + 14], [0, 1, 1, 0], { ...c, easing: inOut });
  const hypPulse = interpolate(f, [wordAt(2, 1), wordAt(2, 2) + 6, wordAt(2, 7) + 8, wordAt(2, 7) + 22], [0, 1, 1, 0], { ...c, easing: inOut });
  const drawOut = interpolate(f, [ANS[1] + 4, ANS[1] + 26], [1, 0], { ...c, easing: inOut });

  const textOpacity = interpolate(f, [W0 - 8, W0, 66, 76], [0, 1, 1, 0], { ...c, easing: [out, lin, inOut] });
  const EQ = ["a²", "+", "b²", "=", "c²"];

  return (
    <AbsoluteFill style={{ background: "#020c09", overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: String(1.02 + 0.015 * Math.sin(loop)) }}>
        <Smoke pal={PAL.live} />
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
            <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7" /></filter>
            <linearGradient id="fade" x1="0" x2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.18" stopColor="#fff" stopOpacity="1" />
              <stop offset="0.82" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id="m"><rect width={W} height={H} fill="url(#fade)" /></mask>
          </defs>
          {/* the wave: one ribbon, brightest at the pulse, fading to both ends */}
          {[2, 1, 0].map((k) => {
            const pc = (W / 2 + 70 * Math.sin(loop)) / W;
            const edge = rgba("#8FA0AC", "#1FB58A", tutor, 0.8), mid = rgba("#C9D3DA", "#36D39A", tutor, 0.95), hot = k === 0 ? mix("#FFFFFF", "#A6FFD8", tutor) : mix("#E3E9ED", "#5FEAB4", tutor);
            return (
              <g key={k}>
                <defs>
                  <linearGradient id={"rb" + k} gradientUnits="userSpaceOnUse" x1={130} x2={W - 130} y1={0} y2={0}>
                    <stop offset={0} stopColor={edge} stopOpacity={0} /><stop offset={0.16} stopColor={edge} />
                    <stop offset={Math.max(0.2, pc - 0.12)} stopColor={mid} /><stop offset={pc} stopColor={hot} />
                    <stop offset={Math.min(0.8, pc + 0.12)} stopColor={mid} /><stop offset={0.84} stopColor={edge} /><stop offset={1} stopColor={edge} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <path d={ribbon(loop, Amp, k)} stroke={`url(#rb${k})`} strokeWidth={k === 0 ? 12 : 8} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#soft)" opacity={0.5} />
                <path d={ribbon(loop, Amp, k)} stroke={`url(#rb${k})`} strokeWidth={k === 0 ? 12 : 8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </svg>
        {/* separate svg so dash reveal applies to each glow layer cleanly */}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: drawOut }}>
          <defs>
            <filter id="g2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10" /></filter>
          </defs>
          {[[C, A, dA, "#7CF7D4"], [A, B, dB, "#7CF7D4"], [B, C, dC, "#F3FFF9"]].map(([p, q, d, col], i) => (
            <g key={i}>
              <path d={SEG(p as number[], q as number[])} stroke={col as string} strokeWidth={22 + 14 * (i < 2 ? legPulse : hypPulse)}
                opacity={0.6 + 0.4 * (i < 2 ? legPulse : hypPulse)} fill="none" filter="url(#g2)"
                pathLength={1} strokeDasharray="1" strokeDashoffset={1 - (d as number)} strokeLinecap="round" />
              <path d={SEG(p as number[], q as number[])} stroke={col as string} strokeWidth={6} fill="none"
                pathLength={1} strokeDasharray="1" strokeDashoffset={1 - (d as number)} strokeLinecap="round" />
            </g>
          ))}
          <path d={`M ${A[0]} ${A[1] - 34} L ${A[0] + 34} ${A[1] - 34} L ${A[0] + 34} ${A[1]}`} stroke="#7CF7D4" strokeWidth={3} fill="none" opacity={dR} />
        </svg>
        <div style={{ position: "absolute", inset: 0, opacity: drawOut, fontFamily: "Shantell Sans", fontWeight: 600, letterSpacing: "0em", color: "#F4F7F6" }}>
          <div style={{ position: "absolute", left: A[0] - 66, top: (A[1] + C[1]) / 2 - 36, fontSize: 56, opacity: lab(0), color: "#BFF3E1" }}>a</div>
          <div style={{ position: "absolute", left: (A[0] + B[0]) / 2 - 15, top: A[1] + 16, fontSize: 56, opacity: lab(1), color: "#BFF3E1" }}>b</div>
          <div style={{ position: "absolute", left: (B[0] + C[0]) / 2 + 24, top: (B[1] + C[1]) / 2 - 70, fontSize: 56, opacity: lab(2) }}>c</div>
          <div style={{ position: "absolute", left: 990, top: 236, display: "flex", alignItems: "baseline", gap: 26, fontSize: 104, lineHeight: 1 }}>
            {EQ.map((e, i) => {
              const sq = e.endsWith("²");
              return (
                <span key={i} style={{ opacity: eq(i), translate: `0px ${14 * (1 - eq(i))}px`, display: "inline-flex", alignItems: "flex-start",
                  color: i % 2 ? "rgba(244,247,246,0.5)" : e.startsWith("c") ? "#FFFFFF" : "#BFF3E1" }}>
                  {sq ? e[0] : e}
                  {sq && <span style={{ fontSize: "0.5em", marginLeft: "0.01em", translate: "0px -0.04em" }}>2</span>}
                </span>
              );
            })}
          </div>
        </div>

        {/* the question */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 930, textAlign: "center", fontFamily: "Zalando Sans", fontWeight: 430, fontSize: 60, letterSpacing: "-0.035em", opacity: textOpacity }}>
          <span style={{ color: "rgba(255,255,255,0.55)" }}>“</span>
          {WORDS.map((w, i) => {
            const on = interpolate(f, [W0 + i * STEP, W0 + i * STEP + 8], [0, 1], { ...c, easing: out });
            return (
              <span key={i} style={{ color: "#ffffff", opacity: 0.26 + 0.74 * on, display: "inline-block", marginLeft: i === 0 ? 0 : 16, translate: `0px ${6 * (1 - on)}px` }}>{w}</span>
            );
          })}
          <span style={{ color: "rgba(255,255,255,0.55)", opacity: interpolate(f, [ASK_END - 6, ASK_END], [0, 1], c) }}>”</span>
        </div>
        {/* the tutor's reply: soft EverTutor-green tint, one line per drawing beat */}
        {LINES.map((l, li) => {
          const o = interpolate(f, [l.fin[0], l.fin[1], l.fout[0], l.fout[1]], [0, 1, 1, 0], { ...c, easing: [out, lin, inOut] });
          if (o <= 0) return null;
          const lift = 10 * (1 - interpolate(f, [l.fin[0], l.fin[1]], [0, 1], { ...c, easing: out }));
          const last = l.start + l.step * (l.words.length - 1);
          return (
            <div key={li} style={{ position: "absolute", left: 0, right: 0, top: 930, textAlign: "center", fontFamily: "Zalando Sans", fontWeight: 430, fontSize: 60,
              letterSpacing: "-0.035em", opacity: o, translate: `0px ${lift}px`, whiteSpace: "nowrap" }}>
              <span style={{ color: "rgba(170,240,214,0.55)" }}>“</span>
              {l.words.map((w, i) => {
                const on = interpolate(f, [l.start + i * l.step, l.start + i * l.step + 8], [0, 1], { ...c, easing: out });
                return (
                  <span key={i} style={{ color: "#D2F7E9", opacity: 0.26 + 0.74 * on, display: "inline-block", marginLeft: i === 0 ? 0 : 16, translate: `0px ${6 * (1 - on)}px` }}>{w}</span>
                );
              })}
              <span style={{ color: "rgba(170,240,214,0.55)", opacity: interpolate(f, [last, last + 6], [0, 1], c) }}>”</span>
            </div>
          );
        })}
        {/* vignette */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)" }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
