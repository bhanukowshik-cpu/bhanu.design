import { AbsoluteFill, continueRender, delayRender, Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame } from "remotion";

// Verified Call thumbnail, in the grammar of a single product tile: one calm light canvas, one object.
// "Alex Chen" + a pixel-art shield badge. A click springs a pixel-cornered white card out of the badge.
// The card says "Verified Call · Scanning for" and cycles Real camera -> Face match -> Hidden AI help,
// each with a pixel icon that visibly does its scan (whole-cell moves, stepped timing) on its own soft tint,
// then lands on a green "Verified". A second click folds it back into the badge.

// Inter is not in public/, so it is loaded from Google Fonts at render time (same URL the case study uses).
if (typeof document !== "undefined") {
  const h = delayRender("Inter");
  const done = () => continueRender(h);
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..500&display=swap";
  l.onload = () => Promise.all([document.fonts.load('500 56px "Inter"'), document.fonts.load('400 30px "Inter"')]).then(done, done);
  l.onerror = done;
  document.head.appendChild(l);
}

const out = Easing.bezier(0.16, 1, 0.3, 1);
const easeIn = Easing.bezier(0.5, 0, 0.75, 0);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FPS = 30;
const INK = "#181715";
const FONT = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';
export const VCS_DUR = 300;

// ---- pixel icons: 16 x 16, crisp squares, ink + one tint (+ a light), same family as the pixel head
const SHIELD = [
  "................",
  "..gggggggggggg..",
  ".gGGGGGGGGGGGGG.",
  ".gGGGGGGGGGGGGG.",
  ".gGGGGGGGGGWWGG.",
  ".gGGGGGGGGWWGGG.",
  ".gGGGGGGGWWGGGG.",
  ".gGWWGGGWWGGGGG.",
  ".gGGWWGWWGGGGGD.",
  "..GGGWWWGGGGGD..",
  "..GGGGWGGGGGGD..",
  "...GGGGGGGGGD...",
  "....GGGGGGGD....",
  ".....GGGGGD.....",
  "......GGGD......",
  ".......GD.......",
];
const WEBCAM = [
  "................",
  "....KKKKKKKK....",
  "...KTTTTTTTTK...",
  "..KTTTTTTTTTTK..",
  "..KTTTKKKKTTTK..",
  "..KTTKLLLLKTTK..",
  "..KTTKLKKLKTTK..",
  "..KTTKLKKLKTTK..",
  "..KTTKLLLLKTTK..",
  "..KTTTKKKKTTTK..",
  "..KTTTTTTTTTTK..",
  "...KTTTTTTTTK...",
  "....KKKKKKKK....",
  "......KKKK......",
  "....KKKKKKKK....",
  "................",
];
const FACE = [
  "................",
  "....KKKKKKKK....",
  "...KTTTTTTTTK...",
  "..KTTTTTTTTTTK..",
  "..KTTTTTTTTTTK..",
  "..KTKKTTTTKKTK..",
  "..KTKKTTTTKKTK..",
  "..KTTTTTTTTTTK..",
  "..KTTTTLLTTTTK..",
  "..KTTTTTTTTTTK..",
  "..KTTKTTTTKTTK..",
  "..KTTTKKKKTTTK..",
  "...KTTTTTTTTK...",
  "....KTTTTTTK....",
  ".....KKKKKK.....",
  "................",
];
const WINDOWS = [
  "................",
  ".KKKKKKKKKKK....",
  ".KTTTTTTTTTK....",
  ".KKKKKKKKKKK....",
  ".KLLLLLLLLLK....",
  ".KLLLKKKKKKKKKK.",
  ".KLLLKTTTTTTTTK.",
  ".KLLLKKKKKKKKKK.",
  ".KLLLKWWWWWWWWK.",
  ".KKKKKWWKKKKWWK.",
  ".....KWWWWWWWWK.",
  ".....KWWKKWWWWK.",
  ".....KWWWWWWWWK.",
  ".....KKKKKKKKKK.",
  "................",
  "................",
];
const FACE_FILL = [
  "................",
  "................",
  "....TTTTTTTT....",
  "...TTTTTTTTTT...",
  "...TTTTTTTTTT...",
  "...TLLTTTTLLT...",
  "...TLLTTTTLLT...",
  "...TTTTTTTTTT...",
  "...TTTTLLTTTT...",
  "...TTTTTTTTTT...",
  "...TTLTTTTLTT...",
  "...TTTLLLLTTT...",
  "....TTTTTTTT....",
  ".....TTTTTT.....",
  "................",
  "................",
];
const FACE_OUT = FACE.map((r) => r.replace(/[TL]/g, "."));
const LENS = [
  ".MMM...",
  "MWWWM..",
  "MWWWM..",
  "MWWWM..",
  ".MMM...",
  "....MM.",
  ".....MM",
];
const TICK = [
  "....V",
  "...V.",
  "V.V..",
  ".V...",
];
type Pal = Record<string, string>;
const VC_GREEN = "#1F7A4D";
const GREEN: Pal = { G: VC_GREEN, g: "#3F9A6C", D: "#17603C", W: "#FFFFFF", V: VC_GREEN };
const BLUE: Pal = { K: INK, T: "#8CB0E0", L: "#DCE8F7", S: "#1E4F96", V: VC_GREEN };
const LILAC: Pal = { K: INK, T: "#BBA8E6", L: "#8D72CF", F: "#EFE9FB", V: VC_GREEN };
const SAND: Pal = { K: INK, T: "#DDB95E", L: "#F2E6BE", W: "#FFFFFF", M: "#B5541B", V: VC_GREEN };

