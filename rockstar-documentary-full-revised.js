// ################################################################################################
// ROCKSTAR GAMES DOCUMENTARY: COMPLETE VISUALS-ONLY ATOMCUT SCRIPT, ACTS 1-8, 0 - 1,296,400 ms (~21:36)   [v2: video + no-repeat media]
// Comp "Frame 1", YouTube 1920x1080, 30 fps. ONE script, ONE run. No audio, no VO, no SFX layers (muxed in FFmpeg later); every video layer is muted.
//   Act 1 (0-90,000)            v6: v5 timings, every timed text step = separate timed text layers
//   Act 2 (90,000-270,000)      sonnet-act2-code-v1.js with every hardcoded ms value remapped to the MEASURED line starts (scene-by-scene, piecewise linear)
//   Acts 3-8 (270,000-1,296,400) per-act TIMING CONSTANTS block: ACT.starts = MEASURED line starts (Whisper, absolute ms)
// v2 media rules for Acts 3-8: every still is used ONCE across the whole film (Acts 1-2 files are pre-registered); where a cover, logo or
// portrait would repeat, a typographic stand-in is drawn instead. 31 of 36 videos are placed with clip(file, {from, veil}) (muted, tiled if short).
// Rules honoured: no timing field on any text update call, no project-wide clear, no ac.doc.*; layers made with ac.layer.create.
// Run on a comp that does NOT already contain layers in 0-1,296,400 ms (this script only ADDS layers).
// ################################################################################################
await ac.frame.update({ durationMs: 1296400 });

// ============================ ACT 1 (v6) ============================
await (async () => {
// ============================================================
// ROCKSTAR DOCUMENTARY: ACT 1 COLD OPEN (0:00-1:30), 1920x1080 @30fps  [v6]
// Comp time 0-90000 ms. v6 = v5 timings (VO v3) with every timed text step rewritten as separate timed text layers. Scene starts: 0 / 9910 / 16560 / 31850 / 36860 / 45720 / 48540 / 65190 / 71840 / 82850. Same adapters as v4 (style{}, keys:[{at,value,easing}] with clock:"comp", effects.add{type,values}, adjust.saturate, glitch.amount, media.list ids, rotation via set, measured media scaling). Text now centres by default (align:"center" plus centerOn), so each compound layout shares a pivot.
// Landing times for words inside a line are estimated from syllable counts in the measured lines (see the per-scene table below the code). If a word lands a little early or late on the voiceover, move the matching STAMP_T / step time by that offset.
// ============================================================

const ORANGE = "#F7A800", WHITE = "#F2F2F2", GREY = "#8A8A8A", BLACK = "#050505", PANEL = "#141414";
const HEAVY = "Anton", LIGHT = "Inter";

// ---------- diagnostics ----------
const report = [];
const errors = {};
const log = (m) => report.push(m);
const err = (where, e) => { const k = where + ": " + String(e && e.message || e).slice(0, 120); errors[k] = (errors[k] || 0) + 1; };

// ---------- adapters ----------
async function mk(fields) {
  try { const r = await ac.layer.create(fields); return r.id || r.layerId || r; }
  catch (e) {
    const m = String(e && e.message || e);
    const bad = m.match(/^(\w+(?:\.\w+)?): not a field here/);
    if (bad) {
      const path = bad[1].split(".");
      const f2 = JSON.parse(JSON.stringify(fields));
      let o = f2; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
      delete o[path[path.length - 1]];
      log("stripped field " + bad[1] + " from " + (fields.name || fields.kind));
      try { const r = await ac.layer.create(f2); return r.id || r.layerId || r; } catch (e2) { err("create " + (fields.name || fields.kind), e2); return null; }
    }
    err("create " + (fields.name || fields.kind), e); return null;
  }
}
async function pose(id, property, keys, base) {
  if (!id) return;
  const ks = keys.map(([t, v, e]) => ({ at: t, value: (property === "scale" && base ? v * base : v), ...(e ? { easing: e } : {}) }));
  try { await ac.keyframes.set({ id, property, keys: ks, clock: "comp" }); }
  catch (e) {
    err("keys: " + property, e);
    try { await ac.keyframes.set({ id, property, keys: ks.map(k => ({ at: k.at, value: k.value })), clock: "comp" }); } catch (e2) { err("keys-retry: " + property, e2); }
  }
}
async function fx(id, type, values) {
  if (!id) return;
  try { await ac.effects.add({ id, type, values }); }
  catch (e) {
    err("fx " + type, e);
    try { await ac.effects.add({ id, type }); } catch (e2) { err("fx-retry " + type, e2); }
  }
}
async function centerOn(id, x, y) {
  if (!id) return;
  try {
    const before = await ac.layer.get({ id, fields: ["box"] });
    await ac.layer.pivot({ ids: [id], anchor: "center" });
    await ac.layer.set({ ids: [id], values: { x, y } });
    const after = await ac.layer.get({ id, fields: ["box"] });
    log("centerOn " + id.slice(-6) + " BEFORE " + JSON.stringify(before.box) + " x/y->(" + x + ", " + y + ") AFTER " + JSON.stringify(after.box));
  } catch (e) { err("centerOn", e); }
}
function hexA(hex, a) { const n = Math.round(a * 255).toString(16).padStart(2, "0").toUpperCase(); return hex + n; }
const T = (text, x, y, size, color, weight, name, extra = {}) => mk({ kind: "text", text, x, y, name, startMs: extra.startMs ?? 0, durationMs: extra.durationMs ?? 90000, style: { fontFamily: extra.font || HEAVY, fontSize: size, fontWeight: weight || 400, color, align: "center", letterSpacing: extra.ls ?? 0 }, ...(extra.maxWidth ? { maxWidth: extra.maxWidth } : {}) });
const R = (x, y, w, h, fill, name, extra = {}) => mk({ kind: "shape", shape: "rect", x, y, width: w, height: h, fill, name, startMs: extra.startMs ?? 0, durationMs: extra.durationMs ?? 90000, ...(extra.stroke ? { stroke: extra.stroke } : {}), ...(extra.cornerRadius ? { cornerRadius: extra.cornerRadius } : {}) });

// ---------- v6: timed text steps = one text layer per value (one layer per value, no timing field) ----------
// steps: [[startMs, "text"], ...]; each layer lives from its own start to the next step's start (last one to endMs).
// scaleKeys (optional): the ORIGINAL single-layer scale schedule [[t, v, easing], ...]; each step layer gets the slice of it that falls inside its own span.
function interpKeys(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, v0] = keys[i], [t1, v1] = keys[i + 1]; if (t >= t0 && t <= t1) return v0 + (v1 - v0) * ((t - t0) / (t1 - t0 || 1)); }
  return keys[keys.length - 1][1];
}
async function stepText(steps, endMs, x, y, size, color, weight, name, extra = {}) {
  const ids = [];
  for (let i = 0; i < steps.length; i++) {
    const [t0, v] = steps[i];
    const t1 = i + 1 < steps.length ? steps[i + 1][0] : endMs;
    if (!v || t1 <= t0) continue;
    const id = await T(v, x, y, size, color, weight, name + " " + i, { ...extra, startMs: t0, durationMs: t1 - t0 });
    if (extra.glow) await fx(id, "glow", extra.glow);
    if (extra.scaleKeys) {
      const inside = extra.scaleKeys.filter(k => k[0] > t0 && k[0] < t1);
      await pose(id, "scale", [[t0, interpKeys(extra.scaleKeys, t0), "linear"], ...inside.map(k => [k[0], k[1], k[2]]), [t1, interpKeys(extra.scaleKeys, t1)]]);
    }
    ids.push(id);
  }
  return ids;
}

// ---------- media ----------
let mediaList = [];
try { mediaList = await ac.media.list({}); log("media.list -> " + mediaList.length + " entries. first: " + JSON.stringify(mediaList[0])); } catch (e) { err("media.list", e); }
function resolveAsset(name) {
  const hit = mediaList.find(m => (m.name || "").toLowerCase().includes(name.toLowerCase().replace(/_/g, " ")) || (m.name || "").toLowerCase().includes(name.toLowerCase()) || (m.id || "") === name);
  if (!hit) log("MISSING asset: " + name);
  return hit ? hit.id : null;
}
async function photo(name, x, y, targetW, targetH, mode, startMs, durationMs) {
  const assetId = resolveAsset(name);
  if (!assetId) { const p = await R(x, y, targetW, targetH, "#333333", "MISSING " + name, { startMs, durationMs }); await T("MISSING " + name, x, y, 28, WHITE, 400, "MISSING label", { startMs, durationMs }); return { id: p, base: 1 }; }
  const id = await mk({ kind: "media", assetId, x, y, name, startMs, durationMs });
  if (!id) return { id: null, base: 1 };
  let base = 1;
  try {
    const got = await ac.layer.get({ id, fields: ["box"] });
    const bw = got.box.width, bh = got.box.height;
    base = mode === "cover" ? Math.max(targetW / bw, targetH / bh) : Math.min(targetW / bw, targetH / bh);
    await ac.layer.set({ ids: [id], values: { scale: base }, mode: "base" });
    log("photo " + name + " box " + bw + "x" + bh + " base " + base.toFixed(3));
  } catch (e) { err("photo scale " + name, e); }
  return { id, base };
}

// (v6: catalog probes, the stray 10x10 probe layer and the project-wide clear call removed: this block only ADDS layers in 0-90,000 ms.)

// ---------- BEAT 1: $3.79B (0-9910) ----------
await R(0, 0, 1920, 1080, BLACK, "BG Black", { startMs: 0, durationMs: 9910 });
const COUNT_STEPS = [[0, "$0"], [1150, "$0.4B"], [2300, "$0.9B"], [3450, "$1.4B"], [4600, "$1.9B"], [5750, "$2.4B"], [6900, "$2.9B"], [8050, "$3.3B"], [9170, "$3.79B"]];
await stepText(COUNT_STEPS, 9910, 0, -40, 340, ORANGE, 400, "Day-one counter", { maxWidth: 1700, glow: { color: ORANGE, size: 60, intensity: 1.2, saturation: 1.6 }, scaleKeys: [[0, 0.85, "ease-out-back"], [8500, 1.0, "ease-out"], [9170, 1.12, "ease-out-back"], [9900, 1.0, "ease-out"]] });
const CAP1 = await T("TAKE-TWO ESTIMATE  ·  NOT AUDITED  ·  DAY-ONE RETAIL", 0, 190, 40, GREY, 400, "Caption 1", { font: LIGHT, startMs: 0, durationMs: 9910, maxWidth: 1600 });
await pose(CAP1, "opacity", [[4600, 0, "ease-out-expo"], [5600, 1, "ease-out-expo"]]);
await R(0, 0, 1920, 1080, hexA(ORANGE, 0.22), "Flash 1", { startMs: 9170, durationMs: 300 });

// ---------- BEAT 2: KEYART + DATE + CHIPS (9910-16560) ----------
const bg = await photo("32-gta6-keyart.jpg", 0, 0, 1920, 1080, "cover", 9910, 6650);
await fx(bg.id, "blur", { radius: 24 });
const keyart = await photo("32-gta6-keyart.jpg", -480, 0, 520, 650, "contain", 9910, 6650);
await pose(keyart.id, "scale", [[9910, 1.0, "linear"], [16560, 1.08, "linear"]], keyart.base);
const DATE = await T("19.11.2026", 510, -155, 94, WHITE, 400, "Date", { startMs: 9910, durationMs: 6650, maxWidth: 700 });
await centerOn(DATE, 510, -155);
await pose(DATE, "opacity", [[9910, 0, "ease-out-expo"], [10710, 1, "ease-out-expo"]]);
await pose(DATE, "scale", [[9910, 1.25, "ease-out-back"], [10710, 1.0, "ease-out-back"]]);
async function chip(label, y, t0) {
  const bar = await R(300, y, 220, 62, ORANGE, "Chip bar " + label, { startMs: 9910, durationMs: 6650 });
  const txt = await T(label, 300, y, 34, BLACK, 700, "Chip " + label, { font: LIGHT, startMs: 9910, durationMs: 6650, maxWidth: 220 });
  await centerOn(txt, 300, y);
  const barBox = await ac.layer.get({ id: bar, fields: ["box"] });
  const txtBox = await ac.layer.get({ id: txt, fields: ["box"] });
  await ac.layer.set({ ids: [bar], values: { x: txtBox.box.center.x, y: txtBox.box.center.y } });
  log("chip " + label + " bar " + JSON.stringify(barBox.box) + " txt " + JSON.stringify(txtBox.box));
  await pose(bar, "opacity", [[t0, 0, "ease-out-expo"], [t0 + 600, 1, "ease-out-expo"]]);
  await pose(txt, "opacity", [[t0, 0, "ease-out-expo"], [t0 + 600, 1, "ease-out-expo"]]);
  return [bar, txt];
}
await chip("PS5", -20, 13500);
await chip("XBOX SERIES X|S", 70, 14500);

// ---------- BEAT 3: 32.5M -> $3.79B RETURN + ESTIMATE (16560-31850) ----------
await R(0, 0, 1920, 1080, BLACK, "BG Black 2", { startMs: 16560, durationMs: 15290 });
const N32_STEPS = [[16560, "0"], [17230, "6.5M"], [17900, "13M"], [18570, "19.5M"], [19240, "26M"], [19910, "32.5M"]];
const N32_IDS = await stepText(N32_STEPS, 25000, 0, -60, 300, WHITE, 400, "Pre-release counter", { maxWidth: 1500, scaleKeys: [[16560, 0.9, "ease-out-back"], [19910, 1.0, "ease-out-back"]] });
const N32CAP = await T("UNITS SOLD BEFORE RELEASE", 0, 150, 44, GREY, 400, "32.5M caption", { font: LIGHT, startMs: 16560, durationMs: 8340, maxWidth: 1400 });
await pose(N32CAP, "opacity", [[18900, 0, "ease-out-expo"], [19900, 1, "ease-out-expo"]]);
// fade-out of the 32.5M layer: its FINAL step layer (19910-25000) fades 24000-25000
await pose(N32_IDS[N32_IDS.length - 1], "opacity", [[24000, 1, "ease-out-expo"], [25000, 0, "ease-out-expo"]]);
await pose(N32CAP, "opacity", [[24000, 1, "ease-out-expo"], [25000, 0, "ease-out-expo"]]);
const BIG2 = await T("$3.79B", 0, -60, 260, ORANGE, 400, "Day-one counter return", { startMs: 25000, durationMs: 6850, maxWidth: 1500 });
await fx(BIG2, "glow", { color: ORANGE, size: 50, intensity: 1.0, saturation: 1.6 });
await pose(BIG2, "scale", [[25000, 0.8, "ease-out-back"], [25800, 1.0, "ease-out-back"]]);
await pose(BIG2, "opacity", [[25000, 0, "ease-out-expo"], [25500, 1, "ease-out-expo"]]);
const STAMPBOX = await R(610, -275, 300, 84, hexA(ORANGE, 0.0), "Stamp box", { startMs: 26500, durationMs: 5350, stroke: { color: ORANGE, width: 6 } });
const STAMPTXT = await T("ESTIMATE", 610, -275, 44, ORANGE, 700, "Stamp text", { font: LIGHT, startMs: 26500, durationMs: 5350, maxWidth: 300 });
await centerOn(STAMPTXT, 610, -275);
await ac.layer.set({ ids: [STAMPBOX], values: { rotation: -12 }, mode: "base" });
await ac.layer.set({ ids: [STAMPTXT], values: { rotation: -12 }, mode: "base" });
await pose(STAMPBOX, "opacity", [[26500, 0, "ease-out-expo"], [27100, 1, "ease-out-expo"]]);
await pose(STAMPTXT, "opacity", [[26500, 0, "ease-out-expo"], [27100, 1, "ease-out-expo"]]);

// ---------- BEAT 4: PHOTOS + LOWER THIRDS (31850-36860) ----------
const lucia = await photo("frame-gta6-lucia-jason.jpg", -480, 0, 900, 506, "contain", 31850, 5010);
await pose(lucia.id, "scale", [[31850, 1.0, "ease-out"], [36860, 1.06, "ease-out"]], lucia.base);
const leonida = await photo("frame-gta6-leonida.jpg", 480, 0, 900, 506, "contain", 31850, 5010);
await pose(leonida.id, "scale", [[31850, 1.0, "ease-out"], [36860, 1.06, "ease-out"]], leonida.base);
const LT1 = await T("LUCIA CAMINOS", -480, 300, 40, WHITE, 700, "LT Lucia", { font: LIGHT, startMs: 31850, durationMs: 5010, maxWidth: 800 });
const LT2 = await T("JASON DUVAL", 480, 300, 40, WHITE, 700, "LT Jason", { font: LIGHT, startMs: 31850, durationMs: 5010, maxWidth: 800 });
const LT3 = await T("LEONIDA  ·  VICE CITY", 0, -300, 36, GREY, 400, "LT Leonida", { font: LIGHT, startMs: 31850, durationMs: 5010, maxWidth: 1000 });
for (const [L, t] of [[LT3, 32300], [LT1, 34900], [LT2, 35600]]) await pose(L, "opacity", [[t, 0, "ease-out-expo"], [t + 600, 1, "ease-out-expo"]]);

// ---------- BEAT 5: STAT GRID (36860-45720) ----------
await R(0, 0, 1920, 1080, BLACK, "BG Black 3", { startMs: 36860, durationMs: 8860 });
const logo = await photo("logo-rockstar-games.png", 0, -380, 180, 180, "contain", 36860, 8860);
await pose(logo.id, "opacity", [[36860, 0, "ease-out-expo"], [37860, 1, "ease-out-expo"]]);
const stats = [
  { label: "PEOPLE", unit: "", steps: [[36860, "0"], [37500, "1,500"], [38100, "3,000"], [38700, "4,700+"]], x: -480, y: -80 },
  { label: "OFFICES", unit: "", steps: [[39000, "0"], [39200, "4"], [39400, "8"], [39600, "12"]], x: 480, y: -80 },
  { label: "GTA UNITS", unit: "~", steps: [[40000, "0"], [40500, "160M"], [41000, "320M"], [41500, "~480M"]], x: -480, y: 200 },
  { label: "RED DEAD UNITS", unit: "~", steps: [[42100, "0"], [42400, "40M"], [42800, "80M"], [43200, "~118M"]], x: 480, y: 200 },
];
for (const s of stats) {
  // v6: first step layer starts at the stat's own first step time; each step is its own layer
  const numIds = await stepText(s.steps, 45720, s.x, s.y, 110, ORANGE, 400, "Stat " + s.label, { maxWidth: 800 });
  const lab = await T(s.label, s.x, s.y + 110, 34, GREY, 400, "Stat label " + s.label, { font: LIGHT, startMs: s.steps[0][0], durationMs: 45720 - s.steps[0][0], maxWidth: 700 });
  await pose(numIds[0], "opacity", [[s.steps[0][0], 0, "ease-out-expo"], [s.steps[0][0] + 500, 1, "ease-out-expo"]]);
  await pose(lab, "opacity", [[s.steps[0][0], 0, "ease-out-expo"], [s.steps[0][0] + 500, 1, "ease-out-expo"]]);
}

// ---------- BEAT 6: "BUT." (45720-48540) ----------
await R(0, 0, 1920, 1080, BLACK, "BG Black 4", { startMs: 45720, durationMs: 2820 });
const BUT = await T("BUT.", 0, 0, 200, WHITE, 400, "But", { startMs: 45720, durationMs: 2820, maxWidth: 800 });
await pose(BUT, "scale", [[45720, 0.9, "ease-out-back"], [46220, 1.0, "ease-out-back"]]);

// ---------- BEAT 7: REWIND (48540-65190) ----------
const nyc = await photo("nyc-1998-times-square.jpg", 0, 0, 1920, 1080, "cover", 48540, 16650);
await fx(nyc.id, "glitch", { amount: 0.8, rate: 12, chroma: 14 });
await pose(nyc.id, "opacity", [[48540, 0, "ease-out-expo"], [49540, 1, "ease-out-expo"]]);
const YEAR_STEPS = [[48540, "2026"], [49340, "2019"], [50140, "2012"], [50940, "2005"], [51700, "1998"]];
await stepText(YEAR_STEPS, 65190, 0, -200, 180, WHITE, 400, "Year counter", { maxWidth: 900 });
const names = ["SAM HOUSER", "DAN HOUSER", "TERRY DONOVAN", "JAMIE KING", "GARY FOREMAN"];
for (let i = 0; i < names.length; i++) {
  const t0 = 54800 + i * 1930;
  const nm = await T(names[i], 0, 60 + i * 70, 52, WHITE, 700, "Founder " + names[i], { font: LIGHT, startMs: 48540, durationMs: 16650, maxWidth: 1200 });
  await pose(nm, "opacity", [[t0, 0, "ease-out-expo"], [t0 + 400, 1, "ease-out-expo"]]);
}
const NYC_CAP = await T("NEW YORK CITY  ·  1998", 0, -320, 40, GREY, 400, "NYC caption", { font: LIGHT, startMs: 48540, durationMs: 16650, maxWidth: 1200 });
await pose(NYC_CAP, "opacity", [[51700, 0, "ease-out-expo"], [52500, 1, "ease-out-expo"]]);

// ---------- BEAT 8: KINETIC TITLES (65190-71840) ----------
await R(0, 0, 1920, 1080, BLACK, "BG Black 5", { startMs: 65190, durationMs: 6650 });
const Q1 = await T("HOW DID A FIVE-MAN LABEL GET HERE?", 0, -60, 72, WHITE, 400, "Q1", { startMs: 65190, durationMs: 6650, maxWidth: 1700 });
await pose(Q1, "scale", [[65190, 0.9, "ease-out-back"], [65690, 1.0, "ease-out-back"]]);
await pose(Q1, "opacity", [[65190, 0, "ease-out-expo"], [65590, 1, "ease-out-expo"]]);
const Q2 = await T("AND WHAT DID IT COST?", 0, 60, 72, ORANGE, 400, "Q2", { startMs: 65190, durationMs: 6650, maxWidth: 1700 });
await pose(Q2, "scale", [[68300, 0.9, "ease-out-back"], [68800, 1.0, "ease-out-back"]]);
await pose(Q2, "opacity", [[68300, 0, "ease-out-expo"], [68700, 1, "ease-out-expo"]]);

// ---------- BEAT 9: FIVE CUTS (71840-82850) ----------
const cuts = [
  { file: "news-01-hot-coffee-esrb.png", label: "SCANDAL", t: 71840, d: 5060 },
  { file: "news-10-benzies-lawsuit-polygon.png", label: "LAWSUITS", t: 76900, d: 1000 },
  { file: "news-04-gta6-trailer-leak-vgc.png", label: "LEAKS", t: 77900, d: 800 },
  { file: "news-12-rdr2-crunch-polygon.png", label: "EXHAUSTED DEVELOPERS", t: 78700, d: 1900 },
  { file: "staff-07-dan-houser.jpg", label: "FOUNDERS WHO WALKED AWAY", t: 80600, d: 2250 },
];
for (const c of cuts) {
  const ph = await photo(c.file, 0, 0, 1920, 1080, "cover", c.t, c.d);
  await fx(ph.id, "adjust", { saturate: 0, grayscale: 1, contrast: 1.15 });
  await R(0, 0, 1920, 1080, hexA(BLACK, 0.45), "Cut dim " + c.label, { startMs: c.t, durationMs: c.d });
  const lb = await T(c.label, 0, 380, 64, WHITE, 400, "Cut label " + c.label, { startMs: c.t, durationMs: c.d, maxWidth: 1700 });
  await pose(lb, "opacity", [[c.t, 0, "ease-out-expo"], [c.t + 300, 1, "ease-out-expo"]]);
}

// ---------- BEAT 10: CLOSE (82850-90000) ----------
await R(0, 0, 1920, 1080, BLACK, "BG Black 6", { startMs: 82850, durationMs: 7150 });
const CLOSE1_STEPS = [[82850, ""], [83080, "1"], [83310, "12 "], [83540, "12 M"], [83770, "12 MAR"], [84000, "12 MARCH "], [84230, "12 MARCH 1"], [84460, "12 MARCH 199"], [84690, "12 MARCH 1998"]];
await stepText(CLOSE1_STEPS, 90000, 0, -60, 96, WHITE, 400, "Close date", { maxWidth: 1400 });
const CLOSE2 = await T("1.85M SHARES", 0, 60, 96, ORANGE, 400, "Close shares", { startMs: 82850, durationMs: 7150, maxWidth: 1400 });
await pose(CLOSE2, "opacity", [[85400, 0, "ease-out-expo"], [86200, 1, "ease-out-expo"]]);
await pose(CLOSE2, "scale", [[85400, 0.9, "ease-out-back"], [86200, 1.0, "ease-out-back"]]);
await R(0, 0, 1920, 1080, BLACK, "Final fade", { startMs: 89000, durationMs: 1000 });

// ---------- report ----------
log("layers: see ac counts. errors: " + Object.keys(errors).length);
for (const [k, n] of Object.entries(errors)) log("ERROR x" + n + " " + k);
console.log("ACT 1 report (" + report.length + " lines):\n" + report.join("\n"));

})();

// ============================ ACT 2 (measured timing) ============================
// Same code as sonnet-act2-code-v1.js. Only the hardcoded ms values changed: each plan time (script markers 1:30 ... 4:05) is mapped to the
// measured line start, linearly in between; the last block (245-266 s plan) is compressed into 252.0-268.2 s so the act still ends at 270,000 ms
// (the black hold at the end shrinks from 4.0 s to 1.8 s; the narration spills 1.42 s past the slot, see measured-line-starts.json).
await (async () => {
// ============================================================
// SONNET ACT 2 CODE v1 — Rockstar documentary, Act 2 ORIGINS (1:30-4:30)
// Source: Arena conversation https://arena.ai/c/01a22524-1d17-766f-b5f5-11177934336d
// (claude-sonnet-5-5-high), received 2026-11-29 13:18 EET via browser task a20ad79a.
// NOTE: Arena flattens code-block line breaks; the browser agent reconstructed
// line breaks/indentation/closing braces from the token order. The AUTHORITATIVE
// copy is the code block in the Arena conversation — when running in AtomCut,
// copy the code from Arena directly, not from this file.
// Same adapters as Act 1 v4 (align:center + centerOn). NOT RUN YET in AtomCut.
// Sonnet's flags: (1) images mapped to real filenames (see photo() calls);
// (2) scale beat shows "~345x" (true ratio 3790/11=344.5; narration says
// "more than 340 times" — Sonnet asks 340x+ vs ~345x); (3) final timings:
// wireframe 4:16-4:21, GTA III flash 4:21, calendar 4:22.8-4:26, black 4:26-4:30;
// (4) Houser dotted line runs from photo's right edge, not from Sam;
// (5) calendar is a plain Sep 2001 grid, 1 Sep on a Saturday, no highlight.
// Sonnet wants the console report + stills back for a fix round.
// ============================================================
// ROCKSTAR DOCUMENTARY: ACT 2 ORIGINS (1:30-4:30), 1920x1080 @30fps
// Comp time 90000-270000 ms. Same adapters as Act 1 v4.
// ============================================================
const ORANGE = "#F7A800", WHITE = "#F2F2F2", GREY = "#8A8A8A", BLACK = "#050505", PANEL = "#141414";
const HEAVY = "Anton", LIGHT = "Inter";
const ACT_START = 90000, ACT_END = 270000;
const ASSET_IDS = {};   // optional manual override: "file.jpg": "asset_xxx"

// ---------- DIAGNOSTICS ----------
const notes = new Map();
const diag = [];
function note(kind, msg, label = "") {
  const key = `${kind}: ${String(msg).slice(0, 240)}`;
  const cur = notes.get(key);
  if (cur) cur.n++;
  else notes.set(key, { n: 1, sample: label });
}
async function run(label, fn) {
  try { return await fn(); }
  catch (e) { note(label.split(" ")[0], e?.message ?? e, label); return null; }
}
const J = (v, n = 400) => {
  try { return JSON.stringify(v)?.slice(0, n); }
  catch { return String(v); }
};
const hexA = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, "0");

// ---------- ADAPTER: layer.create with self-healing ----------
async function create(params, label) {
  let p = { ...params, ...(params.style ? { style: { ...params.style } } : {}), ...(params.set ? { set: { ...params.set } } : {}) };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await ac.layer.create(p);
      return r?.id ?? null;
    } catch (e) {
      const msg = String(e?.message ?? e);
      const bad = [...msg.matchAll(/([A-Za-z_.]+): not a field here/g)].map(m => m[1]);
      if (!bad.length || attempt === 2) { note("create", msg, label); return null; }
      for (const k of bad) {
        if (k.startsWith("style.")) { if (p.style) delete p.style[k.slice(6)]; }
        else if (k.startsWith("set.")) { if (p.set) delete p.set[k.slice(4)]; }
        else { delete p[k]; if (p.set) delete p.set[k]; }
        note("stripped field", k, label);
      }
    }
  }
  return null;
}

