import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

loadFont({ family: "Zalando Sans", url: staticFile("zalando.woff2"), weight: "200 900" });
loadFont({ family: "Shantell Sans", weight: "600",
  url: "https://fonts.gstatic.com/s/shantellsans/v13/FeVhS0pCoLIo-lcdY7kjvNoQg2xkycTqsuA6bi9pTt8YiT-NXidjb_ee-maigL6R8nKVh8BbE1mv4wwMP21l.woff2" });

const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const lin = Easing.bezier(0.45, 0, 0.55, 1);
const spring = Easing.spring({ damping: 11 });
const G = "#0E6B4E";
const INK = "#2a2a2a";
export const STUDIO_DUR = 300;

const RAIL = { x: 200, y: 200, w: 210, h: 800 };
const CAN = { x: 470, y: 170, w: 1260, h: 860 };
const TOOLS = ["Text", "Draw", "Shapes", "Images", "Icons /\nUnderlines", "Input"];
const toolY = (i: number) => RAIL.y + 82 + i * 127;
const toolX = RAIL.x + RAIL.w / 2;
const TP = (i: number): [number, number] => [toolX + 6, toolY(i) + 8];

// triangle in screen coords (right angle at A)
const Cp: [number, number] = [670, 330], Ap: [number, number] = [670, 820], Bp: [number, number] = [1150, 820];
// hand-drawn stroke: wobbly sampled path, corners overshoot a touch
const nz = (i: number, k: number) => Math.sin(i * 0.9 + k) * 1.6 + Math.sin(i * 0.37 + k * 2.1) * 2.6 + Math.sin(i * 2.3 + k * 0.7) * 0.7;
const HAND: [number, number][] = (() => {
  const pts: [number, number][] = [];
  const Cend: [number, number] = [Cp[0] - 6, Cp[1] - 10];
  const legs: [[number, number], [number, number]][] = [[[Cp[0] + 3, Cp[1] - 4], [Ap[0] - 4, Ap[1] + 9]], [[Ap[0] - 9, Ap[1] + 2], [Bp[0] + 12, Bp[1] + 3]], [[Bp[0] + 6, Bp[1] - 5], Cend]];
  legs.forEach(([a, b], li) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 9);
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.sin(Math.PI * t) * 0.85 + 0.15, o = nz(i, li * 3.1) * w;
      pts.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o]);
    }
  });
  return pts;
})();
const CUM = HAND.reduce<number[]>((acc, p, i) => { acc.push(i ? acc[i - 1] + Math.hypot(p[0] - HAND[i - 1][0], p[1] - HAND[i - 1][1]) : 0); return acc; }, []);
const TOT = CUM[CUM.length - 1];
const along = (p: number): [number, number] => {
  const d = p * TOT;
  let i = 1; while (i < CUM.length - 1 && CUM[i] < d) i++;
  const k = (d - CUM[i - 1]) / (CUM[i] - CUM[i - 1] || 1);
  return [HAND[i - 1][0] + (HAND[i][0] - HAND[i - 1][0]) * k, HAND[i - 1][1] + (HAND[i][1] - HAND[i - 1][1]) * k];
};

const EQ = "a² + b² = c²";
const EQX = 1235, EQY = 545;

// timeline
const T = {
  draw: 30, stroke: [44, 112],
  shapes: 128, sq: [142, 154],
  text: 168, la: 180, lb: 192, lc: 204, eqClick: 218, eqType: [222, 246],
  under: 258, uline: [266, 280],
  clear: [284, 298],
};
const REST: [number, number] = [1560, 1100];
type KF = [number, number, number];
const K: KF[] = [
  [0, ...REST], [12, ...REST], [28, ...TP(1)], [32, ...TP(1)],
  [44, ...HAND[0]],
  // stroke handled specially between T.stroke
  [112, ...HAND[HAND.length - 1]], [126, ...TP(2)], [130, ...TP(2)],
  [142, Ap[0] + 26, Ap[1] - 26], [156, Ap[0] + 26, Ap[1] - 26],
  [166, ...TP(0)], [170, ...TP(0)],
  [180, Cp[0] - 62, (Cp[1] + Ap[1]) / 2], [184, Cp[0] - 62, (Cp[1] + Ap[1]) / 2],
  [192, (Ap[0] + Bp[0]) / 2, Ap[1] + 56], [196, (Ap[0] + Bp[0]) / 2, Ap[1] + 56],
  [204, (Bp[0] + Cp[0]) / 2 + 40, (Bp[1] + Cp[1]) / 2 - 30], [208, (Bp[0] + Cp[0]) / 2 + 40, (Bp[1] + Cp[1]) / 2 - 30],
  [218, EQX, EQY + 20], [250, EQX + 330, EQY + 70],
  [256, ...TP(4)], [262, ...TP(4)],
  [266, EQX, EQY + 74], [280, EQX + 400, EQY + 74],
  [300, ...REST],
];
const CLICKS = [T.draw, 44, T.shapes, 142, T.text, T.la, T.lb, T.lc, T.eqClick, T.under, 266];