// ---- pixel sheets: every animation below edits whole cells on a sheet, on stepped time
type Sheet = string[][];
const sheet = (w: number): Sheet => Array.from({ length: 16 }, () => Array<string>(w).fill("."));
const stamp = (dst: Sheet, src: string[], ox: number, oy: number, map?: (ch: string) => string) => {
  src.forEach((row, y) => row.split("").forEach((ch, x) => {
    const X = x + ox, Y = y + oy;
    if (ch === "." || Y < 0 || Y >= dst.length || X < 0 || X >= dst[0].length) return;
    dst[Y][X] = map ? map(ch) : ch;
  }));
  return dst;
};
// each scan ends on a tiny pixel tick beside the icon: short stroke first, then the long one
const tickOn = (dst: Sheet, ox: number, tt: number) => (tt < 0 ? dst : stamp(dst, tt < 3 ? TICK.map((r) => r.slice(0, 2) + "...") : TICK, ox, 11));

// Real camera: a 1-cell scan line steps down the camera while the lens iris-steps and blinks
const webcamSheet = (t: number, tt: number): Sheet => {
  const d = stamp(sheet(22), WEBCAM, 0, 0);
  const step = Math.floor((t - 8) / 3);
  if (t >= 8 && tt < 0) {
    const k = step % 8;
    if (k === 3) for (let y = 5; y <= 8; y++) for (let x = 6; x <= 9; x++) d[y][x] = x === 6 && y === 5 ? "L" : "K";   // iris wide
    if (k === 6) for (let y = 5; y <= 8; y++) for (let x = 6; x <= 9; x++) d[y][x] = y === 7 ? "K" : "T";              // blink
    const y = 1 + (step % 12);
    for (let x = 1; x <= 14; x++) d[y][x] = "S";
  }
  return tickOn(d, 17, tt);
};
// Face match: an outlined face and a filled face step toward each other until they sit exactly on top, then flash
const faceSheet = (t: number, tt: number): Sheet => {
  const d = sheet(32);
  const n = Math.max(0, Math.min(5, Math.floor((t - 6) / 4)));
  const ta = t - 27;
  const flash = ta >= 0 && ta < 12 && Math.floor(ta / 3) % 2 === 0;
  stamp(d, FACE_FILL, 10 - n, 0, (ch) => (flash && ch === "T" ? "F" : ch));
  stamp(d, FACE_OUT, n, 0);
  return tickOn(d, 22, tt);
};
// Hidden AI help: a magnifier hops from window to window
const HOPS = [[0, 0], [8, 4], [1, 6], [9, 8]];
const windowsSheet = (t: number, tt: number): Sheet => {
  const d = stamp(sheet(22), WINDOWS, 0, 0);
  if (t >= 6 && tt < 0) {
    const k = Math.min(HOPS.length - 1, Math.floor((t - 6) / 9)), into = (t - 6) % 9;
    let [x, y] = HOPS[k];
    if (k > 0 && into < 2 && Math.floor((t - 6) / 9) < HOPS.length) { x = Math.round((HOPS[k - 1][0] + x) / 2); y = Math.round((HOPS[k - 1][1] + y) / 2) - 2; }   // mid-hop
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => stamp(d, LENS, x + dx, y + dy, () => "W"));   // a 1-cell white halo keeps it readable over the windows
    stamp(d, LENS, x, y);
  }
  return tickOn(d, 17, tt);
};
// Verified: the shield's outline appears, fills one row per step, then the tick pixels pop one by one
const TICK_CELLS = SHIELD.flatMap((row, y) => row.split("").map((ch, x) => (ch === "W" ? [x, y] : null)).filter((v): v is number[] => !!v)).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
const edge = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (SHIELD[y + dy]?.[x + dx] ?? ".") === ".");
const shieldSheet = (t: number): Sheet => {
  const d = sheet(16);
  SHIELD.forEach((row, y) => row.split("").forEach((ch, x) => {
    if (ch === ".") return;
    if (edge(x, y) ? t >= y * 0.3 : t - 3 >= y) d[y][x] = ch === "W" ? "G" : ch;
  }));
  TICK_CELLS.forEach(([x, y], i) => { if (t - 19 >= i * 0.5) d[y][x] = "W"; });
  return d;
};
const FULL_SHIELD: Sheet = SHIELD.map((r) => r.split(""));

