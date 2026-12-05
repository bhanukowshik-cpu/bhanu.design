import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

// the dashboard's own faces: Nunito for the UI, Instrument Serif italic for "Lucy,"
loadFont({ family: "Nunito", url: staticFile("nunito.woff2"), weight: "200 1000" });
loadFont({ family: "Instrument Serif", url: staticFile("instrument-serif-italic.woff2"), style: "italic", weight: "400" });

const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const pop = Easing.spring({ damping: 12 });
export const ANALYTICS_DUR = 300;

const CARD = { x: 160, y: 110, w: 1600, h: 980 };
const GREEN = "#036E4D", TITLE = "#0E6B4E", INK = "#262626", MUTE = "#8C8C8C", REDNAME = "#EE5E66";
const COL: Record<string, string> = { B: "#8CB2FF", G: "#B1D95C", Y: "#FFC749", R: "#FB7576", P: "#FFEEF1", W: "#FFFFFF" };

// the film's own rows (Product Videos/ET Analytics.mp4, 0:01); lower-case = the folded-corner bite
const ROWS = [
  { s: "Leo Smith", l: "Sum Mixed, Sum Not", b: "yBYRr W GP", t: "4 min", red: false },
  { s: "Maya Becker", l: "(G)G2M3L20-Count Up, Co…", b: "rrrrRYRBBWWW", t: "1 hr 4 min", red: true },
  { s: "Noah Noalan", l: "(G)G2M4L11-Act. Subtract.", b: "BByRGBWW", t: "16 min", red: false },
  { s: "Zane Carpenter", l: "(G)G2M4L6-Bundle Up!", b: "RRYRRRRRRWW", t: "45 min", red: true },
];
const STATS = [
  { k: "Total Students", v: "27", d: "", up: "45%", good: true },
  { k: "Lessons Started", v: "23", d: " / 45", up: "90%", good: true },
  { k: "Lessons Completed", v: "12", d: " / 23", up: "45%", good: false },
  { k: "Avg Completion", v: "72%", d: "", up: "45%", good: true },
  { k: "Avg Time Spent", v: "15 min", d: "", up: "45%", good: true },
];
const LEGEND: [string, string][] = [["B", "Flawless"], ["G", "Low"], ["Y", "Medium"], ["R", "High"], ["L", "Currently Learning"], ["P", "Incomplete"]];

const ROW_Y = (r: number) => 618 + r * 86;
const BX = (i: number) => 640 + i * 52;
const BW = 40, BH = 36;
// hover target: Leo's first bite (the one the film hovers)
const TX = BX(0) + BW / 2, TY = ROW_Y(0) + 46;
const SX = CARD.x + TX, SY = CARD.y + TY;

const T = { fill0: 16, drain0: 262, curIn: [112, 146], zoom: [138, 172], tip: 160, tipOut: 232, unzoom: [236, 262], curOut: [236, 262] };

const Bite = ({ k, x, y, f, r, i, n }: { k: string; x: number; y: number; f: number; r: number; i: number; n: number }) => {
  if (k === " ") return null;
  const up = k.toUpperCase(), fold = k !== up && up !== "W";
  const fillAt = T.fill0 + r * 7 + i * 5;
  const drainAt = T.drain0 + (n - 1 - i) * 2 + r * 2;
  const on = interpolate(f, [fillAt, fillAt + 10], [0, 1], { ...c, easing: pop }) * interpolate(f, [drainAt, drainAt + 8], [1, 0], { ...c, easing: inOut });
  const base = up === "W" || up === "P";
  return (
    <div style={{ position: "absolute", left: x, top: y, width: BW, height: BH }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 9, border: "2px solid #EFEFEF" }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: 9, background: COL[up], opacity: Math.min(1, on * 1.4), scale: String(0.55 + 0.45 * on),
        border: base ? `2px solid ${up === "P" ? "#F6C9D3" : "#E2E2E2"}` : undefined,
        clipPath: fold ? "polygon(0 0, 62% 0, 100% 42%, 100% 100%, 0 100%)" : undefined }} />
      {fold && <div style={{ position: "absolute", right: 0, top: 0, width: 16, height: 16, opacity: on,
        background: up === "R" ? "#D94A50" : "#E0A21F", clipPath: "polygon(0 0, 100% 100%, 0 100%)", borderRadius: "0 0 0 3px" }} />}
    </div>
  );
};