const cursorAt = (f: number): [number, number] => {
  if (f >= T.stroke[0] && f <= T.stroke[1]) return along(interpolate(f, T.stroke, [0, 1], { ...c, easing: lin }));
  for (let i = 0; i < K.length - 1; i++) {
    const [f0, x0, y0] = K[i], [f1, x1, y1] = K[i + 1];
    if (f >= f0 && f <= f1) {
      const drag = f0 === 266;
      const e = interpolate(f, [f0, f1], [0, 1], { ...c, easing: drag ? lin : inOut });
      return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * e];
    }
  }
  return REST;
};

const Icon = ({ i, size }: { i: number; size: number }) => {
  const p = { width: size, height: size, viewBox: "0 0 24 24" };
  switch (i) {
    case 0: return (<svg {...p}><text x="2" y="18" fontFamily="Zalando Sans" fontWeight="700" fontSize="15" fill={G}>T</text><text x="11" y="19" fontFamily="Zalando Sans" fontWeight="700" fontSize="11" fill={G}>T</text></svg>);
    case 1: return (<svg {...p}><path d="M4 20 L5.2 15.4 L15.6 5 L19 8.4 L8.6 18.8 Z" fill={G} /></svg>);
    case 2: return (<svg {...p}><circle cx="9" cy="9" r="5" fill={G} /><rect x="9" y="9" width="10" height="10" rx="2.5" fill={G} stroke="#fff" strokeWidth="1.6" /></svg>);
    case 3: return (<svg {...p}><rect x="3" y="4" width="18" height="16" rx="3" fill={G} /><circle cx="9" cy="10" r="2" fill="#fff" /><path d="M5 18 L10.5 13 L14 16 L16.5 13.5 L19 16 V18 Z" fill="#fff" /></svg>);
    case 4: return (<svg {...p}><path d="M13.5 2 L6 13.5 H11 L9.5 22 L18 9.5 H12.6 Z" fill={G} /></svg>);
    default: return (<svg {...p}><rect x="2.5" y="7" width="19" height="11" rx="2.5" fill="none" stroke={G} strokeWidth="2" /><path d="M12 3 V22 M9.5 3 H14.5 M9.5 22 H14.5" stroke={G} strokeWidth="2" /></svg>);
  }
};

const Label = ({ ch, x, y, at, f, col }: { ch: string; x: number; y: number; at: number; f: number; col: string }) => {
  const s = interpolate(f, [at, at + 10], [0, 1], { ...c, easing: spring });
  return <div style={{ position: "absolute", left: x - CAN.x - 40, top: y - CAN.y - 50, width: 80, height: 100, textAlign: "center",
    fontFamily: "Shantell Sans", fontWeight: 600, fontSize: 76, lineHeight: "100px", color: col, scale: String(s), opacity: Math.min(1, s * 2) }}>{ch}</div>;
};

