/* MOSFET HW 3 and Digital CMOS HW: Sah's equations, the homework's circuits and the CMOS gate drawings.
   Copied into both page.js and the scenes, so the live demos and the worked examples draw the same circuits. */

/* Sah's equations. vov is the overdrive (VGS − VT, or VSG − |VT| for a p-channel part); vds is VDS (or VSD). */
function sah(beta, vov, vds) {
  if (vov <= 0) return { i: 0, reg: "cutoff" };
  if (vds < vov) return { i: beta * (vov * vds - vds * vds / 2), reg: "triode" };
  return { i: beta / 2 * vov * vov, reg: "saturation" };
}
/* engineering format: 0.06444 A -> "64.44mA" */
function eng(v, u = "", d = 4, gap = "") {
  if (!isFinite(v)) return "–";
  if (v === 0) return "0" + gap + u;
  const a = Math.abs(v), P = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"]];
  for (const [f, p] of P) if (a >= f * .9995 || f === 1e-15) { const s = (v / f).toPrecision(d); return (s.includes("e") ? String(+s) : s).replace("-", "−") + gap + p + u; }
}
/* dot speed for a current, on a log scale so microamps crawl and amps race */
const spdI = i => i < 1e-7 ? 0 : 8 + 72 * Math.min(1, Math.max(0, (Math.log10(i) + 6) / 7));

/* ---------- small drawing helpers ---------- */
/* a MOSFET in its own group (so it can be recoloured), with a gate lead `lead` long and a letter at its end.
   o = { p, sTop, left, lab, bar (draw the letter with a bar over it), lead } */
function fet(s, G, o = {}) {
  const g = s.group(), sx = o.left ? -1 : 1, lead = o.lead ?? 18, G0 = [G[0] - sx * lead, G[1]];
  const m = g.mosfet(G, o);
  if (lead) g.wire([G0, G]);
  if (o.lab) letter(g, [G0[0] - sx * 6, G[1]], o.lab, o.bar, o.left ? "start" : "end");
  return Object.assign(m, { g: g.g, s: g, set(st) { g.g.setAttribute("style", st === "on" ? "--accent:var(--good)" : st === "off" ? "--accent:var(--muted);opacity:.55" : ""); } });
}
/* a letter, optionally with a bar over it (the logical NOT): Ā is A with its bar */
function letter(s, p, L, bar, anchor = "end") {
  const t = s.text(p, L, { anchor, c: "ink" });
  if (bar) { const w = 9, x = anchor === "end" ? p[0] - w - 1 : anchor === "start" ? p[0] + 1 : p[0] - w / 2; s.wire([[x, p[1] - 11], [x + w, p[1] - 11]], "w thin"); }
  return t;
}
/* a supply label at p: a short stub and "Vdd" above it */
function vdd(s, p, label = "Vdd") { s.wire([[p[0] - 12, p[1]], [p[0] + 12, p[1]]], "w bar"); s.text([p[0], p[1] - 13], label, { anchor: "middle", c: "ink" }); }

/* ---------- MOSFET HW 3 ---------- */
/* Problem 1 (and 2a's test): a source Vin whose + terminal feeds both the drain and the gate. */
function drawDiode(s, o = {}) {
  const vi = s.vsrc([100, 196]), m = s.mosfet([262, 196]);
  s.wire([vi.top, [100, 74], [306, 74], m.D]); s.node([222, 74]);
  s.wire([[222, 74], [222, 196], m.G]);
  s.wire([vi.bot, [100, 290]]); s.gnd([100, 290]); s.wire([m.S, [306, 290]]); s.gnd([306, 290]);
  s.text([72, 188], o.vname || "Vin", { anchor: "end" }); const tv = s.text([72, 206], o.vin || "?", { anchor: "end", cls: "sm" });
  s.text([326, 188], "M1"); s.text([326, 206], o.name || "NMOS", { cls: "sm" });
  s.text([316, 136], "D", { cls: "sm", c: "accent" }); s.text([236, 184], "G", { cls: "sm", c: "accent" }); s.text([316, 256], "S", { cls: "sm", c: "accent" });
  return { m, t: { vin: tv }, at: { M1: [290, 196], gate: [222, 150], vin: [100, 196], top: [222, 74], D: [306, 120], S: [306, 270] },
    f: { main: [vi.top, [100, 74], [306, 74], ...m.thru, [306, 290]] } };
}
/* Problem 3: the electrical side (a MOSFET with VDS across it and ID through it) and its thermal circuit, where heat is a
   current, temperature is a voltage, and the package's thermal resistance is a resistor. */
