/* ---------- MOSFET HW 3 ---------- */

/* Problem 1: the diode-connected MOSFET. */
S.m1 = {
  ...BOX,
  P: { on: 0 },
  build(k) {
    const h = k.h = drawDiode(k.sch, { vin: "?" }); k.flow("fm", h.f.main, { c: "t3", gap: 16 });
    SC.ring(k, "rgW", [222, 135], 14, 64);
    k.label("Lc", [150, 112], tx`V_{GS} = V_{DS} = V_{in}`, { c: "cursor", line: false });
    SC.lines(k, "rd", 494, 20, 276, "read the circuit", ["The gate wire joins the drain wire,", "so the gate and drain both sit at", "Vin. The source is on ground:", "VGS = VDS = Vin."], { lh: 20 });
    regionBar(k, "rb", 140, { edge: 3, v: 5, max: 6.4, el: "VGS − VT", vl: "VDS = VGS" });
    k.label("Lg", [716, 232], tx`\text{gap} = V_T`, { c: "cursor", line: false });
    SC.box(k, "eq", 256, 104, "saturation: Sah's square law");
    k.label("Le", [CX, 290], tx`I_D = (\beta_n/2)\,(V_{GS} - V_T)^2`, { c: "ink", line: false });
    k.label("Ls", [CX, 328], tx`V_{GS} - V_T = \sqrt{2(0.5)/0.12}`, { c: "accent", line: false });
    k.label("Lv", [CX, 328], tx`V_{in} = V_T + \sqrt{2 I_D/\beta_n}`, { c: "accent", line: false });
    k.label("La", [CX, 328], tx`V_{in} = 2 + 2.887 = 4.887\text{ V}`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 60 * P.on; },
  steps: [
    { cap: tx`The gate isn't driven on its own. A wire ties it to the drain, so whatever Vin is, \(V_{GS}\) and \(V_{DS}\) both equal it.`, add: "rd rgW Lc" },
    { cap: tx`Saturation needs \(V_{DS} \ge V_{GS} - V_T\). With \(V_{DS} = V_{GS}\), that's always true once the part is on. It can never be in triode.`, add: "rb Lg", drop: "rgW" },
    { cap: tx`So the square law holds. Solve it for the overdrive \(V_{GS} - V_T\), with \(I_D\) = 0.5 A and \(\beta_n\) = 0.12 A/V².`, add: "eq Le Ls", drop: "Lg" },
    { cap: tx`The overdrive is how far past threshold the gate sits. Add \(V_T\) = 2 V back on to get Vin. Compute it.`, drop: "Ls", add: "Lv" },
    { cap: tx`Vin = 2 V + 2.887 V = 4.887 V. Plug it back in: (0.12/2)(2.887)² = 0.500 A.`, drop: "Lv", add: "La", set: { on: 1 }, from: { on: 0 } }
  ]
};

/* Problem 2a: the power MOSFET's datasheet point. VDS = VGS = 5 V is the same diode connection as Problem 1. */
S.m2a = {
  ...BOX,
  P: {},
  build(k) {
    const h = k.h = drawDiode(k.sch, { vname: "Vtest", vin: "5.0 V", name: "AOTFL296L" }); k.flow("fm", h.f.main, { c: "t3", gap: 12 });
    k.label("Li", [400, 100], tx`I_D = 66\text{ A}`, { c: "t3", line: false });
    SC.lines(k, "ds", 494, 20, 276, "the datasheet says", ["VT = 2.9 V (typical)", "ID = 66 A at VDS = VGS = 5 V.", "Same wiring as Problem 1."], { lh: 21 });
    regionBar(k, "rb", 122, { edge: 2.1, v: 5, max: 6, el: "VGS − VT = 2.1 V", vl: "VDS = 5 V" });
    SC.box(k, "eq", 240, 120, "saturation: Sah's square law");
    k.label("Le", [CX, 276], tx`I_D = \tfrac{1}{2}\,\mu_n C_{ox}\tfrac{W}{L}\,(V_{GS} - V_T)^2`, { c: "ink", line: false });
    k.label("Lb", [CX, 276], tx`I_D = (\beta_n/2)\,(V_{GS} - V_T)^2`, { c: "ink", line: false });
    k.label("Ls", [CX, 322], tx`\beta_n = 2(66)/(2.1)^2`, { c: "accent", line: false });
    k.label("La", [CX, 322], tx`\beta_n = 29.93\text{ A/V}^2`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 80; },
  steps: [
    { cap: tx`The datasheet's test ties \(V_{DS}\) and \(V_{GS}\) together at 5 V, exactly the diode connection from Problem 1, and measures 66 A.`, add: "ds Li" },
    { cap: tx`Region: the edge is \(V_{GS} - V_T\) = 5 − 2.9 = 2.1 V, and \(V_{DS}\) = 5 V is past it. Saturation, as it must be with the gate tied to the drain.`, add: "rb" },
    { cap: tx`Sah's square law has \(\mu_n C_{ox} W/L\) up front. Call that whole bundle \(\beta_n\): one number for how strong the part is.`, add: "eq Le" },
    { cap: tx`Same equation, one symbol: \(\beta_n = 2I_D/(V_{GS} - V_T)^2\).`, drop: "Le", add: "Lb Ls" },
    { cap: tx`\(\beta_n\) = 132/4.41 = 29.93 A/V², about 270 times last week's small switch. A power MOSFET is millions of channels in parallel.`, drop: "Ls", add: "La" }
  ]
};

/* the switch and its stand-in resistor, for 2b and 2c */
function drawRon(s, o = {}) {
  const m = s.mosfet([100, 190]);
  s.wire([m.D, [144, 96]]); s.wire([m.S, [144, 290]]); s.gnd([144, 290]);
  s.wire([[60, 190], m.G]); s.text([54, 190], "VGS", { anchor: "end", c: "ink" });
  s.text([164, 150], "D", { cls: "sm", c: "accent" }); s.text([164, 230], "S", { cls: "sm", c: "accent" });
  s.text([144, 82], o.top || "small VDS", { anchor: "middle", cls: "sm" });
  s.text([236, 190], "≈", { anchor: "middle", cls: "lg", c: "ink" });
  s.wire([[330, 96], [330, 145]]); s.res([330, 145], [330, 235]); s.wire([[330, 235], [330, 290]]); s.gnd([330, 290]);
  s.text([352, 182], "RDS(on)"); s.text([352, 200], o.rv || "?", { cls: "sm" });
  return { m, at: { M1: [124, 190], R: [330, 190] }, f: { m: [[144, 96], ...m.thru, [144, 290]], r: [[330, 96], [330, 290]] } };
}

/* Problem 2b: the derivation. A side plot shows the triode curve and the straight line that's left after dropping VDS²/2. */
S.m2b = {
  ...BOX,
  P: { a: 0, b: 0 },
  build(k) {
    const h = k.h = drawRon(k.sch); k.flow("f1", h.f.m, { c: "t3", gap: 16 }); k.flow("f2", h.f.r, { c: "t3", gap: 16 });
    SC.box(k, "eq", 20, 120, "Sah's equation, ohmic region");
    k.label("Le", [CX, 58], tx`I_D = \beta_n\left[(V_{GS} - V_T)V_{DS} - V_{DS}^2/2\right]`, { c: "ink", line: false });
    k.label("Lv", [CX, 102], tx`I_D \approx \beta_n (V_{GS} - V_T)\,V_{DS}`, { c: "cursor", line: false });
    k.label("Ls", [CX, 102], tx`R_{DS(on)} = V_{DS}/I_D`, { c: "accent", line: false });
    k.label("La", [CX, 102], tx`R_{DS(on)} = 1/\left[\beta_n (V_{GS} - V_T)\right]`, { c: "good", line: false });
    const ax = k.ax = axes(k, "ax", 494, 152, 276, 208, { x: [0, 1.15], y: [0, 1.15], xl: "VDS", yl: "ID", title: "near the origin" });
    k.plot("pc", { c: "accent", side: true }); k.plot("pl", { c: "cursor", side: true });
    k.label("Lpc", [ax.X(1.02), ax.Y(.5)], tx`\text{full}`, { c: "accent", line: false });
    k.label("Lpl", [ax.X(.66), ax.Y(.98)], tx`\text{straight line}`, { c: "cursor", line: false });
  },
  update(P, k) {
    const ax = k.ax, c = [], l = [];
    for (let i = 0; i <= 60; i++) { const v = i / 60 * 1; c.push([ax.X(v), ax.Y(v - v * v / 2)]); }
    for (let i = 0; i <= 60; i++) { const v = i / 60 * 1.1 * P.b; l.push([ax.X(v), ax.Y(v)]); }
    k.o.pc.set(c.slice(0, 1 + Math.round(60 * P.a))); k.o.pl.set(P.b > .01 ? l : []);
    k.o.f1.speed = 30; k.o.f2.speed = 30;
  },
  steps: [
    { cap: tx`Start from Sah's ohmic-region equation. Its curve (blue) bends over as \(V_{DS}\) grows.`, add: "eq Le ax pc Lpc", set: { a: 1 }, from: { a: 0 }, dur: 1.6 },
    { cap: tx`A switch that's on has a tiny \(V_{DS}\). At 0.1 V the squared term is just 0.005. Drop it, and the curve becomes a straight line through the origin.`, add: "Lv pl Lpl", set: { b: 1 }, from: { b: 0 }, dur: 1.6 },
    { cap: tx`Current proportional to voltage is Ohm's law: the channel acts as a resistor. Divide \(V_{DS}\) by \(I_D\); \(V_{DS}\) cancels.`, drop: "Lv", add: "Ls" },
    { cap: tx`\(R_{DS(on)} = 1/[\beta_n(V_{GS} - V_T)]\). More gate drive, or a bigger \(\beta_n\), means less resistance.`, drop: "Ls", add: "La" }
  ]
};

/* Problem 2c: the number. */
S.m2c = {
  ...BOX,
  P: {},
  build(k) {
    const h = k.h = drawRon(k.sch, { top: "VGS = 5 V drive", rv: "?" }); k.flow("f1", h.f.m, { c: "t3", gap: 16 }); k.flow("f2", h.f.r, { c: "t3", gap: 16 });
    SC.lines(k, "nums", 494, 20, 276, "the numbers", ["βn: your answer to part a", "VGS = 5 V (the datasheet's drive)", "VT = 2.9 V", "VGS − VT = 2.1 V"], { lh: 21 });
    SC.box(k, "eq", 150, 116, "part b's expression");
    k.label("Le", [CX, 188], tx`R_{DS(on)} = 1/\left[\beta_n (V_{GS} - V_T)\right]`, { c: "ink", line: false });
    k.label("Lv", [CX, 230], tx`= 1/\left[\beta_n\,(2.1)\right]`, { c: "accent", line: false });
    k.label("La", [CX, 230], tx`R_{DS(on)} = 15.91\text{ m}\Omega`, { c: "good", line: false });
    SC.lines(k, "mean", 494, 280, 276, "what it means", ["At 10 A the switch keeps only", "0.16 V and makes 1.6 W of heat."], { lh: 21 });
  },
  update(P, k) { k.o.f1.speed = 40; k.o.f2.speed = 40; },
  steps: [
    { cap: tx`The problem doesn't name a gate voltage, so use the one the datasheet tested at: \(V_{GS}\) = 5 V, an overdrive of 2.1 V.`, add: "nums" },
    { cap: tx`Put part a's \(\beta_n\) into part b's expression. Compute it.`, add: "eq Le Lv" },
    { cap: tx`\(R_{DS(on)}\) = 1/[(29.93)(2.1)] = 15.91 mΩ, inside the hint's 10 to 20 mΩ. That's thousandths of an ohm.`, drop: "Lv", add: "La mean" }
  ]
};

/* Problems 3a and 3b: the heat limit. Heat P flows like a current from the junction through θJA to the room. */
function thermalScene(vds, idTex, ansTex, steps) {
  return {
    ...BOX,
    P: { on: 0 },
    build(k) {
      const h = k.h = drawThermal(k.sch, { th: "45 °C/W", ta: "25 °C", name: "AOTFL296L" }); k.flow("fh", h.f.heat, { c: "bad", gap: 16 });
      k.label("Lv", [172, 266], tx`V_{DS} = ${vds}\text{ V}`, { c: "cursor", line: false });
      k.label("Ltj", [270, 70], tx`T_J \le 175\,{}^\circ\text{C}`, { c: "bad", line: false });
      SC.lines(k, "lim", 494, 20, 276, "the limits", ["TJ max = 175 °C (datasheet)", "TA = 25 °C (the room)", "θJA = 45 °C/W (TO-220F, no sink)"], { lh: 21 });
      SC.box(k, "eq", 124, 108, "temperature rise = heat × θ");
      k.label("Le", [CX, 160], tx`T_J = T_A + P\,\theta_{JA}`, { c: "ink", line: false });
      k.label("Lp", [CX, 200], tx`P_{max} = (175 - 25)/45 = 3.333\text{ W}`, { c: "accent", line: false });
      SC.box(k, "eq2", 244, 116, "the heat is VDS × ID");
      k.label("Li", [CX, 282], idTex, { c: "accent", line: false });
      k.label("La", [CX, 324], ansTex, { c: "good", line: false });
    },
    update(P, k) { k.o.fh.speed = 18 + 40 * P.on; },
    steps
  };
}
S.m3a = thermalScene("5", tx`I_D = P_{max}/V_{DS} = P_{max}/5\text{ V}`, tx`I_D = 0.6667\text{ A}`, [
  { cap: tx`The transistor turns \(P = V_{DS} I_D\) into heat. Heat flows like current, temperature acts like voltage, and the package's \(\theta_{JA}\) is the resistor.`, add: "lim" },
  { cap: tx`Like Ohm's law: the junction sits \(P\,\theta_{JA}\) above the room. Cap \(T_J\) at 175 °C and solve for the most heat the package can shed.`, add: "eq Le Lp Ltj" },
  { cap: tx`All of that heat comes from \(V_{DS} I_D\). With 5 V across the part, divide. Compute it.`, add: "eq2 Li Lv" },
  { cap: tx`\(I_D\) = 3.333 W / 5 V = 0.6667 A, inside the hint. Any more and the junction passes 175 °C.`, add: "La", set: { on: 1 } }
]);
S.m3b = thermalScene("0.2", tx`I_D = P_{max}/0.2\text{ V}`, tx`I_D = 16.67\text{ A}`, [
  { cap: tx`Same package, same room, same 175 °C limit. So the most heat it can shed is still 3.333 W.`, add: "lim eq Le Lp Ltj" },
  { cap: tx`Now only 0.2 V sits across the part, like a switch that's fully on. Divide the same heat by the smaller voltage. Compute it.`, add: "eq2 Li Lv" },
  { cap: tx`\(I_D\) = 3.333 W / 0.2 V = 16.67 A, 25 times part a. Same heat, far more useful current.`, add: "La", set: { on: 1 } }
]);

/* Problem 4: the op-amp and the follower. */
S.m4 = {
  ...BOX,
  P: { on: 0 },
  build(k) {
    const h = k.h = drawReg(k.sch); k.flow("fm", h.f.main, { c: "t3", gap: 16 });
    k.loop("lp", [[316, 250], [118, 250], [118, 171], [150, 171]], { c: "t1" });
    k.label("Lo", [440, 214], tx`V_{out} = 4.5\text{ V}`, { c: "cursor", line: false });
    k.label("Li", [340, 218], tx`I_D`, { c: "t3", line: false });
    k.label("Lg", [214, 108], tx`I_G = 0`, { c: "t2", line: false });
    SC.lines(k, "op", 494, 20, 276, "an ideal op-amp", ["With feedback to its − input, it", "moves its output (the gate) until", "V− equals V+, here 4.5 V."], { lh: 20 });
    SC.box(k, "eq1", 116, 70, "Ohm's law at the load");
    k.label("Li1", [CX, 158], tx`I_D = 4.5/51 = 88.24\text{ mA}`, { c: "accent", line: false });
    SC.box(k, "eq2", 196, 84, "square law, solved for VGS");
    k.label("Lq", [CX, 244], tx`V_{GS} = 1.5 + \sqrt{2(0.08824)/0.2}`, { c: "accent", line: false });
    k.label("Lq2", [CX, 244], tx`V_{GS} = 1.5 + 0.9393 = 2.439\text{ V}`, { c: "accent", line: false });
    SC.box(k, "eq3", 290, 70, "climb from the output to the gate");
    k.label("Lv", [CX, 332], tx`V_{Gate} = V_{out} + V_{GS}`, { c: "accent", line: false });
    k.label("La", [CX, 332], tx`V_{Gate} = 4.5 + 2.439 = 6.939\text{ V}`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 50 * P.on + 10; },
  steps: [
    { cap: tx`The op-amp's − input watches Vout. With feedback, an ideal op-amp drives its output until V− = V+. So Vout = 4.5 V.`, add: "op lp Lo" },
    { cap: tx`The gate draws no current, so all of \(I_D\) flows on through Rload. Ohm's law gives it.`, drop: "lp", add: "eq1 Li1 Li Lg", set: { on: 1 } },
    { cap: tx`Solve the square law for \(V_{GS}\). Check the region: \(V_{DS}\) = 12 − 4.5 = 7.5 V, far past the 0.94 V overdrive. Saturation holds.`, add: "eq2 Lq" },
    { cap: tx`\(V_{GS}\) = 2.439 V is gate measured from source, and the source sits at Vout. Add them. Compute it.`, drop: "Lq", add: "Lq2 eq3 Lv" },
    { cap: tx`\(V_{Gate}\) = 6.939 V, inside the hint. The op-amp has to swing its output about 2.4 V above Vout to hold the load at 4.5 V.`, drop: "Lv", add: "La" }
  ]
};