// ---------- ADAPTER: media (filename -> id via media.list) ----------
let LIB = null;
async function resolveEntry(file) {
  if (ASSET_IDS[file]) return { id: ASSET_IDS[file], name: file };
  if (!LIB) {
    const r = await run("media.list", () => ac.media.list({ kind: "any" }));
    LIB = Array.isArray(r) ? r : (r && Object.values(r).find(Array.isArray)) || [];
    diag.push(`media.list -> ${LIB.length} entries`);
  }
  const hit = LIB.find(e => e && String(e.name).toLowerCase() === file.toLowerCase());
  if (!hit) diag.push(`NO media entry for ${file}`);
  return hit ?? null;
}

// ---------- ADAPTER: keyframes / effects ----------
const baseScale = new Map();   // layer id -> fit scale (scale keys are multiplied by this)
// keys: [[compTimeMs, value, easing?], ...]  (easing shapes the segment LEAVING that key)
async function pose(id, property, keys) {
  if (!id) return;
  const m = property === "scale" ? (baseScale.get(id) ?? 1) : 1;
  const build = withEase => keys.map(([t, v, ease]) => (withEase && ease) ? { at: t, value: v * m, easing: ease } : { at: t, value: v * m });
  try {
    await ac.keyframes.set({ id, property, keys: build(true), clock: "comp" });
  } catch (e) {
    note("keys(with easing)", e?.message ?? e, property);
    await run(`keys ${property}`, () => ac.keyframes.set({ id, property, keys: build(false), clock: "comp" }));
  }
}
async function fx(id, type, values = null) {
  if (!id) return;
  try {
    await ac.effects.add(values ? { id, type, values } : { id, type });
  } catch (e) {
    note(`fx ${type}`, e?.message ?? e, type);
    if (values) await run(`fx-bare ${type}`, () => ac.effects.add({ id, type }));
  }
}

// Centre a layer's PIVOT on its own box, then place that pivot at (X, Y).
let centerLogs = 0;
async function centerOn(id, X, Y, label) {
  if (!id) return;
  const log = centerLogs++ < 2;
  if (log) {
    const b = await run(`layer.get ${label}`, () => ac.layer.get({ id, fields: ["box", "x", "y"] }));
    diag.push(`centerOn BEFORE ${label}: ${J(b, 260)}`);
  }
  await run(`layer.pivot ${label}`, () => ac.layer.pivot({ ids: [id], anchor: "center" }));
  await run(`layer.set xy ${label}`, () => ac.layer.set({ ids: [id], values: { x: X, y: Y }, mode: "base" }));
  if (log) {
    const a = await run(`layer.get ${label}`, () => ac.layer.get({ id, fields: ["box", "x", "y"] }));
    diag.push(`centerOn AFTER  ${label}: ${J(a, 260)}`);
  }
}

// ---------- PRIMITIVES ----------
async function rect({ x = 0, y = 0, w, h, fill = BLACK, a = 1, s = ACT_START, e = ACT_END, name = "Rect", radius = 0, stroke = null, rot = 0 }) {
  const p = { kind: "shape", shape: "rect", name, x, y, width: w, height: h, fill: a < 1 ? hexA(fill, a) : fill, startMs: s, durationMs: e - s };
  if (radius) p.cornerRadius = radius;
  if (stroke) p.stroke = stroke;
  if (rot) p.set = { rotation: rot };
  return create(p, name);
}
async function ell({ x = 0, y = 0, d, fill = ORANGE, a = 1, s = ACT_START, e = ACT_END, name = "Ellipse", stroke = null }) {
  const p = { kind: "shape", shape: "ellipse", name, x, y, width: d, height: d, fill: a < 1 ? hexA(fill, a) : fill, startMs: s, durationMs: e - s };
  if (stroke) p.stroke = stroke;
  return create(p, name);
}
async function txt(text, { x = 0, y = 0, size = 80, color = WHITE, font = HEAVY, weight, s, e, name, anim = null, unit = "word", stagger = 0, delay = 0, maxWidth = 1800, rot = 0, center = true }) {
  name = name ?? text;
  const p = { kind: "text", text, name, x, y, maxWidth, style: { fontFamily: font, fontSize: size, fontWeight: weight ?? (font === HEAVY ? 400 : 500), color, align: "center" }, startMs: s, durationMs: e - s };
  if (rot) p.set = { rotation: rot };
  const id = await create(p, name);
  if (id && center) await centerOn(id, x, y, name);
  if (id && anim) await run(`anim ${name}`, () => ac.animation.set({ id, slot: "in", preset: anim, unit, staggerMs: stagger, delayMs: delay }));
  return id;
}
async function photo(file, { x = 0, y = 0, w, h, s, e, fit = "contain", name }) {
  name = name ?? file;
  const entry = await resolveEntry(file);
  if (!entry?.id) {
    const id = await rect({ x, y, w, h, fill: "#1E1E1E", s, e, name: `MISSING ${name}` });
    await txt(file, { x, y, size: 30, color: GREY, font: LIGHT, s, e, name: `MISSING label ${name}` });
    return id;
  }
  const id = await create({ kind: "media", assetId: entry.id, name, x, y, startMs: s, durationMs: e - s }, name);
  if (!id) return null;
  let bw = null, bh = null;
  const g = await run(`layer.get ${name}`, () => ac.layer.get({ id, fields: ["box"] }));
  if (g?.box) { bw = g.box.width; bh = g.box.height; }
  if (!(bw > 0 && bh > 0) && Array.isArray(entry.size)) { [bw, bh] = entry.size; note("box fallback to media.list size", name, name); }
  if (bw > 0 && bh > 0) {
    const sc = fit === "cover" ? Math.max(w / bw, h / bh) : Math.min(w / bw, h / bh);
    const ok = await run(`layer.set scale ${name}`, () => ac.layer.set({ ids: [id], values: { scale: sc }, mode: "base" }));
    if (ok) baseScale.set(id, sc);
  } else diag.push(`could not measure ${file}; left at native size`);
  return id;
}

// ---------- MOTION HELPERS ----------
async function slam(id, s, from = 1.7) {
  await pose(id, "scale", [[s, from, "ease-out-back"], [s + 320, 1]]);
  await pose(id, "opacity", [[s, 0, "ease-out"], [s + 80, 1]]);
}
async function fadeIn(id, s, ms = 400) {
  await pose(id, "opacity", [[s, 0, "ease-out-expo"], [s + ms, 1]]);
}
async function fadeInOut(id, s, inMs, outStart, outMs = 500) {
  // ONE opacity call (keyframes.set replaces)
  await pose(id, "opacity", [[s, 0, "ease-out-expo"], [s + inMs, 1], [outStart, 1, "ease-in"], [outStart + outMs, 0]]);
}
async function pushIn(id, s, e, from = 1.0, to = 1.12) {
  await pose(id, "scale", [[s, from, "linear"], [e, to]]);
}
async function flash(s, color = WHITE, ms = 280) {
  const alphas = [0.9, 0.55, 0.25, 0.08], d = ms / alphas.length;
  for (const [i, a] of alphas.entries()) await rect({ w: 1920, h: 1080, fill: color, a, s: s + i * d, e: s + (i + 1) * d, name: `Flash ${i}` });
}
async function count(values, final, o) {
  for (let i = 0; i < values.length; i++) {
    const st = o.s + i * o.step;
    await txt(values[i], { ...o, s: st, e: st + o.step, name: `${o.name} ${i}` });
  }
  const fs = o.s + values.length * o.step;
  const id = await txt(final, { ...o, s: fs, e: o.e, color: o.finalColor ?? o.color, name: `${o.name} FINAL` });
  await slam(id, fs);
  return { id, at: fs };
}
const bg = (s, e, name) => rect({ w: 1920, h: 1080, fill: BLACK, s, e, name });
const whiteCard = (x, y, w, h, s, e, name) => rect({ x, y, w, h, fill: WHITE, radius: 14, s, e, name });

// Dotted line: points appear one after another ("drawn on"), keyframe-independent
async function dotLine(pts, { s, stepMs, e, color = ORANGE, size = 10, name }) {
  for (const [i, [x, y]] of pts.entries()) {
    const st = s + i * stepMs;
    await ell({ x, y, d: size, fill: color, s: st, e, name: `${name} ${i}` });
  }
}

// Growing bar built from stepped rects, all anchored on a baseline (keyframe-independent)
async function growBar({ x, w, hFull, base, s, steps, stepMs, fill, e, name }) {
  for (let k = 1; k <= steps; k++) {
    const h = hFull * k / steps;
    await rect({ x, y: base - h / 2, w, h, fill, s: s + (k - 1) * stepMs, e, name: `${name} ${k}` });
  }
}

// Expanding pulse rings (3 staggered, no loops)
async function pulse(x, y, s, e, name) {
  for (let i = 0; i < 3; i++) {
    const st = s + i * 700;
    if (st + 1200 > e) break;
    const r = await ell({ x, y, d: 40, fill: "#00000000", stroke: { color: ORANGE, width: 4 }, s: st, e: st + 1200, name: `${name} ring ${i}` });
    await pose(r, "scale", [[st, 1, "ease-out"], [st + 1200, 4]]);
    await pose(r, "opacity", [[st, 1, "ease-out"], [st + 1200, 0]]);
  }
}

// ============================================================
// BACKGROUND (whole act)
// ============================================================
await rect({ w: 1920, h: 1080, fill: BLACK, s: ACT_START, e: ACT_END, name: "BG Black" });

// ============================================================
// 1:30-1:39  Kinetic title ACT 2 · ORIGINS, orange spark-wipe, hook line in type
// ============================================================
{
  const bar = await rect({ x: -1100, y: 0, w: 140, h: 1080, fill: ORANGE, s: 90000, e: 91909, name: "Spark wipe bar" });
  await pose(bar, "x", [[90000, -1100, "ease-in-out"], [91074, 1100]]);
  await fx(bar, "glow", { intensity: 1, color: ORANGE, size: 60 });
  // sparks: a few small dots that flick up as the bar passes (decoration only, no physics)
  for (let i = 0; i < 10; i++) {
    const t = 90119 + i * 70, sx = -800 + i * 180, sy = ((i * 7919) % 9) * 60 - 240;
    const d = await ell({ x: sx, y: sy, d: 10 + (i % 3) * 4, fill: ORANGE, s: t, e: t + 500, name: `Spark ${i}` });
    await pose(d, "opacity", [[t, 1, "ease-out"], [t + 450, 0]]);
    await pose(d, "y", [[t, sy, "ease-out"], [t + 450, sy - 70]]);
  }
  const logo = await photo("logo-rockstar-games.png", { x: 0, y: -380, w: 150, h: 138, fit: "contain", s: 90537, e: 94057, name: "R* title" });
  await slam(logo, 90537, 1.5);
  const act = await txt("ACT 2", { x: 0, y: -250, size: 70, color: ORANGE, font: LIGHT, weight: 800, s: 90537, e: 94057, name: "Act tag" });
  await slam(act, 90537, 1.4);
  const tt = await txt("ORIGINS", { x: 0, y: 0, size: 320, color: WHITE, s: 90656, e: 94057, name: "ORIGINS" });
  await slam(tt, 90656, 1.6);
  const rule = await rect({ x: 0, y: 190, w: 700, h: 6, fill: ORANGE, s: 91193, e: 94057, name: "Title rule" });
  await fadeIn(rule, 91193, 400);
  await bg(94057, 100740, "BG hook");
  await txt("IT DID NOT BEGIN WITH A MASTERPIECE.", { x: 0, y: -70, size: 96, color: WHITE, s: 94296, e: 100740, anim: "fade-up", unit: "word", stagger: 90, name: "Hook 1" });
  const h2 = await txt("IT BEGAN WITH A PURCHASE.", { x: 0, y: 110, size: 130, color: ORANGE, s: 97876, e: 100740, name: "Hook 2" });
  await slam(h2, 97876, 1.5);
  await flash(97876, ORANGE, 200);
}

// ============================================================
// 1:39-1:56  Deal stamp: date slam, two logos slide together over a contract graphic
// ============================================================
{
  const S = 100740, E = 121300;
  await bg(S, E, "BG deal");
  const date = await txt("12 MAR 1998", { x: 0, y: -400, size: 150, color: WHITE, s: S, e: E, name: "Deal date" });
  await slam(date, S, 1.6);
  const paper = await rect({ x: 0, y: -10, w: 1300, h: 560, fill: PANEL, radius: 10, stroke: { color: "#2C2C2C", width: 2 }, s: S + 300, e: E, name: "Contract paper" });
  await fadeIn(paper, S + 300, 500);
  const L = [[-255, 1000], [-225, 780], [205, 900], [235, 420]];
  for (const [i, [ly, lw]] of L.entries()) {
    const l = await rect({ x: 0, y: ly, w: lw, h: 8, fill: "#2A2A2A", s: S + 500, e: E, name: `Contract line ${i}` });
    await fadeIn(l, S + 500, 500);
  }
  // cards + logos slide together (same x keys on card and logo)
  const SL = [[S + 800, null, "ease-out-expo"], [S + 2200, null]];
  const t2Card = await whiteCard(-1500, -10, 440, 300, S, E, "Take-Two card");
  const t2Logo = await photo("Take-Two Interactive Software (2020 logo).png", { x: -1500, y: -10, w: 380, h: 240, fit: "contain", s: S, e: E, name: "Take-Two logo" });
  const bmgCard = await whiteCard(1500, -10, 300, 170, S, E, "BMG card");
  const bmgLogo = await photo("bmg-interactive-logo.png", { x: 1500, y: -10, w: 260, h: 114, fit: "contain", s: S, e: E, name: "BMG logo" });
  for (const id of [t2Card, t2Logo]) await pose(id, "x", [[S + 800, -1500, "ease-out-expo"], [S + 2200, -310]]);
  for (const id of [bmgCard, bmgLogo]) await pose(id, "x", [[S + 800, 1500, "ease-out-expo"], [S + 2200, 310]]);
  const acq = await txt("ACQUIRES", { x: 35, y: -10, size: 38, color: ORANGE, s: S + 2500, e: E, name: "Acquires" });
  await slam(acq, S + 2500, 1.4);
  await txt("TAKE-TWO INTERACTIVE", { x: -310, y: 170, size: 30, color: GREY, font: LIGHT, s: S + 2600, e: E, anim: "fade-up", name: "Label Take-Two" });
  await txt("BMG INTERACTIVE", { x: 310, y: 170, size: 30, color: GREY, font: LIGHT, s: S + 2600, e: E, anim: "fade-up", name: "Label BMG" });
  await txt("A MUSIC GIANT'S GAMES ARM", { x: 310, y: 205, size: 26, color: GREY, font: LIGHT, s: 113556, e: E, anim: "fade-up", name: "Label BMG arm" });
  // 1.85M SHARES count-up
  const sh = await count(["0", "0.3M", "0.7M", "1.1M", "1.5M"], "1.85M", { x: -150, y: 315, size: 140, color: WHITE, finalColor: ORANGE, s: 106646, step: 340, e: E, name: "Shares counter" });
  await txt("SHARES", { x: 190, y: 330, size: 80, color: WHITE, s: sh.at, e: E, anim: "fade-up", name: "SHARES word" });
  await flash(sh.at, ORANGE, 200);
  await txt("COUNTED IN SHARES, NOT DOLLARS.", { x: 0, y: 430, size: 38, color: WHITE, font: LIGHT, s: 111620, e: E, anim: "fade-up", unit: "word", stagger: 70, name: "Caption shares" });
  await txt("ON PAPER: A FOOTNOTE.", { x: 0, y: 490, size: 30, color: GREY, font: LIGHT, s: 117912, e: E, anim: "fade-up", name: "Footnote" });
}

// ============================================================
// 1:56-2:07  Asset box opens, GTA cover pulled out, glowing orange
// ============================================================
{
  const S = 121300, E = 134400;
  await bg(S, E, "BG asset box");
  // cover first (hidden behind the front panel), then front panel, then lid on top
  const cover = await photo("20-gta1-cover.jpg", { x: -380, y: 190, w: 400, h: 460, fit: "contain", s: S, e: E, name: "GTA 1 cover" });
  await pose(cover, "scale", [[S, 0.3], [S + 1800, 0.3, "ease-in-out"], [S + 4200, 1]]);
  await pose(cover, "y", [[S + 1800, 190, "ease-in-out"], [S + 4200, -90]]);
  await fx(cover, "glow", { intensity: 0.9, color: ORANGE, size: 40 });
  const front = await rect({ x: -380, y: 190, w: 560, h: 300, fill: "#161616", stroke: { color: ORANGE, width: 4 }, radius: 6, s: S, e: E, name: "Box front" });
  await txt("BMG INTERACTIVE ASSETS", { x: -380, y: 215, size: 40, color: WHITE, s: S + 300, e: E, anim: "fade-up", name: "Box label" });
  const lid = await rect({ x: -380, y: 12, w: 600, h: 56, fill: "#1F1F1F", stroke: { color: ORANGE, width: 4 }, radius: 6, s: S, e: E, name: "Box lid" });
  await pose(lid, "x", [[S + 700, -380, "ease-in-out"], [S + 1700, -1100]]);
  await pose(lid, "rotation", [[S + 700, 0, "ease-in-out"], [S + 1700, -14]]);
  await txt("INSIDE THOSE ASSETS: ONE PROPERTY", { x: 440, y: -190, size: 34, color: GREY, font: LIGHT, s: S + 1800, e: E, anim: "fade-up", name: "One property" });
  const gta = await txt("GRAND THEFT AUTO", { x: 440, y: -90, size: 112, color: ORANGE, s: S + 3500, e: E, name: "GTA title" });
  await slam(gta, S + 3500, 1.5);
  await fx(gta, "glow", { intensity: 0.6, color: ORANGE, size: 30 });
  await txt("NOT A LAUNCH PARTY.", { x: 440, y: 50, size: 56, color: GREY, s: 128207, e: E, anim: "fade-up", unit: "letter", stagger: 20, name: "Line party" });
  await txt("NOT A VISION STATEMENT.", { x: 440, y: 125, size: 56, color: GREY, s: 130113, e: E, anim: "fade-up", unit: "letter", stagger: 20, name: "Line vision" });
  const sd = await txt("A SIGNED DEAL.", { x: 440, y: 230, size: 96, color: WHITE, s: 132018, e: E, name: "Line deal" });
  await slam(sd, 132018, 1.5);
  await flash(132018, ORANGE, 200);
}

// ============================================================
// 2:07-2:30  Map sweep NY -> Dundee, then slow-zoom Dundee photo with lower-third
// ============================================================
{
  const S = 134400, MID = 143071, E = 156560;
  // --- map (127-136) ---
  await bg(S, MID, "BG map");
  for (let i = -3; i <= 3; i++) await rect({ x: 0, y: i * 160, w: 1920, h: 2, fill: WHITE, a: 0.07, s: S, e: MID, name: `Grid H ${i}` });
  for (let i = -5; i <= 5; i++) await rect({ x: i * 160, y: 0, w: 2, h: 1080, fill: WHITE, a: 0.07, s: S, e: MID, name: `Grid V ${i}` });
  await txt("ATLANTIC OCEAN", { x: -20, y: 150, size: 34, color: GREY, font: LIGHT, s: S + 1000, e: MID, anim: "fade-up", name: "Ocean label" });
  const NY = [-520, 140], DU = [480, -170];
  await ell({ x: NY[0], y: NY[1], d: 30, fill: ORANGE, s: S + 400, e: MID, name: "NY pin" });
  await pulse(NY[0], NY[1], S + 500, MID, "NY");
  await txt("NEW YORK", { x: NY[0], y: NY[1] + 60, size: 44, color: WHITE, s: S + 500, e: MID, anim: "fade-up", name: "NY label" });
  // quadratic arc P0 -> P1 -> P2, dots drawn on one after another
  const P0 = NY, P1 = [-20, -380], P2 = DU, N = 46, pts = [];
  for (let i = 1; i <= N; i++) {
    const t = i / N, u = 1 - t;
    pts.push([u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]]);
  }
  await dotLine(pts, { s: 136327, stepMs: 80, e: MID, size: 10, name: "Arc" });
  const pinAt = 136327 + N * 80;
  await ell({ x: DU[0], y: DU[1], d: 34, fill: ORANGE, s: pinAt, e: MID, name: "Dundee pin" });
  await ell({ x: DU[0], y: DU[1], d: 12, fill: BLACK, s: pinAt, e: MID, name: "Dundee pin core" });
  await pulse(DU[0], DU[1], pinAt, MID, "Dundee");
  const dl = await txt("DUNDEE, SCOTLAND", { x: DU[0], y: DU[1] + 62, size: 44, color: WHITE, s: pinAt, e: MID, name: "Dundee label" });
  await slam(dl, pinAt, 1.3);
  // --- Dundee photo (136-150) ---
  await bg(MID, E, "BG dundee");
  const dun = await photo("dundee-skyline-2017.jpg", { w: 1920, h: 1080, fit: "cover", s: MID, e: E, name: "Dundee skyline" });
  await fadeIn(dun, MID, 500);
  await pushIn(dun, MID, E, 1.0, 1.12);
  await rect({ w: 1920, h: 1080, fill: "#000000", a: 0.4, s: MID, e: E, name: "Dundee dim" });
  await rect({ x: 0, y: 380, w: 1920, h: 320, fill: "#000000", a: 0.55, s: MID, e: E, name: "Dundee scrim" });
  const lt = await rect({ x: -460, y: 330, w: 760, h: 6, fill: ORANGE, s: 143553, e: E, name: "LT bar" });
  await fadeIn(lt, 143553, 300);
  const nm = await txt("DMA DESIGN", { x: -460, y: 400, size: 100, color: WHITE, s: 143649, e: E, anim: "fade-up", unit: "letter", stagger: 22, name: "LT name" });
  await txt("DUNDEE  ·  FOUNDED IN THE 1980s", { x: -460, y: 478, size: 36, color: GREY, font: LIGHT, s: 144227, e: E, anim: "fade-up", name: "LT sub" });
  await whiteCard(700, -400, 360, 220, 144035, E, "DMA card");
  const dma = await photo("03-dma-design-logo.png", { x: 700, y: -400, w: 320, h: 190, fit: "contain", s: 144035, e: E, name: "DMA logo" });
  await fadeIn(dma, 144035, 400);
  const dev = await txt("DEVELOPED THE ORIGINAL GTA  ·  1997", { x: -460, y: 262, size: 44, color: ORANGE, s: 148370, e: E, anim: "fade-up", unit: "word", stagger: 80, name: "Developed GTA" });
  const ocean = await txt("AN OCEAN AWAY FROM THE PEOPLE WHO WOULD SELL IT", { x: -230, y: -450, size: 46, color: WHITE, s: 152513, e: E, anim: "fade-up", unit: "word", stagger: 80, maxWidth: 1100, name: "Ocean away" });
}

// ============================================================
// 2:30-2:45  DEC 1998: R* logo reveal over NYC skyline, five names, one per beat
// ============================================================
{
  const S = 156560, E = 173020;
  await bg(S, E, "BG dec1998");
  const sky = await photo("nyc-skyline-midtown.jpg", { w: 1920, h: 1080, fit: "cover", s: S, e: E, name: "NYC skyline" });
  await fadeIn(sky, S, 500);
  await pose(sky, "x", [[S, 420, "linear"], [E, -420]]);   // slow pan across the panorama
  await rect({ w: 1920, h: 1080, fill: "#000000", a: 0.58, s: S, e: E, name: "Skyline dim" });
  const dec = await txt("DEC 1998", { x: 0, y: -430, size: 120, color: ORANGE, s: S + 200, e: E, name: "DEC 1998" });
  await slam(dec, S + 200, 1.4);
  const lg = await photo("logo-rockstar-games.png", { x: -540, y: -60, w: 400, h: 368, fit: "contain", s: S + 1200, e: E, name: "R* reveal" });
  await slam(lg, S + 1200, 1.8);
  await fx(lg, "glow", { intensity: 0.9, color: ORANGE, size: 50 });
  await flash(S + 1200, ORANGE, 220);
  await txt("ROCKSTAR GAMES IS FOUNDED", { x: -540, y: 190, size: 44, color: WHITE, s: S + 2400, e: E, anim: "fade-up", unit: "word", stagger: 70, name: "Cap founded" });
  await txt("SUBSIDIARY OF TAKE-TWO  ·  NEW YORK CITY", { x: -540, y: 245, size: 30, color: GREY, font: LIGHT, s: S + 3400, e: E, anim: "fade-up", unit: "word", stagger: 50, name: "Cap subsidiary" });
  await txt("FIVE FOUNDERS", { x: 470, y: -230, size: 40, color: ORANGE, font: LIGHT, weight: 800, s: 162925, e: E, anim: "fade-up", name: "Five founders tag" });
  const NAMES = ["SAM HOUSER", "DAN HOUSER", "TERRY DONOVAN", "JAMIE KING", "GARY FOREMAN"];
  for (const [i, n] of NAMES.entries()) {
    const t = 164241 + i * 1100;
    const id = await txt(n, { x: 470, y: -130 + i * 100, size: 80, color: WHITE, s: t, e: E, anim: "fade-up", unit: "letter", stagger: 14, name: `Founder ${i + 1}` });
    await slam(id, t, 1.15);
  }
}

// ============================================================
// 2:45-2:56  Houser brothers slow zoom + thin line from the photo back to BMG
// ============================================================
{
  const S = 173020, E = 182060;
  await bg(S, E, "BG brothers");
  const ph = await photo("staff-03-houser-brothers.jpg", { x: -420, y: -10, w: 900, h: 720, fit: "contain", s: S, e: E, name: "Houser brothers" });
  await fadeIn(ph, S, 500);
  await pushIn(ph, S, E, 1.0, 1.08);
  await txt("SAM + DAN HOUSER  ·  BROTHERS", { x: -420, y: -440, size: 40, color: WHITE, s: S + 400, e: E, anim: "fade-up", name: "Brothers caption" });
  const pts = [];
  for (let i = 0; i <= 15; i++) pts.push([70 + i * 20, -60]);
  await dotLine(pts, { s: 175485, stepMs: 110, e: E, size: 8, name: "Thread" });
  await whiteCard(520, -60, 300, 170, 176636, E, "BMG card 2");
  const b = await photo("bmg-interactive-logo.png", { x: 520, y: -60, w: 260, h: 114, fit: "contain", s: 176636, e: E, name: "BMG logo 2" });
  await fadeIn(b, 176636, 300);
  await txt("SAM WORKED HERE FIRST", { x: 520, y: 70, size: 40, color: ORANGE, s: 176965, e: E, anim: "fade-up", name: "Sam BMG" });
  await txt("BMG INTERACTIVE  →  ROCKSTAR", { x: 520, y: 125, size: 30, color: GREY, font: LIGHT, s: 177458, e: E, anim: "fade-up", name: "Sam BMG sub" });
  const tw = await txt("THE THREAD RUNS BOTH WAYS.", { x: 0, y: 450, size: 52, color: WHITE, s: 179595, e: E, name: "Thread both ways" });
  await slam(tw, 179595, 1.3);
}