export const EtAnalytics = () => {
  const f = useCurrentFrame();
  const loop = (f / ANALYTICS_DUR) * Math.PI * 2;
  const zoom = interpolate(f, T.zoom, [0, 1], { ...c, easing: inOut }) * interpolate(f, T.unzoom, [1, 0], { ...c, easing: inOut });
  const S = 1 + 0.22 * zoom;
  const tip = interpolate(f, [T.tip, T.tip + 12], [0, 1], { ...c, easing: pop }) * interpolate(f, [T.tipOut, T.tipOut + 8], [1, 0], { ...c, easing: inOut });
  const hover = interpolate(f, [T.curIn[1] - 4, T.curIn[1] + 4], [0, 1], c) * interpolate(f, [T.tipOut, T.tipOut + 10], [1, 0], c);

  const cur = (() => {
    if (f <= T.curIn[0] || f >= T.curOut[1]) return null;
    if (f <= T.curIn[1]) { const e = interpolate(f, T.curIn, [0, 1], { ...c, easing: inOut }); return [1980 + (SX + 6 - 1980) * e, 1290 + (SY + 4 - 1290) * e]; }
    if (f < T.curOut[0]) return [SX + 6, SY + 4];
    const e = interpolate(f, T.curOut, [0, 1], { ...c, easing: inOut }); return [SX + 6 + (2000 - SX) * e, SY + 4 + (1300 - SY) * e];
  })();

  return (
    <AbsoluteFill style={{ background: "#E4ECE6", overflow: "hidden", fontFamily: "Nunito" }}>
      {/* field: the data itself, defocused and drifting */}
      {Array.from({ length: 22 }).map((_, i) => {
        const k = "BGYRBGYR"[i % 8];
        const x = ((i * 397) % 2100) - 90 + 60 * Math.sin(loop + i);
        const y = ((i * 263) % 1350) - 75 + 40 * Math.cos(loop + i * 0.7);
        const s = 90 + (i * 37) % 120;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s * 0.9, borderRadius: s * 0.22, background: COL[k], opacity: 0.22, filter: "blur(26px)" }} />;
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(228,236,230,0.2), rgba(214,226,218,0.85))" }} />

      <AbsoluteFill style={{ transformOrigin: `${SX}px ${SY}px`, scale: String(S) }}>
        <div style={{ position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, background: "#fff", borderRadius: 30,
          boxShadow: "0 30px 80px rgba(20,60,40,0.16)", overflow: "hidden" }}>
          {/* header */}
          <div style={{ position: "absolute", left: 24, right: 24, top: 24, height: 112, borderRadius: 22, background: GREEN, display: "flex", alignItems: "center", padding: "0 40px", color: "#fff" }}>
            <span style={{ fontWeight: 700, fontSize: 46 }}>Hey&nbsp;</span>
            <span style={{ fontFamily: "Instrument Serif", fontStyle: "italic", fontSize: 54 }}>Lucy,</span>
            <div style={{ flex: 1 }} />
            {["Analytics", "Usage Control", "Exit Dashboard"].map((t, i) => (
              <div key={t} style={{ marginLeft: 14, padding: "12px 22px", borderRadius: 14, fontWeight: 700, fontSize: 24,
                background: i === 0 ? "rgba(255,255,255,0.18)" : "transparent", border: i === 0 ? "none" : "1.5px solid rgba(255,255,255,0.18)" }}>{t}</div>
            ))}
          </div>
          {/* overview */}
          <div style={{ position: "absolute", left: 56, top: 172, fontWeight: 800, fontSize: 32, color: TITLE }}>Overview</div>
          {STATS.map((s, i) => (
            <div key={s.k} style={{ position: "absolute", left: 56 + i * 302, top: 232, width: 270 }}>
              <div style={{ fontWeight: 500, fontSize: 22, color: MUTE }}>{s.k}</div>
              <div style={{ display: "flex", alignItems: "baseline", marginTop: 10 }}>
                <span style={{ fontWeight: 800, fontSize: 44, color: INK }}>{s.v}</span>
                <span style={{ fontWeight: 600, fontSize: 26, color: "#5A5A5A" }}>{s.d}</span>
                <div style={{ flex: 1 }} />
                <span style={{ fontWeight: 700, fontSize: 18, padding: "4px 10px", borderRadius: 8, color: s.good ? "#4E9A2E" : "#D9534F", background: s.good ? "#E3F2D6" : "#FDE4E4" }}>↑ {s.up}</span>
              </div>
            </div>
          ))}
          {/* lesson mastery */}
          <div style={{ position: "absolute", left: 56, top: 380, fontWeight: 800, fontSize: 32, color: TITLE }}>Lesson Mastery</div>
          <div style={{ position: "absolute", left: 56, top: 436, display: "flex", alignItems: "center", gap: 14, fontWeight: 600, fontSize: 21, color: "#3A3A3A" }}>
            <span style={{ color: MUTE, fontWeight: 500, marginRight: 4 }}>Scaffolding levels:</span>
            {LEGEND.map(([k, t]) => (
              <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 10, marginRight: 14 }}>
                <span style={{ width: 30, height: 28, borderRadius: 8, background: k === "L" ? "#ECDDFF" : COL[k], border: k === "P" ? "2px solid #F6C9D3" : undefined }} />{t}
              </span>
            ))}
          </div>
          {/* table */}
          <div style={{ position: "absolute", left: 24, right: 24, top: 500, bottom: 24, borderRadius: 20, border: "1.5px solid #F0F0F0" }} />
          <div style={{ position: "absolute", left: 56, top: 540, fontWeight: 700, fontSize: 23, color: "#555" }}>Student</div>
          <div style={{ position: "absolute", left: 300, top: 540, fontWeight: 700, fontSize: 23, color: "#555" }}>Lesson Name</div>
          <div style={{ position: "absolute", left: BX(0), top: 516, width: 12 * 52 - 12, textAlign: "center", fontWeight: 700, fontSize: 21, color: "#555" }}>Total Bites</div>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: BX(i), top: 552, width: BW, textAlign: "center", fontWeight: 600, fontSize: 21, color: "#444" }}>{i + 1}</div>
          ))}
          <div style={{ position: "absolute", left: 1330, top: 540, fontWeight: 700, fontSize: 23, color: "#555" }}>Time Spent</div>
          <div style={{ position: "absolute", left: 24, right: 24, top: 596, height: 1.5, background: "#F0F0F0" }} />
          {ROWS.map((row, r) => (
            <div key={r}>
              {r === 0 && <div style={{ position: "absolute", left: 32, right: 32, top: ROW_Y(0) + 6, height: 76, borderRadius: 14, background: "#F2F8F4", opacity: hover }} />}
              <div style={{ position: "absolute", left: 56, top: ROW_Y(r) + 28, fontWeight: 700, fontSize: 25, color: row.red ? REDNAME : INK }}>{row.s}</div>
              <div style={{ position: "absolute", left: 300, top: ROW_Y(r) + 28, fontWeight: row.red ? 700 : 500, fontSize: 24, color: row.red ? REDNAME : "#3A3A3A", width: 320, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{row.l}</div>
              {row.b.split("").map((k, i) => <Bite key={i} k={k} x={BX(i)} y={ROW_Y(r) + 28} f={f} r={r} i={i} n={row.b.length} />)}
              <div style={{ position: "absolute", left: 1330, top: ROW_Y(r) + 28, fontWeight: 500, fontSize: 24, color: "#3A3A3A" }}>{row.t}</div>
            </div>
          ))}

          {/* the hover card: one bite's attempts, without leaving the page */}
          <div style={{ position: "absolute", left: TX - 40, top: TY - 300, width: 380, padding: "22px 24px", background: "#fff", borderRadius: 18,
            border: "1px solid #EEEEEE", boxShadow: "0 24px 60px rgba(0,0,0,0.14)", opacity: tip, scale: String(0.92 + 0.08 * tip), transformOrigin: "40px 100%" }}>
            <div style={{ fontWeight: 800, fontSize: 24, color: TITLE }}>1 of 14 Bites</div>
            <div style={{ marginTop: 14, fontWeight: 700, fontSize: 15, color: "#777", display: "flex", alignItems: "center", gap: 6 }}><span style={{ color: "#F5B800", fontSize: 17 }}>★</span>Best Attempt</div>
            {[["4th Attempt", "G"], ["1st Attempt", "R"]].map(([t, k], i) => (
              <div key={t} style={{ display: "flex", alignItems: "center", marginTop: i ? 12 : 6, paddingTop: i ? 12 : 0, borderTop: i ? "1px solid #F0F0F0" : "none" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 22, color: "#333" }}>{t}</div>
                  <div style={{ fontWeight: 500, fontSize: 16, color: "#A0A0A0", marginTop: 2 }}>Dec 5, 2025 · 02:45 PM</div>
                </div>
                <div style={{ width: 34, height: 30, borderRadius: 8, background: COL[k] }} />
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>

      {cur && <Img src={staticFile("cursor.png")} style={{ position: "absolute", width: 96, height: 96, left: cur[0] - 19, top: cur[1] - 10 }} />}
    </AbsoluteFill>
  );
};
