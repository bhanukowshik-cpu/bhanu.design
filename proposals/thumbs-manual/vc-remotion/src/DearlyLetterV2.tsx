import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";
import GLYPHS from "./dearly-glyphs.json";

// Dearly, rendered with Dearly's own system (source: ~/Desktop/Dearly V2/Dearly, folder/src):
//  - letter text = Bhanu's hand-drawn glyph SVGs, drawn stroke by stroke exactly like GlyphChar.jsx
//    (0.18s per stroke, 0.09s stagger, cubic-bezier(.25,.46,.45,.94)); metrics from typographyMetadata.js
//  - postcard paper 3:2, #FAFAF8, deckle clip-path, 1px ruler on the baselines (PaperCanvas)
//  - pink marker highlight (PaperCanvas .highlightPink), bulb sticker with the app's spring (600/42)
//  - polaroid frame (#F2F2F2, 5/5/20/5 padding, Caveat caption) with the conference photo from the
//    designed "conference" letter; voice pill = VoiceNoteRenderer (wobbly card, dots waveform, #F58A47)
// Everything is laid out at the app's reference paper (760 x 506.7, content 656) and scaled up.
loadFont({ family: "Caveat", url: staticFile("caveat.ttf"), weight: "400 700" });

type G = { b: { x: number; y: number; w: number; h: number }; lens: number[]; sws: number[]; inner: string; attrs: string };
const GL = GLYPHS as unknown as Record<string, G>;

const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const pen = Easing.bezier(0.25, 0.46, 0.45, 0.94);
export const DEARLY2_DUR = 360;

// ── reference paper ───────────────────────────────────────────────────────
const RW = 760, RH = 760 / 1.5, PAD_X = 52, PAD_T = 32, CW = 656;
const PW = 1260, K = PW / RW, ROT = -1.8, CX = 960, CY = 596;
const INK = "#252525", ACCENT = "#F58A47", ACCENT_FADE = "rgba(245, 138, 71, 0.28)";

const CLASS: Record<string, string> = { i: "n", l: "n", j: "n", t: "n", f: "n", r: "n", I: "n", J: "n", T: "n", F: "n",
  o: "r", c: "r", e: "r", a: "r", d: "r", g: "r", q: "r", s: "r", u: "r", O: "r", C: "r", G: "r", Q: "r", S: "r", U: "r",
  m: "w", w: "w", M: "w", W: "w" };
const BEAR: Record<string, [number, number]> = { n: [0.036, 0.045], r: [0.045, 0.063], w: [0.054, 0.081], d: [0.045, 0.072] };

type Tier = { fs: number; lh: number; sm: number; sw: number };
const GREET: Tier = { fs: 34, lh: 51, sm: 1, sw: 1 };          // GREETING_DESKTOP_PX.md, lineHeight 1.5, no size stroke boost
const BODY: Tier = { fs: 30, lh: 36, sm: 0.95, sw: 1.325 };    // 'lg': 30px, 36px leading, spacing x0.95, stroke x1.325

const adv = (ch: string, t: Tier) => {
  const g = GL[ch];
  if (!g) return t.fs * 1.12;                                     // emoji fallback span
  const [l, r] = BEAR[CLASS[ch] ?? "d"];
  return g.b.w * (t.fs / 85) + (l + r) * t.fs * t.sm;
};

// ── the letter (the designed "conference" letter from Dearly's landing page) ─
const GREETING = "Hi Sarah,";
const BODY_TEXT =
  "Still thinking about what you said in that last session. The kind of thing that sounds simple but takes years to actually mean. I wanted to say something [more than \"great talk\"]\n\nI'll be in SF next week. ✈️ Do you have some time in your calendar to catch up?\n\n- Claire";

