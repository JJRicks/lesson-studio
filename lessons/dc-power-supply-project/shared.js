/* DC Output Power Supply project: the design rules and the circuit blocks. Copied into page.js and the scenes. */

/* the project document's assumptions */
const PS = { TJ: 175, TA: 50, TH: 62.5, VIN: 21, VD: 0.7, VBE: 0.66, VZ: 2.5, VMIN: 12, FR: 120, CAPS: [560e-6, 680e-6, 820e-6, 1000e-6] };
const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
/* every standard 5% value from 1 Ω to 10 MΩ */
const E24ALL = (() => { const a = []; for (let d = -1; d <= 6; d++) for (const m of E24) a.push(+(m * Math.pow(10, d)).toPrecision(3)); return a; })();
/* the standard values on either side of x, and the nearer one */
function e24near(x) {
  let lo = E24ALL[0], hi = E24ALL[E24ALL.length - 1];
  for (const v of E24ALL) { if (v <= x * 1.0000001) lo = v; if (v >= x * .9999999) { hi = v; break; } }
  return { lo, hi, near: Math.abs(x - lo) <= Math.abs(hi - x) ? lo : hi };
}
/* the current limit that keeps M1's junction at its limit, for an output voltage v */
const ilimFor = v => (PS.TJ - PS.TA) / PS.TH / (PS.VIN - PS.VD - PS.VBE - v);

/* engineering format: 0.06444 A -> "64.44mA" */
function eng(v, u = "", d = 4, gap = "") {
  if (!isFinite(v)) return "–";
  if (v === 0) return "0" + gap + u;
  const a = Math.abs(v), P = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]];
  for (const [f, p] of P) if (a >= f * .9995 || f === 1e-12) { const s = (v / f).toPrecision(d); return (s.includes("e") ? String(+s) : s).replace("-", "−") + gap + p + u; }
}
const spdI = i => i < 1e-7 ? 0 : 10 + 70 * Math.min(1, Math.max(0, (Math.log10(i) + 5) / 5));

/* a reference diode (the LM385) or a Zener: a diode drawn cathode-up, with the Zener's bent bar. a = anode, k = cathode */
function zener(s, a, k) {
  const d = s.diode(a, k), h = 10, w = h * 1.05;
  s.wire([d.P(h, -w), d.P(h - 5, -w - 5)]); s.wire([d.P(h, w), d.P(h + 5, w + 5)]);
  return d;
}

/* ---------- 1. the power path: what M1 has to drop ---------- */
function drawPath(s, o = {}) {
  const v = s.vsrc([52, 210]), m = s.mosfet([238, 150]);
  s.wire([v.top, [52, 90], [84, 90]]); s.diode([84, 90], [134, 90]); s.wire([[134, 90], [282, 90], m.D]); s.node([190, 90]);
  s.wire([v.bot, [52, 330]]); s.gnd([52, 330]);
  s.wire([[204, 150], m.G]);
  s.wire([m.S, [282, 200]]); s.res([282, 200], [282, 270]); s.wire([[282, 270], [282, 290], [390, 290]]); s.node([282, 290]);
  s.res([390, 290], [390, 350]); s.gnd([390, 350]);
  s.text([80, 202], "Vin"); s.text([80, 220], o.vin || "21 V", { cls: "sm" });
  s.text([109, 70], "D1", { anchor: "middle" }); s.text([190, 72], "Vfiltered", { anchor: "middle", cls: "sm" });
  s.text([302, 142], "M1"); s.text([302, 160], "AOTF296L", { cls: "sm" });
  s.text([302, 236], "R5"); s.text([336, 310], "Vout", { anchor: "middle", cls: "sm" });
  s.text([410, 322], "load", { cls: "sm" });
  return { m, at: { vin: [52, 210], vf: [190, 90], M1: [262, 150], R5: [282, 235], out: [282, 290], load: [390, 320], d1: [109, 90] },
    f: { main: [v.top, [52, 90], [282, 90], ...m.thru, [282, 290], [390, 290], [390, 350]] } };
}

/* ---------- 2. the current limit: R5 senses the current, Q1 steals the gate drive ---------- */
function drawLimit(s, o = {}) {
  const op = s.opamp([30, 100], { h: 56, w: 62, flip: true }), m = s.mosfet([300, 100]);
  s.wire([op.O, [128, 100]]); s.res([128, 100], [208, 100]); s.wire([[208, 100], [244, 100]]); s.node([244, 100]);
  s.res([244, 100], [300, 100], { len: 34 });
  s.wire([m.D, [344, 30]]); s.text([352, 34], "Vfiltered", { cls: "sm" });
  s.wire([m.S, [344, 160]]); s.node([344, 160]); s.res([344, 160], [344, 250]); s.wire([[344, 250], [344, 280]]); s.node([344, 280]);
  const q = s.bjt([270, 160], { left: true });
  s.wire([[344, 160], [270, 160]]); s.wire([q.C, [250, 100]]); s.wire([q.E, [250, 280], [344, 280]]);
  s.wire([[344, 280], [420, 280]]); s.res([420, 280], [420, 350]); s.gnd([420, 350]);
  s.text([60, 70], "U1-B", { anchor: "middle", cls: "sm" }); s.text([168, 80], "R3", { anchor: "middle" });
  s.text([272, 80], "R4", { anchor: "middle" }); s.text([364, 92], "M1"); s.text([364, 208], "R5");
  s.text([214, 200], "Q1", { anchor: "end" }); s.text([214, 218], "2N3904", { anchor: "end", cls: "sm" });
  s.text([382, 300], "Vout", { anchor: "middle", cls: "sm" }); s.text([440, 322], "load", { cls: "sm" });
  return { m, q, at: { R5: [344, 205], Q1: [258, 160], gate: [244, 100], out: [344, 280], base: [300, 160] },
    f: { main: [[344, 30], ...m.thru, [344, 280], [420, 280], [420, 350]], steal: [[244, 100], [250, 100], q.C, [250, 140], [250, 180], q.E, [250, 280], [344, 280]] } };
}