export const EtStudioTools = () => {
  const f = useCurrentFrame();
  const [cx, cy] = cursorAt(f);
  const active = f >= T.under ? 4 : f >= T.text ? 0 : f >= T.shapes ? 2 : f >= T.draw ? 1 : -1;
  const clear = interpolate(f, T.clear, [1, 0], { ...c, easing: inOut });
  const activeOn = f < T.clear[0] ? 1 : clear;

  const dp = interpolate(f, T.stroke, [0, 1], { ...c, easing: lin });
  const sq = interpolate(f, T.sq, [0, 1], { ...c, easing: spring });
  const n = Math.floor(interpolate(f, T.eqType, [0, EQ.length], c));
  const caret = f >= T.eqClick && f < T.under && Math.floor(f / 8) % 2 === 0;
  const ul = interpolate(f, T.uline, [0, 1], { ...c, easing: lin });
  const press = CLICKS.reduce((s, k) => s * (f >= k && f < k + 6 ? interpolate(f, [k, k + 2, k + 6], [1, 0.86, 1], c) : 1), 1);
  const toCan = (p: [number, number]) => `${p[0] - CAN.x} ${p[1] - CAN.y}`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#01603F", fontFamily: "Zalando Sans" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 30% 20%, #0B8A5F 0%, #01704A 45%, #01543A 100%)" }} />
      <AbsoluteFill style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.16) 1.6px, transparent 1.8px)", backgroundSize: "36px 36px",
        backgroundPosition: `${(f * 0.24) % 36}px ${(f * 0.12) % 36}px`,
        maskImage: "radial-gradient(ellipse 70% 65% at 50% 50%, rgba(0,0,0,0.9), rgba(0,0,0,0.15))",
      }} />

      {/* tool rail */}
      <div style={{ position: "absolute", left: RAIL.x, top: RAIL.y, width: RAIL.w, height: RAIL.h, background: "#fff", borderRadius: 34, boxShadow: "0 24px 60px rgba(0,0,0,0.22)" }}>
        {TOOLS.map((t, i) => {
          const on = active === i ? activeOn : 0;
          return (
            <div key={t} style={{ position: "absolute", left: 18, right: 18, top: toolY(i) - RAIL.y - 54, height: 116, borderRadius: 24,
              backgroundColor: `rgba(14,107,78,${0.13 * on})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Icon i={i} size={48} />
              <div style={{ fontSize: 25, fontWeight: 480, color: "#2b2f2d", textAlign: "center", lineHeight: "27px", whiteSpace: "pre" }}>{t}</div>
            </div>
          );
        })}
      </div>

      {/* canvas */}
      <div style={{ position: "absolute", left: CAN.x, top: CAN.y, width: CAN.w, height: CAN.h, background: "#fff", borderRadius: 34, boxShadow: "0 24px 60px rgba(0,0,0,0.22)", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, opacity: clear }}>
          <svg width={CAN.w} height={CAN.h} style={{ position: "absolute", inset: 0 }}>
            {/* Draw: one hand stroke around the triangle */}
            <path d={"M " + HAND.map((q) => toCan(q)).join(" L ")} fill="none" stroke={INK} strokeWidth={7.5} strokeLinejoin="round" strokeLinecap="round"
              pathLength={1} strokeDasharray="1" strokeDashoffset={1 - dp} />
            {/* Shapes: right-angle square */}
            <rect x={Ap[0] - CAN.x} y={Ap[1] - CAN.y - 56} width={56} height={56} fill="rgba(47,163,122,0.14)" stroke="#2FA37A" strokeWidth={5} rx={4}
              style={{ scale: String(sq), transformOrigin: `${Ap[0] - CAN.x}px ${Ap[1] - CAN.y}px` }} opacity={Math.min(1, sq * 2)} />
            {/* Underlines */}
            <path d={`M ${EQX - CAN.x} ${EQY - CAN.y + 74} C ${EQX - CAN.x + 120} ${EQY - CAN.y + 66}, ${EQX - CAN.x + 260} ${EQY - CAN.y + 80}, ${EQX - CAN.x + 400} ${EQY - CAN.y + 70}`}
              fill="none" stroke="#F08A24" strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ul} />
          </svg>
          {/* Text: side labels */}
          <Label ch="a" x={Cp[0] - 62} y={(Cp[1] + Ap[1]) / 2} at={T.la} f={f} col="#6A4FC8" />
          <Label ch="b" x={(Ap[0] + Bp[0]) / 2} y={Ap[1] + 56} at={T.lb} f={f} col="#6A4FC8" />
          <Label ch="c" x={(Bp[0] + Cp[0]) / 2 + 40} y={(Bp[1] + Cp[1]) / 2 - 30} at={T.lc} f={f} col="#E07A12" />
          {/* Text: the equation */}
          <div style={{ position: "absolute", left: EQX - CAN.x, top: EQY - CAN.y - 10, fontFamily: "Shantell Sans", fontWeight: 600, fontSize: 70, color: INK, whiteSpace: "pre" }}>
            {EQ.slice(0, n)}
            {caret && <span style={{ display: "inline-block", width: 4, height: 66, background: G, marginLeft: 4, verticalAlign: "-10px" }} />}
          </div>
        </div>
      </div>

      {CLICKS.map((k) => {
        if (f < k || f > k + 14) return null;
        const r = interpolate(f, [k, k + 14], [0, 1], { ...c, easing: out });
        const [px, py] = cursorAt(k);
        return <div key={k} style={{ position: "absolute", left: px - 34 * r, top: py - 34 * r, width: 68 * r, height: 68 * r, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.9)", opacity: 1 - r, boxShadow: "0 0 0 1px rgba(14,107,78,0.4)" }} />;
      })}
      <Img src={staticFile("cursor.png")} style={{ position: "absolute", width: 96, height: 96, left: cx - 19, top: cy - 10, scale: String(press), transformOrigin: "20% 10%" }} />
    </AbsoluteFill>
  );
};
