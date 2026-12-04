/* ---------- the six calculations, Vout = 6 V ---------- */

/* 1a: the current limit from M1's heat budget */
S.c1a = {
  ...BOX,
  P: { on: 0 },
  build(k) {
    const h = k.h = drawPath(k.sch); k.flow("fm", h.f.main, { c: "t3", gap: 16 });
        k.label("Lvf", h.at.vf, tx`20.3\text{ V}`, { c: "cursor", dy: 22, line: false });
    k.label("Lvo", h.at.out, tx`6\text{ V}`, { c: "cursor", dx: -30, dy: 14, line: false });
    k.label("Lvr", h.at.R5, tx`0.66\text{ V}`, { c: "cursor", dx: -46, line: false });
    k.label("Lvds", h.at.M1, tx`V_{DS}`, { c: "bad", dx: -66, dy: -8, line: false });
    SC.ring(k, "rgM", [270, 150], 40, 52, "bad");
    SC.lines(k, "why", 494, 16, 276, "M1 is the part that gets hot", ["It drops everything between", "Vfiltered and Vout, at the", "full load current: P = VDS × ID."], { lh: 20 });
    SC.box(k, "eqP", 494, 104, 276, 72, "the heat budget (TO-220F, 50 °C room)");
    k.label("Lp", [CX, 146], tx`P_{max} = (175 - 50)/62.5 = 2\text{ W}`, { c: "accent", line: false });
    SC.budget(k, "bud", 494, 184, 276, "where the worst-case 21 V goes", 21,
      [{ v: .7, c: "t2", t: "D1 0.7" }, { v: 13.64, c: "bad", t: "M1: VDS = 13.64 V", tc: "bad" }, { v: .66, c: "t1", t: "R5" }, { v: 6, c: "good", t: "Vout 6" }]);
    SC.box(k, "eqI", 494, 284, 276, 76, "the most current that heat allows");
    k.label("Li", [CX, 326], tx`I_{limit} = 2\text{ W}/13.64\text{ V}`, { c: "accent", line: false });
    k.label("La", [CX, 326], tx`I_{limit} = 146.6\text{ mA}`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 30 + 40 * P.on; },
  steps: [
    { cap: tx`Every milliamp the load draws passes through M1, and M1 drops the difference between Vfiltered and Vout. That makes it the part to protect.`, add: "why rgM Lvds" },
    { cap: tx`The package can shed \((T_{J(max)} - T_A)/\theta_{JA}\) of heat. With a 50 °C box and the 62.5 °C/W TO-220F, that's 2 W.`, add: "eqP Lp" },
    { cap: tx`Worst case: 21 V in, 0.7 V across D1, 0.66 V across R5, and Vout = Vref = 6 V. M1 keeps the rest: 13.64 V.`, add: "bud Lvf Lvo Lvr", drop: "rgM" },
    { cap: tx`Heat is \(V_{DS} I_D\), so the current that makes exactly 2 W is 2 W/13.64 V. Compute it.`, add: "eqI Li" },
    { cap: tx`\(I_{limit}\) = 146.6 mA. Figure 5 in the project document reads about 147 mA at 6 V, so it checks.`, drop: "Li", add: "La", set: { on: 1 } }
  ]
};

/* 1b: R5 and Icalc */
S.c1b = {
  ...BOX,
  P: {},
  build(k) {
    const h = k.h = drawLimit(k.sch); k.flow("fm", h.f.main, { c: "t3", gap: 16 }); k.flow("fq", h.f.steal, { c: "bad", gap: 12 });
    SC.ring(k, "rgR", [318, 205], 52, 62, "cursor");
    k.label("Lvbe", [432, 200], tx`V_{BE} = I\,R_5`, { c: "cursor", line: false });
    SC.lines(k, "how", 494, 16, 276, "how the limit works", ["R5 carries the whole load current.", "Its voltage is Q1's VBE. At 0.66 V", "Q1 turns on and pulls the gate", "down, so the current can't grow."], { lh: 20 });
    SC.box(k, "eqR", 494, 128, 276, 70, "size R5 so Q1 trips at Ilimit");
    k.label("Lr", [CX, 168], tx`R_5 = 0.66\text{ V}/I_{limit}`, { c: "accent", line: false });
    k.label("Lr2", [CX, 168], tx`R_5 = 0.66/0.1466 = 4.501\ \Omega`, { c: "accent", line: false });
    SC.ruler(k, "rul", 494, 206, 276, "standard 5% values nearby (Ω)", [3.6, 3.9, 4.3, 4.7, 5.1, 5.6], 3.45, 5.75, 4.501);
    SC.pick(k, "pk", "rul", 4.7, 206);
    SC.box(k, "eqC", 494, 306, 276, 58, "");
    k.label("Lc", [CX, 335], tx`I_{calc} = 0.66\text{ V}/R_5`, { c: "accent", line: false });
    k.label("La", [CX, 335], tx`R_5 = 4.7\ \Omega,\ \ I_{calc} = 140.4\text{ mA}`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 40; k.o.fq.speed = 26; },
  steps: [
    { cap: tx`R5 sits in the load current's path. Its voltage, \(I R_5\), is also Q1's base-emitter voltage.`, add: "how rgR Lvbe" },
    { cap: tx`When \(I R_5\) reaches 0.66 V, Q1 conducts and drains the gate drive (red), capping the current. So set \(R_5 = 0.66\text{ V}/I_{limit}\).`, add: "eqR Lr fq", drop: "rgR" },
    { cap: tx`With part a's limit, that's 4.501 Ω, which isn't a standard value. Find the nearest 5% value on the ruler.`, drop: "Lr fq", add: "Lr2 rul" },
    { cap: tx`The real limit follows the resistor you actually solder in: \(I_{calc} = 0.66\text{ V}/R_5\). Compute it.`, add: "eqC Lc" },
    { cap: tx`4.7 Ω is 0.199 Ω away and 4.3 Ω is 0.201 Ω away, so 4.7 Ω wins by a hair. \(I_{calc}\) = 0.66/4.7 = 140.4 mA.`, drop: "Lc", add: "pk La" }
  ]
};

/* 2: Rbias2 and its current at 21 V */
S.c2 = {
  ...BOX,
  P: {},
  build(k) {
    const h = k.h = drawRef(k.sch); k.flow("fm", h.f.main, { c: "t3", gap: 16 });
    k.label("Lv25", h.at.node, tx`2.5\text{ V}`, { c: "cursor", dx: -40, dy: -14, line: false });
    k.label("Lvf", h.at.vf, tx`V_{in} - 0.7`, { c: "cursor", dy: 24, line: false });
    k.label("Li", h.at.rb, tx`I = (V_{filtered} - 2.5)/R_{bias2}`, { c: "t3", dx: 96, dy: -24, line: false });
    SC.lines(k, "rule", 494, 16, 276, "the LM385's current window", ["Below 100 µA it may not regulate.", "Above 1 mA it wastes power and", "heats. Inputs run from 12 to 21 V."], { lh: 20 });
    SC.box(k, "eqHi", 494, 108, 276, 64, "lowest input: still 100 µA");
    k.label("Lhi", [CX, 146], tx`R_{bias2} \le (11.3 - 2.5)/100\,\mu\text{A} = 88\text{ k}\Omega`, { c: "accent", line: false });
    SC.box(k, "eqLo", 494, 180, 276, 64, "highest input: at most 1 mA");
    k.label("Llo", [CX, 218], tx`R_{bias2} \ge (20.3 - 2.5)/1\text{ mA} = 17.8\text{ k}\Omega`, { c: "accent", line: false });
    /* the window on a log scale */
    k.win = k.group("win", s => {
      SC.card(s, 494, 252, 276, 108, "allowed Rbias2 (log scale)");
      const X = v => 512 + Math.log10(v / 10e3) / Math.log10(20) * 240; k.wx = X;
      const r = s.rect(X(17.8e3), 290, X(88e3) - X(17.8e3), 22, "fillc"); r.setAttribute("style", "--c:var(--good);opacity:.3");
      s.wire([[512, 312], [752, 312]], "w thin");
      [[10e3, "10k"], [20e3, "20k"], [50e3, "50k"], [100e3, "100k"], [200e3, "200k"]].forEach(([v, t]) => { s.wire([[X(v), 307], [X(v), 317]], "w thin"); s.text([X(v), 330], t, { anchor: "middle", cls: "sm" }); });
      s.text([X(17.8e3), 282], "17.8k", { anchor: "middle", cls: "sm", c: "ink" }); s.text([X(88e3), 282], "88k", { anchor: "middle", cls: "sm", c: "ink" });
    }, { side: true });
    k.group("mid", s => { const X = v => 512 + Math.log10(v / 10e3) / Math.log10(20) * 240, g = s.group(); g.g.setAttribute("style", "--c:var(--cursor)"); g.wire([[X(39.6e3), 286], [X(39.6e3), 316]], "w tint"); s.text([X(39.6e3), 348], "middle ≈ 39.6k", { anchor: "middle", cls: "sm", c: "cursor" }); }, { side: true });
    k.group("pick", s => { const X = v => 512 + Math.log10(v / 10e3) / Math.log10(20) * 240, g = s.group(); g.g.setAttribute("style", "--c:var(--good)"); svgEl("circle", { cx: X(39e3), cy: 301, r: 12, class: "w tint" }, g.g); }, { side: true });
    k.label("La", [CX, 349], tx`R_{bias2} = 39\text{ k}\Omega,\ \ I = 456.4\,\mu\text{A}`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 22; },
  steps: [
    { cap: tx`The LM385 holds its top at 2.5 V. Rbias2 carries its current from Vfiltered, which sits one diode drop below the input.`, add: "rule Lv25 Lvf Li" },
    { cap: tx`At the lowest input, 12 V, Vfiltered is 11.3 V. To still give 100 µA, Rbias2 can be at most 88 kΩ.`, add: "eqHi Lhi" },
    { cap: tx`At the highest input, 21 V, Vfiltered is 20.3 V. To stay under 1 mA, Rbias2 must be at least 17.8 kΩ.`, add: "eqLo Llo win" },
    { cap: tx`Any standard value in the green window works. The geometric middle, \(\sqrt{17.8\text{k} \times 88\text{k}}\) ≈ 39.6 kΩ, leaves the same margin at both ends. Pick, then compute the 21 V current.`, add: "mid" },
    { cap: tx`39 kΩ: (20.3 − 2.5)/39 kΩ = 456.4 µA at 21 V, and 225.6 µA at 12 V. Both sit about 2.2× inside the limits.`, add: "pick La", drop: "mid" }
  ]
};

/* 3: R1 and Rf for Vref = 6 V */
S.c3 = {
  ...BOX,
  P: {},
  build(k) {
    const h = k.h = drawAmp(k.sch); k.flow("fm", h.f.main, { c: "t3", gap: 16 });
    k.label("Lfb", h.at.fb, tx`2.5\text{ V}`, { c: "cursor", dx: 32, dy: -24, line: false });
    k.label("Lout", h.at.out, tx`V_{ref} = V_{out}`, { c: "cursor", dx: 40, dy: 34, line: false });
    k.label("Li", [96, 58], tx`I_{R1} = 2.5/R_1`, { c: "t3", line: false });
    SC.box(k, "eqG", 494, 16, 276, 92, "non-inverting amplifier");
    k.label("Lg", [CX, 57], tx`V_{ref} = 2.5\left(1 + R_f/R_1\right)`, { c: "accent", line: false });
    k.label("Lg2", [CX, 90], tx`R_f/R_1 = 6/2.5 - 1 = 1.4`, { c: "accent", line: false });
    SC.lines(k, "lim", 494, 116, 276, "keep the divider current sensible", ["10 µA < IR1 < 1 mA, so", "2.5 kΩ ≤ R1 ≤ 250 kΩ."], { lh: 20 });
    SC.lines(k, "how", 494, 188, 276, "search the standard pairs", ["For each standard R1, the ideal Rf", "is 1.4 × R1. Round it to a standard", "value, keep the pair nearest 6 V."], { lh: 20 });
    SC.lines(k, "best", 494, 188, 276, "best pairs (R1 / Rf)", ["13k / 18k  -> 5.962 V  -0.64%", "36k / 51k  -> 6.042 V  +0.69%", "33k / 47k  -> 6.061 V  +1.01%", "24k / 33k  -> 5.938 V  -1.04%"], { lh: 20, c: "ink" });
    SC.box(k, "eqI", 494, 300, 276, 60, "");
    k.label("Lc", [CX, 330], tx`I_{R1} = 2.5\text{ V}/R_1`, { c: "accent", line: false });
    k.label("La", [CX, 330], tx`I_{R1} = 2.5/13\text{k} = 192.3\,\mu\text{A}`, { c: "good", line: false });
  },
  update(P, k) { k.o.fm.speed = 24; },
  steps: [
    { cap: tx`U1-A copies 2.5 V to its − input, so R1 carries \(2.5/R_1\), and the same current runs up through Rf. The output sits that much higher.`, add: "Lfb Lout Li eqG Lg" },
    { cap: tx`For Vref = Vout = 6 V the ratio must be 1.4. Any pair with that ratio works on paper.`, add: "Lg2" },
    { cap: tx`R1 also sets the divider current, which must stay between 10 µA and 1 mA. That limits R1 to 2.5–250 kΩ.`, add: "lim" },
    { cap: tx`No two standard values make 1.4 exactly. Try each standard R1, round 1.4 × R1, and keep the closest. Then compute \(I_{R1}\).`, add: "how eqI Lc" },
    { cap: tx`R1 = 13 kΩ and Rf = 18 kΩ give 5.962 V, just 0.64% low. \(I_{R1}\) = 192.3 µA, comfortably inside the window.`, drop: "how Lc", add: "best La" }
  ]
};

/* 4a and 4b: the filter capacitor and its ripple */
function rippleScene(cfLabel, steps, extra) {
  return {
    ...BOX,
    P: { t: 0 },
    build(k) {
      const h = k.h = drawRect(k.sch, { cf: cfLabel }); k.flow("f1", h.f.d1, { c: "t1", gap: 14 }); k.flow("f2", h.f.d2, { c: "t2", gap: 14 }); k.flow("fl", h.f.load, { c: "t3", gap: 14 });
      const ax = k.ax = axes(k, "ax", 494, 16, 276, 150, { x: [0, 25], y: [0, 1.15], xl: "ms", yl: "Vfiltered", lm: 20 });
      k.plot("pw", { c: "accent", side: true }); k.plot("pr", { c: "muted", side: true });
      k.group("vr", s => { const g = s.group(); g.g.setAttribute("style", "--c:var(--bad)"); g.wire([[ax.X(22.2), ax.Y(1)], [ax.X(22.2), ax.Y(.78)]], "w tint"); s.text([ax.X(22.2) - 6, ax.Y(.89), ], "VR", { anchor: "end", cls: "sm", c: "bad" }); }, { side: true });
      extra(k);
    },
    update(P, k) {
      const ax = k.ax, w = [], r = [];
      const T = 1000 / 120, t0 = T / 2;                  // full-wave peaks every 8.33 ms, the first at 4.17 ms
      for (let i = 0; i <= 400; i++) {
        const t = i / 400 * 25 * P.t, sine = Math.abs(Math.sin(2 * Math.PI * 60 * t / 1000));
        r.push([ax.X(t), ax.Y(sine)]);
        w.push([ax.X(t), ax.Y(t < t0 ? sine : Math.max(sine, 1 - .22 * ((t - t0) % T) / T))]);
      }
      k.o.pr.set(P.t > .01 ? r : []); k.o.pw.set(P.t > .01 ? w : []);
      const s = 30; k.o.f1.speed = s; k.o.f2.speed = s; k.o.fl.speed = 26;
    },
    steps
  };
}
S.c4a = rippleScene("?", [
  { cap: tx`D1 and D2 take turns: each half of the transformer charges Cf at its peak, 120 times a second.`, add: "ax pr", set: { t: 1 }, from: { t: 0 }, dur: 2.4 },
  { cap: tx`Between peaks only Cf feeds the load, so Vfiltered sags. That sag is the ripple \(V_R = I_{load}/(f_R C_f)\), with \(f_R\) = 120 Hz.`, add: "pw vr eqV Lv" },
  { cap: tx`Design for \(V_R\) = 1.5 V at the full current limit \(I_{calc}\), and solve for \(C_f\). Compute it.`, add: "eqC Lc" },
  { cap: tx`\(C_f\) = 0.1404 A/(120 × 1.5 V) = 780.1 µF. The stocked values are 560, 680, 820 and 1000 µF, so round up to 820 µF.`, drop: "Lc", add: "La pick" }
], k => {
  SC.box(k, "eqV", 494, 176, 276, 60, "ripple between peaks");
  k.label("Lv", [CX, 213], tx`V_R = I_{load}/(f_R\,C_f)`, { c: "accent", line: false });
  SC.box(k, "eqC", 494, 244, 276, 116, "solve for Cf at Icalc, 1.5 V");
  k.label("Lc", [CX, 288], tx`C_f = I_{calc}/(120 \times 1.5\text{ V})`, { c: "accent", line: false });
  k.label("La", [CX, 288], tx`C_f = 780.1\,\mu\text{F} \rightarrow 820\,\mu\text{F}`, { c: "good", line: false });
  k.group("pick", s => s.text([CX, 330], "560   680  [820]  1000 µF", { anchor: "middle", c: "good" }), { side: true });
});
S.c4b = rippleScene("your Cf", [
  { cap: tx`Table 3 compares this with a measurement at about 90% of the limit, so the load is \(0.9\,I_{calc}\).`, add: "ax pr pw vr eqV Lv eqI Li", set: { t: 1 }, from: { t: 0 }, dur: 2.4 },
  { cap: tx`Use the capacitor you chose in part a and the same equation. Compute it.`, add: "eqR Lr" },
  { cap: tx`\(V_R\) = 0.9(140.4 mA)/(120 × 820 µF) = 1.284 V pk-pk, under the 2.0 V the project allows.`, drop: "Lr", add: "La" }
], k => {
  SC.box(k, "eqV", 494, 176, 276, 60, "ripple between peaks");
  k.label("Lv", [CX, 213], tx`V_R = I_{load}/(f_R\,C_f)`, { c: "accent", line: false });
  SC.box(k, "eqI", 494, 244, 276, 50, "");
  k.label("Li", [CX, 269], tx`I_{load} = 0.9\,I_{calc}`, { c: "accent", line: false });
  SC.box(k, "eqR", 494, 302, 276, 58, "");
  k.label("Lr", [CX, 331], tx`V_R = 0.9\,I_{calc}/(120\,C_f)`, { c: "accent", line: false });
  k.label("La", [CX, 331], tx`V_R = 1.284\text{ V pk-pk}`, { c: "good", line: false });
});