/* ---------- 3. the reference: Rbias2 feeds the LM385 from Vfiltered ---------- */
function drawRef(s, o = {}) {
  const v = s.vsrc([52, 200]);
  s.wire([v.top, [52, 60], [84, 60]]); s.diode([84, 60], [134, 60]); s.wire([[134, 60], [250, 60]]); s.node([200, 60]);
  s.wire([v.bot, [52, 320]]); s.gnd([52, 320]);
  s.res([250, 60], [250, 170]); s.wire([[250, 170], [250, 200]]); s.node([250, 200]);
  zener(s, [250, 290], [250, 220]); s.wire([[250, 200], [250, 220]]); s.wire([[250, 290], [250, 320]]); s.gnd([250, 320]);
  s.wire([[250, 200], [340, 200]]); s.node([340, 200]); s.cap([340, 200], [340, 290]); s.wire([[340, 290], [340, 320]]); s.gnd([340, 320]);
  s.wire([[340, 200], [400, 200]]); const fl = s.net([400, 200], { w: 50 }); s.text(fl, "U1-A +", { anchor: "middle", cls: "sm" });
  s.text([80, 192], "Vin"); s.text([80, 210], o.vin || "12–21 V", { cls: "sm" });
  s.text([109, 40], "D1", { anchor: "middle" }); s.text([200, 42], "Vfiltered", { anchor: "middle", cls: "sm" });
  s.text([270, 110], "Rbias2"); s.text([270, 128], o.rb || "?", { cls: "sm" });
  s.text([272, 250], "LM385"); s.text([272, 268], "2.5 V", { cls: "sm" });
  s.text([360, 244], "C1"); s.text([360, 262], "0.1 µF", { cls: "sm" });
  return { at: { vf: [200, 60], rb: [250, 115], ref: [250, 255], node: [250, 200], vin: [52, 200] },
    f: { main: [v.top, [52, 60], [250, 60], [250, 200], [250, 228], [250, 282], [250, 320]] } };
}

/* ---------- 4. U1-A: a non-inverting amplifier that multiplies 2.5 V up to Vref ---------- */
function drawAmp(s, o = {}) {
  const op = s.opamp([200, 200], { h: 84, w: 92, flip: true });
  const fl = s.net([60, op.P[1]], { w: 54 }); s.text(fl, "2.5 V", { anchor: "middle", cls: "sm" }); s.wire([[126, op.P[1]], op.P]);
  s.wire([op.N, [156, op.N[1]], [156, 110]]); s.node([156, 110]);
  s.res([156, 110], [70, 110]); s.wire([[70, 110], [70, 130]]); s.gnd([70, 130]);
  s.res([156, 110], [340, 110]); s.wire([[340, 110], [340, 200]]); s.node([340, 200]);
  s.wire([op.O, [340, 200], [380, 200]]); const f2 = s.net([380, 200], { w: 44 }); s.text(f2, "Vref", { anchor: "middle", cls: "sm" });
  s.text([113, 90], "R1", { anchor: "middle" }); s.text([248, 90], "Rf", { anchor: "middle" });
  s.text([230, 260], "U1-A", { anchor: "middle", cls: "sm" });
  return { op, at: { R1: [113, 110], Rf: [248, 110], fb: [156, 110], out: [340, 200], plus: [180, op.P[1]] },
    f: { main: [[340, 200], [340, 110], [156, 110], [70, 110], [70, 130]] } };
}

/* ---------- 5. the rectifier: a center-tapped transformer, D1 and D2, and Cf ---------- */
function drawRect(s, o = {}) {
  const a = s.vac([60, 118]), b = s.vac([60, 252]);
  s.wire([a.top, [60, 60], [96, 60]]); s.diode([96, 60], [146, 60]); s.wire([[146, 60], [300, 60]]);
  s.wire([b.bot, [60, 310], [96, 310]]); s.diode([96, 310], [146, 310]); s.wire([[146, 310], [200, 310], [200, 60]]); s.node([200, 60]);
  s.wire([a.bot, b.top]); s.node([60, 185]); s.wire([[60, 185], [20, 185], [20, 205]]); s.gnd([20, 205]);
  s.node([300, 60]); s.cap([300, 60], [300, 150], { pol: true }); s.wire([[300, 150], [300, 180]]); s.gnd([300, 180]);
  s.wire([[300, 60], [390, 60]]); const ld = s.isrc([390, 130]); s.wire([[390, 60], ld.top]); s.wire([ld.bot, [390, 180]]); s.gnd([390, 180]);
  s.text([121, 40], "D1", { anchor: "middle" }); s.text([121, 290], "D2", { anchor: "middle" });
  s.text([84, 118], "In1", { cls: "sm" }); s.text([84, 252], "In2", { cls: "sm" });
  s.text([250, 42], "Vfiltered", { anchor: "middle", cls: "sm" });
  s.text([320, 100], "Cf"); s.text([320, 118], o.cf || "?", { cls: "sm" });
  s.text([412, 124], "Iload"); s.text([412, 142], "regulator", { cls: "sm" }); s.text([412, 158], "+ load", { cls: "sm" });
  return { at: { cf: [300, 105], vf: [250, 60], load: [390, 130], d1: [121, 60], d2: [121, 310] },
    f: { d1: [a.top, [60, 60], [300, 60], [300, 100]], d2: [b.bot, [60, 310], [200, 310], [200, 60], [300, 60], [300, 100]], load: [[300, 60], [390, 60], [390, 180]] } };
}