type Item = { ch: string; x: number; top: number; w: number; t: Tier; hl: boolean; idx: number };
const ITEMS: Item[] = [];
const HL_RUNS: { line: number; x0: number; x1: number; top: number; idx1: number }[] = [];
{
  let idx = 0;
  // greeting line
  let x = 0;
  for (const ch of GREETING) {
    if (ch === " ") { x += GREET.fs * 0.44; continue; }
    ITEMS.push({ ch, x, top: PAD_T + GREET.lh - GREET.fs, w: adv(ch, GREET), t: GREET, hl: false, idx: idx++ });
    x += adv(ch, GREET) + GREET.fs * 0.0569;
  }
  // body, word-wrapped at the content width
  const top0 = PAD_T + GREET.lh + 12;
  let line = 0; x = 0; let inHl = false;
  const ws = BODY.fs * 0.44 * BODY.sm, gap = BODY.fs * 0.0569 * BODY.sm;
  const tokens = BODY_TEXT.match(/\n|[^\s]+| /gu) ?? [];
  let run: { line: number; x0: number; x1: number; top: number; idx1: number } | null = null;
  for (const tok of tokens) {
    if (tok === "\n") { line++; x = 0; continue; }
    if (tok === " ") { if (x > 0) x += ws; continue; }
    const chars = Array.from(tok.replace("✈️", "✈"));
    const plain = chars.filter((ch) => ch !== "[" && ch !== "]");
    const wW = plain.reduce((s, ch) => s + adv(ch, BODY) + gap, 0) + (chars.includes("[") ? 5 : 0) + (chars.includes("]") ? 5 : 0);
    if (x > 0 && x + wW > CW) {
      if (run) { HL_RUNS.push(run); run = { line: line + 1, x0: 0, x1: 0, top: 0, idx1: 0 }; }
      line++; x = 0;
    }
    const top = top0 + line * BODY.lh;
    for (const ch of chars) {
      if (ch === "[") { inHl = true; x += 5; run = { line, x0: x - 8, x1: x, top, idx1: idx }; continue; }
      if (ch === "]") { inHl = false; if (run) { run.x1 = x - gap + 8; run.top = top; run.idx1 = idx; HL_RUNS.push(run); run = null; } x += 5; continue; }
      if (run && run.top === 0) { run.top = top; run.x0 = x - 8; }
      ITEMS.push({ ch, x, top: top + BODY.lh - BODY.fs, w: adv(ch, BODY), t: BODY, hl: inHl, idx: idx++ });
      x += adv(ch, BODY) + gap;
      if (run) run.x1 = x - gap + 8;
    }
  }
}
const N = ITEMS.length;

// ── timeline ──────────────────────────────────────────────────────────────
const W0 = 14, CPF = 1.9;                                          // write start, characters per frame
const startOf = (i: number) => W0 + i / CPF + (i >= GREETING.replace(/ /g, "").length ? 8 : 0);
const WRITE_END = startOf(N - 1) + 12;                             // ~165
const T = {
  sticker: WRITE_END - 30,
  grab: [WRITE_END - 8, WRITE_END + 22], settle: WRITE_END + 22,  // cursor carries the polaroid in
  pill: WRITE_END + 40, click: WRITE_END + 74, play: [WRITE_END + 77, WRITE_END + 140],
  lift: [310, 330], back: [328, 359],
};

// photo + sticker + pill placement (reference px)
const PHOTO = { cx: 610, cy: 428, w: 180, rot: 7 };
const STICK = { cx: 640, cy: 52, s: 78, rot: 6 };
const PILL = { cx: 300, cy: 0, w: 200 };
const PILL_H = PILL.w / 3.1;

const toFrame = (x: number, y: number): [number, number] => {
  const dx = (x - RW / 2) * K, dy = (y - RH / 2) * K, a = (ROT * Math.PI) / 180;
  return [CX + dx * Math.cos(a) - dy * Math.sin(a), CY + dx * Math.sin(a) + dy * Math.cos(a)];
};