const hash = (x: number, y: number) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// cells are drawn whole. build: rows switch on top to bottom with a little scatter; leave: rows switch off bottom to top
const Pixels = ({ cells, pal, cell, tIn, tOut }: { cells: Sheet; pal: Pal; cell: number; tIn: number; tOut: number }) => (
  <svg width={cells[0].length * cell} height={16 * cell} viewBox={`0 0 ${cells[0].length} 16`} shapeRendering="crispEdges" style={{ display: "block", overflow: "visible" }}>
    {cells.flatMap((row, y) => row.map((k, x) => {
      const col = pal[k];
      if (!col) return null;
      if (tIn < y * 0.4 + hash(x, y) * 2.2) return null;
      if (tOut >= (15 - y) * 0.25 + hash(y, x) * 1.2) return null;
      return <rect key={`${x}-${y}`} x={x} y={y} width={1.03} height={1.03} fill={col} />;
    }))}
  </svg>
);

// ---- the film
const T = {
  cursorIn: [6, 26], press: 28, cursorOut: [33, 46],
  open: 31,
  states: [31, 96, 160, 220],               // Real camera, Face match, Hidden AI help, Verified
  cursorBack: [250, 264], press2: 266, close: 269, cursorLeave: [273, 292],
};
const STATES: { bg: string; w: number; h: number; pal: Pal; title: string; ox: number }[] = [
  { bg: "#E1EAF4", w: 560, h: 330, pal: BLUE, title: "Real camera", ox: 0 },
  { bg: "#ECE6F4", w: 560, h: 330, pal: LILAC, title: "Face match", ox: 5 },       // the two faces meet 5 cells in
  { bg: "#F3EEDF", w: 560, h: 330, pal: SAND, title: "Hidden AI help", ox: 0 },
  { bg: "#E3EFE7", w: 480, h: 330, pal: GREEN, title: "Verified", ox: 0 },
];
const REST_BG = "#F5F4F1";
// everything on the canvas is laid out at 1x and scaled up together, so the card fills about half the frame.
// 5/3 keeps the pixel art on whole pixels: 12px cells in the card, 8px cells in the badge.
const ZOOM = 5 / 3;
const CELL = 7.2, CELL_BADGE = 4.8, PAD = 40, STEP = 6;
const BADGE = CELL_BADGE * 16;
const NAME_VIS = 262, NAME_W = 320, GAP = 22;
const REST_X = 960 + (NAME_VIS + GAP + BADGE) / 2 - BADGE, REST_Y = 600 - BADGE / 2;    // the badge's top-left at rest