function drawThermal(s, o = {}) {
  const m = s.mosfet([70, 196]);
  s.wire([[114, 74], m.D]); s.wire([m.S, [114, 300]]);
  s.head([114, 120], [114, 96], 10); s.text([124, 98], "ID", { c: "t3" });
  s.text([150, 196], "VDS", { c: "cursor" }); s.wire([[140, 156], [140, 236]], "w thin");
  s.text([88, 62], "M1", { anchor: "middle" });
  s.text([114, 324], o.name || "power MOSFET", { anchor: "middle", cls: "sm" });
  /* the arrow: power leaves the transistor as heat */
  s.wire([[166, 150], [222, 150]], "w thin"); s.head([232, 150], [166, 150], 10); s.text([198, 136], "heat", { anchor: "middle", cls: "sm" });
  /* the thermal circuit */
  const src = s.isrc([270, 210], { up: true }), j = [270, 112], t = s.vsrc([440, 228]);
  s.wire([src.top, j]); s.node(j); s.res(j, [420, 112]); s.wire([[420, 112], [440, 112], t.top]);
  s.wire([src.bot, [270, 300]]); s.wire([t.bot, [440, 300]]); s.wire([[270, 300], [440, 300]]); s.gnd([355, 300]);
  s.text([270, 92], "TJ", { anchor: "middle", c: "bad" }); s.text([345, 92], "θJA", { anchor: "middle" });
  s.text([345, 134], o.th || "", { anchor: "middle", cls: "sm" });
  s.text([238, 204], "P", { anchor: "end", c: "bad" }); s.text([238, 222], "heat", { anchor: "end", cls: "sm" });
  s.text([466, 220], "TA", { c: "t2" }); s.text([466, 238], o.ta || "", { cls: "sm" });
  s.text([355, 340], "0 °C reference", { anchor: "middle", cls: "sm" });
  return { m, at: { M1: [96, 196], j, th: [345, 112], ta: [440, 228], src: [270, 210] },
    f: { heat: [[270, 300], src.bot, src.top, j, [420, 112], [440, 112], t.top] } };
}
/* Problem 4: an op-amp drives the gate of an n-channel follower that feeds a load resistor. */
function drawReg(s, o = {}) {
  const op = s.opamp([150, 150], { h: 84, w: 88 }), m = s.mosfet([272, 150]);
  const fl = s.net([40, op.P[1]], { w: 46 }), tv = s.text(fl, o.vref || "4.5V", { anchor: "middle", cls: "sm" }); s.wire([[98, op.P[1]], op.P]);
  s.wire([op.O, m.G]);
  s.wire([m.D, [316, 46]]); const f2 = s.net([316, 46], { w: 40 }); s.text(f2, o.vsup || "12V", { anchor: "middle", cls: "sm" });
  s.wire([m.S, [316, 250]]); s.node([316, 250]); s.res([316, 250], [316, 330]); s.gnd([316, 330]);
  s.wire([[316, 250], [376, 250]]); const f3 = s.net([376, 250], { w: 46 }); s.text(f3, "Vout", { anchor: "middle", cls: "sm" });
  s.wire([[316, 250], [118, 250], [118, op.N[1]], op.N]);
  s.text([252, 132], "VGate", { anchor: "middle", c: "cursor" });
  s.text([336, 142], "M1"); s.text([336, 160], o.name || "NMOS", { cls: "sm" });
  s.text([336, 284], "Rload"); const tr = s.text([336, 302], o.rl || "51 Ω", { cls: "sm" });
  return { m, op, t: { rl: tr, vref: tv }, at: { M1: [298, 150], gate: [250, 150], out: [316, 250], R: [316, 290], op: [180, 150], N: [118, 220], P: [110, op.P[1]] },
    f: { main: [[316, 46], ...m.thru, [316, 250], [316, 330]] } };
}