const DECKLE = "polygon(0% 0.28%,3.5% 0%,6% 0.39%,9.5% 0.06%,13% 0.44%,16% 0.11%,19.5% 0.33%,23% 0%,26.5% 0.39%,30% 0.11%,33% 0.28%,37% 0%,40.5% 0.33%,44% 0.06%,47.5% 0.39%,51% 0.11%,54.5% 0.28%,58% 0%,61.5% 0.33%,65% 0.06%,68% 0.28%,72% 0%,75.5% 0.33%,79% 0.11%,82.5% 0.28%,86% 0%,89.5% 0.33%,93% 0.06%,96.5% 0.28%,100% 0.11%,99.84% 5%,100% 10%,99.73% 15%,100% 20%,99.84% 25%,100% 30%,99.67% 35%,100% 40%,99.84% 45%,100% 50%,99.73% 55%,100% 60%,99.78% 65%,100% 70%,99.67% 75%,100% 80%,99.84% 85%,100% 90%,99.73% 95%,100% 98%,96.5% 99.89%,93% 100%,89.5% 99.72%,86% 100%,82.5% 99.83%,79% 100%,75.5% 99.67%,72% 100%,68% 99.83%,65% 100%,61.5% 99.72%,58% 100%,54.5% 99.83%,51% 100%,47.5% 99.67%,44% 100%,40.5% 99.83%,37% 100%,33% 99.72%,30% 100%,26.5% 99.83%,23% 100%,19.5% 99.67%,16% 100%,13% 99.83%,9.5% 100%,6% 99.72%,3.5% 100%,0% 99.83%,0.22% 95%,0% 90%,0.28% 85%,0% 80%,0.22% 75%,0% 70%,0.28% 65%,0% 60%,0.22% 55%,0% 50%,0.28% 45%,0% 40%,0.22% 35%,0% 30%,0.28% 25%,0% 20%,0.22% 15%,0% 10%,0.28% 5%)";
const HL_CAP_L = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='40' viewBox='0 0 20 40' preserveAspectRatio='none'%3E%3Cpath d='M20,2 A18,18 0 0 0 20,38 Z' fill='rgba(255,130,160,0.50)'/%3E%3C/svg%3E\")";
const HL_CAP_R = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='40' viewBox='0 0 20 40' preserveAspectRatio='none'%3E%3Cpath d='M0,2 A18,18 0 0 1 0,38 Z' fill='rgba(255,130,160,0.50)'/%3E%3C/svg%3E\")";
const HL_BAND = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='210' height='40' viewBox='0 0 210 40' preserveAspectRatio='none'%3E%3Cpath d='M0,4 C16,1 33,7 50,3.5 C68,1.4 86,6.6 108,4.2 C128,1.3 148,7 170,3.2 C188,1.6 200,6.4 210,4 L210,36 C200,39.4 188,34 170,37 C148,39.6 128,33.8 108,36.4 C86,39.2 68,34.4 50,37 C33,39.4 16,34.2 0,36 Z' fill='rgba(255,130,160,0.50)'/%3E%3C/svg%3E\")";

// VoiceWaveform 'dots' variant (jitterFor + pow 0.55), 18 bars
const jit = (i: number) => {
  const fr = (v: number) => v - Math.floor(v);
  return { x: fr(Math.sin(i * 12.9898) * 43758.5453) - 0.5, y: fr(Math.sin(i * 78.233) * 23421.6311) - 0.5,
    size: 0.92 + fr(Math.sin(i * 39.346) * 11337.2113) * 0.16, rot: fr(Math.sin(i * 91.7777) * 19874.4521) - 0.5 };
};
const WAVE = [0.08, 0.14, 0.1, 0.22, 0.12, 0.3, 0.86, 1, 0.72, 0.94, 0.5, 0.18, 0.12, 0.2, 0.1, 0.08, 0.14, 0.06];

const Glyph = ({ it, f }: { it: Item; f: number }) => {
  const g = GL[it.ch];
  const t0 = startOf(it.idx);
  if (!g) {
    const o = interpolate(f, [t0, t0 + 6], [0, 1], c);
    return <span style={{ position: "absolute", left: it.x, top: it.top - 2, fontSize: it.t.fs * 0.92, lineHeight: 1, opacity: o, scale: String(0.6 + 0.4 * o) }}>✈️</span>;
  }
  const s = it.t.fs / 85;
  const [l, r] = BEAR[CLASS[it.ch] ?? "d"];
  const lu = (l * it.t.fs * it.t.sm) / s, ru = (r * it.t.fs * it.t.sm) / s;
  let html = g.inner;
  g.lens.forEach((len, i) => {
    const a = t0 + i * 2.7;                                              // 0.09s stagger
    const p = interpolate(f, [a, a + 5.4], [0, 1], { ...c, easing: pen }); // 0.18s draw
    html = html.replace(`__DO${i}__`, (len * (1 - p)).toFixed(2)).replace(`__SW${i}__`, (g.sws[i] * it.t.sw).toFixed(3));
  });
  if (f < t0) return null;
  return (
    <svg viewBox={`${g.b.x - lu} 20 ${g.b.w + lu + ru} 85`} width={it.w} height={it.t.fs} preserveAspectRatio="xMinYMid meet" overflow="visible"
      style={{ position: "absolute", left: it.x, top: it.top, color: INK, overflow: "visible" }}
      dangerouslySetInnerHTML={{ __html: `<g style="${g.attrs}">${html}</g>` }} />
  );
};

