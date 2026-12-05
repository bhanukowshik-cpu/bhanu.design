import { AbsoluteFill, Easing, Img, interpolate, spring as rspring, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

loadFont({ family: "Zalando Sans", url: staticFile("zalando.woff2"), weight: "200 900" });
// Mulish = EverTutor Studio's own UI face (Appearance Order panel)
loadFont({ family: "Mulish", weight: "500", url: "https://fonts.gstatic.com/s/mulish/v18/1Ptyg83HX_SGhgqO0yLcmjzUAuWexaFR8aevG547LTd9ww.woff2" });
loadFont({ family: "Mulish", weight: "700", url: "https://fonts.gstatic.com/s/mulish/v18/1Ptyg83HX_SGhgqO0yLcmjzUAuWexXRW8aevG547LTd9ww.woff2" });
loadFont({ family: "Shantell Sans", weight: "600",
  url: "https://fonts.gstatic.com/s/shantellsans/v13/FeVhS0pCoLIo-lcdY7kjvNoQg2xkycTqsuA6bi9pTt8YiT-NXidjb_ee-maigL6R8nKVh8BbE1mv4wwMP21l.woff2" });

const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const lin = Easing.bezier(0.45, 0, 0.55, 1);
const spring = Easing.spring({ damping: 11 });
const G = "#0E6B4E";
const INK = "#2a2a2a";
export const STUDIO_DUR = 486;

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
  // beat 2: Appearance Order
  open: [284, 306], grab: 324, drag: [328, 360], drop: 360,
  hide: [370, 378], show: 382, step: 9,
  close: 454, shut: [456, 476],
  clear: [468, 482],
};
const REST: [number, number] = [1560, 1100];

// Appearance Order panel (look matched to ET Studio.mp4 @ 35–42.6 s)
const AG = "#1E9B71";
const PAN = { x: 1296, y: 140, w: 540, h: 920 };
const LIST_Y = PAN.y + 132, PITCH = 108, ROW_H = 74, BOX = 74;
const BOX_X = PAN.x + 46, PILL_X = BOX_X + BOX + 30, PILL_R = PAN.x + PAN.w - 46, HANDLE = 40;
const rowY = (slot: number) => LIST_Y + slot * PITCH;
type Key = "tri" | "sq" | "a" | "b" | "c" | "eq" | "ul";
const ROWS: { k: Key; name: string }[] = [
  { k: "tri", name: "Drawing 1" }, { k: "sq", name: "Rectangle 1" },
  { k: "a", name: "a" }, { k: "b", name: "b" }, { k: "c", name: "c" },
  { k: "eq", name: EQ }, { k: "ul", name: "Line 01" },
];
const DRAG_FROM = 5; // the equation row goes to the top
const NEW_ORDER: Key[] = ["eq", "tri", "sq", "a", "b", "c", "ul"];
const GRAB_X = PILL_X + 150;
const GRAB0: [number, number] = [GRAB_X, rowY(DRAG_FROM) + ROW_H / 2];
const GRAB1: [number, number] = [GRAB_X + 8, rowY(0) + ROW_H / 2 - 6];
const CLOSE_P: [number, number] = [PAN.x + PAN.w - 92, PAN.y + 62];
const dragY = (f: number) => interpolate(f, T.drag, [GRAB0[1], GRAB1[1]], { ...c, easing: inOut });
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
  [300, EQX + 400, EQY + 74], [322, ...GRAB0], [328, ...GRAB0],
  [360, ...GRAB1], [368, ...GRAB1], [392, 1700, 1112], [436, 1700, 1112],
  [450, ...CLOSE_P], [458, ...CLOSE_P],
  [484, ...REST], [486, ...REST],
];
const CLICKS = [T.draw, 44, T.shapes, 142, T.text, T.la, T.lb, T.lc, T.eqClick, T.under, 266, T.close];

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