export const VerifiedCallScan = () => {
  const f = useCurrentFrame();
  const S = T.states;
  const sp = (from: number, cfg: { damping: number; stiffness: number; mass: number }) => spring({ frame: f - from, fps: FPS, config: cfg });

  // badge <-> card: springs open with a little overshoot, folds back critically damped so the loop lands still
  const openS = sp(T.open, { damping: 15, stiffness: 170, mass: 0.9 });
  const closeS = sp(T.close, { damping: 24, stiffness: 230, mass: 0.9 });
  const m = f >= 297 ? 0 : openS * (1 - closeS);
  const mc = Math.min(1, Math.max(0, m));

  let cw = STATES[0].w, ch = STATES[0].h;
  for (let i = 1; i < STATES.length; i++) {
    const k = sp(S[i], { damping: 16, stiffness: 180, mass: 0.8 });
    cw += (STATES[i].w - STATES[i - 1].w) * k;
    ch += (STATES[i].h - STATES[i - 1].h) * k;
  }
  const press2 = interpolate(f, [T.press2, T.press2 + 3, T.press2 + 8], [1, 0.975, 1], { ...c, easing: [Easing.linear, out] });
  const w = Math.max(0, cw * m), h = Math.max(0, ch * m);
  const cx = REST_X + BADGE / 2 + (960 - REST_X - BADGE / 2) * mc, cy = 600;
  const left = cx - w / 2, top = cy - h / 2;
  // pixel-stepped corners (10px steps on screen)
  const u = Math.min(STEP, w / 8, h / 8);
  const corner = `polygon(0 ${3 * u}px, ${u}px ${3 * u}px, ${u}px ${u}px, ${3 * u}px ${u}px, ${3 * u}px 0, ${w - 3 * u}px 0, ${w - 3 * u}px ${u}px, ${w - u}px ${u}px, ${w - u}px ${3 * u}px, ${w}px ${3 * u}px, ${w}px ${h - 3 * u}px, ${w - u}px ${h - 3 * u}px, ${w - u}px ${h - u}px, ${w - 3 * u}px ${h - u}px, ${w - 3 * u}px ${h}px, ${3 * u}px ${h}px, ${3 * u}px ${h - u}px, ${u}px ${h - u}px, ${u}px ${h - 3 * u}px, 0 ${h - 3 * u}px)`;

  // one soft full-bleed tint per state, eased over ~10 frames
  let bg = interpolateColors(f, [T.open, T.open + 10], [REST_BG, STATES[0].bg]);
  for (let i = 1; i < STATES.length; i++) bg = interpolateColors(f, [S[i], S[i] + 10], [bg, STATES[i].bg]);
  bg = interpolateColors(f, [T.close, T.close + 12], [bg, REST_BG]);

  // icon slot: the badge's place at rest, the card's top-left when open. A click nudges the badge down one cell.
  const cell = CELL_BADGE + (CELL - CELL_BADGE) * mc;
  const nudge = f >= T.press && f < T.press + 3 ? CELL_BADGE : 0;
  const slotX = REST_X + (left + PAD - REST_X) * mc;
  const slotY = REST_Y + nudge + (top + PAD - REST_Y) * mc;

  const cur = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  const OFF_A = [1300, 1000], BADGE_PT = [REST_X + BADGE / 2 + 8, 600 + 12], OFF_B = [1390, 1010], CARD_PT = [960 + 150, 600 + 30];
  let cp = OFF_A;
  if (f <= T.cursorIn[1]) cp = cur(OFF_A, BADGE_PT, interpolate(f, T.cursorIn, [0, 1], { ...c, easing: out }));
  else if (f < T.cursorBack[0]) cp = cur(BADGE_PT, OFF_B, interpolate(f, T.cursorOut, [0, 1], { ...c, easing: easeIn }));
  else if (f <= T.cursorLeave[0]) cp = cur(OFF_B, CARD_PT, interpolate(f, T.cursorBack, [0, 1], { ...c, easing: out }));
  else cp = cur(CARD_PT, OFF_A, interpolate(f, T.cursorLeave, [0, 1], { ...c, easing: easeIn }));
  const CUR = 92;
  const curPress = interpolate(f, [T.press, T.press + 3, T.press + 7], [1, 0.88, 1], c) * interpolate(f, [T.press2, T.press2 + 3, T.press2 + 7], [1, 0.88, 1], c);

  const textIn = interpolate(f, [T.open + 7, T.open + 16], [0, 1], { ...c, easing: out });
  const textOut = interpolate(f, [T.close - 2, T.close + 2], [0, 1], c);
  const scanning = 1 - interpolate(f, [S[3], S[3] + 5], [0, 1], c);

  // which pixel sheets are on stage (one at a time, plus the badge shield on its way out / back in)
  const icons: { key: string; cells: Sheet; pal: Pal; ox: number; tIn: number; tOut: number }[] = [];
  if (f < T.open + 14) icons.push({ key: "badge", cells: FULL_SHIELD, pal: GREEN, ox: 0, tIn: 99, tOut: f - (T.open + 4) });
  STATES.forEach((s, i) => {
    const start = i === 0 ? T.open + 9 : i === 3 ? S[i] + 3 : S[i] + 5;
    const end = i < 3 ? S[i + 1] : 9999;
    if (f < start || f > end + 6) return;
    const t = f - start, tt = i < 3 ? f - (S[i + 1] - 13) : -1;
    const cells = i === 0 ? webcamSheet(t, tt) : i === 1 ? faceSheet(t, tt) : i === 2 ? windowsSheet(t, tt) : shieldSheet(t);
    icons.push({ key: s.title, cells, pal: s.pal, ox: s.ox, tIn: i === 3 ? 99 : t, tOut: f - end });
  });

  return (
    <AbsoluteFill style={{ backgroundColor: bg, fontFamily: FONT, fontWeight: 500, color: INK }}>
     <AbsoluteFill style={{ scale: String(ZOOM), transformOrigin: "960px 600px" }}>
      {/* the name rides on the card's left edge and gives it the stage */}
      <div style={{ position: "absolute", left: REST_X + (left - REST_X) * mc - GAP - NAME_W, top: 600 - 40, width: NAME_W, height: 80, lineHeight: "80px", textAlign: "right",
        fontSize: 56, letterSpacing: "-0.025em", whiteSpace: "nowrap", opacity: 1 - interpolate(mc, [0, 0.4], [0, 1], c) }}>Alex Chen</div>

      <div style={{ position: "absolute", left, top, width: w, height: h, backgroundColor: "#fff", clipPath: corner, scale: String(press2) }}>
        <div style={{ position: "absolute", left: PAD, bottom: 34, whiteSpace: "nowrap", opacity: textIn * (1 - textOut) }}>
          {/* the header stays put while the states change */}
          <div style={{ fontSize: 24, lineHeight: "32px", letterSpacing: "-0.01em", color: "rgba(24,23,21,0.55)", marginBottom: 2, translate: `0px ${(1 - textIn) * 14}px` }}>
            Verified Call<span style={{ opacity: scanning }}> · Scanning for</span>
          </div>
          <div style={{ position: "relative", height: 64 }}>
            {STATES.map((s, i) => {
              const start = i === 0 ? T.open + 7 : S[i] + 6;
              const a = interpolate(f, [start, start + 9], [0, 1], { ...c, easing: out });
              const z = i < 3 ? interpolate(f, [S[i + 1], S[i + 1] + 5], [0, 1], { ...c, easing: easeIn }) : 0;
              if (a <= 0 || z >= 1) return null;
              return (
                <div key={i} style={{ position: "absolute", left: 0, top: 0, fontSize: 56, lineHeight: "64px", letterSpacing: "-0.028em",
                  color: i === 3 ? VC_GREEN : INK, opacity: a * (1 - z), translate: `0px ${(1 - a) * 22 - z * 18}px` }}>{s.title}</div>
              );
            })}
          </div>
        </div>
      </div>

      {icons.map((ic) => (
        <div key={ic.key} style={{ position: "absolute", left: slotX - ic.ox * cell * mc, top: slotY }}>
          <Pixels cells={ic.cells} pal={ic.pal} cell={cell} tIn={ic.tIn} tOut={ic.tOut} />
        </div>
      ))}

      <Img src={staticFile("cursor.png")} style={{ position: "absolute", width: CUR, height: CUR, left: cp[0] - CUR * 0.2, top: cp[1] - CUR * 0.1,
        scale: String(curPress), transformOrigin: "20% 10%" }} />
     </AbsoluteFill>
    </AbsoluteFill>
  );
};