export const DearlyLetterV2 = () => {
  const f = useCurrentFrame();
  const loop = (f / DEARLY2_DUR) * Math.PI * 2;

  // the sent letter floats off into the sky; a fresh sheet settles (frame 359 == frame 0)
  const lift = interpolate(f, T.lift, [0, 1], { ...c, easing: Easing.bezier(0.5, 0, 0.75, 0) });
  const back = interpolate(f, T.back, [0, 1], { ...c, easing: out });
  const fresh = f >= T.back[0];
  // no fade, no blur: the sent letter is whisked up and out of frame, a fresh sheet slides up from below and settles
  const pO = 1;
  const pT = fresh ? `0px ${1300 * (1 - back)}px` : `0px ${-1400 * lift}px`;
  const pS = 1;
  const pR = fresh ? ROT + 2.5 * (1 - back) : ROT + 5 * lift;

  // signature line (last body line) → pill sits to its right
  const sig = ITEMS[N - 1];
  const pillCy = sig.top + BODY.fs * 0.62;
  const pillCx = PILL.cx;

  // sticker: framer spring stiffness 600 / damping 42 from scale 0
  const stk = spring({ frame: f - T.sticker, fps: 30, config: { stiffness: 600, damping: 42, mass: 1 } });

  // polaroid carried in by the cursor, then set down
  const carry = interpolate(f, T.grab, [0, 1], { ...c, easing: inOut });
  const down = interpolate(f, [T.settle, T.settle + 8], [0, 1], { ...c, easing: out });
  const phX = PHOTO.cx + 420 * (1 - carry), phY = PHOTO.cy + 70 * (1 - carry);
  const phRot = PHOTO.rot + 9 * (1 - carry);
  const phLift = 1 - down;                                     // 1 while held, 0 once placed
  const phO = interpolate(f, [T.grab[0], T.grab[0] + 6], [0, 1], c);

  // voice pill: stamped on, bars rise; click plays it (played bars dim, like the app)
  const pillIn = interpolate(f, [T.pill, T.pill + 10], [0, 1], { ...c, easing: out });
  const play = interpolate(f, T.play, [0, 1], c);
  const playing = f >= T.play[0] && f < T.play[1];

  // cursor path (frame coordinates)
  const [phFx, phFy] = toFrame(phX + 20, phY + 10);
  const [plFx, plFy] = toFrame(pillCx - PILL.w / 2 + PILL.w * 0.06 + 11, pillCy);
  const cur = (() => {
    if (f < T.grab[0] - 14) return [2400, 760];
    if (f < T.grab[0]) { const e = interpolate(f, [T.grab[0] - 14, T.grab[0]], [0, 1], { ...c, easing: out }); const [sx, sy] = toFrame(PHOTO.cx + 440, PHOTO.cy + 80); return [2400 + (sx - 2400) * e, 760 + (sy - 760) * e]; }
    if (f <= T.settle + 4) return [phFx, phFy];
    if (f <= T.click) { const e = interpolate(f, [T.settle + 10, T.click - 4], [0, 1], { ...c, easing: inOut }); return [phFx + (plFx - phFx) * e, phFy + (plFy - phFy) * e]; }
    const e = interpolate(f, [T.click + 26, T.click + 60], [0, 1], { ...c, easing: Easing.bezier(0.5, 0, 0.75, 0) });
    return [plFx + (2400 - plFx) * e, plFy + (1700 - plFy) * e];
  })();
  const press = (k: number) => (f >= k && f < k + 7 ? interpolate(f, [k, k + 2, k + 7], [1, 0.86, 1], c) : 1);
  const held = f >= T.grab[0] && f <= T.settle + 2;
  const curS = held ? 0.9 : press(T.click) * press(T.settle);

  const sentDone = !fresh;
  return (
    <AbsoluteFill style={{ background: "#4F93E6", overflow: "hidden" }}>
      {/* Dearly's own sky (Intro Updated.mp4), drifting */}
      <Img src={staticFile("dearly-sky.jpg")} style={{ position: "absolute", left: -120, top: -80, width: 2160, height: 1360, objectFit: "cover",
        translate: `${40 * Math.sin(loop)}px ${14 * Math.cos(loop)}px`, scale: String(1.04 + 0.02 * Math.sin(loop + 1)) }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,255,255,0.05), rgba(10,40,100,0.14))" }} />
      <AbsoluteFill style={{ scale: "0.8" }}>

      {/* paper wrapper (drop shadows as PaperCanvas .paperWrap) */}
      <div style={{ position: "absolute", left: CX - RW / 2, top: CY - RH / 2, width: RW, height: RH, scale: String(K * pS), rotate: `${pR}deg`, translate: pT, opacity: pO,
        filter: `drop-shadow(0 2px 8px rgba(0,0,0,0.12)) drop-shadow(0 14px 44px rgba(0,0,0,0.20)) drop-shadow(0 36px 88px rgba(0,0,0,0.14))` }}>
        <div style={{ position: "absolute", inset: 0, background: "#FAFAF8", clipPath: DECKLE }}>
          {/* ruler: 1px rule on each body baseline */}
          <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(to bottom, rgba(37,37,37,0.09) 0px, rgba(37,37,37,0.09) 1px, transparent 1px, transparent ${BODY.lh}px)`,
            backgroundPositionY: `${(PAD_T + GREET.lh + 12 + BODY.lh - BODY.fs + BODY.fs * (60 / 85) + 3) % BODY.lh}px` }} />
          {sentDone && (
            <div style={{ position: "absolute", left: PAD_X, top: 0, width: CW, height: RH }}>
              {HL_RUNS.map((r, i) => {
                const w = r.x1 - r.x0;
                const p = interpolate(f, [startOf(r.idx1) + 4, startOf(r.idx1) + 14], [0, 1], { ...c, easing: inOut });
                return (
                  <div key={i} style={{ position: "absolute", left: r.x0, top: r.top, width: w, height: BODY.lh, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
                    backgroundImage: `${HL_CAP_L}, ${HL_CAP_R}, ${HL_BAND}`, backgroundRepeat: "no-repeat, no-repeat, repeat-x",
                    backgroundPosition: "left 66%, right 66%, 8px 66%", backgroundSize: `8px 64%, 8px 64%, 210px 64%`,
                    backgroundClip: "border-box", WebkitMaskImage: undefined }}>
                    <div style={{ position: "absolute", left: 8, right: 8, top: 0, bottom: 0 }} />
                  </div>
                );
              })}
              {ITEMS.map((it, i) => <Glyph key={i} it={it} f={f} />)}
            </div>
          )}
        </div>

        {sentDone && (
          <>
            {/* bulb sticker (assets/stickers/business/idea.svg) */}
            <Img src={staticFile("dearly-idea.svg")} style={{ position: "absolute", left: STICK.cx - STICK.s / 2, top: STICK.cy - STICK.s / 2, width: STICK.s, height: STICK.s,
              scale: String(stk), rotate: `${STICK.rot}deg`, opacity: f >= T.sticker ? 1 : 0 }} />

            {/* voice note pill (VoiceNoteRenderer) */}
            <div style={{ position: "absolute", left: pillCx - PILL.w / 2, top: pillCy - PILL_H / 2, width: PILL.w, height: PILL_H, rotate: "-2deg",
              opacity: pillIn, scale: String(0.86 + 0.14 * pillIn), display: "flex", alignItems: "center", gap: PILL.w * 0.03, padding: `0 ${PILL.w * 0.06}px`, boxSizing: "border-box" }}>
              <svg viewBox="0 0 200 60" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                <path d="M 5,7 C 60,3 140,5 195,6 C 198,20 199,40 195,54 C 140,58 60,56 5,55 C 2,40 1,20 5,7 Z" fill="#FFFBF2" stroke="rgba(60,40,20,0.12)" strokeWidth="0.6" />
              </svg>
              <div style={{ position: "relative", width: PILL.w * 0.12, height: PILL.w * 0.12, color: ACCENT, scale: String(press(T.click)) }}>
                {playing ? (
                  <svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M 8 4.5 C 7.6 4.7 7.5 5.4 7.5 6.1 L 7.55 17.8 C 7.55 18.5 7.7 19.2 8 19.4 C 8.4 19.6 9.1 19.5 9.4 19.2 C 9.7 18.9 9.7 18.2 9.7 17.5 L 9.55 6.2 C 9.55 5.5 9.5 4.8 9.2 4.5 C 8.9 4.3 8.4 4.3 8 4.5 Z" fill="currentColor" stroke="currentColor" strokeWidth="0.6" strokeLinejoin="round" /><path d="M 14.7 4.5 C 14.3 4.7 14.25 5.4 14.25 6.1 L 14.3 17.8 C 14.3 18.5 14.4 19.2 14.7 19.4 C 15.1 19.6 15.8 19.5 16.1 19.2 C 16.4 18.9 16.4 18.2 16.4 17.5 L 16.3 6.2 C 16.3 5.5 16.2 4.8 15.9 4.5 C 15.6 4.3 15.1 4.3 14.7 4.5 Z" fill="currentColor" stroke="currentColor" strokeWidth="0.6" strokeLinejoin="round" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M 6.5 4.2 C 6.2 4.7 6.1 5.4 6.05 6.1 L 5.95 17.6 C 5.95 18.4 6.05 19.2 6.6 19.6 C 7.05 19.95 7.7 19.85 8.3 19.55 L 18.6 13.05 C 19.2 12.65 19.25 11.65 18.6 11.2 L 8.2 4.45 C 7.6 4.05 6.95 3.9 6.5 4.2 Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" strokeLinecap="round" /></svg>
                )}
              </div>
              <div style={{ position: "relative", flex: 1, height: PILL.w * 0.16 }}>
                <svg viewBox={`0 0 100 ${PILL.w * 0.16}`} preserveAspectRatio="none" width="100%" height="100%" overflow="visible">
                  {WAVE.map((v, i) => {
                    const hgt = PILL.w * 0.16, cell = 100 / 18, j = jit(i);
                    const grow = interpolate(f, [T.pill + 4 + i * 0.8, T.pill + 12 + i * 0.8], [0, 1], { ...c, easing: out });
                    const live = playing ? 0.75 + 0.25 * Math.abs(Math.sin(f * 0.6 + i)) : 1;
                    const bh = Math.max(2, Math.pow(v, 0.55) * (hgt - 2) * j.size) * grow * (Math.abs((i + 0.5) / 18 - play) < 0.07 && playing ? live : 1);
                    const bw = Math.max(2, Math.min(4.6, cell * 0.45)) * (0.92 + Math.abs(j.size - 1) * 0.6);
                    const cx = (i + 0.5) * cell + j.x * cell * 0.1, cy = hgt / 2 + j.y * 1.2;
                    const played = play > 0 && (i + 0.5) / 18 <= play;
                    return <rect key={i} x={cx - bw / 2} y={cy - bh / 2} width={bw} height={Math.max(0, bh)} rx={bw / 2} fill={played ? ACCENT_FADE : ACCENT}
                      transform={`rotate(${((j.rot * 0.085 * 180) / Math.PI).toFixed(2)} ${cx} ${cy})`} />;
                  })}
                </svg>
              </div>
              <span style={{ position: "relative", fontFamily: "Caveat", fontWeight: 700, fontSize: PILL.w * 0.1, color: ACCENT, letterSpacing: 0.5, lineHeight: 1, paddingLeft: 4 }}>
                {playing ? `0:0${Math.min(8, Math.floor(play * 8))}` : "0:08"}
              </span>
            </div>

            {/* polaroid (MediaFrameRenderer frame_polaroid) */}
            <div style={{ position: "absolute", left: phX - PHOTO.w / 2, top: phY - (PHOTO.w * 0.25 + (PHOTO.w * 0.9) / 1.93) / 2, width: PHOTO.w, opacity: phO,
              rotate: `${phRot}deg`, scale: String(1 + 0.06 * phLift), background: "#F2F2F2", borderRadius: 10, padding: `${PHOTO.w * 0.05}px ${PHOTO.w * 0.05}px ${PHOTO.w * 0.2}px`, boxSizing: "border-box",
              boxShadow: `0 ${2 + 16 * phLift}px ${6 + 30 * phLift}px rgba(0,0,0,${0.1 + 0.12 * phLift})` }}>
              <div style={{ width: "100%", aspectRatio: "1.93", borderRadius: 10, overflow: "hidden" }}>
                <Img src={staticFile("dearly-talk.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ position: "absolute", left: "5%", right: "5%", bottom: 0, height: PHOTO.w * 0.2, display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "Caveat", fontWeight: 600, fontSize: PHOTO.w * 0.12, color: "rgba(36,32,28,0.88)", lineHeight: 1 }}>You did magic</div>
            </div>
          </>
        )}
      </div>

      {f > T.click && f < T.click + 16 && (() => {
        const r = interpolate(f, [T.click, T.click + 16], [0, 1], { ...c, easing: out });
        return <div style={{ position: "absolute", left: plFx - 36 * r, top: plFy - 36 * r, width: 72 * r, height: 72 * r, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.95)", opacity: 1 - r }} />;
      })()}
      <Img src={staticFile("cursor.png")} style={{ position: "absolute", width: 96, height: 96, left: cur[0] - 19, top: cur[1] - 10, scale: String(curS), transformOrigin: "20% 10%" }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