/* ---------- Digital CMOS HW ---------- */
/* Problem 1: an n-channel part pulling up. Its gate and drain sit on Vdd; the source is the output. */
function drawPullN(s) {
  const m = s.mosfet([186, 150]);
  s.wire([[60, 60], [230, 60], m.D]); vdd(s, [60, 60]); s.node([140, 60]); s.wire([[140, 60], [140, 150], m.G]);
  s.wire([m.S, [230, 230]]); s.node([230, 230]); s.res([230, 230], [230, 320]); s.gnd([230, 320]);
  s.wire([[230, 230], [330, 230]]); s.node([330, 230]); s.cap([330, 230], [330, 320]); s.gnd([330, 320]);
  s.wire([[330, 230], [380, 230]]); const f = s.net([380, 230], { w: 44 }); s.text(f, "Vout", { anchor: "middle", cls: "sm" });
  s.text([250, 142], "M1"); s.text([250, 160], "NMOS", { cls: "sm" });
  s.text([240, 106], "D", { cls: "sm", c: "accent" }); s.text([154, 138], "G", { cls: "sm", c: "accent" }); s.text([240, 196], "S", { cls: "sm", c: "accent" });
  s.text([206, 276], "R1", { anchor: "end" }); s.text([206, 294], "huge", { anchor: "end", cls: "sm" });
  s.text([352, 268], "C1"); s.text([352, 286], "Cstray", { cls: "sm" });
  return { m, at: { M1: [214, 150], out: [330, 230], gate: [140, 120], S: [230, 200], C: [330, 275] },
    f: { main: [[60, 60], [230, 60], ...m.thru, [230, 230], [330, 230], [330, 262]] } };
}
/* Problem 2: a p-channel part pulling down. R1 hangs from Vdd; the source is the output, the gate and drain are grounded. */
function drawPullP(s) {
  const m = s.mosfet([186, 250], { p: true, sTop: true });
  s.wire([[60, 40], [230, 40], [230, 60]]); vdd(s, [60, 40]); s.res([230, 60], [230, 150]); s.wire([[230, 150], [230, 180], m.S]); s.node([230, 180]);
  s.wire([m.D, [230, 320]]); s.gnd([230, 320]); s.wire([m.G, [140, 250], [140, 320]]); s.gnd([140, 320]);
  s.wire([[230, 180], [330, 180]]); s.node([330, 180]); s.cap([330, 180], [330, 270]); s.wire([[330, 270], [330, 320]]); s.gnd([330, 320]);
  s.wire([[330, 180], [380, 180]]); const f = s.net([380, 180], { w: 44 }); s.text(f, "Vout", { anchor: "middle", cls: "sm" });
  s.text([250, 242], "M1"); s.text([250, 260], "PMOS", { cls: "sm" });
  s.text([240, 200], "S", { cls: "sm", c: "accent" }); s.text([160, 238], "G", { cls: "sm", c: "accent" }); s.text([240, 300], "D", { cls: "sm", c: "accent" });
  s.text([206, 96], "R1", { anchor: "end" }); s.text([206, 114], "huge", { anchor: "end", cls: "sm" });
  s.text([352, 218], "C1"); s.text([352, 236], "Cstray", { cls: "sm" });
  return { m, at: { M1: [214, 250], out: [330, 180], gate: [140, 290], S: [230, 200], C: [330, 225] },
    f: { main: [[330, 270], [330, 180], [230, 180], [230, 210], [230, 233], [211, 233], [211, 267], [230, 267], [230, 320]] } };
}

/* A CMOS gate: a pull-up network of p-channel parts and a pull-down network of n-channel parts, both meeting at Out.
   kind: "inv" | "nand" | "nor" with n inputs (the letters in `ins`, top to bottom for a stack). Layout follows the homework:
   parallel parts side by side at x = 70, 170, 270 (gate leads from the left), stacks in the column at x = 314.
   Returns { P: [fets], N: [fets], out, rail, gnd, ins, paths(state) } */