const Label = ({ ch, x, y, at, f, col, v }: { ch: string; x: number; y: number; at: number; f: number; col: string; v: { op: number; p: number } }) => {
  const s = interpolate(f, [at, at + 10], [0, 1], { ...c, easing: spring }) * spring(v.p);
  return <div style={{ position: "absolute", left: x - CAN.x - 40, top: y - CAN.y - 50, width: 80, height: 100, textAlign: "center",
    fontFamily: "Shantell Sans", fontWeight: 600, fontSize: 76, lineHeight: "100px", color: col, scale: String(s), opacity: Math.min(1, s * 2) * v.op }}>{ch}</div>;
};

// frame at which the dragged row's slot first reaches each row above it
const dragSlot = (f: number) => Math.round((dragY(f) - ROW_H / 2 - LIST_Y) / PITCH);
const CROSS: number[] = ROWS.map((_, i) => {
  if (i >= DRAG_FROM) return Infinity;
  for (let fr = T.drag[0]; fr <= T.drag[1]; fr++) if (dragSlot(fr) <= i) return fr;
  return T.drag[1];
});

const Handle = () => (
  <div style={{ position: "absolute", right: 0, top: 0, width: HANDLE, height: ROW_H, background: AG, borderRadius: "0 10px 10px 0",
    display: "grid", gridTemplateColumns: "repeat(2, 7px)", gridTemplateRows: "repeat(3, 7px)", gap: "5px 6px", alignContent: "center", justifyContent: "center" }}>
    {Array.from({ length: 6 }).map((_, i) => <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#fff" }} />)}
  </div>
);

const Panel = ({ f, slide }: { f: number; slide: number }) => {
  const rowTop = (i: number) => {
    if (i === DRAG_FROM) {
      if (f < T.drag[0]) return rowY(i);
      if (f <= T.drop) return dragY(f) - ROW_H / 2;
      const s = rspring({ frame: f - T.drop, fps: 30, config: { damping: 14, stiffness: 190 } });
      return GRAB1[1] - ROW_H / 2 + (rowY(0) - (GRAB1[1] - ROW_H / 2)) * s;
    }
    const sh = f >= CROSS[i] ? rspring({ frame: f - CROSS[i], fps: 30, config: { damping: 13, stiffness: 170 } }) : 0;
    return rowY(i) + sh * PITCH;
  };
  const lifted = interpolate(f, [T.grab, T.drag[0], T.drop, T.drop + 8], [0, 1, 1, 0], c);
  // which slot is "appearing" during the preview
  const lit = (slot: number) => {
    const s0 = T.show + slot * T.step;
    return interpolate(f, [s0 - 1, s0 + 1, s0 + T.step - 1, s0 + T.step + 2], [0, 1, 1, 0], c);
  };
  const order = [...ROWS.keys()].filter((i) => i !== DRAG_FROM).concat(DRAG_FROM); // dragged row painted last
  return (
    <div style={{ position: "absolute", left: PAN.x, top: PAN.y, width: PAN.w, height: PAN.h, background: "#fff", borderRadius: 34,
      boxShadow: "0 24px 60px rgba(0,0,0,0.22)", transform: `translateX(${(1 - slide) * (PAN.w + 140)}px)`, fontFamily: "Mulish", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 112, background: "#FAFAFA" }} />
      <div style={{ position: "absolute", left: 46, top: 42, fontSize: 29, fontWeight: 700, color: "#222", letterSpacing: "0.005em" }}>Appearance Order</div>
      <div style={{ position: "absolute", right: 46, top: 42, fontSize: 29, fontWeight: 700, color: AG, display: "flex", alignItems: "center", gap: 10 }}>
        <svg width={18} height={18} viewBox="0 0 18 18"><path d="M3 3 L15 15 M15 3 L3 15" stroke={AG} strokeWidth={2.2} strokeLinecap="round" /></svg>Close
      </div>
      {/* static number column + dashed spine */}
      {ROWS.map((_, s) => {
        const L = lit(s);
        const inn = interpolate(f, [T.open[0] + 8 + s * 2, T.open[0] + 20 + s * 2], [0, 1], { ...c, easing: out });
        return (
          <div key={"n" + s} style={{ opacity: inn, transform: `translateY(${(1 - inn) * 18}px)` }}>
            {s < ROWS.length - 1 && <div style={{ position: "absolute", left: BOX_X - PAN.x + BOX / 2 - 1, top: rowY(s) - PAN.y + BOX, height: PITCH - BOX,
              borderLeft: `2px dashed ${AG}`, opacity: 0.5 }} />}
            <div style={{ position: "absolute", left: BOX_X - PAN.x, top: rowY(s) - PAN.y, width: BOX, height: BOX, boxSizing: "border-box",
              border: `2px solid ${AG}`, borderRadius: 11, background: `rgba(30,155,113,${L})`, display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 26, fontWeight: 700, color: L > 0.5 ? "#fff" : AG, scale: String(1 + 0.06 * L) }}>{String(s + 1).padStart(2, "0")}</div>
          </div>
        );
      })}
      {order.map((i) => {
        const r = ROWS[i];
        const inn = interpolate(f, [T.open[0] + 10 + i * 2, T.open[0] + 22 + i * 2], [0, 1], { ...c, easing: out });
        const up = i === DRAG_FROM ? lifted : 0;
        return (
          <div key={r.k} style={{ position: "absolute", left: PILL_X - PAN.x, top: rowTop(i) - PAN.y, width: PILL_R - PILL_X, height: ROW_H,
            background: "#F7F7F7", borderRadius: 10, opacity: inn, transform: `translateY(${(1 - inn) * 18}px) scale(${1 + 0.02 * up})`,
            boxShadow: `0 ${10 * up}px ${26 * up}px rgba(0,0,0,${0.1 * up})` }}>
            <div style={{ position: "absolute", left: 26, top: 0, lineHeight: `${ROW_H}px`, fontSize: 26, fontWeight: 500, color: "#363636", whiteSpace: "pre" }}>{r.name}</div>
            <Handle />
          </div>
        );
      })}
    </div>
  );
};

export const EtStudioTools = () => {
  const f = useCurrentFrame();
  const [cx, cy] = cursorAt(f);
  const active = f >= T.under ? 4 : f >= T.text ? 0 : f >= T.shapes ? 2 : f >= T.draw ? 1 : -1;
  const clear = interpolate(f, T.clear, [1, 0], { ...c, easing: inOut });
  const activeOn = interpolate(f, [T.open[0], T.open[0] + 12], [1, 0], c);
  const slide = f < T.shut[0] ? interpolate(f, T.open, [0, 1], { ...c, easing: out }) : interpolate(f, T.shut, [1, 0], { ...c, easing: inOut });
  const stageS = 1 - 0.25 * slide, stageX = -100 * slide;

  // preview: hide everything, then bring each element back by its new number
  const pv = (k: Key) => {
    if (f < T.hide[0]) return { op: 1, p: 1 };
    const s0 = T.show + NEW_ORDER.indexOf(k) * T.step;
    if (f < s0) return { op: interpolate(f, T.hide, [1, 0], c), p: 1 };
    return { op: 1, p: interpolate(f, [s0, s0 + (k === "tri" ? 16 : 11)], [0, 1], c) };
  };
  const V = { tri: pv("tri"), sq: pv("sq"), a: pv("a"), b: pv("b"), c: pv("c"), eq: pv("eq"), ul: pv("ul") };

  const dp = interpolate(f, T.stroke, [0, 1], { ...c, easing: lin }) * interpolate(V.tri.p, [0, 1], [0, 1], { easing: inOut });
  const sq = interpolate(f, T.sq, [0, 1], { ...c, easing: spring }) * spring(V.sq.p);
  const n = Math.floor(interpolate(f, T.eqType, [0, EQ.length], c));
  const caret = f >= T.eqClick && f < T.under && Math.floor(f / 8) % 2 === 0;
  const ul = interpolate(f, T.uline, [0, 1], { ...c, easing: lin }) * interpolate(V.ul.p, [0, 1], [0, 1], { easing: lin });
  const eqP = out(V.eq.p);
  const press = CLICKS.reduce((s, k) => s * (f >= k && f < k + 6 ? interpolate(f, [k, k + 2, k + 6], [1, 0.86, 1], c) : 1), 1)
    * interpolate(f, [T.grab, T.grab + 3, T.drop, T.drop + 4], [1, 0.88, 0.88, 1], c);
  const toCan = (p: [number, number]) => `${p[0] - CAN.x} ${p[1] - CAN.y}`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#01603F", fontFamily: "Zalando Sans" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 30% 20%, #0B8A5F 0%, #01704A 45%, #01543A 100%)" }} />
      <AbsoluteFill style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.16) 1.6px, transparent 1.8px)", backgroundSize: "36px 36px",
        backgroundPosition: `${(f * 0.24) % 36}px ${(f * 0.12) % 36}px`,
        maskImage: "radial-gradient(ellipse 70% 65% at 50% 50%, rgba(0,0,0,0.9), rgba(0,0,0,0.15))",
      }} />

      <div style={{ position: "absolute", inset: 0, transform: `translateX(${stageX}px) scale(${stageS})`, transformOrigin: "200px 600px" }}>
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
              pathLength={1} strokeDasharray="1" strokeDashoffset={1 - dp} opacity={V.tri.op} />
            {/* Shapes: right-angle square */}
            <rect x={Ap[0] - CAN.x} y={Ap[1] - CAN.y - 56} width={56} height={56} fill="rgba(47,163,122,0.14)" stroke="#2FA37A" strokeWidth={5} rx={4}
              style={{ scale: String(sq), transformOrigin: `${Ap[0] - CAN.x}px ${Ap[1] - CAN.y}px` }} opacity={Math.min(1, sq * 2) * V.sq.op} />
            {/* Underlines */}
            <path d={`M ${EQX - CAN.x} ${EQY - CAN.y + 74} C ${EQX - CAN.x + 120} ${EQY - CAN.y + 66}, ${EQX - CAN.x + 260} ${EQY - CAN.y + 80}, ${EQX - CAN.x + 400} ${EQY - CAN.y + 70}`}
              fill="none" stroke="#F08A24" strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ul} opacity={V.ul.op} />
          </svg>
          {/* Text: side labels */}
          <Label ch="a" x={Cp[0] - 62} y={(Cp[1] + Ap[1]) / 2} at={T.la} f={f} col="#6A4FC8" v={V.a} />
          <Label ch="b" x={(Ap[0] + Bp[0]) / 2} y={Ap[1] + 56} at={T.lb} f={f} col="#6A4FC8" v={V.b} />
          <Label ch="c" x={(Bp[0] + Cp[0]) / 2 + 40} y={(Bp[1] + Cp[1]) / 2 - 30} at={T.lc} f={f} col="#E07A12" v={V.c} />
          {/* Text: the equation */}
          <div style={{ position: "absolute", left: EQX - CAN.x, top: EQY - CAN.y - 10, fontFamily: "Shantell Sans", fontWeight: 600, fontSize: 70, color: INK, whiteSpace: "pre", opacity: V.eq.op * eqP, transform: `translateY(${(1 - eqP) * 16}px)` }}>
            {EQ.slice(0, n)}
            {caret && <span style={{ display: "inline-block", width: 4, height: 66, background: G, marginLeft: 4, verticalAlign: "-10px" }} />}
          </div>
        </div>
      </div>
      </div>

      <Panel f={f} slide={slide} />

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