// ============================================================
// 2:56-3:11  R* over a spinning record disc; words type in
// ============================================================
{
  const S = 182060, E = 193200, DX = -420, DY = 0;
  await bg(S, E, "BG record");
  const disc = await ell({ x: DX, y: DY, d: 560, fill: "#111111", stroke: { color: "#2B2B2B", width: 4 }, s: S, e: E, name: "Disc" });
  await fadeIn(disc, S, 500);
  for (const [i, d] of [500, 440, 380, 320].entries()) await ell({ x: DX, y: DY, d, fill: "#00000000", stroke: { color: "#262626", width: 2 }, s: S, e: E, name: `Groove ${i}` });
  const sheen = await rect({ x: DX, y: DY, w: 520, h: 44, fill: WHITE, a: 0.07, s: S, e: E, name: "Disc sheen" });
  await pose(sheen, "rotation", [[S, 0, "linear"], [E, 360]]);
  await ell({ x: DX, y: DY, d: 250, fill: "#050505", stroke: { color: ORANGE, width: 4 }, s: S, e: E, name: "Disc label" });
  const lg = await photo("logo-rockstar-games.png", { x: DX, y: DY, w: 190, h: 175, fit: "contain", s: S + 400, e: E, name: "R* on disc" });
  await slam(lg, S + 400, 1.4);
  await fx(lg, "glow", { intensity: 0.7, color: ORANGE, size: 24 });
  const rs = await txt("ROCKSTAR", { x: 500, y: -230, size: 110, color: WHITE, s: 182506, e: E, name: "Word Rockstar" });
  await slam(rs, 182506, 1.4);
  await txt("NOT A SOFTWARE NAME.", { x: 500, y: -120, size: 44, color: GREY, font: LIGHT, s: 183917, e: E, anim: "fade-up", unit: "word", stagger: 80, name: "Not software" });
  const mn = await txt("A MUSIC NAME.", { x: 500, y: 0, size: 96, color: ORANGE, s: 185402, e: E, anim: "fade-up", unit: "letter", stagger: 30, name: "A MUSIC NAME" });
  const lb = await txt("A LABEL.", { x: 500, y: 120, size: 96, color: ORANGE, s: 188001, e: E, anim: "fade-up", unit: "letter", stagger: 30, name: "A LABEL" });
  await txt("GAMES, THE WAY A LABEL PUTS OUT RECORDS.", { x: 500, y: 225, size: 34, color: WHITE, font: LIGHT, s: 189635, e: E, anim: "fade-up", unit: "word", stagger: 60, maxWidth: 800, name: "Like records" });
  await txt("AN R. AND A STAR.", { x: 500, y: 345, size: 56, color: WHITE, s: 191418, e: E, anim: "fade-up", unit: "letter", stagger: 26, name: "R and star" });
}

// ============================================================
// 3:11-3:23  29 SEP 1999 slam; $11M CASH counts up beside DMA logo
// ============================================================
{
  const S = 193200, E = 210980;
  await bg(S, E, "BG dma buy");
  const date = await txt("29 SEP 1999", { x: 0, y: -330, size: 190, color: WHITE, s: S, e: E, name: "Buy date" });
  await slam(date, S, 1.6);
  await txt("TAKE-TWO BUYS DMA DESIGN", { x: 0, y: -200, size: 40, color: GREY, font: LIGHT, s: S + 1000, e: E, anim: "fade-up", unit: "word", stagger: 70, name: "Buys DMA" });
  await whiteCard(-420, 70, 560, 340, S + 1200, E, "DMA card 2");
  const dma = await photo("03-dma-design-logo.png", { x: -420, y: 70, w: 500, h: 300, fit: "contain", s: S + 1200, e: E, name: "DMA logo 2" });
  await fadeIn(dma, S + 1200, 400);
  const c = await count(["$0", "$2M", "$5M", "$8M"], "$11M", { x: 420, y: 30, size: 300, color: WHITE, finalColor: ORANGE, s: 196904, step: 300, e: E, name: "Price counter" });
  await flash(c.at, ORANGE, 200);
  await fx(c.id, "glow", { intensity: 0.5, color: ORANGE, size: 30 });
  const cash = await txt("IN CASH", { x: 420, y: 210, size: 96, color: WHITE, s: 200608, e: E, name: "In cash" });
  await slam(cash, 200608, 1.4);
  await txt("DMA DESIGN  ·  DUNDEE", { x: -420, y: 290, size: 30, color: GREY, font: LIGHT, s: 199127, e: E, anim: "fade-up", name: "DMA caption" });
}

// ============================================================
// 3:23-3:36  BIG BEAT: scale bars, $11M vs $3.79B, ~345x
// ============================================================
{
  const S = 210980, E = 223000, BASE = 330, FULL = 560;
  const tiny = FULL * 11 / 3790;   // true proportion (~1.6 px)
  await bg(S, E, "BG scale");
  await txt("ONE STUDIO'S PRICE  VS.  ONE DAY OF THE FUTURE", { x: 0, y: -480, size: 40, color: GREY, font: LIGHT, s: S + 200, e: E, anim: "fade-up", unit: "word", stagger: 60, name: "Scale header" });
  await rect({ x: 0, y: BASE + 3, w: 1500, h: 3, fill: "#444444", s: S, e: E, name: "Baseline" });
  // small bar + label
  await rect({ x: -380, y: BASE - tiny / 2, w: 220, h: tiny, fill: ORANGE, s: S + 300, e: E, name: "Bar $11M" });
  const l11 = await txt("$11M", { x: -380, y: 250, size: 110, color: WHITE, s: S + 300, e: E, name: "Label $11M" });
  await slam(l11, S + 300, 1.5);
  await txt("PRICE  ·  1999  ·  DMA DESIGN", { x: -380, y: 400, size: 28, color: GREY, font: LIGHT, s: S + 800, e: E, anim: "fade-up", name: "Cap $11M" });
  // huge bar grows in 14 steps
  await growBar({ x: 380, w: 220, hFull: FULL, base: BASE, s: 212829, steps: 14, stepMs: 70, fill: ORANGE, e: E, name: "Bar $3.79B" });
  const l379 = await txt("$3.79B", { x: 380, y: -290, size: 130, color: ORANGE, s: 213939, e: E, name: "Label $3.79B" });
  await slam(l379, 213939, 1.5);
  await fx(l379, "glow", { intensity: 0.5, color: ORANGE, size: 28 });
  await txt("TAKE-TWO ESTIMATE  ·  DAY-ONE RETAIL SALES  ·  2026", { x: 380, y: 400, size: 28, color: GREY, font: LIGHT, s: 214309, e: E, anim: "fade-up", name: "Cap $3.79B" });
  // multiplier
  const x345 = await txt("~345×", { x: 0, y: -60, size: 220, color: WHITE, s: 216065, e: E, name: "Multiplier" });
  await slam(x345, 216065, 2.0);
  await flash(216065, WHITE, 200);
  await txt("NOT LIKE-FOR-LIKE: PRICE VS. SALES", { x: 0, y: 470, size: 34, color: ORANGE, font: LIGHT, weight: 700, s: 218377, e: E, anim: "fade-up", unit: "word", stagger: 60, name: "Not like-for-like" });
}

// ============================================================
// 3:36-3:47  Four cards assemble like a board (+ parent banner)
// ============================================================
{
  const S = 223000, E = 233880;
  await bg(S, E, "BG board");
  await txt("THE PIECES ARE ON THE BOARD", { x: 0, y: -400, size: 56, color: GREY, s: S + 200, e: E, anim: "fade-up", unit: "word", stagger: 70, name: "Board header" });
  const CARDS = [
    { x: -400, y: -150, t: "NEW YORK LABEL",   sub: "ROCKSTAR GAMES  ·  DEC 1998",   at: 223791 },
    { x:  400, y: -150, t: "SCOTTISH STUDIO",  sub: "DMA DESIGN  ·  DUNDEE",         at: 224978 },
    { x: -400, y:  110, t: "CRIME FRANCHISE",  sub: "THE GTA PROPERTY FROM THE BMG DEAL", at: 226165 },
    { x:  400, y:  110, t: "FIVE FOUNDERS",    sub: "SAM  ·  DAN  ·  TERRY  ·  JAMIE  ·  GARY", at: 227550 },
  ];
  for (const [i, c] of CARDS.entries()) {
    const r = await rect({ x: c.x, y: c.y, w: 740, h: 230, fill: PANEL, radius: 12, stroke: { color: ORANGE, width: 3 }, s: c.at, e: E, name: `Card ${i + 1}` });
    const t = await txt(c.t, { x: c.x, y: c.y - 25, size: 76, color: WHITE, s: c.at, e: E, name: `Card title ${i + 1}` });
    const u = await txt(c.sub, { x: c.x, y: c.y + 55, size: 28, color: GREY, font: LIGHT, s: c.at, e: E, name: `Card sub ${i + 1}` });
    for (const id of [r, t, u]) await slam(id, c.at, 1.18);
  }
  const ban = await rect({ x: 0, y: 340, w: 1580, h: 120, fill: ORANGE, radius: 10, s: 229429, e: E, name: "Parent banner" });
  const bt = await txt("PARENT: TAKE-TWO  ·  ITS MONEY ON THE TABLE", { x: 0, y: 340, size: 60, color: BLACK, s: 229429, e: E, name: "Parent text" });
  await slam(ban, 229429, 1.2);
  await slam(bt, 229429, 1.2);
}

// ============================================================
// 3:47-4:05  Text morph DMA DESIGN -> ROCKSTAR NORTH (MAR 2002), then five names -> "?"
// ============================================================
{
  const S = 233880, MID = 242437, E = 252000, SW = 237705;
  await bg(S, MID, "BG morph");
  await txt("SOON, THE SCOTTISH STUDIO LOSES ITS NAME", { x: 0, y: -300, size: 44, color: GREY, font: LIGHT, s: S + 300, e: SW, anim: "fade-up", unit: "word", stagger: 70, name: "Soon text" });
  await txt("DMA DESIGN", { x: 0, y: -60, size: 230, color: WHITE, s: S + 300, e: 236900, name: "DMA text" });
  const g = await txt("DMA DESIGN", { x: 0, y: -60, size: 230, color: WHITE, s: 236900, e: SW, name: "DMA text glitch" });
  await fx(g, "glitch", { amount: 0.9 });
  await whiteCard(0, 250, 360, 200, S + 600, SW, "DMA card 3");
  const dl = await photo("03-dma-design-logo.png", { x: 0, y: 250, w: 320, h: 170, fit: "contain", s: S + 600, e: SW, name: "DMA logo 3" });
  await fadeIn(dl, S + 600, 400);
  await flash(SW, ORANGE, 260);
  const mar = await txt("MAR 2002", { x: 0, y: -300, size: 120, color: ORANGE, s: SW, e: MID, name: "MAR 2002" });
  await slam(mar, SW, 1.5);
  const rn = await txt("ROCKSTAR NORTH", { x: 0, y: -60, size: 200, color: ORANGE, s: SW, e: MID, name: "ROCKSTAR NORTH" });
  await slam(rn, SW, 1.6);
  await fx(rn, "glow", { intensity: 0.5, color: ORANGE, size: 30 });
  const nl = await photo("logo-rockstar-north.png", { x: 0, y: 250, w: 340, h: 230, fit: "contain", s: SW + 300, e: MID, name: "Rockstar North logo" });
  await slam(nl, SW + 300, 1.3);
  await txt("THE DUNDEE TEAM IS NOW PART OF THE BRAND.", { x: 0, y: 440, size: 40, color: WHITE, font: LIGHT, s: 239920, e: MID, anim: "fade-up", unit: "word", stagger: 70, name: "Part of brand" });
  // names -> question mark
  await bg(MID, E, "BG names");
  await txt("REMEMBER THESE FIVE NAMES.", { x: 0, y: -410, size: 44, color: GREY, font: LIGHT, s: MID + 200, e: 247973, anim: "fade-up", unit: "word", stagger: 70, name: "Remember names" });
  const NAMES = ["SAM HOUSER", "DAN HOUSER", "TERRY DONOVAN", "JAMIE KING", "GARY FOREMAN"];
  for (const [i, n] of NAMES.entries()) {
    const t = 243343 + i * 450, fo = 247269 + i * 250;
    const id = await txt(n, { x: 0, y: -240 + i * 115, size: 96, color: WHITE, s: t, e: fo + 600, anim: "fade-up", unit: "letter", stagger: 14, name: `Name ${i + 1}` });
    await pose(id, "opacity", [[t, 0, "ease-out"], [t + 120, 1], [fo, 1, "ease-in"], [fo + 500, 0]]);
  }
  const q = await txt("?", { x: 0, y: -20, size: 700, color: ORANGE, s: 248879, e: E, name: "Question mark" });
  await slam(q, 248879, 1.6);
  await fx(q, "glow", { intensity: 0.5, color: ORANGE, size: 40 });
  await txt("WHAT IS ROCKSTAR WITHOUT THE PEOPLE WHO MADE IT?", { x: 0, y: 380, size: 48, color: WHITE, font: LIGHT, weight: 600, s: 249685, e: E, anim: "fade-up", unit: "word", stagger: 80, name: "Closing question" });
}

// ============================================================
// 4:05-4:26  "No hit yet" -> wireframe grid flat -> 3D, GTA III cover flash, calendar SEPTEMBER 2001
// ============================================================
{
  // --- statements (245-256) ---
  await bg(252000, 260486, "BG nohit");
  await txt("BUT OWNING THE PIECES IS NOT WINNING.", { x: 0, y: -400, size: 44, color: GREY, font: LIGHT, s: 252154, e: 260486, anim: "fade-up", unit: "word", stagger: 70, name: "Not winning" });
  for (const [i, w] of ["A NAME.", "A STUDIO.", "A FRANCHISE."].entries()) {
    const t = 254546 + i * 1100;
    const id = await txt(w, { x: 0, y: -240 + i * 125, size: 120, color: WHITE, s: t, e: 260486, name: `Have ${i + 1}` });
    await slam(id, t, 1.3);
  }
  const nh = await txt("NO HIT NOBODY CAN IGNORE.", { x: 0, y: 200, size: 110, color: ORANGE, s: 257554, e: 260486, name: "No hit" });
  await slam(nh, 257554, 1.5);
  await fx(nh, "glow", { intensity: 0.5, color: ORANGE, size: 28 });
  // --- wireframe grid: flat -> 3D tilt (256-261) ---
  const G0 = 260486, G1 = 264343, T0 = 261874, T1 = 264034, HZ = -150;
  await bg(G0, G1, "BG grid");
  const LINE = hexA(ORANGE, 0.55);
  for (let k = 0; k <= 12; k++) {          // horizontals: flat spacing -> perspective spacing
    const yFlat = -540 + k * 90, yPersp = HZ + 690 * Math.pow(k / 12, 2);
    const hz = k === 0;
    const id = await rect({ x: 0, y: yFlat, w: 2400, h: hz ? 6 : 3, fill: hz ? ORANGE : LINE, s: G0, e: G1, name: `Grid H ${k}` });
    await pose(id, "y", [[T0, yFlat, "ease-in-out"], [T1, yPersp]]);
  }
  for (let i = -7; i <= 7; i++) {          // verticals: parallel -> converge on vanishing point (0, HZ)
    const xb = i * 160, rot = -Math.atan2(xb, 540 - HZ) * 180 / Math.PI;   // assumes positive rotation = clockwise
    const id = await rect({ x: xb, y: 0, w: 3, h: 1500, fill: LINE, s: G0, e: G1, name: `Grid V ${i}` });
    await pose(id, "x", [[T0, xb, "ease-in-out"], [T1, xb / 2]]);
    await pose(id, "y", [[T0, 0, "ease-in-out"], [T1, (540 + HZ) / 2]]);
    await pose(id, "rotation", [[T0, 0, "ease-in-out"], [T1, rot]]);
  }
  const skyC = await rect({ x: 0, y: -1300, w: 1920, h: 1080, fill: BLACK, s: G0, e: G1, name: "Sky curtain" });
  await pose(skyC, "y", [[T0, -1300, "ease-in-out"], [T1, HZ - 540]]);   // curtain lowers to the horizon
  await txt("THE NEXT MOVE", { x: 0, y: -470, size: 44, color: GREY, font: LIGHT, s: 260640, e: G1, anim: "fade-up", name: "Next move" });
  const d3 = await txt("3D", { x: 0, y: -330, size: 280, color: ORANGE, s: 263726, e: G1, name: "3D" });
  await slam(d3, 263726, 1.8);
  await fx(d3, "glow", { intensity: 0.7, color: ORANGE, size: 36 });
  // --- GTA III cover flash (261-262.8) ---
  await bg(G1, 265731, "BG cover flash");
  await flash(G1, WHITE, 300);
  const c3 = await photo("11-gta3-boxart.jpg", { x: 0, y: 0, w: 560, h: 760, fit: "contain", s: G1, e: 265731, name: "GTA III cover" });
  await pushIn(c3, G1, 265731, 1.0, 1.06);
  await fx(c3, "glow", { intensity: 0.6, color: ORANGE, size: 36 });
  // --- calendar: SEPTEMBER 2001 (262.8-266) ---
  const C0 = 265731, C1 = 268200;
  await bg(C0, C1, "BG calendar");
  await txt("WEEKS BEFORE IT SHIPS", { x: 0, y: -420, size: 40, color: GREY, font: LIGHT, s: C0 + 200, e: C1, anim: "fade-up", unit: "word", stagger: 80, name: "Weeks before" });
  const card = await rect({ x: 0, y: 10, w: 720, h: 700, fill: WHITE, radius: 16, s: C0, e: C1, name: "Calendar card" });
  await slam(card, C0, 1.2);
  await rect({ x: 0, y: -285, w: 720, h: 110, fill: ORANGE, radius: 16, s: C0, e: C1, name: "Calendar header" });
  const hd = await txt("SEPTEMBER 2001", { x: 0, y: -285, size: 70, color: BLACK, s: 266657, e: C1, name: "SEPTEMBER 2001" });
  await slam(hd, 266657, 1.4);
  for (const [i, w] of ["S", "M", "T", "W", "T", "F", "S"].entries()) await txt(w, { x: -270 + i * 90, y: -190, size: 28, color: "#888888", font: LIGHT, weight: 700, s: C0 + 300, e: C1, name: `Weekday ${i}` });
  for (let d = 1; d <= 30; d++) {   // September 2001 starts on a Saturday
    const idx = d - 1 + 6, col = idx % 7, row = Math.floor(idx / 7);
    await txt(String(d), { x: -270 + col * 90, y: -120 + row * 80, size: 38, color: "#444444", font: LIGHT, weight: 600, s: C0 + 300, e: C1, name: `Day ${d}` });
  }
  // --- 4:26-4:30 black ---
  await bg(C1, ACT_END, "BG end black");
}

// ---------- REPORT ----------
diag.push("CHECK: wireframe verticals should CONVERGE upward to a vanishing point; if they fan out, flip the rotation sign in the 'Grid V' loop.");
const report = [...diag];
for (const [k, v] of notes) report.push(`${v.n}x ${k}   (e.g. layer: ${v.sample})`);
console.log(report.length ? `ACT 2 report (${report.length} lines):\n` + report.join("\n") : "ACT 2: no errors");
return await ac.view.render({ detail: "glance" });

})();