function drawGate(s, kind, ins, o = {}) {
  const n = ins.length, X = 314, P = [], N = [], at = {}, railY = (o.y0 ?? 0) + 26;
  const xs = ins.map((L, i) => X - 100 * (n - 1 - i));    // channel x of each side-by-side part; the last sits in the stack column
  let outY, gndY;
  if (kind === "inv" || kind === "nand") {
    /* p-channel parts side by side along the top, all from the rail to the output bus */
    const gy = railY + 48;
    xs.forEach((cx, i) => { const f = fet(s, [cx - 44, gy], { p: true, sTop: true, lab: ins[i] }); P.push(f); s.wire([f.S, [cx, railY]]); s.wire([f.D, [cx, gy + 58]]); });
    outY = gy + 58;
    if (n > 1) { s.wire([[xs[0], railY], [X, railY]]); s.wire([[xs[0], outY], [X, outY]]); xs.slice(1).forEach(x => { s.node([x, railY]); s.node([x, outY]); }); }
    /* n-channel parts stacked down the column, from the output to ground */
    let y = outY;
    ins.forEach((L, i) => { const f = fet(s, [X - 44, y + 40 + (i ? 0 : 10)], { lab: L }); N.push(f); if (!i) s.wire([[X, outY], f.D]); y = f.S[1]; });
    gndY = y + 6; s.wire([[X, y], [X, gndY]]); s.gnd([X, gndY]);
    at.pullUp = [(xs[0] + X) / 2, railY + 48]; at.pullDown = [X, (outY + gndY) / 2];
  } else {
    /* NOR: p-channel parts stacked from the rail, n-channel parts side by side along the bottom */
    let y = railY;
    ins.forEach((L, i) => { const f = fet(s, [X - 44, y + 40 + (i ? 0 : 6)], { p: true, sTop: true, lab: L }); P.push(f); if (!i) s.wire([[X, railY], f.S]); y = f.D[1]; });
    outY = y + 12; s.wire([[X, y], [X, outY]]);
    const gy = outY + 52, nl = o.bottom || ins;
    xs.forEach((cx, i) => { const f = fet(s, [cx - 44, gy], { lab: nl[i] }); N.push(f); s.wire([f.D, [cx, outY]]); s.wire([f.S, [cx, gy + 52]]); });
    gndY = gy + 52;
    const gx = n > 1 ? (xs[0] + X) / 2 : X;
    if (n > 1) { s.wire([[xs[0], outY], [X, outY]]); s.wire([[xs[0], gndY], [X, gndY]]); xs.slice(1, -1).forEach(x => { s.node([x, outY]); s.node([x, gndY]); }); s.node([gx, gndY]); }
    s.wire([[gx, gndY], [gx, gndY + 6]]); s.gnd([gx, gndY + 6]);
    at.pullUp = [X, (railY + outY) / 2]; at.pullDown = [(xs[0] + X) / 2, gy];
  }
  s.node([X, outY]);
  vdd(s, [X, railY - 8]); s.wire([[X, railY - 8], [X, railY]]);
  s.wire([[X, outY], [X + 70, outY]]); const fl = s.net([X + 70, outY], { w: 36 }); s.text(fl, "Out", { anchor: "middle", cls: "sm" });
  at.out = [X + 40, outY];
  return { P, N, X, xs, outY, railY, gndY, at };
}

/* Problem 5's gate: pull-up = (A ∥ B) in series with (Ā ∥ B̄); pull-down = (A–B stack) ∥ (Ā–B̄ stack).
   Left-hand parts face right with their gate leads on the left; right-hand parts are mirrored. */
function drawXor(s) {
  const L = 194, R = 286, C = 240, f = {};
  const pair = (y, a, b, p, barL, barR) => [fet(s, [L - 44, y], { p, sTop: p, lab: a, bar: barL }), fet(s, [R + 44, y], { p, sTop: p, left: true, lab: b, bar: barR })];
  /* pull-up */
  const railY = 6;
  [f.pA, f.pB] = pair(48, "A", "B", true, false, false);
  [f.pAn, f.pBn] = pair(150, "A", "B", true, true, true);
  s.wire([[L, railY], [R, railY]]); s.wire([f.pA.S, [L, railY]]); s.wire([f.pB.S, [R, railY]]);
  s.wire([f.pA.D, [L, 99], [R, 99], f.pB.D]); s.wire([[L, 99], f.pAn.S]); s.wire([[R, 99], f.pBn.S]); s.node([C, 99]);
  vdd(s, [C, railY - 8]); s.wire([[C, railY - 8], [C, railY]]); s.node([C, railY]);
  const outY = 204;
  s.wire([f.pAn.D, [L, outY], [R, outY], f.pBn.D]); s.node([C, outY]);
  /* pull-down */
  [f.nA, f.nAn] = pair(254, "A", "A", false, false, true);
  [f.nB, f.nBn] = pair(334, "B", "B", false, false, true);
  s.wire([[L, outY], f.nA.D]); s.wire([[R, outY], f.nAn.D]);
  const gY = 382; s.wire([f.nB.S, [L, gY], [R, gY], f.nBn.S]); s.wire([[C, gY], [C, gY + 6]]); s.gnd([C, gY + 6]); s.node([C, gY]);
  s.wire([[R, outY], [420, outY]]); s.node([R, outY]); s.node([L, outY]);
  const fl = s.net([420, outY], { w: 36 }); s.text(fl, "Out", { anchor: "middle", cls: "sm" });
  return { f, L, R, C, outY, railY, gY, at: { out: [440, outY], up1: [C, 48], up2: [C, 150], dnL: [L, 294], dnR: [R, 294] } };
}