// ################################################################################################
// ACTS 3-8  (270,000 - 1,296,400 ms)  -- NEW CODE. Same adapters / helpers / conventions as Act 2.
// One shared library block, then one block per act. Each act block starts with a clearly marked
// TIMING CONSTANTS section: change ONLY that section if the VO retiming shifts the line starts.
// ################################################################################################
await (async () => {
const ORANGE = "#F7A800", WHITE = "#F2F2F2", GREY = "#8A8A8A", BLACK = "#050505", PANEL = "#141414";
const AO = "#FF4A1C", SOFT = "#BDBDBD", MID = "#3A3A3A";            // AO red-orange is used only for the AO badge (Act 4/5)
const HEAVY = "Anton", LIGHT = "Inter";
const WPM = 138.7;                                                   // natural narration rate (Charon)
const MIN_GAP = 0.45;                                                // s; floor for the uniform inter-line gap
const SC = { s: 0, e: 0 };                                           // current act range (defaults for rect/ell/bg)
const ASSET_IDS = {};                                                // optional manual override: "file.jpg": "asset_xxx"

// ---------- MEDIA REGISTRY (no-repeat audit) ----------
// Every still / clip placed by Acts 3-8 is counted by filename. Files already used by Acts 1-2 are pre-loaded with count 1,
// so any reuse in Acts 3-8 shows up in the final "REPEATS" line of the report.
const USE = new Map();
for (const f of ["32-gta6-keyart.jpg", "frame-gta6-leonida.jpg", "frame-gta6-lucia-jason.jpg", "logo-rockstar-games.png", "news-01-hot-coffee-esrb.png", "news-04-gta6-trailer-leak-vgc.png", "news-10-benzies-lawsuit-polygon.png", "news-12-rdr2-crunch-polygon.png", "nyc-1998-times-square.jpg", "staff-07-dan-houser.jpg", "03-dma-design-logo.png", "11-gta3-boxart.jpg", "20-gta1-cover.jpg", "Take-Two Interactive Software (2020 logo).png", "bmg-interactive-logo.png", "dundee-skyline-2017.jpg", "logo-rockstar-north.png", "nyc-skyline-midtown.jpg", "staff-03-houser-brothers.jpg"]) USE.set(f, 1);
const countUse = f => USE.set(f, (USE.get(f) ?? 0) + 1);
// source lengths (s) of the 36 videos, used to tile a clip when a line window is longer than the file
const DUR = { "coverr_crowd-cheering.mp4": 10.8, "coverr_desert-highway.mp4": 9.2, "coverr_gaming-setup.mp4": 27.0, "coverr_miami-beach.mp4": 10.6, "coverr_miami-neon.mp4": 4.0, "coverr_money-cash.mp4": 13.5, "coverr_neon-city-night.mp4": 13.8, "coverr_nyc-skyline.mp4": 15.3, "coverr_nyc-streets.mp4": 9.9, "coverr_office-workspace.mp4": 15.5, "coverr_printing-press.mp4": 14.2, "coverr_western-landscape.mp4": 6.4, "mixkit_courtroom-judge.mp4": 8.6, "mixkit_edinburgh-princes-street.mp4": 7.2, "mixkit_edinburgh-timelapse.mp4": 8.4, "broll-chongqing-night.mp4": 7.0, "broll-city-aerial-night.mp4": 27.0, "broll-city-dusk-aerial.mp4": 14.3, "broll-desert-aerial.mp4": 13.6, "broll-desert-dunes.mp4": 11.4, "broll-hongkong-aerial-night.mp4": 7.7, "broll-neon-hotel.mp4": 8.3, "broll-neon-signs.mp4": 27.6, "broll-neon-tunnel.mp4": 3.3, "broll-night-avenue-traffic.mp4": 13.0, "broll-night-street-walk.mp4": 11.0, "broll-palm-beach-sunset.mp4": 10.3, "broll-palm-sunset.mp4": 22.6, "broll-times-square-rainy-night.mp4": 19.8, "gta-iv-trailer-1.mp4": 62.3, "gta-v-trailer-2.webm": 110.4, "gta-v-trailer.mp4": 84.2, "gta-vi-launch-trailer.webm": 90.0, "gta-vi-trailer-1.mp4": 90.0, "gta-vi-trailer-2.mp4": 166.7, "rdr2-trailer.mp4": 68.3 };

// ---------- DIAGNOSTICS ----------
const notes = new Map();
const diag = [];
function note(kind, msg, label = "") {
  const key = `${kind}: ${String(msg).slice(0, 240)}`;
  const cur = notes.get(key);
  if (cur) cur.n++; else notes.set(key, { n: 1, sample: label });
}
async function run(label, fn) { try { return await fn(); } catch (e) { note(label.split(" ")[0], e?.message ?? e, label); return null; } }
const J = (v, n = 400) => { try { return JSON.stringify(v)?.slice(0, n); } catch { return String(v); } };
const hexA = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, "0");

// ---------- ADAPTER: layer.create with self-healing ----------
async function create(params, label) {
  let p = { ...params, ...(params.style ? { style: { ...params.style } } : {}), ...(params.set ? { set: { ...params.set } } : {}) };
  for (let attempt = 0; attempt < 3; attempt++) {
    try { const r = await ac.layer.create(p); return r?.id ?? null; }
    catch (e) {
      const msg = String(e?.message ?? e);
      const bad = [...msg.matchAll(/([A-Za-z_.]+): not a field here/g)].map(m => m[1]);
      if (!bad.length || attempt === 2) { note("create", msg, label); return null; }
      for (const k of bad) {
        if (k.startsWith("style.")) { if (p.style) delete p.style[k.slice(6)]; }
        else if (k.startsWith("set.")) { if (p.set) delete p.set[k.slice(4)]; }
        else { delete p[k]; if (p.set) delete p.set[k]; }
        note("stripped field", k, label);
      }
    }
  }
  return null;
}

// ---------- ADAPTER: media (filename -> id via media.list) ----------
let LIB = null;
async function resolveEntry(file) {
  if (ASSET_IDS[file]) return { id: ASSET_IDS[file], name: file };
  if (!LIB) {
    const r = await run("media.list", () => ac.media.list({ kind: "any" }));
    LIB = Array.isArray(r) ? r : (r && Object.values(r).find(Array.isArray)) || [];
    diag.push(`media.list -> ${LIB.length} entries`);
  }
  countUse(file);
  const hit = LIB.find(e => e && String(e.name).toLowerCase() === file.toLowerCase());
  if (!hit) diag.push(`NO media entry for ${file}`);
  return hit ?? null;
}

// ---------- ADAPTER: keyframes / effects ----------
const baseScale = new Map();
async function pose(id, property, keys) {
  if (!id) return;
  const m = property === "scale" ? (baseScale.get(id) ?? 1) : 1;
  const build = withEase => keys.map(([t, v, ease]) => (withEase && ease) ? { at: t, value: v * m, easing: ease } : { at: t, value: v * m });
  try { await ac.keyframes.set({ id, property, keys: build(true), clock: "comp" }); }
  catch (e) {
    note("keys(with easing)", e?.message ?? e, property);
    await run(`keys ${property}`, () => ac.keyframes.set({ id, property, keys: build(false), clock: "comp" }));
  }
}
async function fx(id, type, values = null) {
  if (!id) return;
  try { await ac.effects.add(values ? { id, type, values } : { id, type }); }
  catch (e) { note(`fx ${type}`, e?.message ?? e, type); if (values) await run(`fx-bare ${type}`, () => ac.effects.add({ id, type })); }
}
let centerLogs = 0;
async function centerOn(id, X, Y, label) {
  if (!id) return;
  const log = centerLogs++ < 1;
  if (log) { const b = await run(`layer.get ${label}`, () => ac.layer.get({ id, fields: ["box", "x", "y"] })); diag.push(`A3-8 centerOn BEFORE ${label}: ${J(b, 260)}`); }
  await run(`layer.pivot ${label}`, () => ac.layer.pivot({ ids: [id], anchor: "center" }));
  await run(`layer.set xy ${label}`, () => ac.layer.set({ ids: [id], values: { x: X, y: Y }, mode: "base" }));
  if (log) { const a = await run(`layer.get ${label}`, () => ac.layer.get({ id, fields: ["box", "x", "y"] })); diag.push(`A3-8 centerOn AFTER  ${label}: ${J(a, 260)}`); }
}

// ---------- PRIMITIVES (s/e default to the current act range) ----------
async function rect({ x = 0, y = 0, w, h, fill = BLACK, a = 1, s = SC.s, e = SC.e, name = "Rect", radius = 0, stroke = null, rot = 0 }) {
  if (!(e > s)) { note("skipped zero-length rect", name, name); return null; }
  const p = { kind: "shape", shape: "rect", name, x, y, width: w, height: h, fill: a < 1 ? hexA(fill, a) : fill, startMs: s, durationMs: e - s };
  if (radius) p.cornerRadius = radius;
  if (stroke) p.stroke = stroke;
  if (rot) p.set = { rotation: rot };
  return create(p, name);
}
async function ell({ x = 0, y = 0, d, fill = ORANGE, a = 1, s = SC.s, e = SC.e, name = "Ellipse", stroke = null }) {
  if (!(e > s)) { note("skipped zero-length ell", name, name); return null; }
  const p = { kind: "shape", shape: "ellipse", name, x, y, width: d, height: d, fill: a < 1 ? hexA(fill, a) : fill, startMs: s, durationMs: e - s };
  if (stroke) p.stroke = stroke;
  return create(p, name);
}
async function txt(text, { x = 0, y = 0, size = 80, color = WHITE, font = HEAVY, weight, s, e, name, anim = null, unit = "word", stagger = 0, delay = 0, maxWidth = 1800, rot = 0, center = true }) {
  name = name ?? text;
  if (!(e > s)) { note("skipped zero-length text", name, name); return null; }
  const p = { kind: "text", text, name, x, y, maxWidth, style: { fontFamily: font, fontSize: size, fontWeight: weight ?? (font === HEAVY ? 400 : 500), color, align: "center" }, startMs: s, durationMs: e - s };
  if (rot) p.set = { rotation: rot };
  const id = await create(p, name);
  if (id && center) await centerOn(id, x, y, name);
  if (id && anim) await run(`anim ${name}`, () => ac.animation.set({ id, slot: "in", preset: anim, unit, staggerMs: stagger, delayMs: delay }));
  return id;
}
async function photo(file, { x = 0, y = 0, w, h, s, e, fit = "contain", name }) {
  name = name ?? file;
  const entry = await resolveEntry(file);
  if (!entry?.id) {
    const id = await rect({ x, y, w, h, fill: "#1E1E1E", s, e, name: `MISSING ${name}` });
    await txt(file, { x, y, size: 30, color: GREY, font: LIGHT, s, e, name: `MISSING label ${name}` });
    return id;
  }
  const id = await create({ kind: "media", assetId: entry.id, name, x, y, startMs: s, durationMs: e - s }, name);
  if (!id) return null;
  let bw = null, bh = null;
  const g = await run(`layer.get ${name}`, () => ac.layer.get({ id, fields: ["box"] }));
  if (g?.box) { bw = g.box.width; bh = g.box.height; }
  if (!(bw > 0 && bh > 0) && Array.isArray(entry.size)) { [bw, bh] = entry.size; note("box fallback to media.list size", name, name); }
  if (bw > 0 && bh > 0) {
    const sc = fit === "cover" ? Math.max(w / bw, h / bh) : Math.min(w / bw, h / bh);
    const ok = await run(`layer.set scale ${name}`, () => ac.layer.set({ ids: [id], values: { scale: sc }, mode: "base" }));
    if (ok) baseScale.set(id, sc);
  } else diag.push(`could not measure ${file}; left at native size`);
  return id;
}

// ---------- MOTION HELPERS (as Act 2) ----------
async function slam(id, s, from = 1.7) { await pose(id, "scale", [[s, from, "ease-out-back"], [s + 320, 1]]); await pose(id, "opacity", [[s, 0, "ease-out"], [s + 80, 1]]); }
async function fadeIn(id, s, ms = 400) { await pose(id, "opacity", [[s, 0, "ease-out-expo"], [s + ms, 1]]); }
async function fadeInOut(id, s, inMs, outStart, outMs = 500) { await pose(id, "opacity", [[s, 0, "ease-out-expo"], [s + inMs, 1], [outStart, 1, "ease-in"], [outStart + outMs, 0]]); }
async function fadeOut(id, t, ms = 400) { await pose(id, "opacity", [[t, 1, "ease-in"], [t + ms, 0]]); }
async function pushIn(id, s, e, from = 1.0, to = 1.12) { await pose(id, "scale", [[s, from, "linear"], [e, to]]); }
async function flash(s, color = WHITE, ms = 280) {
  const alphas = [0.9, 0.55, 0.25, 0.08], d = ms / alphas.length;
  for (const [i, a] of alphas.entries()) await rect({ w: 1920, h: 1080, fill: color, a, s: s + i * d, e: s + (i + 1) * d, name: `Flash ${i}` });
}
async function shake(id, x, y, s) { await pose(id, "x", [[s, x + 16, "linear"], [s + 60, x - 16, "linear"], [s + 120, x + 11, "linear"], [s + 180, x - 7, "linear"], [s + 240, x]]); await pose(id, "y", [[s, y - 8, "linear"], [s + 90, y + 8, "linear"], [s + 180, y - 4, "linear"], [s + 240, y]]); }
// Counter built from SEPARATE timed text layers (one per value), then a FINAL layer that slams in.
async function count(values, final, o) {
  for (let i = 0; i < values.length; i++) { const st = o.s + i * o.step; await txt(values[i], { ...o, s: st, e: st + o.step, name: `${o.name} ${i}` }); }
  const fs = o.s + values.length * o.step;
  const id = await txt(final, { ...o, s: fs, e: o.e, color: o.finalColor ?? o.color, name: `${o.name} FINAL` });
  await slam(id, fs);
  return { id, at: fs };
}
const bg = (s, e, name, fill = BLACK) => rect({ w: 1920, h: 1080, fill, s, e, name });
async function growBar({ x, w, hFull, base, s, steps, stepMs, fill, e, name }) {
  for (let k = 1; k <= steps; k++) { const h = Math.max(hFull * k / steps, 4); await rect({ x, y: base - h / 2, w, h, fill, s: s + (k - 1) * stepMs, e, name: `${name} ${k}` }); }
}
async function growBarH({ y, h, x0, wFull, s, steps, stepMs, fill, e, name }) {      // left-anchored horizontal bar
  for (let k = 1; k <= steps; k++) { const w = Math.max(wFull * k / steps, 4); await rect({ x: x0 + w / 2, y, w, h, fill, s: s + (k - 1) * stepMs, e, name: `${name} ${k}` }); }
}
async function pulse(x, y, s, e, name, color = ORANGE) {
  for (let i = 0; i < 3; i++) {
    const st = s + i * 700; if (st + 1200 > e) break;
    const r = await ell({ x, y, d: 40, fill: "#00000000", stroke: { color, width: 4 }, s: st, e: st + 1200, name: `${name} ring ${i}` });
    await pose(r, "scale", [[st, 1, "ease-out"], [st + 1200, 4]]); await pose(r, "opacity", [[st, 1, "ease-out"], [st + 1200, 0]]);
  }
}

// ---------- NEW COMPONENTS (Acts 3-8) ----------
// Act title: spark-wipe bar, R* logo, "ACT n" tag, big title, rule (same language as Act 2). Lives s..e.
async function title(n, name, s, e) {
  const bar = await rect({ x: -1100, y: 0, w: 140, h: 1080, fill: ORANGE, s, e: s + 1600, name: `A${n} spark bar` });
  await pose(bar, "x", [[s, -1100, "ease-in-out"], [s + 900, 1100]]); await fx(bar, "glow", { intensity: 1, color: ORANGE, size: 60 });
  for (let i = 0; i < 8; i++) {
    const t = s + 100 + i * 70, sx = -780 + i * 220, sy = ((i * 7919) % 9) * 60 - 240;
    const d = await ell({ x: sx, y: sy, d: 10 + (i % 3) * 4, fill: ORANGE, s: t, e: t + 500, name: `A${n} spark ${i}` });
    await pose(d, "opacity", [[t, 1, "ease-out"], [t + 450, 0]]); await pose(d, "y", [[t, sy, "ease-out"], [t + 450, sy - 70]]);
  }
  const logo = await rstar(0, -380, 150, s + 450, e, `A${n} R* title`); await slam(logo, s + 450, 1.5);
  const tag = await txt(`ACT ${n}`, { x: 0, y: -250, size: 70, color: ORANGE, font: LIGHT, weight: 800, s: s + 450, e, name: `A${n} tag` }); await slam(tag, s + 450, 1.4);
  const size = Math.min(320, Math.floor(1700 / (name.length * 0.5)));
  const tt = await txt(name, { x: 0, y: 0, size, color: WHITE, s: s + 550, e, name: `A${n} title` }); await slam(tt, s + 550, 1.6);
  const rule = await rect({ x: 0, y: Math.round(size * 0.6), w: 700, h: 6, fill: ORANGE, s: s + 1000, e, name: `A${n} rule` }); await fadeIn(rule, s + 1000, 400);
}
// Stamp: rotated outline box + text, slams in.
async function stamp(text, { x = 0, y = 0, s, e, rot = -8, color = ORANGE, size = 54, name }) {
  const w = Math.round(text.length * size * 0.62 + 56), h = Math.round(size * 1.6);
  const box = await rect({ x, y, w, h, fill: "#00000000", stroke: { color, width: 6 }, s, e, name: `Stamp box ${name ?? text}`, rot });
  const t = await txt(text, { x, y, size, color, font: LIGHT, weight: 800, s, e, name: `Stamp ${name ?? text}`, rot, maxWidth: w + 200 });
  await slam(box, s, 1.5); await slam(t, s, 1.5);
  return [box, t];
}
// Dashed outline (for leaked / unconfirmed figures) made of short rects.
async function dashBox(cx, cy, w, h, { s, e, color = GREY, dash = 30, gap = 18, th = 5, name = "Dash" }) {
  const step = dash + gap;
  for (let i = 0; i * step < w; i++) { const len = Math.min(dash, w - i * step), px = cx - w / 2 + i * step + len / 2; await rect({ x: px, y: cy - h / 2, w: len, h: th, fill: color, s, e, name: `${name} T${i}` }); await rect({ x: px, y: cy + h / 2, w: len, h: th, fill: color, s, e, name: `${name} B${i}` }); }
  for (let i = 0; i * step < h; i++) { const len = Math.min(dash, h - i * step), py = cy - h / 2 + i * step + len / 2; await rect({ x: cx - w / 2, y: py, w: th, h: len, fill: color, s, e, name: `${name} L${i}` }); await rect({ x: cx + w / 2, y: py, w: th, h: len, fill: color, s, e, name: `${name} R${i}` }); }
}
// Horizontal line that grows left->right over [s, s+grow] in `steps` pieces (separate layers).
async function hLine(x0, x1, y, { s, grow, e, steps = 8, color = ORANGE, th = 6, name = "Line" }) {
  for (let k = 1; k <= steps; k++) { const w = (x1 - x0) * k / steps; await rect({ x: x0 + w / 2, y, w, h: th, fill: color, s: s + Math.round((k - 1) * grow / steps), e, name: `${name} ${k}` }); }
}
// Timeline node: dot + label (+ sub-label). dy > 0 puts text below, < 0 above.
async function node(x, y, { s, e, label, sub = null, color = ORANGE, dy = -70, size = 40, name }) {
  const d = await ell({ x, y, d: 30, fill: color, s, e, name: `Node ${name ?? label}` }); await slam(d, s, 2);
  const l = await txt(label, { x, y: y + dy, size, color: WHITE, font: LIGHT, weight: 800, s, e, name: `Node label ${name ?? label}`, maxWidth: 520, anim: "fade-up", unit: "word", stagger: 40 });
  if (sub) await txt(sub, { x, y: y + dy + (dy < 0 ? -58 : 58), size: 28, color: GREY, font: LIGHT, s: s + 150, e, name: `Node sub ${name ?? label}`, maxWidth: 520, anim: "fade-up", unit: "word", stagger: 40 });
  return d;
}
// Bar compare on a shared baseline. items: [{x, frac (0..1 of hFull), valueText, label, color, at}]
async function bars({ base = 300, hFull = 560, w = 240, items, e, steps = 8, stepMs = 100, valueSize = 84, name = "Bar" }) {
  const out = [];
  for (const it of items) {
    const h = Math.max(hFull * it.frac, 10);
    await growBar({ x: it.x, w, hFull: h, base, s: it.at, steps, stepMs, fill: it.color ?? ORANGE, e, name: `${name} ${it.label}` });
    const v = await txt(it.valueText, { x: it.x, y: base - h - 60, size: valueSize, color: it.valueColor ?? WHITE, s: it.at + steps * stepMs, e, name: `${name} value ${it.label}` }); await slam(v, it.at + steps * stepMs, 1.5);
    await txt(it.label, { x: it.x, y: base + 52, size: 30, color: GREY, font: LIGHT, weight: 600, s: it.at, e, name: `${name} label ${it.label}`, maxWidth: 500, anim: "fade-up", unit: "word", stagger: 50 });
    out.push(v);
  }
  await rect({ x: (items[0].x + items[items.length - 1].x) / 2, y: base + 6, w: Math.abs(items[items.length - 1].x - items[0].x) + w + 120, h: 4, fill: MID, s: items[0].at, e, name: `${name} baseline` });
  return out;
}
// Crack: polyline of thin rotated rects that "draw on" one after another (2D path, no physics).
async function crack(pts, { s, stepMs = 140, e, color = WHITE, th = 4, name = "Crack", glowIt = false }) {
  const ids = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const id = await rect({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: len, h: th, fill: color, s: s + i * stepMs, e, name: `${name} ${i}`, rot: ang });
    if (glowIt) await fx(id, "glow", { intensity: 0.6, color: ORANGE, size: 14 });
    ids.push(id);
  }
  return ids;
}
// Timing: line starts are MEASURED (Whisper word timestamps of the real Charon narration, absolute ms in the 1,296,400 ms comp)
// and live in each act's ACT.starts. The word counts are kept only as documentation / a fallback: if ACT.starts is missing,
// the old estimate (speech at natural WPM, uniform gaps filling the act) is used.
function timing(label, { start, end, words, starts = null, wpm = WPM, minGap = MIN_GAP }) {
  const n = words.length;
  let ls = [], le = [];
  if (starts && starts.length === n) {
    ls = starts.slice();
    for (let i = 1; i < n; i++) if (!(ls[i] > ls[i - 1])) note("timing", `non-increasing measured starts at line ${i}`, label);
    le = ls.map((v, i) => (i + 1 < n ? ls[i + 1] : end));
  } else {
    const dur = (end - start) / 1000, tot = words.reduce((a, b) => a + b, 0);
    let w = wpm, sp = tot / w * 60;
    if (sp + (n - 1) * minGap > dur) { w = tot / (dur - (n - 1) * minGap) * 60; sp = tot / w * 60; diag.push(`${label}: ESTIMATED timing, effective ${w.toFixed(1)} wpm`); }
    const gap = (dur - sp) / (n - 1); let t = 0;
    for (let i = 0; i < n; i++) { ls.push(Math.round(start + t * 1000)); t += words[i] / w * 60; le.push(Math.round(start + t * 1000)); t += gap; }
    le[n - 1] = end;
  }
  const nx = ls.map((v, i) => (i + 1 < n ? ls[i + 1] : end));
  const p = (k, f) => Math.round(ls[k] + f * (nx[k] - ls[k]));      // fraction f of line k's window (measured start -> next measured start)
  diag.push(`${label}: ${n} lines (${starts ? "measured" : "estimated"}), starts(ms) ${ls.join("/")}`);
  return { ls, le, nx, p };
}
// Typographic R* mark (an orange Anton "R*"): used wherever the logo image would otherwise repeat.
async function rstar(x, y, size, s, e, name = "R* mark") {
  const id = await txt("R*", { x, y, size, color: ORANGE, s, e, name });
  await fx(id, "glow", { intensity: 0.5, color: ORANGE, size: 24 });
  return id;
}
// VIDEO clip by filename. Muted, trimmed in at `from` seconds, tiled (looped from 0) if the window is longer than the file.
// If this build refuses trimInMs the clip simply starts at 0 (noted in the report).
async function clip(file, { x = 0, y = 0, w = 1920, h = 1080, s, e, from = 0, speed = 1, fit = "cover", veil = 0, gray = false, name, fade = 0 }) {
  name = name ?? file;
  if (!(e > s)) { note("skipped zero-length clip", name, name); return null; }
  const entry = await resolveEntry(file);
  if (!entry?.id) {
    const id = await rect({ x, y, w, h, fill: "#1E1E1E", s, e, name: `MISSING ${name}` });
    await txt(file, { x, y, size: 30, color: GREY, font: LIGHT, s, e, name: `MISSING label ${name}` });
    return id;
  }
  const src = DUR[file] ?? 10;
  let t = s, trim = from, firstId = null, seg = 0;
  while (t < e - 30 && seg < 8) {
    const avail = Math.max(400, ((src - trim) * 1000) / speed);
    const end = Math.min(e, t + avail);
    const id = await create({ kind: "media", assetId: entry.id, name: seg ? `${name} (loop ${seg})` : name, x, y, startMs: t, durationMs: end - t }, name);
    if (id) {
      if (!firstId) firstId = id;
      let bw = null, bh = null;
      const g = await run(`layer.get ${name}`, () => ac.layer.get({ id, fields: ["box"] }));
      if (g?.box) { bw = g.box.width; bh = g.box.height; }
      if (bw > 0 && bh > 0) { const sc = fit === "cover" ? Math.max(w / bw, h / bh) : Math.min(w / bw, h / bh); const ok = await run(`layer.set scale ${name}`, () => ac.layer.set({ ids: [id], values: { scale: sc }, mode: "base" })); if (ok) baseScale.set(id, sc); }
      else diag.push(`could not measure ${file}; left at native size`);
      if (trim > 0) await run(`clip trimInMs ${name}`, () => ac.layer.set({ ids: [id], values: { trimInMs: Math.round(trim * 1000) }, mode: "base" }));
      if (speed !== 1) await run(`clip speed ${name}`, () => ac.layer.set({ ids: [id], values: { "playback.speed": speed }, mode: "base" }));
      await run(`clip volume ${name}`, () => ac.layer.set({ ids: [id], values: { volume: 0 }, mode: "base" }));
      if (gray) await fx(id, "adjust", { saturate: 0 });
      if (fade && seg === 0) await fadeIn(id, t, fade);
    }
    t = end; trim = 0; seg++;
  }
  if (veil > 0) await rect({ x, y, w, h, fill: BLACK, a: veil, s, e, name: `Veil ${name}` });
  return firstId;
}
// photo with optional desaturate + dim veil + slow push. Returns the photo id.
async function still(file, { x = 0, y = 0, w = 1920, h = 1080, s, e, fit = "cover", gray = false, veil = 0, push = null, name }) {
  const id = await photo(file, { x, y, w, h, s, e, fit, name });
  if (gray) await fx(id, "adjust", { saturate: 0 });
  if (push) await pushIn(id, s, e, push[0], push[1]);
  if (veil > 0) await rect({ x, y, w, h, fill: BLACK, a: veil, s, e, name: `Veil ${name ?? file}` });
  return id;
}

// ============================================================
// ACT 3: THE 3D REVOLUTION  (270,000 - 515,100 ms)
// ============================================================
{
  // ---------- TIMING CONSTANTS (ACT 3): measured line starts, edit only here ----------
  const ACT = { start: 270000, end: 515100, words: [82, 47, 34, 24, 42, 17, 44, 23, 49, 29, 37, 11, 33, 29, 27],
    starts: [270000, 317100, 338900, 352820, 361820, 379660, 387680, 410820, 421520, 440960, 457620, 472320, 480860, 492920, 505300] };   // MEASURED line starts (ms, absolute)
  // lines: 0 Sep 11/delay/PS2 | 1 dimension jump | 2 6M,$250M | 3 name on box | 4 $11M vs $250M | 5 places | 6 Vice City 48h
  //        7 Leonida match-cut | 8 radio/attitude | 9 San Andreas | 10 6M vs 27.5M | 11 three games | 12 5y10m | 13 files | 14 JUN 2005
  // -------------------------------------------------------------------------------------------
  SC.s = ACT.start; SC.e = ACT.end;
  const { ls, nx, p } = timing("ACT 3", ACT);
  await bg(ACT.start, ACT.end, "A3 BG");

  // --- L0: title, SEPTEMBER 11 2001 (text only), DELAYED. EDITED., GTA III cover + OCT 2001 / PS2 ---
  await title(3, "THE 3D REVOLUTION", ls[0], p(0, 0.10));
  const d11 = await txt("SEPTEMBER 11, 2001", { x: 0, y: -40, size: 120, color: WHITE, font: LIGHT, weight: 700, s: p(0, 0.13), e: p(0, 0.80), anim: "fade-up", unit: "word", stagger: 260, name: "A3 Sep 11" });
  await txt("A RELEASE DATE, WEEKS AWAY", { x: 0, y: 70, size: 36, color: GREY, font: LIGHT, s: p(0, 0.30), e: p(0, 0.80), anim: "fade-up", unit: "word", stagger: 120, name: "A3 weeks away" });
  await stamp("DELAYED.", { x: -330, y: 230, s: p(0, 0.52), e: p(0, 0.80), rot: -6, name: "delayed" });
  await stamp("EDITED.", { x: 330, y: 230, s: p(0, 0.64), e: p(0, 0.80), rot: 5, name: "edited" });
  await txt("3 WEEKS", { x: -330, y: 330, size: 34, color: GREY, font: LIGHT, s: p(0, 0.56), e: p(0, 0.80), name: "A3 3 weeks" });
  {
    const c0 = p(0, 0.80);
    await bg(c0, nx[0], "A3 BG cover");
    const c = await photo("cover_gta3_steam.jpg", { x: -330, y: 0, w: 500, h: 750, s: c0, e: nx[0], name: "GTA III cover" }); await slam(c, c0, 1.3); await pushIn(c, c0, nx[0], 1.0, 1.05);
    await fx(c, "glow", { intensity: 0.5, color: ORANGE, size: 30 });
    const o = await txt("OCT 2001", { x: 360, y: -60, size: 170, color: ORANGE, s: c0 + 250, e: nx[0], name: "A3 OCT 2001" }); await slam(o, c0 + 250, 1.5);
    await txt("PLAYSTATION 2", { x: 360, y: 90, size: 64, color: WHITE, font: LIGHT, weight: 800, s: c0 + 600, e: nx[0], name: "A3 PS2", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L1: BIG BEAT 5, the dimension jump (top-down tilts, crossfades into 3D street) ---
  {
    const s = ls[1], e = nx[1], x0 = p(1, 0.50);
    await bg(s, e, "A3 BG L1");
    const td = await photo("gta1-topdown-screenshot.png", { x: 0, y: -20, w: 900, h: 675, s, e: x0 + 700, name: "GTA1 top-down" });
    await pose(td, "rotation", [[s, 0, "ease-in-out"], [x0, -7]]); await pushIn(td, s, x0, 1.0, 1.12); await fadeOut(td, x0, 700);
    await txt("1997 · FROM ABOVE", { x: 0, y: 410, size: 40, color: GREY, font: LIGHT, weight: 700, s, e: x0 + 400, name: "A3 from above", anim: "fade-up", unit: "word", stagger: 100 });
    const st = await still("13-gta3-pc-stealing.jpg", { s: x0, e, fit: "cover", veil: 0.25, push: [1.0, 1.12], name: "GTA3 street" });
    await fadeIn(st, x0, 700); await flash(x0, WHITE, 220);
    const l = await txt("2001 · BEHIND THE PLAYER", { x: 0, y: 410, size: 52, color: WHITE, font: LIGHT, weight: 800, s: x0 + 500, e, name: "A3 behind player", anim: "fade-up", unit: "word", stagger: 120 });
    await txt("A WORLD, NOT A LEVEL.", { x: 0, y: -380, size: 90, color: ORANGE, s: p(1, 0.82), e, name: "A3 world not level", anim: "fade-up", unit: "word", stagger: 140 });
  }

  // --- L2: 6M COPIES counts, $250M+ slams, tag YEAR ONE ---
  {
    const s = ls[2], e = nx[2], st = (e - s) / 2;
    await bg(s, e, "A3 BG L2");
    await clip("coverr_crowd-cheering.mp4", { s, e, veil: 0.8, name: "A3 crowd cheering" });
    await txt("YEAR ONE", { x: 0, y: -330, size: 56, color: ORANGE, font: LIGHT, weight: 800, s: s + 100, e, name: "A3 YEAR ONE", anim: "fade-up", unit: "letter", stagger: 40 });
    await count(["0", "1.5M", "3M", "4.5M"], "6M", { x: -420, y: -30, size: 260, color: WHITE, finalColor: WHITE, s, step: 360, e, name: "A3 6M" });
    await txt("COPIES", { x: -420, y: 140, size: 38, color: GREY, font: LIGHT, weight: 600, s: s + 600, e, name: "A3 6M cap", anim: "fade-up" });
    const m = await txt("$250M+", { x: 420, y: -30, size: 260, color: ORANGE, s: s + st, e, name: "A3 $250M+" }); await slam(m, s + st, 1.7); await flash(s + st, ORANGE, 220);
    await fx(m, "glow", { intensity: 1, color: ORANGE, size: 50 });
    await txt("SALES", { x: 420, y: 140, size: 38, color: GREY, font: LIGHT, weight: 600, s: s + st + 300, e, name: "A3 $250M cap", anim: "fade-up" });
  }

  // --- L3: slow zoom into the Rockstar logo, "A NAME PEOPLE LOOK FOR." ---
  {
    const s = ls[3], e = nx[3];
    await bg(s, e, "A3 BG L3");
    const lg = await rstar(0, -60, 560, s, e, "R* zoom"); await pushIn(lg, s, e, 1.0, 1.38);
    await txt("A NAME PEOPLE LOOK FOR.", { x: 0, y: 400, size: 90, color: WHITE, s: p(3, 0.25), e, name: "A3 name people look for", anim: "fade-up", unit: "word", stagger: 150 });
  }

  // --- L4: $11M vs $250M+ bars, ~23x, SALES, NOT PROFIT ---
  {
    const s = ls[4], e = nx[4];
    await bg(s, e, "A3 BG L4");
    await still("ov_money_2.jpg", { s, e, fit: "cover", veil: 0.86, name: "A3 money bg" });
    await bars({ base: 250, hFull: 520, items: [{ x: -300, frac: 11 / 250, valueText: "$11M", label: "PRICE · SEP 1999", color: GREY, at: p(4, 0.04) }, { x: 300, frac: 1, valueText: "$250M+", label: "SALES · YEAR ONE", color: ORANGE, valueColor: ORANGE, at: p(4, 0.30) }], e, name: "A3 bar" });
    const x = await txt("~23×", { x: 0, y: -60, size: 170, color: ORANGE, s: p(4, 0.68), e, name: "A3 23x" }); await slam(x, p(4, 0.68), 1.7); await fx(x, "glow", { intensity: 0.8, color: ORANGE, size: 40 });
    await txt("SALES, NOT PROFIT.", { x: 0, y: 410, size: 42, color: GREY, font: LIGHT, weight: 700, s: p(4, 0.76), e, name: "A3 sales not profit", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L5: slow zoom on gameplay, "PLAYERS WANTED PLACES." ---
  {
    const s = ls[5], e = nx[5];
    await still("14-gta3-pc-walking.jpg", { s, e, fit: "cover", veil: 0.45, push: [1.0, 1.12], name: "GTA3 gameplay" });
    await txt("PLAYERS WANTED PLACES.", { x: 0, y: 0, size: 120, color: WHITE, s: p(5, 0.15), e, name: "A3 players wanted places", anim: "fade-up", unit: "word", stagger: 160 });
  }

  // --- L6: BIG BEAT 6, Vice City 48 hours (clock counts down, 1.4M climbs in steps) ---
  {
    const s = ls[6], e = nx[6], c0 = p(6, 0.22), c1 = p(6, 0.86);
    await bg(s, e, "A3 BG L6");
    await clip("broll-palm-beach-sunset.mp4", { s, e, veil: 0.68, name: "A3 palm sunset" });
    const cv = await photo("cover_gta-vice-city_steam.jpg", { x: -520, y: 0, w: 480, h: 720, s, e, name: "Vice City cover" }); await slam(cv, s, 1.3); await fx(cv, "glow", { intensity: 0.6, color: ORANGE, size: 30 });
    const dt = await txt("29 OCT 2002", { x: 330, y: -340, size: 110, color: WHITE, s: s + 200, e, name: "A3 29 OCT 2002" }); await slam(dt, s + 200, 1.5);
    const clk = []; for (let i = 0; i < 12; i++) clk.push(`${String(48 - 4 * i).padStart(2, "0")}:00:00`);
    const stepC = Math.round((c1 - c0) / 12);
    await count(clk, "00:00:00", { x: 330, y: -200, size: 130, color: WHITE, s: c0, step: stepC, e, name: "A3 48h clock" });
    await txt("48-HOUR COUNTDOWN", { x: 330, y: -110, size: 28, color: GREY, font: LIGHT, weight: 700, s: c0, e, name: "A3 clock cap" });
    await count(["0", "350K", "700K", "1.05M"], "1.4M", { x: 330, y: 60, size: 210, color: ORANGE, s: c0, step: Math.round((c1 - c0) / 5), e, name: "A3 1.4M" });
    await txt("COPIES IN 48 HOURS", { x: 330, y: 190, size: 30, color: GREY, font: LIGHT, weight: 700, s: c0, e, name: "A3 1.4M cap" });
    const eight = await txt("≈ 8 COPIES EVERY SECOND", { x: 330, y: 300, size: 54, color: ORANGE, font: LIGHT, weight: 800, s: c1, e, name: "A3 8 per second" }); await slam(eight, c1, 1.4);
  }

  // --- L7: match-cut Vice City art -> Leonida, "2002 -> 2026 · 24 YEARS" ---
  {
    const s = ls[7], e = nx[7], m = p(7, 0.30);
    await bg(s, e, "A3 BG L7");
    const cv = await clip("coverr_miami-beach.mp4", { s, e: m + 400, veil: 0.1, name: "A3 miami beach (Vice City side)" });
    if (cv) { await pushIn(cv, s, m, 1.0, 1.5); await fadeOut(cv, m, 400); }
    await clip("gta-vi-trailer-2.mp4", { s: m, e, from: 17, veil: 0.25, fade: 450, name: "A3 GTA VI trailer 2 (Leonida)" }); await flash(m, WHITE, 220);
    await txt("2002 → 2026 · 24 YEARS", { x: 0, y: 380, size: 96, color: WHITE, s: m + 500, e, name: "A3 24 years", anim: "fade-up", unit: "word", stagger: 150 });
    await txt("LEONIDA", { x: 0, y: -400, size: 40, color: ORANGE, font: LIGHT, weight: 800, s: m + 700, e, name: "A3 Leonida tag" });
  }

  // --- L8: equalizer bars under Vice City strip (graphic), RADIO · ADS · ATTITUDE ---
  {
    const s = ls[8], e = nx[8];
    await bg(s, e, "A3 BG L8");
    await clip("broll-neon-hotel.mp4", { s, e, veil: 0.74, name: "A3 neon hotel" });
    const st = await photo("vicecity-gameplay.jpg", { x: 0, y: -170, w: 1100, h: 424, s, e, name: "Vice City strip" }); await fadeIn(st, s, 500);
    for (let i = 0; i < 20; i++) {
      const x = -475 + i * 50, b = await rect({ x, y: 300, w: 26, h: 60, fill: ORANGE, s, e, name: `EQ bar ${i}` });
      const keys = []; for (let k = 0; k <= 8; k++) keys.push([p(8, k / 8), 40 + ((i * 37 + k * 53) % 11) * 18, "ease-in-out"]);
      await pose(b, "height", keys);
    }
    await txt("RADIO · ADS · ATTITUDE", { x: 0, y: 465, size: 64, color: WHITE, s: p(8, 0.25), e, name: "A3 radio ads attitude", anim: "typewriter", unit: "letter", stagger: 55 });
  }

  // --- L9: San Andreas cover reveal 26 OCT 2004, 27.5M, badge ---
  {
    const s = ls[9], e = nx[9];
    await bg(s, e, "A3 BG L9");
    await clip("coverr_desert-highway.mp4", { s, e, veil: 0.7, name: "A3 desert highway" });
    const cv = await photo("cover_gta-san-andreas_steam.jpg", { x: -500, y: 0, w: 480, h: 720, s, e, name: "San Andreas cover" }); await slam(cv, s, 1.3); await fx(cv, "glow", { intensity: 0.6, color: ORANGE, size: 30 });
    const dt = await txt("26 OCT 2004", { x: 340, y: -300, size: 110, color: WHITE, s: s + 200, e, name: "A3 26 OCT 2004" }); await slam(dt, s + 200, 1.5);
    await count(["0", "7M", "14M", "21M"], "27.5M", { x: 340, y: -60, size: 250, color: ORANGE, s: p(9, 0.18), step: Math.round((nx[9] - ls[9]) * 0.1), e, name: "A3 27.5M" });
    await txt("COPIES", { x: 340, y: 110, size: 36, color: GREY, font: LIGHT, weight: 700, s: p(9, 0.18), e, name: "A3 27.5M cap" });
    await stamp("BEST-SELLING PS2 GAME EVER", { x: 340, y: 270, size: 36, s: p(9, 0.68), e, rot: -3, name: "best ps2" });
  }

  // --- L10: bars 6M (GTA III yr 1) vs 27.5M (San Andreas), ~4.6x, DIFFERENT TIME FRAMES ---
  {
    const s = ls[10], e = nx[10];
    await bg(s, e, "A3 BG L10");
    await bars({ base: 280, hFull: 560, items: [{ x: -300, frac: 6 / 27.5, valueText: "6M", label: "GTA III · YEAR ONE", color: GREY, at: p(10, 0.05) }, { x: 300, frac: 1, valueText: "27.5M", label: "SAN ANDREAS", color: ORANGE, valueColor: ORANGE, at: p(10, 0.30) }], e, name: "A3 bar2" });
    const x = await txt("~4.6×", { x: -20, y: -190, size: 150, color: ORANGE, s: p(10, 0.68), e, name: "A3 4.6x" }); await slam(x, p(10, 0.68), 1.7);
    await txt("DIFFERENT TIME FRAMES", { x: 0, y: 415, size: 38, color: GREY, font: LIGHT, weight: 700, s: p(10, 0.74), e, name: "A3 different time frames", anim: "fade-up", unit: "word", stagger: 100 });
  }

  // --- L11: mini timeline sweep OCT 2001 - OCT 2002 - OCT 2004 ---
  {
    const s = ls[11], e = nx[11];
    await bg(s, e, "A3 BG L11");
    await clip("coverr_nyc-streets.mp4", { s, e, veil: 0.82, name: "A3 nyc streets" });
    await hLine(-600, 600, 0, { s: p(11, 0.05), grow: Math.round((e - s) * 0.7), e, steps: 10, name: "A3 sweep" });
    await node(-600, 0, { s: p(11, 0.05), e, label: "OCT 2001", sub: "GTA III", dy: 80, name: "oct01" });
    await node(-200, 0, { s: p(11, 0.30), e, label: "OCT 2002", sub: "VICE CITY", dy: 80, name: "oct02" });
    await node(600, 0, { s: p(11, 0.70), e, label: "OCT 2004", sub: "SAN ANDREAS", dy: 80, name: "oct04" });
    await txt("THREE GAMES · THREE YEARS", { x: 0, y: -200, size: 70, color: WHITE, s: p(11, 0.1), e, name: "A3 three games", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L12: Rockstar logo + Dundee studio; sweep DEC 1998 -> OCT 2004, 5 YEARS, 10 MONTHS ---
  {
    const s = ls[12], e = nx[12];
    await still("loc-dundee-tay-bridge.jpg", { s, e, fit: "cover", veil: 0.55, push: [1.0, 1.08], name: "Dundee Tay Bridge" });
    const lg = await rstar(-800, -440, 110, s, e, "R* corner A3"); await fadeIn(lg, s, 500);
    await hLine(-700, 700, 330, { s: p(12, 0.12), grow: Math.round((e - s) * 0.6), e, steps: 12, name: "A3 5y10m" });
    await node(-700, 330, { s: p(12, 0.12), e, label: "DEC 1998", dy: 70, name: "dec98" });
    await node(700, 330, { s: p(12, 0.72), e, label: "OCT 2004", dy: 70, name: "oct04b" });
    const big = await txt("5 YEARS, 10 MONTHS", { x: 0, y: 160, size: 110, color: ORANGE, s: p(12, 0.72), e, name: "A3 5y10m text" }); await slam(big, p(12, 0.72), 1.5);
    await txt("A LABEL. A DUNDEE STUDIO. THE BEST-SELLING PS2 GAME EVER.", { x: 0, y: -330, size: 46, color: WHITE, font: LIGHT, weight: 700, s: p(12, 0.2), e, name: "A3 label studio", anim: "fade-up", unit: "word", stagger: 110, maxWidth: 1500 });
  }

  // --- L13: darkened gameplay, scan line over faint file-folder icons ---
  {
    const s = ls[13], e = nx[13];
    await bg(s, e, "A3 BG L13");
    await still("sanandreas-screen1.jpg", { x: 0, y: 0, w: 1100, h: 880, s, e, fit: "contain", veil: 0.7, push: [1.0, 1.05], name: "SA gameplay dark" });
    for (let i = 0; i < 6; i++) {
      const x = -600 + i * 240, y = i % 2 ? -150 : -280;
      await rect({ x, y: y + 6, w: 96, h: 66, fill: SOFT, a: 0.32, radius: 6, s: s + 300, e, name: `Folder body ${i}` });
      await rect({ x: x - 26, y: y - 34, w: 42, h: 14, fill: SOFT, a: 0.32, radius: 4, s: s + 300, e, name: `Folder tab ${i}` });
    }
    for (let k = 0; k < 2; k++) {
      const a = s + 500 + k * Math.round((e - s) * 0.42), b = a + Math.round((e - s) * 0.4);
      const sc = await rect({ x: 0, y: -540, w: 1920, h: 6, fill: ORANGE, s: a, e: b, name: `Scan line ${k}` }); await fx(sc, "glow", { intensity: 1, color: ORANGE, size: 30 });
      await pose(sc, "y", [[a, -540, "linear"], [b, 540]]);
    }
    await txt("EVERY FILE · EVERY LINE · EVERY CORNER", { x: 0, y: 400, size: 46, color: SOFT, font: LIGHT, weight: 700, s: p(13, 0.45), e, name: "A3 every file", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L14: JUNE 2005 types in, file name glitches to ???, hard cut to black ---
  {
    const s = ls[14], e = nx[14], g = p(14, 0.62), k = p(14, 0.84);
    await bg(s, k, "A3 BG L14");
    await txt("JUNE 2005", { x: 0, y: -110, size: 170, color: WHITE, s: p(14, 0.04), e: k, name: "A3 JUNE 2005", anim: "typewriter", unit: "letter", stagger: 70 });
    await txt("SA_DATA_0042.DAT", { x: 0, y: 70, size: 64, color: GREY, font: LIGHT, weight: 600, s: p(14, 0.38), e: g, name: "A3 file name" });
    const q = await txt("???", { x: 0, y: 70, size: 96, color: ORANGE, s: g, e: k, name: "A3 file ???" }); await fx(q, "glitch", { amount: 0.9 }); await flash(g, ORANGE, 200);
    await bg(k, ACT.end, "A3 black end");
  }
}

// ============================================================
// ACT 4: THE FIRST FALL  (515,100 - 666,400 ms)
// ============================================================
{
  // ---------- TIMING CONSTANTS (ACT 4): measured line starts, edit only here ----------
  const ACT = { start: 515100, end: 666400, words: [16, 48, 54, 38, 22, 29, 36, 28, 24, 41, 12, 46],
    starts: [515560, 523000, 543120, 564960, 582480, 591380, 600040, 613280, 623520, 632040, 644720, 651220] };   // MEASURED line starts (ms, absolute)
  // lines: 0 title+M badge tease | 1 summer 2005 / modder | 2 headlines + ESRB | 3 rating flip | 4 M vs AO split | 5 retail pull
  //        6 response | 7 2009 settlement | 8 one file one person | 9 HIT-MAKER -> RISK | 10 <7 years | 11 GTA IV cliffhanger
  // NOTE: 394 words at the natural 138.7 wpm (170 s) does not fit 151.3 s; timing() raises the rate just enough and logs it.
  // -------------------------------------------------------------------------------------------
  SC.s = ACT.start; SC.e = ACT.end;
  const { ls, nx, p } = timing("ACT 4", ACT);
  await bg(ACT.start, ACT.end, "A4 BG");

  // --- L0: title, M rating badge hairline-cracks and glitches toward AO (tease, not the reveal) ---
  {
    const s = ls[0], e = nx[0], b0 = p(0, 0.50);
    await title(4, "THE FIRST FALL", ACT.start, p(0, 0.48));
    const box = await rect({ x: 0, y: 0, w: 300, h: 400, fill: "#00000000", stroke: { color: WHITE, width: 10 }, radius: 18, s: b0, e, name: "M badge box" }); await slam(box, b0, 1.4);
    const m = await txt("M", { x: 0, y: 0, size: 300, color: WHITE, s: b0, e, name: "M badge text" }); await slam(m, b0, 1.4);
    await txt("MATURE", { x: 0, y: 250, size: 34, color: GREY, font: LIGHT, weight: 700, s: b0 + 300, e, name: "M badge cap" });
    await crack([[-70, -200], [-15, -120], [-75, -40], [15, 30], [-35, 120], [45, 200]], { s: b0 + 900, stepMs: 150, e, color: ORANGE, th: 4, glowIt: true, name: "A4 badge crack" });
    const ao = await txt("AO", { x: 0, y: 0, size: 300, color: AO, s: p(0, 0.80), e, name: "AO ghost" });
    await pose(ao, "opacity", [[p(0, 0.80), 0, "ease-out"], [p(0, 0.92), 0.4]]); await fx(ao, "glitch", { amount: 0.9 }); await fx(box, "glitch", { amount: 0.5 });
  }

  // --- L1: SUMMER 2005, SA PC box, modder forum card (text, no portrait), code scroll over HOT COFFEE MOD ---
  {
    const s = ls[1], e = nx[1];
    await bg(s, e, "A4 BG L1");
    await clip("coverr_gaming-setup.mp4", { s, e, veil: 0.8, name: "A4 gaming setup" });
    await txt("SUMMER 2005", { x: 0, y: -440, size: 90, color: WHITE, s: s + 100, e, name: "A4 SUMMER 2005", anim: "fade-up", unit: "word", stagger: 160 });
    const cv = await photo("sanandreas-screen2.jpg", { x: -540, y: 30, w: 440, h: 360, s: s + 300, e, name: "SA PC gameplay" }); await slam(cv, s + 300, 1.3);
    const c0 = p(1, 0.26);
    const card = await rect({ x: 330, y: -30, w: 780, h: 440, fill: PANEL, radius: 14, stroke: { color: MID, width: 3 }, s: c0, e, name: "Forum card" }); await slam(card, c0, 1.2);
    await rect({ x: 330, y: -210, w: 780, h: 56, fill: MID, s: c0, e, name: "Forum header" });
    await txt("MODDING FORUM · PC", { x: 330, y: -210, size: 26, color: SOFT, font: LIGHT, weight: 700, s: c0 + 150, e, name: "Forum header text" });
    await txt("PATRICK WILDENBORG", { x: 330, y: -110, size: 64, color: WHITE, s: c0 + 250, e, name: "Wildenborg name" });
    await txt("MODDER", { x: 330, y: -45, size: 30, color: ORANGE, font: LIGHT, weight: 800, s: c0 + 400, e, name: "Modder tag" });
    await txt("FOUND: CONTENT LOCKED AWAY IN THE GAME'S FILES", { x: 330, y: 20, size: 28, color: SOFT, font: LIGHT, weight: 600, s: c0 + 600, e, maxWidth: 700, name: "Found tag", anim: "fade-up", unit: "word", stagger: 70 });
    const hex = ["0x4F2A 0x91C0 0x00B7 0x3E11", "0x7A02 0xC4D9 0x5F60 0x0A8E", "0xE113 0x2B7C 0x9D04 0x61F5", "0x08AA 0x73E2 0xB190 0x4C3D"];
    for (let i = 0; i < hex.length; i++) await txt(hex[i], { x: 330, y: 90 + i * 28, size: 22, color: GREY, font: "Roboto Mono", weight: 500, s: c0 + 800 + i * 250, e, name: `Code ${i}` });
    const t0 = p(1, 0.62);
    const hc = await txt("HOT COFFEE MOD", { x: 330, y: 300, size: 100, color: ORANGE, s: t0, e, name: "HOT COFFEE MOD" }); await slam(hc, t0, 1.4);
    const sc = await rect({ x: -60, y: 300, w: 14, h: 120, fill: WHITE, a: 0.85, s: t0, e: t0 + 1800, name: "Code scan" }); await pose(sc, "x", [[t0, -60, "ease-in-out"], [t0 + 1800, 720]]);
  }

  // --- L2: headlines stack and slam, Clinton/FTC card, slow zoom to the ESRB logo ---
  {
    const s = ls[2], e = nx[2], x1 = p(2, 0.55);
    await clip("coverr_printing-press.mp4", { s, e: x1, veil: 0.74, name: "A4 printing press" });
    const wk = await photo("news-02-hot-coffee-wikipedia.png", { x: 470, y: 270, w: 520, h: 366, s: p(2, 0.38), e: x1, name: "Hot Coffee wikipedia card" }); await fadeIn(wk, p(2, 0.38), 500);
    for (const [i, w] of ["POLITICIANS", "PARENTS", "HEADLINES"].entries()) {
      const t = p(2, 0.02 + i * 0.09), y = -250 + i * 130;
      await rect({ x: -470, y, w: 760, h: 100, fill: PANEL, a: 0.92, radius: 10, stroke: { color: MID, width: 3 }, s: t, e: x1, name: `Headline card ${i}` });
      const h = await txt(w, { x: -470, y, size: 62, color: WHITE, s: t, e: x1, name: `Headline ${w}` }); await slam(h, t, 1.6);
    }
    const c = p(2, 0.30);
    await rect({ x: 470, y: -110, w: 760, h: 300, fill: PANEL, a: 0.92, radius: 10, stroke: { color: ORANGE, width: 4 }, s: c, e: x1, name: "Clinton card" });
    await txt("JULY 2005", { x: 470, y: -200, size: 40, color: ORANGE, font: LIGHT, weight: 800, s: c, e: x1, name: "Clinton date" });
    await txt("SEN. HILLARY CLINTON CALLS ON THE FTC TO INVESTIGATE", { x: 470, y: -90, size: 42, color: WHITE, font: LIGHT, weight: 800, s: c + 200, e: x1, maxWidth: 680, name: "Clinton text", anim: "fade-up", unit: "word", stagger: 90 });
    await bg(x1, e, "A4 BG ESRB");
    const lg = await photo("esrb-logo.png", { x: 0, y: -30, w: 600, h: 470, s: x1, e, name: "ESRB logo" }); await fadeIn(lg, x1, 500); await pushIn(lg, x1, e, 1.0, 1.5);
    await txt("THE BOARD THAT RATES GAMES IN AMERICA", { x: 0, y: 380, size: 46, color: SOFT, font: LIGHT, weight: 700, s: x1 + 400, e, name: "ESRB caption", anim: "fade-up", unit: "word", stagger: 110 });
  }

  // --- L3: BIG BEAT 7, the rating flip: 20 JUL 2005, M flips, glitches, lands as AO; shake + flash; hold ---
  {
    const s = ls[3], e = nx[3], f = p(3, 0.34);
    await bg(s, e, "A4 BG L3");
    const dt = await txt("20 JUL 2005", { x: 0, y: -400, size: 120, color: WHITE, s: s + 100, e, name: "A4 20 JUL 2005" }); await slam(dt, s + 100, 1.5);
    const mb = await rect({ x: -420, y: 10, w: 290, h: 380, fill: "#00000000", stroke: { color: WHITE, width: 10 }, radius: 18, s: s + 300, e: f + 220, name: "M badge A" });
    const mt = await txt("M", { x: -420, y: 10, size: 290, color: WHITE, s: s + 300, e: f + 220, name: "M text A" });
    await slam(mb, s + 300, 1.3); await slam(mt, s + 300, 1.3); await pose(mb, "scale", [[f, 1, "ease-in"], [f + 200, 0.02]]); await pose(mt, "scale", [[f, 1, "ease-in"], [f + 200, 0.02]]);
    const ab = await rect({ x: -420, y: 10, w: 290, h: 380, fill: "#00000000", stroke: { color: AO, width: 12 }, radius: 18, s: f + 200, e, name: "AO badge" });
    const at = await txt("AO", { x: -420, y: 10, size: 270, color: AO, s: f + 200, e, name: "AO text" });
    await pose(ab, "scale", [[f + 200, 0.02, "ease-out-back"], [f + 560, 1]]); await pose(at, "scale", [[f + 200, 0.02, "ease-out-back"], [f + 560, 1]]);
    await fx(at, "glitch", { amount: 0.8 }); await fx(ab, "glow", { intensity: 0.9, color: AO, size: 40 }); await fx(at, "glow", { intensity: 0.9, color: AO, size: 40 });
    await flash(f + 560, AO, 260); await shake(ab, -420, 10, f + 560); await shake(at, -420, 10, f + 560);
    await txt("MATURE → ADULTS ONLY", { x: -420, y: 280, size: 46, color: WHITE, font: LIGHT, weight: 800, s: f + 700, e, name: "A4 M to AO", anim: "fade-up", unit: "word", stagger: 110, maxWidth: 800 });
    const c3 = p(3, 0.18);
    const cd = await rect({ x: 420, y: 10, w: 760, h: 520, fill: PANEL, radius: 14, stroke: { color: MID, width: 3 }, s: c3, e, name: "ESRB notice card" }); await fadeIn(cd, c3, 600);
    await rect({ x: 420, y: -210, w: 760, h: 60, fill: MID, s: c3, e, name: "ESRB notice header" });
    await txt("ESRB · RATING CHANGE NOTICE", { x: 420, y: -210, size: 28, color: SOFT, font: LIGHT, weight: 800, s: c3 + 200, e, name: "ESRB notice head text" });
    await txt("GRAND THEFT AUTO: SAN ANDREAS", { x: 420, y: -110, size: 48, color: WHITE, font: LIGHT, weight: 800, s: c3 + 350, e, maxWidth: 700, name: "ESRB notice title" });
    await txt("MATURE (17+)  →  ADULTS ONLY (18+)", { x: 420, y: 10, size: 44, color: ORANGE, font: LIGHT, weight: 800, s: c3 + 700, e, maxWidth: 700, name: "ESRB notice change", anim: "fade-up", unit: "word", stagger: 120 });
    await txt("REASON: UNUSED SEXUAL CONTENT LOCKED IN THE GAME FILES", { x: 420, y: 140, size: 28, color: GREY, font: LIGHT, weight: 700, s: c3 + 1100, e, maxWidth: 680, name: "ESRB notice reason", anim: "fade-up", unit: "word", stagger: 70 });
  }

  // --- L4: split graphic  M · 17+  vs  AO · 18+  with a gap labeled SHELF / NO SHELF ---
  {
    const s = ls[4], e = nx[4];
    await bg(s, e, "A4 BG L4");
    await rect({ x: -400, y: -60, w: 600, h: 360, fill: PANEL, radius: 14, stroke: { color: WHITE, width: 6 }, s, e, name: "Split M card" });
    await rect({ x: 400, y: -60, w: 600, h: 360, fill: PANEL, radius: 14, stroke: { color: AO, width: 6 }, s: p(4, 0.18), e, name: "Split AO card" });
    const a = await txt("M · 17+", { x: -400, y: -80, size: 140, color: WHITE, s: s + 100, e, name: "Split M" }); await slam(a, s + 100, 1.4);
    await txt("SEVENTEEN AND UP", { x: -400, y: 40, size: 30, color: GREY, font: LIGHT, weight: 700, s: s + 500, e, name: "Split M cap" });
    const b = await txt("AO · 18+", { x: 400, y: -80, size: 140, color: AO, s: p(4, 0.18), e, name: "Split AO" }); await slam(b, p(4, 0.18), 1.4);
    await txt("ADULTS ONLY", { x: 400, y: 40, size: 30, color: GREY, font: LIGHT, weight: 700, s: p(4, 0.18) + 400, e, name: "Split AO cap" });
    for (const [i, x] of [-120, 120].entries()) await rect({ x, y: -60, w: 4, h: 380, fill: ORANGE, s: p(4, 0.45), e, name: `Gap line ${i}` });
    const g = await txt("SHELF / NO SHELF", { x: 0, y: 270, size: 110, color: ORANGE, s: p(4, 0.50), e, name: "SHELF NO SHELF" }); await slam(g, p(4, 0.50), 1.5);
  }

  // --- L5: retail pull, cases tumble off a shelf (the only physics flourish; keyframed, no physics engine), FTC WARNING ---
  {
    const s = ls[5], e = nx[5], t0 = p(5, 0.30);
    await bg(s, e, "A4 BG L5");
    await txt("RETAILERS PULL THE GAME", { x: 0, y: -400, size: 76, color: WHITE, s: s + 100, e, name: "A4 retailers pull", anim: "fade-up", unit: "word", stagger: 120 });
    await rect({ x: 0, y: 130, w: 1500, h: 24, fill: SOFT, s, e, name: "Shelf plank" });
    for (let i = 0; i < 10; i++) {
      const x = -540 + i * 120, c = await rect({ x, y: 53, w: 92, h: 130, fill: PANEL, stroke: { color: SOFT, width: 4 }, radius: 4, s, e, name: `Game case ${i}` });
      const t = t0 + i * 110, dir = i % 2 ? -1 : 1;
      await pose(c, "x", [[t, x, "ease-in"], [t + 900, x + dir * (170 + (i * 37) % 130)]]);
      await pose(c, "y", [[t, 53, "ease-in"], [t + 900, 760]]);
      await pose(c, "rotation", [[t, 0, "ease-in"], [t + 900, dir * (110 + i * 18)]]);
    }
    await stamp("FTC WARNING", { x: 0, y: -230, size: 84, s: p(5, 0.62), e, rot: -6, color: AO, name: "ftc" });
  }

  // --- L6: quiet card, R* logo, RESPONSE -> DAMAGE CONTROL ---
  {
    const s = ls[6], e = nx[6], m = p(6, 0.50);
    await bg(s, e, "A4 BG L6");
    await still("act4-law-books.jpg", { s, e, fit: "cover", veil: 0.82, push: [1.0, 1.06], name: "A4 law books" });
    const lg = await rstar(0, -200, 160, s, e, "R* quiet A4"); await pose(lg, "opacity", [[s, 0, "ease-out-expo"], [s + 900, 0.5]]);
    await txt("RESPONSE", { x: 0, y: 70, size: 100, color: GREY, s: p(6, 0.10), e: m, name: "A4 RESPONSE", anim: "fade-up", unit: "letter", stagger: 40 });
    const dc = await txt("DAMAGE CONTROL", { x: 0, y: 70, size: 170, color: WHITE, s: m, e, name: "A4 DAMAGE CONTROL" }); await slam(dc, m, 1.4);
    await txt("THE LABEL THAT SOLD ATTITUDE LEARNS A NEW SKILL", { x: 0, y: 260, size: 36, color: GREY, font: LIGHT, weight: 600, s: m + 600, e, name: "A4 new skill", anim: "fade-up", unit: "word", stagger: 90 });
  }

  // --- L7: 2009 slams, SHAREHOLDER SETTLEMENT, $20M+ counts, persistent REPORTED tag ---
  {
    const s = ls[7], e = nx[7], c0 = p(7, 0.32);
    await bg(s, e, "A4 BG L7");
    await clip("mixkit_courtroom-judge.mp4", { s, e, veil: 0.78, name: "A4 courtroom" });
    const y9 = await txt("2009", { x: 0, y: -250, size: 300, color: WHITE, s: s + 100, e, name: "A4 2009" }); await slam(y9, s + 100, 1.7);
    await txt("SHAREHOLDER SETTLEMENT", { x: 0, y: -70, size: 72, color: SOFT, font: LIGHT, weight: 800, s: p(7, 0.16), e, name: "A4 shareholder", anim: "fade-up", unit: "word", stagger: 140 });
    await count(["0", "$5M", "$10M", "$15M"], "$20M+", { x: 0, y: 120, size: 230, color: ORANGE, s: c0, step: Math.round((e - s) * 0.1), e, name: "A4 $20M" });
    const [bx, tt] = await stamp("REPORTED", { x: 560, y: 250, size: 40, s: c0, e, rot: -6, color: WHITE, name: "reported" });
    await txt("CLASS ACTION · CUSTOMERS ALLEGEDLY MISLED", { x: 0, y: 360, size: 32, color: GREY, font: LIGHT, weight: 600, s: p(7, 0.55), e, name: "A4 class action", anim: "fade-up", unit: "word", stagger: 80 });
  }

  // --- L8: mini timeline OCT 2004 -> JUN 2005, one dot highlighted ---
  {
    const s = ls[8], e = nx[8];
    await bg(s, e, "A4 BG L8");
    await txt("SAN ANDREAS", { x: -740, y: -330, size: 40, color: GREY, font: LIGHT, weight: 800, s, e, name: "A4 SA label" });
    await hLine(-600, 600, 60, { s: p(8, 0.05), grow: Math.round((e - s) * 0.55), e, steps: 10, color: MID, name: "A4 tl" });
    const months = ["OCT", "NOV", "DEC", "JAN", "FEB", "MAR", "APR", "MAY"];
    for (let i = 0; i < 8; i++) await ell({ x: -600 + i * 150, y: 60, d: 16, fill: GREY, s: p(8, 0.05 + i * 0.07), e, name: `Month dot ${months[i]}` });
    await txt("OCT 2004", { x: -600, y: 140, size: 36, color: SOFT, font: LIGHT, weight: 800, s: p(8, 0.05), e, name: "A4 OCT 2004" });
    await node(600, 60, { s: p(8, 0.62), e, label: "JUN 2005", dy: 80, name: "jun05" }); await pulse(600, 60, p(8, 0.64), e, "A4 jun");
    const o = await txt("ONE FILE · ONE PERSON.", { x: 0, y: -170, size: 110, color: ORANGE, s: p(8, 0.66), e, name: "A4 one file one person" }); await slam(o, p(8, 0.66), 1.5);
  }

  // --- L9: dimmed logo, HIT-MAKER crossfades to RISK ---
  {
    const s = ls[9], e = nx[9], m = p(9, 0.52);
    await bg(s, e, "A4 BG L9");
    await still("act4-courtroom.jpg", { s, e, fit: "cover", veil: 0.86, name: "A4 courtroom still" });
    const lg = await rstar(0, -300, 160, s, e, "R* dim A4"); await pose(lg, "opacity", [[s, 0, "ease-out-expo"], [s + 800, 0.35]]);
    const h = await txt("HIT-MAKER", { x: 0, y: 20, size: 200, color: WHITE, s: p(9, 0.14), e: m + 400, name: "A4 HIT-MAKER" }); await pose(h, "opacity", [[p(9, 0.14), 0, "ease-out-expo"], [p(9, 0.14) + 500, 1], [m, 1, "ease-in"], [m + 400, 0]]);
    const r = await txt("RISK", { x: 0, y: 20, size: 300, color: ORANGE, s: m, e, name: "A4 RISK" }); await pose(r, "opacity", [[m, 0, "ease-out-expo"], [m + 400, 1]]); await fx(r, "glow", { intensity: 0.8, color: ORANGE, size: 40 });
    await txt("THE REPUTATION FOR PUSHING LIMITS IS NOW ALSO A LIABILITY.", { x: 0, y: 260, size: 38, color: GREY, font: LIGHT, weight: 600, s: p(9, 0.74), e, maxWidth: 1500, name: "A4 liability", anim: "fade-up", unit: "word", stagger: 100 });
  }

  // --- L10: timeline sweep DEC 1998 -> JUL 2005, <7 YEARS ---
  {
    const s = ls[10], e = nx[10];
    await bg(s, e, "A4 BG L10");
    await hLine(-700, 700, 60, { s: s + 100, grow: Math.round((e - s) * 0.6), e, steps: 12, name: "A4 sweep" });
    await node(-700, 60, { s: s + 100, e, label: "DEC 1998", dy: 80, name: "dec98b" });
    await node(700, 60, { s: p(10, 0.62), e, label: "JUL 2005", dy: 80, name: "jul05" });
    const y = await txt("<7 YEARS", { x: 0, y: -150, size: 190, color: ORANGE, s: p(10, 0.62), e, name: "A4 <7 years" }); await slam(y, p(10, 0.62), 1.6);
    await txt("FROM FOUNDING TO SCANDAL", { x: 0, y: -310, size: 40, color: GREY, font: LIGHT, weight: 700, s: p(10, 0.2), e, name: "A4 founding to scandal" });
  }

  // --- L11: cliffhanger, GTA IV cover held in silence, 29 APR 2008, tension, black ---
  {
    const s = ls[11], k = p(11, 0.90);
    await bg(s, k, "A4 BG L11");
    const cv = await clip("gta-iv-trailer-1.mp4", { s, e: k, from: 3, veil: 0.45, fade: 1400, name: "A4 GTA IV trailer" });
    const d = await txt("29 APR 2008", { x: 0, y: -30, size: 190, color: ORANGE, s: p(11, 0.35), e: k, name: "A4 29 APR 2008" }); await slam(d, p(11, 0.35), 1.5); await fx(d, "glow", { intensity: 0.8, color: ORANGE, size: 40 });
    await txt("A NEW GENERATION. A BIGGER CITY.", { x: 0, y: 130, size: 44, color: WHITE, font: LIGHT, weight: 700, s: p(11, 0.52), e: k, name: "A4 bigger city", anim: "fade-up", unit: "word", stagger: 110, maxWidth: 1200 });
    await bg(k, ACT.end, "A4 black end");
  }
}

// ============================================================
// ACT 5: THE MACHINE  (666,400 - 853,500 ms)
// ============================================================
{
  // ---------- TIMING CONSTANTS (ACT 5): measured line starts, edit only here ----------
  const ACT = { start: 666400, end: 853500, words: [20, 23, 29, 30, 30, 20, 28, 21, 52, 22, 27, 11, 12, 28, 19, 32],
    starts: [668300, 678240, 688360, 701480, 715640, 731380, 737620, 751740, 760900, 777580, 789120, 804660, 811040, 818080, 829620, 838600] };   // MEASURED line starts (ms, absolute)
  // lines: 0 GTA IV day one | 1 week one | 2 scandal->record | 3 RDR 2010 | 4 GTA V $800M/$1B | 5 2.6x | 6 ~235M | 7 GTA Online door
  //        8 Shark Cards (LEAKED) | 9 studio with a stream | 10 RDR2 dots/17M/89M | 11 17M in 14 days | 12 records/franchises/stream
  //        13 machines run on people | 14 what it demands | 15 SEP 2014 Benzies
  // -------------------------------------------------------------------------------------------
  SC.s = ACT.start; SC.e = ACT.end;
  const { ls, nx, p } = timing("ACT 5", ACT);
  await bg(ACT.start, ACT.end, "A5 BG");

  // --- L0 + L1: BIG BEAT 8, GTA IV launch: 3.6M counts, $310M slams (DAY ONE); then ~6M / $500M+ (WEEK ONE) + badge ---
  {
    const s = ls[0], e = nx[0], w0 = p(0, 0.30), e1 = nx[1];
    await title(5, "THE MACHINE", ACT.start, w0);
    await still("frame-gta4-ferry-terminal.jpg", { s: w0, e, fit: "cover", veil: 0.72, push: [1.0, 1.08], name: "Liberty City dim" });
    await clip("coverr_nyc-skyline.mp4", { s: e, e: e1, veil: 0.74, name: "A5 NYC skyline (week one)" });
    const cv = await photo("24-gta4-cover.jpg", { x: -640, y: 0, w: 440, h: 600, s: w0, e, name: "GTA IV cover A5" }); await slam(cv, w0, 1.3);
    await txt("DAY ONE", { x: 220, y: -330, size: 56, color: ORANGE, font: LIGHT, weight: 800, s: w0 + 200, e, name: "A5 DAY ONE", anim: "fade-up", unit: "letter", stagger: 40 });
    await count(["0", "1.2M", "2.4M"], "3.6M", { x: 220, y: -150, size: 200, color: WHITE, s: w0 + 300, step: Math.round((e - w0) * 0.07), e, name: "A5 3.6M" });
    await txt("COPIES", { x: 560, y: -120, size: 40, color: GREY, font: LIGHT, weight: 700, s: w0 + 600, e, name: "A5 3.6M cap" });
    const m = await txt("$310M", { x: 220, y: 90, size: 230, color: ORANGE, s: p(0, 0.68), e, name: "A5 $310M" }); await slam(m, p(0, 0.68), 1.7); await flash(p(0, 0.68), ORANGE, 240); await fx(m, "glow", { intensity: 1, color: ORANGE, size: 50 });
    // week one row (line 1)
    await txt("ONE WEEK LATER", { x: 220, y: -330, size: 56, color: ORANGE, font: LIGHT, weight: 800, s: e, e: e1, name: "A5 WEEK ONE", anim: "fade-up", unit: "word", stagger: 80 });
    const a = await txt("~6M", { x: -300, y: -60, size: 230, color: WHITE, s: e + 200, e: e1, name: "A5 ~6M" }); await slam(a, e + 200, 1.5);
    const b = await txt("$500M+", { x: 420, y: -60, size: 230, color: ORANGE, s: p(1, 0.30), e: e1, name: "A5 $500M+" }); await slam(b, p(1, 0.30), 1.6); await fx(b, "glow", { intensity: 0.9, color: ORANGE, size: 40 });
    await stamp("BIGGEST ENTERTAINMENT LAUNCH EVER, AT THE TIME", { x: 60, y: 230, size: 36, s: p(1, 0.62), e: e1, rot: -2, name: "biggest launch" });
  }

  // --- L2: split screen, AO badge (left) vs GTA IV bars (right): SCANDAL -> RECORD, hard cut ---
  {
    const s = ls[2], e = nx[2];
    await still("frame-gta4-niko.jpg", { s, e, fit: "cover", veil: 0.82, name: "Niko dim" });
    const ab = await rect({ x: -490, y: 0, w: 270, h: 350, fill: "#00000000", stroke: { color: AO, width: 12 }, radius: 18, s: s + 300, e, name: "AO badge A5" }); await slam(ab, s + 300, 1.4);
    const at = await txt("AO", { x: -490, y: 0, size: 250, color: AO, s: s + 300, e, name: "AO text A5" }); await slam(at, s + 300, 1.4);
    await rect({ x: 0, y: 0, w: 4, h: 760, fill: MID, s, e, name: "Split divider" });
    await bars({ base: 250, hFull: 430, w: 190, items: [{ x: 290, frac: 310 / 500, valueText: "$310M", label: "DAY ONE", color: GREY, at: p(2, 0.12) }, { x: 560, frac: 1, valueText: "$500M+", label: "WEEK ONE", color: ORANGE, valueColor: ORANGE, at: p(2, 0.32) }], e, valueSize: 66, name: "A5 gta4 bars" });
    const t = await txt("SCANDAL → RECORD", { x: 0, y: -440, size: 100, color: WHITE, s: p(2, 0.55), e, name: "A5 SCANDAL RECORD" }); await slam(t, p(2, 0.55), 1.5);
  }

  // --- L3: slow push-in on RDR cover, 2010, "A COMPANY THAT BUILDS WORLDS" ---
  {
    const s = ls[3], e = nx[3];
    await bg(s, e, "A5 BG L3");
    await clip("coverr_western-landscape.mp4", { s, e, veil: 0.6, name: "A5 western landscape" });
    const cv = await photo("28-rdr-cover.jpg", { x: -420, y: 0, w: 520, h: 720, s, e, name: "RDR cover" }); await fadeIn(cv, s, 700); await pushIn(cv, s, e, 1.0, 1.1);
    const y = await txt("2010", { x: 380, y: -150, size: 300, color: ORANGE, s: s + 300, e, name: "A5 2010" }); await slam(y, s + 300, 1.5);
    await txt("A COMPANY THAT BUILDS WORLDS", { x: 380, y: 140, size: 76, color: WHITE, s: p(3, 0.5), e, maxWidth: 800, name: "A5 builds worlds", anim: "fade-up", unit: "word", stagger: 150 });
  }

  // --- L4: BIG BEAT 9, GTA V: 17 SEP 2013, $800M day-one bar, taller $1B / 3 DAYS bar ---
  {
    const s = ls[4], e = nx[4];
    await bg(s, e, "A5 BG L4");
    await clip("gta-v-trailer.mp4", { s, e, from: 27, veil: 0.72, name: "A5 GTA V trailer" });
    const cv = await photo("25-gta5-cover.jpg", { x: -640, y: -20, w: 440, h: 580, s, e, name: "GTA V cover" }); await slam(cv, s, 1.3);
    const d = await txt("17 SEP 2013", { x: 100, y: -440, size: 100, color: WHITE, s: s + 200, e, name: "A5 17 SEP 2013" }); await slam(d, s + 200, 1.5);
    await bars({ base: 330, hFull: 600, w: 250, items: [{ x: -60, frac: 0.8, valueText: "$800M", label: "DAY ONE", color: ORANGE, valueColor: ORANGE, at: p(4, 0.28) }, { x: 300, frac: 1, valueText: "$1B", label: "THREE DAYS", color: SOFT, at: p(4, 0.56) }], e, name: "A5 gta5 bars" });
  }

  // --- L5: comparison GTA IV $310M -> GTA V $800M, ~2.6x, REPORTED SALES ---
  {
    const s = ls[5], e = nx[5];
    await bg(s, e, "A5 BG L5");
    await clip("gta-v-trailer-2.webm", { s, e, from: 5, veil: 0.84, name: "A5 GTA V trailer 2 bg" });
    await bars({ base: 300, hFull: 520, items: [{ x: -300, frac: 310 / 800, valueText: "$310M", label: "GTA IV · 2008 · DAY ONE", color: GREY, at: p(5, 0.05) }, { x: 300, frac: 1, valueText: "$800M", label: "GTA V · 2013 · DAY ONE", color: ORANGE, valueColor: ORANGE, at: p(5, 0.30) }], e, name: "A5 compare" });
    const x = await txt("~2.6×", { x: 0, y: -150, size: 170, color: ORANGE, s: p(5, 0.66), e, name: "A5 2.6x" }); await slam(x, p(5, 0.66), 1.7);
    await txt("REPORTED SALES.", { x: 0, y: 415, size: 40, color: GREY, font: LIGHT, weight: 700, s: p(5, 0.72), e, name: "A5 reported sales", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L6: ~235M counts up, TAKE-TWO · NOV 2026, #2 BEST-SELLING GAME EVER ---
  {
    const s = ls[6], e = nx[6];
    await still("frame-gta5-house.jpg", { s, e, fit: "cover", veil: 0.66, push: [1.0, 1.1], name: "GTA V house dim" });
    await count(["0", "60M", "120M", "180M"], "~235M", { x: 0, y: -80, size: 290, color: ORANGE, s: s + 200, step: Math.round((e - s) * 0.1), e, name: "A5 235M" });
    await txt("TAKE-TWO · NOV 2026", { x: 0, y: 130, size: 46, color: SOFT, font: LIGHT, weight: 800, s: p(6, 0.50), e, name: "A5 take-two nov", anim: "fade-up", unit: "word", stagger: 100 });
    await stamp("#2 BEST-SELLING GAME EVER", { x: 0, y: 290, size: 52, s: p(6, 0.66), e, rot: -3, name: "no2" });
  }

  // --- L7: 1 OCT 2013, GTA ONLINE title, door / portal wipe onto the key art ---
  {
    const s = ls[7], e = nx[7], o = p(7, 0.42);
    const ka = await still("cover-gta-online.jpg", { s, e, fit: "cover", veil: 0.2, name: "GTA Online key art" }); await fx(ka, "blur", { radius: 2 });
    const l = await rect({ x: -480, y: 0, w: 960, h: 1080, fill: PANEL, s, e: o + 900, name: "Door L" }); const r = await rect({ x: 480, y: 0, w: 960, h: 1080, fill: PANEL, s, e: o + 900, name: "Door R" });
    await pose(l, "x", [[o, -480, "ease-in-out"], [o + 900, -1440]]); await pose(r, "x", [[o, 480, "ease-in-out"], [o + 900, 1440]]);
    const d = await txt("1 OCT 2013", { x: 0, y: -260, size: 150, color: WHITE, s: s + 100, e: o + 200, name: "A5 1 OCT 2013" }); await slam(d, s + 100, 1.5);
    const lg = await photo("gta-online-logo.png", { x: 0, y: 80, w: 380, h: 375, s: s + 500, e: o + 200, name: "GTA Online logo" }); await slam(lg, s + 500, 1.4);
    await txt("TWO WEEKS AFTER LAUNCH", { x: 0, y: 400, size: 56, color: WHITE, font: LIGHT, weight: 800, s: o + 600, e, name: "A5 two weeks after", anim: "fade-up", unit: "word", stagger: 110 });
  }

  // --- L8: BIG BEAT 10, SHARK CARDS: $500M / YEAR in a dashed outline, LEAKED stamp flickers, ~$1.4M / DAY ---
  {
    const s = ls[8], e = nx[8];
    await bg(s, e, "A5 BG L8");
    await clip("coverr_money-cash.mp4", { s, e, veil: 0.74, name: "A5 money cash" });
    const sc = await txt("SHARK CARDS", { x: 0, y: -340, size: 150, color: WHITE, s: s + 100, e, name: "A5 SHARK CARDS" }); await slam(sc, s + 100, 1.5);
    await txt("IN-GAME MONEY · BOUGHT WITH REAL MONEY", { x: 0, y: -240, size: 34, color: GREY, font: LIGHT, weight: 700, s: p(8, 0.12), e, name: "A5 shark sub", anim: "fade-up", unit: "word", stagger: 90 });
    const c0 = p(8, 0.28);
    await dashBox(0, 40, 1180, 300, { s: c0, e, color: GREY, name: "A5 dash" });
    await count(["$0", "$100M", "$200M", "$300M", "$400M"], "$500M", { x: -160, y: 30, size: 230, color: ORANGE, s: c0 + 200, step: Math.round((e - s) * 0.045), e, name: "A5 $500M" });
    await txt("/ YEAR", { x: 400, y: 70, size: 80, color: GREY, s: c0 + 200, e, name: "A5 per year" });
    for (let i = 0; i < 6; i++) await stamp("LEAKED · NEVER CONFIRMED", { x: 540, y: -165, size: 38, s: p(8, 0.50 + i * 0.03), e: p(8, 0.50 + i * 0.03) + 150, rot: -7, color: WHITE, name: `leaked flicker ${i}` });
    await stamp("LEAKED · NEVER CONFIRMED", { x: 540, y: -165, size: 38, s: p(8, 0.70), e, rot: -7, color: WHITE, name: "leaked final" });
    await count(["≈ $0.2M / DAY", "≈ $0.6M / DAY", "≈ $1.0M / DAY"], "≈ $1.4M / DAY", { x: 0, y: 300, size: 90, color: WHITE, s: p(8, 0.74), step: Math.round((e - s) * 0.04), e, name: "A5 per day" });
    await txt("DERIVED: $500M ÷ 365", { x: 0, y: 385, size: 28, color: GREY, font: LIGHT, weight: 600, s: p(8, 0.80), e, name: "A5 derived" });
  }

  // --- L9: quiet, dim logo, A STUDIO WITH A STREAM ---
  {
    const s = ls[9], e = nx[9];
    await bg(s, e, "A5 BG L9");
    await still("act5-mocap-studio.jpg", { s, e, fit: "cover", veil: 0.68, push: [1.0, 1.08], name: "A5 mocap studio" });
    const lg = await rstar(0, -240, 170, s, e, "R* dim A5"); await pose(lg, "opacity", [[s, 0, "ease-out-expo"], [s + 900, 0.6]]);
    await txt("A STUDIO WITH A STREAM.", { x: 0, y: 60, size: 130, color: WHITE, s: p(9, 0.18), e, name: "A5 stream", anim: "fade-up", unit: "word", stagger: 170 });
  }

  // --- L10: BIG BEAT 11, RDR2: dot grid fills to ~1,600 PEOPLE, then 17M · 2 WEEKS, then 89M+ · #3 EVER ---
  {
    const s = ls[10], e = nx[10], g0 = p(10, 0.02), g1 = p(10, 0.36), stepDot = Math.max(10, Math.round((g1 - g0) / 100));
    await bg(s, e, "A5 BG L10");
    await still("frame-rdr2-town.jpg", { s, e, fit: "cover", veil: 0.86, name: "A5 rdr2 town bg" });
    for (let i = 0; i < 100; i++) await ell({ x: -750 + (i % 10) * 42 + 0, y: -210 + Math.floor(i / 10) * 42, d: 26, fill: SOFT, s: g0 + i * stepDot, e: p(10, 0.72), name: `People dot ${i}` });
    const pe = await txt("~1,600 PEOPLE", { x: -560, y: 250, size: 74, color: WHITE, s: g1, e: p(10, 0.72), name: "A5 1600 people" }); await slam(pe, g1, 1.4);
    await txt("1 DOT = 16 PEOPLE", { x: -560, y: 315, size: 24, color: GREY, font: LIGHT, weight: 600, s: g1, e: p(10, 0.72), name: "A5 dot legend" });
    const cv = await photo("29-rdr2-cover.jpg", { x: 650, y: -20, w: 380, h: 520, s: p(10, 0.38), e, name: "RDR2 cover" }); await fadeIn(cv, p(10, 0.38), 600);
    const m1 = p(10, 0.44), m2 = p(10, 0.72);
    const a = await txt("17M", { x: 90, y: -110, size: 230, color: ORANGE, s: m1, e: m2, name: "A5 17M" }); await slam(a, m1, 1.6);
    await txt("IN 2 WEEKS", { x: 90, y: 70, size: 64, color: WHITE, font: LIGHT, weight: 800, s: m1 + 300, e: m2, name: "A5 2 weeks" });
    const b = await txt("89M+", { x: 90, y: -110, size: 230, color: ORANGE, s: m2, e, name: "A5 89M" }); await slam(b, m2, 1.6); await fx(b, "glow", { intensity: 0.8, color: ORANGE, size: 40 });
    await stamp("#3 BEST-SELLING GAME EVER", { x: 90, y: 150, size: 40, s: m2 + 350, e, rot: -3, name: "no3" });
  }

  // --- L11: 17M in 14 days -> over a million a day ---
  {
    const s = ls[11], e = nx[11];
    await bg(s, e, "A5 BG L11");
    await clip("rdr2-trailer.mp4", { s, e, from: 51, veil: 0.66, name: "A5 RDR2 trailer (fire)" });
    const a = await txt("17M IN 14 DAYS", { x: 0, y: -90, size: 150, color: WHITE, s: s + 100, e, name: "A5 17M 14 days" }); await slam(a, s + 100, 1.4);
    const b = await txt("OVER 1M COPIES A DAY", { x: 0, y: 110, size: 120, color: ORANGE, s: p(11, 0.5), e, name: "A5 1M a day" }); await slam(b, p(11, 0.5), 1.5);
    await txt("≈ 1.2M / DAY · DERIVED: 17M ÷ 14", { x: 0, y: 260, size: 28, color: GREY, font: LIGHT, weight: 600, s: p(11, 0.62), e, name: "A5 derived 1.2" });
  }

  // --- L12-L14: quiet, dimmed RDR2 screenshot on a slow zoom; type lines in ---
  {
    const s = ls[12], e = nx[14];
    await clip("rdr2-trailer.mp4", { s, e: nx[12], from: 15, veil: 0.6, name: "A5 RDR2 trailer (fields)" });
    await still("act5-dev-office.jpg", { s: nx[12], e: nx[13], fit: "cover", veil: 0.6, push: [1.0, 1.1], name: "A5 dev office" });
    await clip("rdr2-trailer.mp4", { s: nx[13], e, from: 39, veil: 0.6, name: "A5 RDR2 trailer (town)" });
    for (const [i, [w, y]] of [["RECORDS.", -130], ["FRANCHISES.", 20], ["A STREAM.", 170]].entries()) await txt(w, { x: 0, y, size: 130, color: WHITE, s: p(12, 0.04 + i * 0.30), e: nx[12], name: `A5 ${w}`, anim: "typewriter", unit: "letter", stagger: 55 });
    await txt("MACHINES RUN ON PEOPLE.", { x: 0, y: -40, size: 130, color: WHITE, s: p(13, 0.08), e: nx[13], name: "A5 machines run on people", anim: "typewriter", unit: "letter", stagger: 50 });
    await txt("1,600 PEOPLE. ONE GAME.", { x: 0, y: 120, size: 56, color: SOFT, font: LIGHT, weight: 800, s: p(13, 0.55), e: nx[13], name: "A5 1600 one game", anim: "fade-up", unit: "word", stagger: 130 });
    for (const [i, [w, y]] of [["A BIGGER TEAM.", -150], ["A HIGHER BAR.", 0], ["A LONGER ROAD.", 150]].entries()) await txt(w, { x: 0, y, size: 110, color: i === 2 ? ORANGE : WHITE, s: p(14, 0.04 + i * 0.28), e, name: `A5 ${w}`, anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L15: cliffhanger. SEP 2014 types in, desaturated Benzies portrait on slow zoom, SABBATICAL. NEVER RETURNED., black ---
  {
    const s = ls[15], k = p(15, 0.90);
    await bg(s, k, "A5 BG L15");
    const pt = await photo("staff-08-leslie-benzies.jpg", { x: -430, y: 0, w: 640, h: 860, s: p(15, 0.12), e: k, name: "Benzies portrait" }); await fx(pt, "adjust", { saturate: 0 }); await fadeIn(pt, p(15, 0.12), 900); await pushIn(pt, p(15, 0.12), k, 1.0, 1.15);
    await txt("SEP 2014", { x: 360, y: -230, size: 160, color: WHITE, s: p(15, 0.04), e: k, name: "A5 SEP 2014", anim: "typewriter", unit: "letter", stagger: 80 });
    await txt("SABBATICAL.", { x: 360, y: -40, size: 100, color: SOFT, s: p(15, 0.40), e: k, name: "A5 SABBATICAL", anim: "fade-up", unit: "letter", stagger: 40 });
    const n = await txt("NEVER RETURNED.", { x: 360, y: 100, size: 100, color: WHITE, s: p(15, 0.62), e: k, name: "A5 NEVER RETURNED" }); await slam(n, p(15, 0.62), 1.4);
    await bg(k, ACT.end, "A5 black end");
  }
}

// ============================================================
// ACT 6: THE CRACKS  (853,500 - 1,016,300 ms)
// Contested material (Benzies suit, crunch, exits) uses neutral white/grey only, never orange-vs-red.
// ============================================================
{
  // ---------- TIMING CONSTANTS (ACT 6): measured line starts, edit only here ----------
  const ACT = { start: 853500, end: 1016300, words: [12, 23, 15, 22, 30, 20, 15, 20, 20, 43, 11, 27, 12, 23, 25, 30],
    starts: [853500, 861920, 873940, 882700, 891460, 906200, 915880, 924460, 933540, 944400, 961100, 965240, 980280, 984760, 994100, 1004140] };   // MEASURED line starts (ms, absolute)
  // lines: 0 sabbatical | 1 Benzies intro | 2 Apr 2016 sues | 3 think about that | 4 Feb 2019 settlement | 5 Oct 2018 RDR2
  //        6 100-hour weeks | 7 clarification | 8 Kotaku reporting | 9 two claims | 10 people leave | 11 11 MAR 2020 Dan Houser / Lazlow
  //        12 no one can say why | 13 first without Dan | 14 two empty frames | 15 4 FEB 2022
  // -------------------------------------------------------------------------------------------
  SC.s = ACT.start; SC.e = ACT.end;
  const { ls, nx, p } = timing("ACT 6", ACT);
  await bg(ACT.start, ACT.end, "A6 BG");

  // persistent hairline crack in the corner of every scene (2D path, drawn on); widens in line 14
  const CORNER = [[-905, -500], [-880, -470], [-905, -440], [-870, -410], [-890, -380]];
  const CORNER2 = [[-870, -410], [-835, -400], [-820, -365], [-845, -340]];

  // --- L0: title; hairline crack runs across the orange R* and stays visible in the corner ---
  {
    const s = ls[0], e = nx[0];
    await title(6, "THE CRACKS", s, p(0, 0.56));
    const lg = await rstar(0, 0, 420, p(0, 0.52), e, "R* cracked"); await slam(lg, p(0, 0.52), 1.3);
    await crack([[-120, -190], [-40, -90], [-110, -10], [-20, 70], [-90, 150], [-10, 200]], { s: p(0, 0.60), stepMs: 170, e: p(0, 1.0), color: WHITE, th: 5, name: "A6 big crack" });
    const sm = await rstar(-880, -470, 56, p(0, 0.90), ACT.end, "R* corner A6"); await fadeIn(sm, p(0, 0.90), 400);
    await crack(CORNER, { s: p(0, 0.92), stepMs: 120, e: ACT.end, color: WHITE, th: 3, name: "A6 corner crack" });
  }

  // --- L1: Benzies portrait on slow zoom + name card ---
  {
    const s = ls[1], e = nx[1];
    await bg(s, e, "A6 BG L1");
    const pt = await photo("staff-09-leslie-benzies-everywhere.jpg", { x: -420, y: 0, w: 640, h: 860, s, e, name: "Benzies portrait A6" }); await fadeIn(pt, s, 700); await pushIn(pt, s, e, 1.0, 1.12); await fx(pt, "adjust", { saturate: 0 });
    await txt("LESLIE BENZIES", { x: 380, y: -120, size: 120, color: WHITE, s: s + 300, e, name: "A6 LESLIE BENZIES", anim: "fade-up", unit: "word", stagger: 160, maxWidth: 800 });
    await txt("PRESIDENT · ROCKSTAR NORTH", { x: 380, y: 20, size: 38, color: SOFT, font: LIGHT, weight: 700, s: p(1, 0.3), e, name: "A6 benzies role", maxWidth: 800 });
    await txt("PRODUCER · GRAND THEFT AUTO III–V", { x: 380, y: 85, size: 38, color: SOFT, font: LIGHT, weight: 700, s: p(1, 0.45), e, name: "A6 benzies prod", maxWidth: 800 });
    await txt("HE STEPS AWAY. HE DOES NOT COME BACK.", { x: 380, y: 230, size: 46, color: GREY, font: LIGHT, weight: 800, s: p(1, 0.62), e, name: "A6 does not come back", maxWidth: 800, anim: "fade-up", unit: "word", stagger: 110 });
  }

  // --- L2-L4: BIG BEAT 12, Benzies timeline sweep: SEP 2014 -> APR 2016 -> 7 FEB 2019, 4 YRS 5 MOS, TERMS UNDISCLOSED ---
  {
    const s = ls[2], e = nx[4], Y = 100, xs = [-640, 0, 640];
    await bg(s, e, "A6 BG L2-4");
    await hLine(xs[0], xs[2], Y, { s: s + 200, grow: ls[4] - s + Math.round((nx[4] - ls[4]) * 0.25), e, steps: 24, color: SOFT, th: 5, name: "A6 benzies line" });
    await node(xs[0], Y, { s: s + 200, e, label: "SEP 2014", sub: "SABBATICAL", dy: 80, color: WHITE, name: "sep14" });
    await node(xs[1], Y, { s: p(2, 0.15), e, label: "APR 2016", sub: "$150M SUIT", dy: 80, color: WHITE, name: "apr16" });
    await node(xs[2], Y, { s: p(4, 0.10), e, label: "7 FEB 2019", sub: "CONFIDENTIAL SETTLEMENT", dy: 80, color: WHITE, name: "feb19" });
    const hd = await photo("news-09-benzies-lawsuit-thewrap.png", { x: 0, y: -290, w: 640, h: 450, s: p(3, 0.0), e: nx[3], name: "Benzies lawsuit headline" }); await fadeIn(hd, p(3, 0.0), 500);
    await txt("$150M IN UNPAID ROYALTIES · CLAIMED", { x: 0, y: -30, size: 34, color: SOFT, font: LIGHT, weight: 800, s: p(3, 0.0), e: nx[3], name: "A6 150M claim", maxWidth: 900 });
    const yrs = await txt("4 YRS 5 MOS", { x: 0, y: -250, size: 170, color: WHITE, s: p(4, 0.60), e, name: "A6 4y5m" }); await slam(yrs, p(4, 0.60), 1.5);
    await stamp("TERMS UNDISCLOSED", { x: 0, y: 300, size: 54, s: p(4, 0.74), e, rot: -4, color: WHITE, name: "undisclosed" });
  }

  // --- L5: wipe back, OCT 2018, RDR2 key art slow push-in ---
  {
    const s = ls[5], e = nx[5];
    await bg(s, e, "A6 BG L5");
    await clip("broll-desert-aerial.mp4", { s, e, veil: 0.7, name: "A6 desert aerial" });
    const cv = await photo("cover_rdr2_steam.jpg", { x: 0, y: 0, w: 590, h: 885, s, e, name: "RDR2 cover A6" }); await fadeIn(cv, s, 600); await pushIn(cv, s, e, 1.0, 1.12);
    const w = await rect({ x: -1100, y: 0, w: 180, h: 1080, fill: WHITE, s, e: s + 1000, name: "A6 wipe back" }); await pose(w, "x", [[s, 1100, "ease-in-out"], [s + 900, -1100]]);
    const d = await txt("OCT 2018", { x: -560, y: 0, size: 150, color: WHITE, s: s + 500, e, name: "A6 OCT 2018", anim: "fade-up", unit: "word", stagger: 120, maxWidth: 700 });
    await txt("NOT EVERYONE INSIDE IS CELEBRATING", { x: 560, y: 0, size: 56, color: SOFT, font: LIGHT, weight: 800, s: p(5, 0.5), e, name: "A6 not celebrating", maxWidth: 600, anim: "fade-up", unit: "word", stagger: 110 });
  }

  // --- L6-L9: BIG BEAT 13 + quiet: the crunch cards. All neutral white/grey with source tags ---
  {
    const s = ls[6], e = nx[9];
    await bg(s, e, "A6 BG L6-9");
    const q = await txt("“100-HOUR WEEKS”", { x: 0, y: -60, size: 220, color: WHITE, s, e: nx[6], name: "A6 100-hour weeks" }); await slam(q, s, 1.7);
    await txt("DAN HOUSER · INTERVIEW · OCT 2018", { x: 0, y: 120, size: 36, color: GREY, font: LIGHT, weight: 700, s: s + 600, e: nx[6], name: "A6 quote source" });
    // two columns (L7 left, L8 right), then they slide toward each other (L9) and hold
    const l0 = ls[7], r0 = ls[8], sl = ls[9];
    const colL = await rect({ x: -470, y: 40, w: 800, h: 640, fill: PANEL, radius: 12, stroke: { color: SOFT, width: 3 }, s: l0, e, name: "Col CLARIFICATION" });
    const colR = await rect({ x: 470, y: 40, w: 800, h: 640, fill: PANEL, radius: 12, stroke: { color: SOFT, width: 3 }, s: r0, e, name: "Col REPORTING" });
    const xl = [], xr = [];
    xl.push([colL, -470]); xr.push([colR, 470]);
    const left = [
      ["CLARIFICATION", -470, -230, 54, SOFT, LIGHT, 800, l0 + 150], ["4 WRITERS", -470, -90, 150, WHITE, HEAVY, 400, l0 + 400], ["3 WEEKS", -470, 80, 150, WHITE, HEAVY, 400, p(7, 0.55)],
      ["NOT THE WHOLE STUDIO · NOT FOR MONTHS", -470, 210, 30, GREY, LIGHT, 700, p(7, 0.7)], ["SOURCE: DAN HOUSER, CLARIFYING", -470, 290, 24, GREY, LIGHT, 600, p(7, 0.8)]];
    const right = [
      ["REPORTING (KOTAKU)", 470, -230, 54, SOFT, LIGHT, 800, r0 + 150], ["77 STAFF", 470, -90, 150, WHITE, HEAVY, 400, r0 + 400], ["55–60 HRS / WEEK", 470, 70, 96, WHITE, HEAVY, 400, p(8, 0.5)],
      ["MANY AVERAGED THIS · FOR MONTHS", 470, 170, 30, GREY, LIGHT, 700, p(8, 0.65)], ["SOURCE: KOTAKU · 23 OCT 2018", 470, 290, 24, GREY, LIGHT, 600, p(8, 0.8)]];
    for (const [t, x, y, sz, c, f, wgt, st] of left) { const id = await txt(t, { x, y, size: sz, color: c, font: f, weight: wgt, s: st, e, name: `A6 L ${t}`, maxWidth: 740, anim: "fade-up", unit: "word", stagger: 70 }); xl.push([id, x]); }
    for (const [t, x, y, sz, c, f, wgt, st] of right) { const id = await txt(t, { x, y, size: sz, color: c, font: f, weight: wgt, s: st, e, name: `A6 R ${t}`, maxWidth: 740, anim: "fade-up", unit: "word", stagger: 70 }); xr.push([id, x]); }
    const hr = await photo("news-13-rdr2-crunch-kotaku.png", { x: 470, y: -400, w: 300, h: 211, s: r0 + 300, e: sl, name: "Kotaku headline small" });
    // slide toward each other (+/-130) and hold
    const slide = async (pairs, dx) => { for (const [id, x0] of pairs) await pose(id, "x", [[sl, x0, "ease-in-out"], [sl + 1200, x0 + dx]]); };
    await slide(xl, 130); await slide(xr, -130);
    await txt("A SHORT, EXTREME STRETCH", { x: -340, y: 430, size: 38, color: SOFT, font: LIGHT, weight: 800, s: p(9, 0.18), e, name: "A6 short extreme", maxWidth: 600, anim: "fade-up", unit: "word", stagger: 100 });
    await txt("A LONG, HEAVY ONE", { x: 340, y: 430, size: 38, color: SOFT, font: LIGHT, weight: 800, s: p(9, 0.32), e, name: "A6 long heavy", maxWidth: 600, anim: "fade-up", unit: "word", stagger: 100 });
    await stamp("BOTH ON THE RECORD", { x: 0, y: -400, size: 60, s: p(9, 0.70), e, rot: -2, color: WHITE, name: "both on record" });
  }

  // --- L10: quiet, "THE PEOPLE WHO SHAPED THE ERA START TO LEAVE." ---
  {
    const s = ls[10], e = nx[10];
    await bg(s, e, "A6 BG L10");
    await clip("coverr_office-workspace.mp4", { s, e, veil: 0.8, name: "A6 office workspace" });
    await txt("THE PEOPLE WHO SHAPED THE ERA START TO LEAVE.", { x: 0, y: 0, size: 100, color: WHITE, s: s + 100, e, maxWidth: 1500, name: "A6 start to leave", anim: "fade-up", unit: "word", stagger: 150 });
  }

  // --- L11: BIG BEAT 14 (part 1): 11 MAR 2020 over desaturated Dan Houser portrait, then APR 2020 · LAZLOW JONES ---
  {
    const s = ls[11], e = nx[11], z = p(11, 0.55);
    await bg(s, e, "A6 BG L11");
    const pt = await photo("news-20-dan-houser-leaves-vgc.png", { x: -380, y: 0, w: 780, h: 548, s, e, name: "Dan Houser leaves headline" }); await fx(pt, "adjust", { saturate: 0 }); await fadeIn(pt, s, 700); await pushIn(pt, s, e, 1.0, 1.08);
    const d = await txt("11 MAR 2020", { x: 420, y: -180, size: 150, color: WHITE, s: s + 300, e, name: "A6 11 MAR 2020", maxWidth: 800 }); await slam(d, s + 300, 1.6);
    await txt("DAN HOUSER LEAVES ROCKSTAR", { x: 420, y: -50, size: 46, color: SOFT, font: LIGHT, weight: 800, s: s + 900, e, name: "A6 houser leaves", maxWidth: 800, anim: "fade-up", unit: "word", stagger: 100 });
    const lz = await photo("lazlow-jones.jpg", { x: 640, y: 210, w: 190, h: 254, s: z, e, name: "Lazlow Jones" }); await fx(lz, "adjust", { saturate: 0 }); await fadeIn(lz, z, 500);
    await txt("APR 2020 · LAZLOW JONES", { x: 380, y: 360, size: 48, color: WHITE, font: LIGHT, weight: 800, s: z, e, name: "A6 APR 2020 Lazlow", maxWidth: 720, anim: "fade-up", unit: "word", stagger: 100 });
  }

  // --- L12: "NO ONE OUTSIDE CAN SAY WHY. SO THIS FILM WILL NOT GUESS." ---
  {
    const s = ls[12], e = nx[12];
    await bg(s, e, "A6 BG L12");
    await clip("mixkit_edinburgh-princes-street.mp4", { s, e, veil: 0.86, name: "A6 edinburgh princes street" });
    await txt("NO ONE OUTSIDE CAN SAY WHY.", { x: 0, y: -70, size: 100, color: WHITE, s: s + 100, e, maxWidth: 1700, name: "A6 no one can say", anim: "fade-up", unit: "word", stagger: 130 });
    await txt("SO THIS FILM WILL NOT GUESS.", { x: 0, y: 90, size: 100, color: GREY, s: p(12, 0.45), e, maxWidth: 1700, name: "A6 will not guess", anim: "fade-up", unit: "word", stagger: 130 });
  }

  // --- L13: BIG BEAT 14 (part 2): five main-series covers each tagged DAN HOUSER; GTA VI slot blanks; FIRST WITHOUT DAN HOUSER ---
  {
    const s = ls[13], e = nx[13];
    await bg(s, e, "A6 BG L13");
    const covers = [["GTA III", "2001"], ["VICE CITY", "2002"], ["SAN ANDREAS", "2004"], ["GTA IV", "2008"], ["GTA V", "2013"], ["GTA VI", "2026"]];
    for (const [i, [lab, yr]] of covers.entries()) {
      const x = -750 + i * 300, t = p(13, 0.04 + i * 0.09), last = i === 5;
      const tile = await rect({ x, y: -20, w: 260, h: 350, fill: last ? "#0E0E0E" : PANEL, radius: 10, stroke: { color: last ? MID : SOFT, width: 3 }, s: t, e, name: `Tile ${lab}` }); await slam(tile, t, 1.3);
      const nm = await txt(lab, { x, y: -50, size: lab.length > 8 ? 46 : 64, color: last ? GREY : WHITE, s: t, e, name: `Tile name ${lab}`, maxWidth: 240 });
      await txt(yr, { x, y: 60, size: 40, color: GREY, font: LIGHT, weight: 800, s: t, e, name: `Tile year ${lab}` });
      await rect({ x, y: 250, w: 230, h: 46, fill: PANEL, radius: 6, stroke: { color: SOFT, width: 2 }, s: t + 250, e, name: `Tag box ${lab}` });
      const b = await txt("DAN HOUSER", { x, y: 250, size: 26, color: WHITE, font: LIGHT, weight: 800, s: t + 250, e: last ? p(13, 0.78) : e, name: `Tag ${lab}` });
      if (last) { await pose(b, "opacity", [[t + 250, 1, "ease-in"], [p(13, 0.74), 1], [p(13, 0.78), 0]]); await fx(b, "glitch", { amount: 0.6 }); }
    }
    await txt("EVERY MAIN GRAND THEFT AUTO BEFORE THIS", { x: 0, y: -440, size: 40, color: SOFT, font: LIGHT, weight: 800, s: s + 200, e, name: "A6 every main gta", anim: "fade-up", unit: "word", stagger: 90 });
    await stamp("FIRST WITHOUT DAN HOUSER", { x: 0, y: 400, size: 56, s: p(13, 0.80), e, rot: -2, color: WHITE, name: "first without" });
  }

  // --- L14: two empty greyed frames BENZIES · 2014 / HOUSER · 2020; the crack in the R* widens ---
  {
    const s = ls[14], e = nx[14];
    await bg(s, e, "A6 BG L14");
    for (const [i, [x, lab]] of [[-380, "BENZIES · 2014"], [380, "HOUSER · 2020"]].entries()) {
      const t = p(14, 0.06 + i * 0.16);
      const fr = await rect({ x, y: -20, w: 520, h: 640, fill: "#1A1A1A", radius: 8, stroke: { color: MID, width: 4 }, s: t, e, name: `Empty frame ${lab}` }); await fadeIn(fr, t, 500);
      await txt(lab, { x, y: -20, size: 54, color: GREY, font: LIGHT, weight: 800, s: t + 200, e, name: `Frame label ${lab}`, maxWidth: 480 });
    }
    await crack(CORNER2, { s: p(14, 0.55), stepMs: 160, e: ACT.end, color: WHITE, th: 3, name: "A6 crack widens" });
    await txt("THE MACHINE IS STILL RUNNING.", { x: 0, y: 400, size: 48, color: SOFT, font: LIGHT, weight: 800, s: p(14, 0.6), e, name: "A6 still running", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L15: cliffhanger, "4 FEB 2022" types in, silence, a cursor blinks, cut to black ---
  {
    const s = ls[15], k = p(15, 0.88);
    await bg(s, k, "A6 BG L15");
    await txt("4 FEB 2022", { x: -40, y: 0, size: 230, color: WHITE, s: p(15, 0.40), e: k, name: "A6 4 FEB 2022", anim: "typewriter", unit: "letter", stagger: 90 });
    for (let i = 0; i < 6; i++) { const a = p(15, 0.62) + i * 700; if (a + 350 < k) await rect({ x: 480, y: 0, w: 14, h: 200, fill: WHITE, s: a, e: Math.min(a + 350, k), name: `Cursor ${i}` }); }
    await txt("ALMOST TWO YEARS LATER, ROCKSTAR CONFIRMS THE GAME.", { x: 0, y: -300, size: 44, color: GREY, font: LIGHT, weight: 700, s: p(15, 0.05), e: p(15, 0.55), maxWidth: 1500, name: "A6 two years later", anim: "fade-up", unit: "word", stagger: 120 });
    await bg(k, ACT.end, "A6 black end");
  }
}

// ============================================================
// ACT 7: THE LONG SILENCE  (1,016,300 - 1,145,700 ms)
// The firings (lines 7-8) are neutral white/grey, symmetrical, identical type, no orange, no verdict.
// ============================================================
{
  // ---------- TIMING CONSTANTS (ACT 7): measured line starts, edit only here ----------
  const ACT = { start: 1016300, end: 1145700, words: [27, 16, 28, 20, 8, 41, 13, 39, 8, 15, 24, 15],
    starts: [1016300, 1030140, 1037900, 1053620, 1065680, 1069460, 1091780, 1096820, 1115160, 1118540, 1128340, 1138520] };   // MEASURED line starts (ms, absolute)
  // lines: 0 4 FEB 2022 | 1 silence | 2 Lapsus$ | 3 Trailer 1 leak | 4 leak sets the time | 5 delay 1 + Trailer 2 | 6 demand/fight
  //        7 firings split | 8 two accounts | 9 delay 2 calendar | 10 13 years | 11 countdown / DID THE WORLD STILL CARE?
  // -------------------------------------------------------------------------------------------
  SC.s = ACT.start; SC.e = ACT.end;
  const { ls, nx, p } = timing("ACT 7", ACT);
  await bg(ACT.start, ACT.end, "A7 BG");

  // --- L0: title, 4 FEB 2022 CONFIRMED IN DEVELOPMENT, 8+ YEARS SINCE GTA V counter ---
  {
    const s = ls[0], e = nx[0], w0 = p(0, 0.30);
    await title(7, "THE LONG SILENCE", s, w0);
    await still("frame-gta6-lucia-prison.jpg", { s: w0, e, fit: "cover", veil: 0.6, push: [1.0, 1.08], name: "Lucia prison confirmation" });
    const d = await txt("4 FEB 2022", { x: 0, y: -120, size: 190, color: WHITE, s: w0 + 200, e, name: "A7 4 FEB 2022" }); await slam(d, w0 + 200, 1.5);
    await txt("CONFIRMED IN DEVELOPMENT", { x: 0, y: 30, size: 62, color: ORANGE, font: LIGHT, weight: 800, s: w0 + 700, e, name: "A7 confirmed", anim: "fade-up", unit: "word", stagger: 120 });
    await count(["0 YEARS SINCE GTA V", "2 YEARS SINCE GTA V", "4 YEARS SINCE GTA V", "6 YEARS SINCE GTA V"], "8+ YEARS SINCE GTA V", { x: 0, y: 230, size: 72, color: WHITE, font: LIGHT, weight: 800, s: p(0, 0.55), step: Math.round((e - s) * 0.07), e, name: "A7 8+ years" });
  }

  // --- L1: silence is a vacuum ---
  {
    const s = ls[1], e = nx[1];
    await bg(s, e, "A7 BG L1");
    await still("act7-empty-office.jpg", { s, e, fit: "cover", veil: 0.8, push: [1.0, 1.06], name: "A7 empty office" });
    await txt("AND THEN, VERY LITTLE.", { x: 0, y: -80, size: 110, color: WHITE, s: s + 100, e, name: "A7 very little", anim: "fade-up", unit: "word", stagger: 150 });
    await txt("SILENCE IS A VACUUM.", { x: 0, y: 90, size: 110, color: GREY, s: p(1, 0.5), e, name: "A7 vacuum", anim: "fade-up", unit: "word", stagger: 150 });
  }

  // --- L2-L5: BIG BEAT 15, THE LEAK TIMELINE. One orange line sweeps right; nodes land one at a time. ---
  {
    const s = ls[2], e = nx[5], Y = -110;
    await bg(s, e, "A7 BG L2-5");
    await clip("broll-city-aerial-night.mp4", { s, e: nx[2], veil: 0.84, name: "A7 city aerial night (Lapsus$)" });
    await clip("broll-hongkong-aerial-night.mp4", { s: nx[2], e: nx[3], veil: 0.84, name: "A7 hong kong night (leak)" });
    await still("act7-empty-street.jpg", { s: nx[3], e: nx[4], fit: "cover", veil: 0.8, name: "A7 empty street" });
    await clip("broll-chongqing-night.mp4", { s: nx[4], e, veil: 0.84, name: "A7 chongqing night (delay)" });
    await hLine(-700, 500, Y, { s: s + 200, grow: p(5, 0.45) - s, e, steps: 30, name: "A7 leak line" });
    // L2: Lapsus$
    await node(-700, Y, { s: p(2, 0.12), e, label: "18 SEP 2022", sub: "LAPSUS$ LEAK · 90+ VIDEOS", dy: -70, name: "sep22" });
    const c2 = await photo("news-21-gta6-leaks-timeline-gtadb.png", { x: -430, y: 230, w: 700, h: 492, s: p(2, 0.25), e: nx[2], name: "Lapsus headline" }); await fadeIn(c2, p(2, 0.25), 500);
    await txt("THE UNFINISHED GAME, IN PUBLIC", { x: 420, y: 160, size: 64, color: WHITE, s: p(2, 0.35), e: nx[2], maxWidth: 800, name: "A7 unfinished", anim: "fade-up", unit: "word", stagger: 110 });
    await txt("ON SOMEONE ELSE'S TERMS", { x: 420, y: 330, size: 64, color: ORANGE, s: p(2, 0.60), e: nx[2], maxWidth: 800, name: "A7 someone elses terms", anim: "fade-up", unit: "word", stagger: 110 });
    // L3: Trailer 1 leaks
    await node(-300, Y, { s: p(3, 0.08), e, label: "4 DEC 2023", sub: "TRAILER 1 LEAKS", dy: -70, name: "dec23" });
    const c3 = await photo("news-03-gta6-trailer-leak-polygon.png", { x: -430, y: 230, w: 700, h: 492, s: p(3, 0.15), e: nx[3], name: "Trailer 1 leak headline" }); await fadeIn(c3, p(3, 0.15), 500);
    await txt("RELEASED ~15H EARLY", { x: 400, y: 160, size: 70, color: WHITE, s: p(3, 0.25), e: nx[3], maxWidth: 700, name: "A7 15h early", anim: "fade-up", unit: "word", stagger: 110 });
    await txt("90M+ VIEWS / 24H", { x: 400, y: 290, size: 92, color: ORANGE, s: p(3, 0.45), e: nx[3], maxWidth: 700, name: "A7 90M views" });
    await ell({ x: 760, y: 160, d: 130, fill: "#00000000", stroke: { color: WHITE, width: 5 }, s: p(3, 0.25), e: nx[3], name: "15H clock ring" });
    const hand = await rect({ x: 760, y: 160, w: 7, h: 100, fill: ORANGE, s: p(3, 0.25), e: nx[3], name: "15H clock hand" }); await pose(hand, "rotation", [[p(3, 0.25), 0, "ease-in-out"], [nx[3], -720]]);
    await txt("15H", { x: 760, y: 250, size: 34, color: GREY, font: LIGHT, weight: 800, s: p(3, 0.25), e: nx[3], name: "15H clock label" });
    // L4: a leak sets the release time
    await txt("A LEAK SETS THE RELEASE TIME.", { x: 0, y: 190, size: 100, color: WHITE, s: ls[4] + 100, e: nx[4], maxWidth: 1700, name: "A7 leak sets time", anim: "fade-up", unit: "word", stagger: 130 });
    await txt("NOT ROCKSTAR.", { x: 0, y: 340, size: 100, color: ORANGE, s: p(4, 0.50), e: nx[4], name: "A7 not rockstar", anim: "fade-up", unit: "word", stagger: 130 });
    // L5: delay 1, trailer 2, 90M vs 475M
    await node(100, Y, { s: p(5, 0.06), e, label: "2 MAY 2025", sub: "DELAY 1 → 26 MAY 2026", dy: -70, name: "may2" });
    await node(500, Y, { s: p(5, 0.34), e, label: "6 MAY 2025", sub: "TRAILER 2 · 475M VIEWS / 24H", dy: -70, name: "may6" });
    await bars({ base: 450, hFull: 360, w: 190, items: [{ x: -520, frac: 90 / 475, valueText: "90M+", label: "TRAILER 1 · 24H", color: GREY, at: p(5, 0.40) }, { x: -150, frac: 1, valueText: "475M", label: "TRAILER 2 · 24H", color: ORANGE, valueColor: ORANGE, at: p(5, 0.52) }], e, valueSize: 64, name: "A7 trailer bars" });
    const t1 = await clip("gta-vi-trailer-1.mp4", { x: 330, y: 190, w: 380, h: 214, s: p(5, 0.40), e, from: 11, fade: 400, name: "Trailer 1 tile" });
    const t2 = await clip("gta-vi-trailer-2.mp4", { x: 730, y: 190, w: 380, h: 214, s: p(5, 0.52), e, from: 101, fade: 400, name: "Trailer 2 tile" });
    const x5 = await txt("~5×", { x: 530, y: 350, size: 150, color: ORANGE, s: p(5, 0.70), e, name: "A7 5x" }); await slam(x5, p(5, 0.70), 1.6);
    await txt("ACROSS PLATFORMS", { x: 530, y: 440, size: 30, color: GREY, font: LIGHT, weight: 700, s: p(5, 0.76), e, name: "A7 across platforms" });
  }

  // --- L6: demand has never been higher / a fight inside the company ---
  {
    const s = ls[6], e = nx[6];
    await bg(s, e, "A7 BG L6");
    await still("ov_office_2.jpg", { s, e, fit: "cover", veil: 0.84, name: "A7 office window" });
    await txt("DEMAND HAS NEVER BEEN HIGHER.", { x: 0, y: -80, size: 100, color: WHITE, s: s + 100, e, maxWidth: 1700, name: "A7 demand", anim: "fade-up", unit: "word", stagger: 120 });
    await txt("AND INSIDE THE COMPANY, A FIGHT.", { x: 0, y: 90, size: 100, color: GREY, s: p(6, 0.5), e, maxWidth: 1700, name: "A7 a fight", anim: "fade-up", unit: "word", stagger: 120 });
  }

  // --- L7: the firings. Restrained symmetrical split, neutral white/grey, no orange, no physics ---
  {
    const s = ls[7], e = nx[7];
    await bg(s, e, "A7 BG L7");
    const hd = await txt("31 UK STAFF · 30 OCT 2025", { x: 0, y: -420, size: 66, color: WHITE, s: s + 100, e, name: "A7 31 staff", anim: "fade-up", unit: "word", stagger: 110 });
    await rect({ x: -480, y: 10, w: 800, h: 600, fill: PANEL, radius: 12, stroke: { color: SOFT, width: 3 }, s: p(7, 0.12), e, name: "Panel ROCKSTAR" });
    await rect({ x: 480, y: 10, w: 800, h: 600, fill: PANEL, radius: 12, stroke: { color: SOFT, width: 3 }, s: p(7, 0.12), e, name: "Panel IWGB" });
    await rect({ x: 0, y: 10, w: 3, h: 640, fill: MID, s: p(7, 0.12), e, name: "A7 divider" });
    const rl = await rstar(-480, -190, 120, p(7, 0.14), e, "R* mark neutral"); await fx(rl, "adjust", { saturate: 0 });
    await txt("ROCKSTAR", { x: -480, y: -90, size: 54, color: SOFT, font: LIGHT, weight: 800, s: p(7, 0.16), e, name: "A7 ROCKSTAR" });
    await txt("SAYS: “GROSS MISCONDUCT”", { x: -480, y: 70, size: 76, color: WHITE, s: p(7, 0.28), e, maxWidth: 740, name: "A7 gross misconduct", anim: "fade-up", unit: "word", stagger: 110 });
    const il = await photo("iwgb-logo.png", { x: 480, y: -190, w: 300, h: 102, s: p(7, 0.14), e, name: "IWGB logo neutral" }); await fx(il, "adjust", { saturate: 0 });
    await txt("IWGB UNION", { x: 480, y: -90, size: 54, color: SOFT, font: LIGHT, weight: 800, s: p(7, 0.16), e, name: "A7 IWGB" });
    await txt("SAYS: “UNION-BUSTING”", { x: 480, y: 70, size: 76, color: WHITE, s: p(7, 0.52), e, maxWidth: 740, name: "A7 union busting", anim: "fade-up", unit: "word", stagger: 110 });
    await stamp("TRIBUNAL PENDING · NO VERDICT", { x: 0, y: 420, size: 50, s: p(7, 0.82), e, rot: 0, color: WHITE, name: "tribunal pending" });
  }

  // --- L8: two accounts, both on the record, neither decided ---
  {
    const s = ls[8], e = nx[8];
    await bg(s, e, "A7 BG L8");
    await txt("TWO ACCOUNTS.", { x: 0, y: -150, size: 100, color: WHITE, s: s + 100, e, name: "A7 two accounts", anim: "fade-up", unit: "word", stagger: 130 });
    await txt("BOTH ON THE RECORD.", { x: 0, y: 0, size: 100, color: SOFT, s: p(8, 0.30), e, name: "A7 both record", anim: "fade-up", unit: "word", stagger: 130 });
    await txt("NEITHER DECIDED.", { x: 0, y: 150, size: 100, color: GREY, s: p(8, 0.58), e, name: "A7 neither decided", anim: "fade-up", unit: "word", stagger: 130 });
  }

  // --- L9: the timeline resumes: calendar flip 26 MAY 2026 -> 19 NOV 2026, DELAY 2 · 6 NOV 2025 ---
  {
    const s = ls[9], e = nx[9], f = p(9, 0.46);
    await bg(s, e, "A7 BG L9");
    await clip("broll-neon-signs.mp4", { s, e, veil: 0.86, name: "A7 neon signs" });
    const hg = await photo("act7-hourglass.jpg", { x: 800, y: 40, w: 190, h: 480, s: s + 500, e, name: "A7 hourglass" }); await fadeIn(hg, s + 500, 600);
    await txt("DELAY 2 · 6 NOV 2025", { x: 0, y: -330, size: 66, color: SOFT, font: LIGHT, weight: 800, s: s + 100, e, name: "A7 delay 2", anim: "fade-up", unit: "word", stagger: 110 });
    const card = await rect({ x: 0, y: 40, w: 1100, h: 380, fill: PANEL, radius: 16, stroke: { color: MID, width: 4 }, s, e, name: "Calendar card A7" }); await slam(card, s, 1.2);
    await rect({ x: 0, y: -105, w: 1100, h: 90, fill: ORANGE, a: 0.9, radius: 16, s, e, name: "Calendar header A7" });
    const o = await txt("26 MAY 2026", { x: 0, y: 70, size: 190, color: GREY, s: s + 300, e: f + 200, name: "A7 26 MAY 2026" }); await slam(o, s + 300, 1.3); await pose(o, "scale", [[f, 1, "ease-in"], [f + 200, 0.02]]);
    const n = await txt("19 NOV 2026", { x: 0, y: 70, size: 190, color: WHITE, s: f + 200, e, name: "A7 19 NOV 2026" }); await pose(n, "scale", [[f + 200, 0.02, "ease-out-back"], [f + 560, 1]]); await fx(n, "glow", { intensity: 0.7, color: ORANGE, size: 30 });
    await flash(f + 560, ORANGE, 220);
  }

  // --- L10: 13 YEARS SINCE GTA V; the delays, the leaks, the firings ---
  {
    const s = ls[10], e = nx[10];
    await bg(s, e, "A7 BG L10");
    await clip("broll-city-dusk-aerial.mp4", { s, e, veil: 0.8, name: "A7 city dusk aerial" });
    await count(["0", "3", "6", "9", "12"], "13", { x: 0, y: -90, size: 330, color: ORANGE, s: s + 100, step: Math.round((e - s) * 0.07), e, name: "A7 13" });
    await txt("YEARS SINCE GTA V", { x: 0, y: 130, size: 72, color: WHITE, font: LIGHT, weight: 800, s: p(10, 0.45), e, name: "A7 years since", anim: "fade-up", unit: "word", stagger: 110 });
    for (const [i, [w, x]] of [["THE DELAYS.", -520], ["THE LEAKS.", 0], ["THE FIRINGS.", 520]].entries()) await txt(w, { x, y: 330, size: 66, color: SOFT, font: LIGHT, weight: 800, s: p(10, 0.55 + i * 0.13), e, name: `A7 ${w}`, anim: "fade-up", unit: "word", stagger: 100 });
  }

  // --- L11: the timeline collapses to a single point; countdown to 19.11.2026; DID THE WORLD STILL CARE?; black ---
  {
    const s = ls[11], k = p(11, 0.90);
    await bg(s, k, "A7 BG L11");
    const stepsN = 6, col = Math.round((p(11, 0.30) - s) / stepsN);
    for (let i = 0; i < stepsN; i++) await rect({ x: 0, y: -330, w: 1400 * (1 - (i + 1) / (stepsN + 1)), h: 6, fill: ORANGE, s: s + i * col, e: s + (i + 1) * col, name: `A7 collapse ${i}` });
    const dot = await ell({ x: 0, y: -330, d: 36, fill: ORANGE, s: s + stepsN * col, e: k, name: "A7 single point" }); await slam(dot, s + stepsN * col, 2); await pulse(0, -330, s + stepsN * col, k, "A7 point");
    const cd = []; for (let i = 10; i >= 1; i--) cd.push(String(i));
    const cs = p(11, 0.30), cstep = Math.round((p(11, 0.62) - cs) / 10);
    await count(cd, "19.11.2026", { x: 0, y: -60, size: 230, color: ORANGE, finalColor: WHITE, s: cs, step: cstep, e: k, name: "A7 countdown" });
    await txt("DID THE WORLD STILL CARE?", { x: 0, y: 200, size: 100, color: WHITE, s: p(11, 0.62), e: k, maxWidth: 1700, name: "A7 did the world care", anim: "typewriter", unit: "letter", stagger: 45 });
    await bg(k, ACT.end, "A7 black end");
  }
}

// ============================================================
// ACT 8: THE RETURN  (1,145,700 - 1,296,400 ms)
// Rhymes with Act 1 (same layouts for the number returning). The union vote and tribunal are neutral white/grey.
// ============================================================
{
  // ---------- TIMING CONSTANTS (ACT 8): measured line starts, edit only here ----------
  const ACT = { start: 1145700, end: 1296400, words: [22, 42, 32, 30, 8, 44, 35, 37, 12, 38],
    starts: [1145700, 1167380, 1187400, 1204680, 1219340, 1223800, 1246700, 1259100, 1276320, 1281360] };   // MEASURED line starts (ms, absolute)
  // lines: 0 launch day | 1 32.5M -> $3.79B | 2 GTA V vs GTA VI bars | 3 stat grid | 4 1998->2026 sweep | 5 union vote
  //        6 clear result / tribunal still open | 7 the ledger | 8 Houser + Benzies gone | 9 closing question, R*, sources
  // -------------------------------------------------------------------------------------------
  SC.s = ACT.start; SC.e = ACT.end;
  const { ls, nx, p } = timing("ACT 8", ACT);
  await bg(ACT.start, ACT.end, "A8 BG");

  // --- L0: BIG BEAT 16, launch day (visual rhyme with Act 1): 19.11.2026, platform chips, the two leads and the city ---
  {
    const s = ls[0], e = nx[0], w0 = p(0, 0.28), q = p(0, 0.64);
    await title(8, "THE RETURN", s, w0);
    await clip("gta-vi-launch-trailer.webm", { s: w0, e: q, from: 27, veil: 0.5, fade: 500, name: "A8 launch trailer" });
    const dt = await txt("19.11.2026", { x: 0, y: -160, size: 210, color: WHITE, s: w0 + 100, e: q, name: "A8 19.11.2026", maxWidth: 800 }); await slam(dt, w0 + 100, 1.4);
    for (const [i, [lab, x]] of [["PS5", -190], ["XBOX SERIES X|S", 190]].entries()) {
      const y = 20, t = p(0, 0.36 + i * 0.1), w = lab.length * 24 + 60;
      await rect({ x, y, w, h: 62, fill: ORANGE, s: t, e: q, name: `A8 chip bar ${lab}` });
      await txt(lab, { x, y, size: 34, color: BLACK, font: LIGHT, weight: 700, s: t, e: q, name: `A8 chip ${lab}`, maxWidth: w });
    }
    const lj = await photo("frame2-gta6-launch-15s.jpg", { x: -480, y: 0, w: 900, h: 506, s: q, e, name: "A8 launch frame leads" }); await pushIn(lj, q, e, 1.0, 1.06);
    const le = await photo("frame2-gta6-launch-50s.jpg", { x: 480, y: 0, w: 900, h: 506, s: q, e, name: "A8 launch frame Leonida" }); await pushIn(le, q, e, 1.0, 1.06);
    await txt("THE LEADS", { x: -480, y: 300, size: 40, color: WHITE, font: LIGHT, weight: 700, s: q + 200, e, name: "A8 LT Lucia" });
    await txt("THE CITY", { x: 480, y: 300, size: 40, color: WHITE, font: LIGHT, weight: 700, s: q + 500, e, name: "A8 LT City" });
    await txt("LEONIDA", { x: 0, y: -300, size: 36, color: GREY, font: LIGHT, weight: 700, s: q, e, name: "A8 LT Leonida" });
  }

  // --- L1: BIG BEAT 17, the number returns: 32.5M counts up, wipes out, $3.79B slams on the Act 1 layout; ESTIMATE stamp stays ---
  {
    const s = ls[1], e = nx[1], w = p(1, 0.33), k = p(1, 0.36);
    await bg(s, e, "A8 BG L1");
    await count(["0", "6.5M", "13M", "19.5M", "26M"], "32.5M", { x: 0, y: -60, size: 300, color: WHITE, s: s + 100, step: Math.round((p(1, 0.26) - s) / 6), e: w, name: "A8 32.5M" });
    await txt("UNITS SOLD BEFORE RELEASE", { x: 0, y: 150, size: 44, color: GREY, font: LIGHT, weight: 600, s: s + 600, e: w, name: "A8 32.5M cap" });
    await flash(w, WHITE, 240);
    const big = await count(["$0", "$0.9B", "$1.8B", "$2.7B"], "$3.79B", { x: 0, y: -40, size: 340, color: ORANGE, s: k, step: Math.round((e - k) * 0.06), e, name: "A8 3.79B" });
    await fx(big.id, "glow", { color: ORANGE, size: 60, intensity: 1.2, saturation: 1.6 });
    await txt("TAKE-TWO ESTIMATE  ·  NOT AUDITED  ·  DAY-ONE RETAIL", { x: 0, y: 190, size: 40, color: GREY, font: LIGHT, weight: 400, s: p(1, 0.52), e, maxWidth: 1600, name: "A8 3.79B cap", anim: "fade-up", unit: "word", stagger: 80 });
    await stamp("TAKE-TWO ESTIMATE · NOT AUDITED", { x: 0, y: 340, size: 40, s: p(1, 0.66), e, rot: -2, name: "estimate A8" });
  }

  // --- L2: bar compare GTA V $800M (2013) vs GTA VI $3.79B (est.), ~4.7x, DIFFERENT YEARS · DIFFERENT MEASURES ---
  {
    const s = ls[2], e = nx[2];
    await bg(s, e, "A8 BG L2");
    await still("frame2-gtav-70s.jpg", { s, e, fit: "cover", veil: 0.86, name: "A8 gtav hollywood bg" });
    await bars({ base: 290, hFull: 560, items: [{ x: -300, frac: 800 / 3790, valueText: "$800M", label: "GTA V · 2013 · DAY ONE", color: GREY, at: p(2, 0.06) }, { x: 300, frac: 1, valueText: "$3.79B", label: "GTA VI · 2026 · ESTIMATE", color: ORANGE, valueColor: ORANGE, at: p(2, 0.34) }], e, name: "A8 compare" });
    const x = await txt("~4.7×", { x: 0, y: -90, size: 170, color: ORANGE, s: p(2, 0.66), e, name: "A8 4.7x" }); await slam(x, p(2, 0.66), 1.7);
    await txt("DIFFERENT YEARS · DIFFERENT MEASURES", { x: 0, y: 415, size: 38, color: GREY, font: LIGHT, weight: 700, s: p(2, 0.74), e, name: "A8 different years", anim: "fade-up", unit: "word", stagger: 90 });
  }

  // --- L3: stat grid like Act 1 ---
  {
    const s = ls[3], e = nx[3];
    await bg(s, e, "A8 BG L3");
    await still("staff-14-rockstar-north-hq-2023.jpg", { s, e, fit: "cover", veil: 0.8, push: [1.0, 1.06], name: "A8 Rockstar North HQ" });
    const lg = await rstar(0, -380, 130, s, e, "R* grid A8"); await fadeIn(lg, s, 600);
    const stats = [
      { label: "PEOPLE", steps: ["0", "1,500", "3,000"], final: "4,700+", x: -480, y: -80 },
      { label: "OFFICES", steps: ["0", "4", "8"], final: "12", x: 480, y: -80 },
      { label: "GTA UNITS", steps: ["0", "160M", "320M"], final: "~480M", x: -480, y: 200 },
      { label: "RED DEAD UNITS", steps: ["0", "40M", "80M"], final: "~118M", x: 480, y: 200 },
    ];
    for (const [i, st] of stats.entries()) {
      const t = p(3, 0.04 + i * 0.2);
      await count(st.steps, st.final, { x: st.x, y: st.y, size: 120, color: ORANGE, s: t, step: 260, e, maxWidth: 800, name: `A8 stat ${st.label}` });
      await txt(st.label, { x: st.x, y: st.y + 110, size: 34, color: GREY, font: LIGHT, weight: 600, s: t, e, name: `A8 stat label ${st.label}`, maxWidth: 700 });
    }
  }

  // --- L4: BIG BEAT 18, the whole story in one sweep: 1998 -> 2001 -> 2005 -> 2013 -> 2020 -> 2026, ends on 1998 · 5 FOUNDERS ---
  {
    const s = ls[4], e = nx[4], Y = 90, xs = [-720, -432, -144, 144, 432, 720];
    await bg(s, e, "A8 BG L4");
    await clip("mixkit_edinburgh-timelapse.mp4", { s, e, veil: 0.84, name: "A8 edinburgh timelapse" });
    await hLine(-720, 720, Y, { s: s + 100, grow: Math.round((e - s) * 0.52), e: p(4, 0.66), steps: 12, name: "A8 story sweep" });
    const items = [["1998", "FOUNDED"], ["2001", "GTA III"], ["2005", "HOT COFFEE"], ["2013", "GTA V"], ["2020", "EXITS"], ["2026", "GTA VI"]];
    for (const [i, [yr, sub]] of items.entries()) await node(xs[i], Y, { s: s + 100 + Math.round(i * (e - s) * 0.09), e: p(4, 0.66), label: yr, sub, dy: -70, name: `story ${yr}` });
    const f = p(4, 0.68);
    const lg = await rstar(0, -360, 130, f, e, "R* founders A8"); await slam(lg, f, 1.4);
    const t = await txt("1998 · 5 FOUNDERS", { x: 0, y: -170, size: 150, color: ORANGE, s: f, e, name: "A8 1998 5 founders" }); await slam(t, f, 1.5); await fx(t, "glow", { intensity: 0.8, color: ORANGE, size: 40 });
    // Sam Houser: verified Wikimedia Commons portrait. Jamie King: NO photo (identity of the available image is unverified), name-only card.
    const sam = await photo("staff-05-sam-houser.jpg", { x: -170, y: 150, w: 250, h: 310, s: f + 400, e, name: "Founder SAM HOUSER" }); await fadeIn(sam, f + 400, 400);
    await txt("SAM HOUSER", { x: -170, y: 340, size: 32, color: WHITE, font: LIGHT, weight: 800, s: f + 500, e, name: "Founder label SAM HOUSER" });
    const jk = await rect({ x: 170, y: 150, w: 250, h: 310, fill: PANEL, radius: 8, stroke: { color: MID, width: 3 }, s: f + 650, e, name: "Founder name card JAMIE KING" }); await fadeIn(jk, f + 650, 400);
    await txt("CO-FOUNDER", { x: 170, y: 150, size: 38, color: SOFT, font: LIGHT, weight: 800, s: f + 750, e, name: "Founder card role JAMIE KING", maxWidth: 230 });
    await txt("JAMIE KING", { x: 170, y: 340, size: 32, color: WHITE, font: LIGHT, weight: 800, s: f + 750, e, name: "Founder label JAMIE KING" });
  }

  // --- L5: BIG BEAT 19, the union vote: 26 NOV 2026; one bar splits 75.3% AGAINST (1,163) / 24.7% FOR (381); ring fills to 93.2% TURNOUT. Neutral. ---
  {
    const s = ls[5], e = nx[5];
    await bg(s, e, "A8 BG L5");
    await clip("coverr_neon-city-night.mp4", { s, e, veil: 0.9, name: "A8 neon city night" });
    const d = await txt("26 NOV 2026", { x: 0, y: -430, size: 110, color: WHITE, s: s + 100, e, name: "A8 26 NOV 2026" }); await slam(d, s + 100, 1.5);
    await txt("UK STAFF VOTE ON UNION RECOGNITION", { x: 0, y: -340, size: 34, color: GREY, font: LIGHT, weight: 700, s: s + 500, e, name: "A8 vote sub" });
    const x0 = -650, W = 1300, wA = Math.round(W * 0.753), wF = W - wA, b0 = p(5, 0.12);
    await growBarH({ y: -200, h: 96, x0, wFull: wA, s: b0, steps: 10, stepMs: 90, fill: SOFT, e, name: "A8 vote AGAINST" });
    await growBarH({ y: -200, h: 96, x0: x0 + wA, wFull: wF, s: b0 + 900, steps: 6, stepMs: 90, fill: GREY, e, name: "A8 vote FOR" });
    const a = await txt("75.3% AGAINST · 1,163", { x: x0 + wA / 2, y: -110, size: 52, color: WHITE, font: LIGHT, weight: 800, s: b0 + 900, e, name: "A8 AGAINST", maxWidth: 800 }); await fadeIn(a, b0 + 900, 400);
    const f = await txt("24.7% FOR · 381", { x: x0 + wA + wF / 2 + 20, y: -110, size: 52, color: WHITE, font: LIGHT, weight: 800, s: b0 + 1500, e, name: "A8 FOR", maxWidth: 600 }); await fadeIn(f, b0 + 1500, 400);
    await txt("24.7% DERIVED FROM 381 OF 1,544 VOTES", { x: 0, y: -50, size: 24, color: GREY, font: LIGHT, weight: 600, s: b0 + 1700, e, name: "A8 derived 24.7" });
    // turnout ring: 40 ticks, 37 lit (= 93.2%)
    const cx = -420, cy = 215, R = 135, tr = p(5, 0.55);
    for (let i = 0; i < 40; i++) {
      const ang = -90 + i * 9, rad = ang * Math.PI / 180, px = cx + R * Math.cos(rad), py = cy + R * Math.sin(rad);
      await rect({ x: px, y: py, w: 26, h: 7, fill: MID, s: b0, e, name: `Ring tick off ${i}`, rot: ang });
      if (i < 37) await rect({ x: px, y: py, w: 26, h: 7, fill: WHITE, s: tr + i * 55, e, name: `Ring tick on ${i}`, rot: ang });
    }
    const tt = await txt("93.2%", { x: cx, y: cy - 10, size: 80, color: WHITE, s: tr + 37 * 55, e, name: "A8 turnout" }); await slam(tt, tr + 37 * 55, 1.4);
    await txt("TURNOUT", { x: cx, y: cy + 50, size: 26, color: GREY, font: LIGHT, weight: 800, s: tr + 37 * 55, e, name: "A8 turnout cap" });
    const sh = await photo("news-16-union-vote-thenews24.png", { x: 400, y: 215, w: 640, h: 450, s: p(5, 0.34), e, name: "Union vote headline" }); await fadeIn(sh, p(5, 0.34), 500); await fx(sh, "adjust", { saturate: 0 });
  }

  // --- L6: a clear result, but it does not decide the tribunal; no verdict. Neutral banner. ---
  {
    const s = ls[6], e = nx[6];
    await bg(s, e, "A8 BG L6");
    await still("ov_gavel_2.jpg", { s, e, fit: "cover", veil: 0.86, name: "A8 gavel" });
    await txt("A CLEAR RESULT.", { x: 0, y: -250, size: 120, color: WHITE, s: s + 100, e, name: "A8 clear result", anim: "fade-up", unit: "word", stagger: 140 });
    await rect({ x: 0, y: 0, w: 1500, h: 170, fill: PANEL, radius: 10, stroke: { color: SOFT, width: 5 }, s: p(6, 0.25), e, name: "A8 banner box" });
    await txt("DOES NOT DECIDE THE TRIBUNAL", { x: 0, y: -28, size: 84, color: WHITE, s: p(6, 0.27), e, maxWidth: 1400, name: "A8 not decide", anim: "fade-up", unit: "word", stagger: 110 });
    await txt("31 FIRINGS · NO VERDICT", { x: 0, y: 42, size: 52, color: SOFT, font: LIGHT, weight: 800, s: p(6, 0.40), e, name: "A8 31 firings" });
    await txt("A VOTE CANNOT TELL US WHY EACH PERSON VOTED THE WAY THEY DID.", { x: 0, y: 250, size: 38, color: GREY, font: LIGHT, weight: 700, s: p(6, 0.62), e, maxWidth: 1500, name: "A8 cannot tell", anim: "fade-up", unit: "word", stagger: 90 });
  }

  // --- L7: the ledger: six words type in, each with a brief flash of its image from earlier acts ---
  {
    const s = ls[7], e = nx[7];
    await bg(s, e, "A8 BG L7");
    await clip("broll-times-square-rainy-night.mp4", { s, e, veil: 0.8, name: "A8 times square rain" });
    await txt("THE PRICE OF THE RISE", { x: 0, y: -440, size: 44, color: GREY, font: LIGHT, weight: 800, s: s + 100, e, name: "A8 price of rise", anim: "fade-up", unit: "word", stagger: 100 });
    // flash images are fresh captures (never an image already used in Acts 1-7); SCANDAL and DEPARTURES flash as type only
    const rows = [["SCANDAL", null], ["LAWSUIT", "news-11-benzies-lawsuit-pcgamer.png"], ["CRUNCH (DISPUTED)", "staff-01-rdr2-team-gdc-2019.jpg"], ["DEPARTURES", null], ["LEAKS", "news-05-gta6-trailer-leak-mobilesyrup.png"], ["FIRINGS", "news-15-firings-pcgamer.png"]];
    for (const [i, [w, f]] of rows.entries()) {
      const t = p(7, 0.06 + i * 0.145), y = -270 + i * 100;
      await txt(w, { x: -430, y, size: 80, color: WHITE, s: t, e, name: `A8 ledger ${w}`, maxWidth: 800, anim: "typewriter", unit: "letter", stagger: 45 });
      if (f) { const ph = await photo(f, { x: 430, y: 10, w: 880, h: 640, s: t, e: t + 320, fit: "contain", name: `Ledger flash ${w}` }); await fx(ph, "adjust", { saturate: 0 }); }
      else await flash(t, WHITE, 160);
    }
  }

  // --- L8: Dan Houser is gone. Leslie Benzies is gone. The records keep coming. ---
  {
    const s = ls[8], e = nx[8];
    await bg(s, e, "A8 BG L8");
    await clip("broll-night-avenue-traffic.mp4", { s, e, veil: 0.86, name: "A8 night avenue" });
    for (const [lab, x] of [["BENZIES", -700], ["HOUSER", 700]]) {
      const fr = await rect({ x, y: 0, w: 380, h: 520, fill: "#161616", a: 0.8, radius: 8, stroke: { color: MID, width: 3 }, s, e, name: `A8 empty frame ${lab}` }); await fadeIn(fr, s, 700);
      await txt(lab, { x, y: 0, size: 50, color: GREY, font: LIGHT, weight: 800, s: s + 300, e, name: `A8 empty label ${lab}` });
    }
    await txt("DAN HOUSER IS GONE.", { x: 0, y: -130, size: 84, color: WHITE, s: s + 100, e, name: "A8 houser gone", anim: "fade-up", unit: "word", stagger: 120, maxWidth: 1100 });
    await txt("LESLIE BENZIES IS GONE.", { x: 0, y: 10, size: 84, color: WHITE, s: p(8, 0.32), e, name: "A8 benzies gone", anim: "fade-up", unit: "word", stagger: 120, maxWidth: 1100 });
    await txt("THE RECORDS KEEP COMING.", { x: 0, y: 160, size: 84, color: ORANGE, s: p(8, 0.62), e, name: "A8 records keep coming", anim: "fade-up", unit: "word", stagger: 120, maxWidth: 1100 });
  }

  // --- L9: BIG BEAT 20, the closing question: two faded portraits, black, typed lines, R* fades in last and pulses; SOURCES card ---
  {
    const s = ls[9], e = nx[9], pt = p(9, 0.22);
    await bg(s, e, "A8 BG L9");
    const lines = ["WHAT IS ROCKSTAR", "WITHOUT THE PEOPLE", "WHO BUILT IT?"];
    for (const [i, l] of lines.entries()) await txt(l, { x: 0, y: -80 + i * 140, size: 110, color: i === 2 ? ORANGE : WHITE, s: p(9, 0.26 + i * 0.13), e, name: `A8 closing ${i}`, anim: "typewriter", unit: "letter", stagger: 55, maxWidth: 1700 });
    const r0 = p(9, 0.66);
    const sr = await still("act8-sunrise.jpg", { s: r0, e, fit: "cover", veil: 0.78, push: [1.0, 1.08], name: "A8 sunrise" }); await fadeIn(sr, r0, 2000);
    const lg = await rstar(0, -340, 170, r0, e, "A8 R* final"); await fadeIn(lg, r0, 1200);
    const keys = []; for (let t = r0 + 1200, k = 0; t < e - 400; t += 900, k++) keys.push([t, k % 2 ? 1.0 : 1.08, "ease-in-out"]);
    if (keys.length > 1) await pose(lg, "scale", keys);
    await fx(lg, "glow", { intensity: 0.6, color: ORANGE, size: 30 });
    const sc = p(9, 0.84);
    await txt("SOURCES", { x: 0, y: 388, size: 26, color: ORANGE, font: LIGHT, weight: 800, s: sc, e, name: "A8 sources head" });
    await txt("TAKE-TWO INTERACTIVE · ROCKSTAR GAMES · ESRB · POLYGON · KOTAKU · VGC · GTADB · THENEWS24 · NEW YORK MAGAZINE · WIKIMEDIA COMMONS", { x: 0, y: 440, size: 22, color: GREY, font: LIGHT, weight: 600, s: sc, e, maxWidth: 1700, name: "A8 sources list" });
  }
}

// ---------- ACTS 3-8 REPORT ----------
const imgRepeats = [...USE].filter(([f, n]) => n > 1 && !/\.(mp4|webm)$/i.test(f)).map(([f, n]) => `${f} x${n}`);
const vids = [...USE].filter(([f]) => /\.(mp4|webm)$/i.test(f)).map(([f, n]) => `${f} x${n}`);
diag.push(`IMAGE REPEATS (incl. Acts 1-2): ${imgRepeats.length ? imgRepeats.join(", ") : "none"}`);
diag.push(`VIDEOS used (${vids.length}/36): ${vids.join(", ")}`);
const rep = [...diag];
for (const [k, v] of notes) rep.push(`${v.n}x ${k}   (e.g. layer: ${v.sample})`);
console.log(rep.length ? `ACTS 3-8 report (${rep.length} lines):\n` + rep.join("\n") : "ACTS 3-8: no errors");
})();
