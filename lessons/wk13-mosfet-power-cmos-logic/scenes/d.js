/* ---------- Digital CMOS HW ---------- */

/* Problems 1 and 2: the wrong transistor in the wrong place. A side plot shows Vout against time for the wrong part (it
   stalls a threshold short) and, at the answer, the right part (it goes all the way). Illustrated with Vdd = 5 V, VT = 1 V. */
function weakScene(up) {
  const a = 4;                                              // the stall level's distance from the start: Vdd − VT, or Vdd − |VT|
  const wrong = t => up ? a - a / (1 + 2.2 * a * t) : 5 - (a - a / (1 + 2.2 * a * t));
  const right = t => up ? 5 * (1 - Math.exp(-t / .16)) : 5 * Math.exp(-t / .16);
  return {
    ...BOX,
    P: { t: 0, r: 0 },
    build(k) {
      const h = k.h = up ? drawPullN(k.sch) : drawPullP(k.sch); k.flow("fm", h.f.main, { c: "t3", gap: 14 });
      k.label("Lg", up ? [96, 196] : [96, 180], up ? tx`V_{GS} = V_{dd} - V_{out}` : tx`V_{SG} = V_{out} - 0`, { c: "cursor", line: false });
      SC.lines(k, "job", 494, 20, 276, up ? "the job of a pull-up" : "the job of a pull-down",
        up ? ["Connect Vout to Vdd: charge the", "stray capacitance to a clean 1."] : ["Connect Vout to ground: drain", "the stray capacitance to a clean 0."], { lh: 20 });
      const ax = k.ax = axes(k, "ax", 494, 104, 276, 196, { x: [0, 1], y: [0, 5.6], xl: "time", yl: "Vout",
        yt: [[5, "Vdd"], [up ? 4 : 1, up ? "Vdd−VT" : "|VT|"], [0, "0"]], title: "", lm: 66 });
      k.plot("pw", { c: "bad", side: true }); k.plot("pr", { c: "good", side: true });
      k.label("Lw", [ax.X(.62), ax.Y(up ? 3.35 : 1.65)], up ? tx`\text{n-channel: stalls}` : tx`\text{p-channel: stalls}`, { c: "bad", line: false });
      k.label("Lr", [ax.X(.62), ax.Y(up ? 5.35 : .3)], up ? tx`\text{p-channel: all the way}` : tx`\text{n-channel: all the way}`, { c: "good", line: false });
      SC.lines(k, "res", 494, 308, 276, "", up ? ["A weak 1: VT short, and slow."] : ["A weak 0: |VT| above ground, slow."], { lh: 20 });
    },
    update(P, k) {
      const ax = k.ax, w = [], r = [];
      for (let i = 0; i <= 80; i++) { const t = i / 80 * P.t; w.push([ax.X(t), ax.Y(wrong(t))]); }
      for (let i = 0; i <= 80; i++) { const t = i / 80 * P.r; r.push([ax.X(t), ax.Y(right(t))]); }
      k.o.pw.set(P.t > .002 ? w : []); k.o.pr.set(P.r > .002 ? r : []);
      const cur = P.t > 0 && P.t < 1 ? Math.pow(Math.max(0, 1 - (up ? wrong(P.t) : 5 - wrong(P.t)) / 4), 2) : P.t >= 1 ? .02 : 0;
      k.o.fm.speed = 70 * cur + (P.t >= 1 ? 3 : 0);
    },
    steps: up ? [
      { cap: tx`A pull-up's job is to connect Vout to Vdd, charging the stray capacitance C1 to a full logic 1. Here an n-channel part tries.`, add: "job" },
      { cap: tx`Its gate and drain sit on Vdd, and its source is the output. So \(V_{GS} = V_{dd} - V_{out}\), and that shrinks as Vout rises.`, add: "Lg ax" },
      { cap: tx`Watch it charge. Fast at first, then slower and slower: the current falls with \((V_{GS} - V_T)^2\).`, add: "pw", set: { t: 1 }, from: { t: 0 }, dur: 3.5 },
      { cap: tx`When Vout reaches \(V_{dd} - V_T\), \(V_{GS} = V_T\) and the channel is gone. Vout can't climb further. Put the reason into words.`, add: "Lw" },
      { cap: tx`A weak 1, a threshold short of Vdd, and slow to get there. A p-channel pull-up (green) keeps its \(V_{SG}\) = Vdd the whole way.`, add: "pr Lr res", set: { r: 1 }, from: { r: 0 }, dur: 2 }
    ] : [
      { cap: tx`A pull-down's job is to connect Vout to ground, draining C1 to a full logic 0. Here a p-channel part tries.`, add: "job" },
      { cap: tx`Its gate and drain are grounded, and its source is the output. So \(V_{SG} = V_{out} - 0\), and that shrinks as Vout falls.`, add: "Lg ax" },
      { cap: tx`Watch it discharge. Quick at first, then slower and slower as \(V_{SG}\) closes in on \(|V_T|\).`, add: "pw", set: { t: 1 }, from: { t: 0 }, dur: 3.5 },
      { cap: tx`When Vout falls to \(|V_T|\), \(V_{SG} = |V_T|\) and the channel is gone. Vout can't fall further. Put the reason into words.`, add: "Lw" },
      { cap: tx`A weak 0, stuck \(|V_T|\) above ground. An n-channel pull-down (green) keeps \(V_{GS}\) = Vdd the whole way to 0 V.`, add: "pr Lr res", set: { r: 1 }, from: { r: 0 }, dur: 2 }
    ]
  };
}
S.d1 = weakScene(true);
S.d2 = weakScene(false);

/* Problems 3 and 4: sizing. kind "nand": three n in series, three p in parallel. "nor": the other way round. */
function sizeScene(kind) {
  const nand = kind === "nand";
  return {
    ...GBOX,
    P: {},
    build(k) {
      const g = k.g = drawGate(k.sch, kind, ["C", "B", "A"], { bottom: ["A", "B", "C"] });
      const stackN = nand, nTop = g.N[0].D, nBot = g.N[g.N.length - 1].S, pTop = g.P[0].S, pBot = g.P[g.P.length - 1].D;
      /* the paths that charge and drain the output */
      const dn = nand ? [[g.X + 40, g.outY], [g.X, g.outY], ...g.N.flatMap(f => f.thru), [g.X, g.gndY]]
                      : [[g.X + 40, g.outY], [g.X, g.outY], [g.xs[2], g.outY], ...g.N[2].thru, [g.xs[2], g.gndY]];
      const upP = nand ? [[g.X, g.railY], ...g.P[2].thru.slice().reverse(), [g.X, g.outY], [g.X + 40, g.outY]]
                       : [[g.X, g.railY], ...g.P.flatMap(f => f.thru.slice().reverse()), [g.X, g.outY], [g.X + 40, g.outY]];
      k.flow("fd", dn, { c: "t3", gap: 14 }); k.flow("fu", upP, { c: "t1", gap: 14 });
      SC.lines(k, "ref", 494, 4, 276, "the reference inverter", ["n-channel W/L pulls down.", "p-channel 2W/L pulls up: holes", "move half as easily (µn/µp = 2),", "so it needs twice the width."], { lh: 20 });
      SC.box(k, "rule", 124, 74, "a channel's resistance");
      k.label("Lr", [CX, 166], tx`R \propto L/(\mu W)\quad\text{wider} \Rightarrow \text{less }R`, { c: "ink", line: false });
      SC.lines(k, "dn", 494, 210, 276, "pull-down (n-channel)", nand
        ? ["Out falls only if A, B AND C are 1:", "all three in series. Resistances", "add: 3 × R. Each needs R/3."]
        : ["Out falls if A, B OR C is 1:", "three in parallel. Worst case,", "only one is on, alone. Needs R."], { lh: 20, c: "t3" });
      SC.lines(k, "up", 494, 318, 276, "pull-up (p-channel)", nand
        ? ["Out rises if A, B OR C is 0.", "Worst case: only one is on.", "That one must match the inverter."]
        : ["Out rises only if all three are 0:", "three in series, 3 × R.", "Each needs a third of the 2W one's R."], { lh: 20, c: "t1" });
      SC.ring(k, "rgN", nand ? [g.X - 14, (g.outY + g.gndY) / 2] : [(g.xs[0] + g.X) / 2 - 20, g.outY + 52], nand ? 40 : 136, nand ? 132 : 46, "t3");
      SC.ring(k, "rgP", nand ? [(g.xs[0] + g.X) / 2 - 20, g.railY + 48] : [g.X - 14, (g.railY + g.outY) / 2], nand ? 136 : 40, nand ? 46 : 132, "t1");
      /* the answers, next to each transistor */
      const wn = nand ? "3W" : "W", wp = nand ? "2W" : "6W";
      k.group("ans", s => {
        g.N.forEach(f => { const c = f.D[0] === g.X && nand ? [f.D[0] + 12, (f.D[1] + f.S[1]) / 2 + 2] : [f.D[0] + 10, (f.D[1] + f.S[1]) / 2 + 22]; s.text(c, wn, { c: "good" }); });
        g.P.forEach(f => { const c = nand ? [f.D[0] + 10, (f.D[1] + f.S[1]) / 2 + 22] : [f.D[0] + 12, (f.D[1] + f.S[1]) / 2 + 2]; s.text(c, wp, { c: "good" }); });
      });
    },
    update(P, k) { k.o.fd.speed = 36; k.o.fu.speed = 36; },
    steps: [
      { cap: tx`Speed is set by how fast the output's capacitance charges and drains, and that's set by channel resistance. The yardstick is an inverter: n-channel W, p-channel 2W.`, add: "ref rule Lr" },
      { cap: nand ? tx`Pull-down: three n-channel parts in series. Their resistances add, so each must have a third of the inverter's. How wide is that?`
                  : tx`Pull-down: three n-channel parts in parallel. Size for the worst case, when only one input is 1 and one part works alone. How wide?`,
        add: "dn rgN fd" },
      { cap: nand ? tx`Pull-up: three p-channel parts in parallel. In the worst case only one input is 0, and that one part must do the inverter's job alone. How wide?`
                  : tx`Pull-up: three p-channel parts in series. Each must have a third of the inverter's 2W part's resistance. How wide is that?`,
        add: "up rgP fu", drop: "rgN fd" },
      { cap: nand ? tx`n-channel: 3W each, so three in series act like one W. p-channel: 2W each, the inverter's own size.`
                  : tx`n-channel: W each, the inverter's own size. p-channel: 3 × 2W = 6W each, so three in series act like one 2W.`,
        add: "ans", drop: "rgP" }
    ]
  };
}
S.d3 = sizeScene("nand");
S.d4 = sizeScene("nor");

/* Problem 5: read the complex gate, then step through the truth table. */
S.d5 = {
  ...XBOX,
  P: { r: -1 },
  build(k) {
    const g = k.g = drawXor(k.sch), f = g.f;
    k.rect("hu1", g.L - 76, 6, 248, 92, { c: "t1", under: true }); k.o.hu1.r.style.opacity = .14;
    k.rect("hu2", g.L - 76, 108, 248, 92, { c: "t1", under: true }); k.o.hu2.r.style.opacity = .14;
    k.rect("hd", g.L - 76, 210, 248, 172, { c: "t3", under: true }); k.o.hd.r.style.opacity = .14;
    SC.lines(k, "rule", 494, -20, 276, "switch rules", ["p-channel: on when its gate is 0.", "n-channel: on when its gate is 1.", "Parallel: either one. Series: both."], { lh: 20 });
    SC.box(k, "eu", 82, 100, "pull-up conducts when");
    k.label("Lu", [CX, 122], tx`(\bar A + \bar B)\cdot(A + B)`, { c: "t1", line: false });
    k.label("Lu2", [CX, 156], tx`\text{top pair}\ \cdot\ \text{bottom pair}`, { c: "ink", line: false });
    SC.box(k, "ed", 192, 76, "pull-down conducts when");
    k.label("Ld", [CX, 236], tx`A B + \bar A\,\bar B`, { c: "t3", line: false });
    /* the truth table, filled in at the answer step */
    k.group("tt", s => {
      SC.card(s, 494, 278, 276, 128, "truth table");
      ["B", "A", "Out"].forEach((h, i) => s.text([560 + i * 70, 314], h, { anchor: "middle", c: "ink" }));
      [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([b, a], i) => { s.text([560, 334 + i * 18], String(b), { anchor: "middle", cls: "sm" }); s.text([630, 334 + i * 18], String(a), { anchor: "middle", cls: "sm" }); });
    }, { side: true });
    k.rect("rowhl", 506, 325, 252, 18, { c: "cursor", side: true }); k.o.rowhl.r.style.opacity = .22;
    k.tv = [0, 1, 2, 3].map(i => { let t; k.group("o" + i, s => { t = s.text([700, 334 + i * 18], "?", { anchor: "middle", c: "good" }); }, { side: true });
      return { set(v) { if (t.textContent !== v) t.textContent = v; } }; });
    k.flow("fu", [[g.C, g.railY - 8], [g.C, g.railY], [g.L, g.railY], [g.L, 99], [g.L, g.outY], [g.R, g.outY], [440, g.outY]], { c: "t1", gap: 14 });
    k.flow("fd", [[440, g.outY], [g.R, g.outY], [g.R, g.gY], [g.C, g.gY], [g.C, g.gY + 6]], { c: "t3", gap: 14 });
    k.label("Lout", [470, g.outY + 34], tx`\text{Out} = ?`, { c: "good", line: false });
  },
  update(P, k) {
    const f = k.g.f, row = Math.floor(P.r);
    const live = row >= 0;
    for (const q of Object.values(f)) q.set(live ? "off" : "");
    if (!live) { k.o.fu.el.style.display = "none"; k.o.fd.el.style.display = "none"; k.o.rowhl.el.style.display = "none"; k.tv.forEach(t => t.set("?")); return; }
    const B = row >> 1, A = row & 1, on = (q, v) => q.set(v ? "on" : "off");
    on(f.pA, !A); on(f.pB, !B); on(f.pAn, A); on(f.pBn, B);
    on(f.nA, A); on(f.nB, B); on(f.nAn, !A); on(f.nBn, !B);
    const up = (!A || !B) && (A || B);
    k.o.fu.el.style.display = up ? "" : "none"; k.o.fd.el.style.display = up ? "none" : "";
    k.o.fu.speed = 40; k.o.fd.speed = 40;
    k.o.rowhl.el.style.display = ""; k.o.rowhl.set(506, 325 + row * 18, 252, 18);
    const g = k.g, x1 = !A ? g.L : g.R, x2 = A ? g.L : g.R, xd = A ? g.L : g.R;
    k.o.fu.f.el.setAttribute("d", pd([[g.C, g.railY - 8], [g.C, g.railY], [x1, g.railY], [x1, 99], [x2, 99], [x2, g.outY], [g.R, g.outY], [440, g.outY]]));
    k.o.fd.f.el.setAttribute("d", pd([[440, g.outY], [g.R, g.outY], [xd, g.outY], [xd, g.gY], [g.C, g.gY], [g.C, g.gY + 6]]));
    k.tv.forEach((t, i) => t.set(i <= row ? String(((i >> 1) ^ (i & 1))) : "?"));
    [k.o.fu, k.o.fd].forEach(q => { q.el.style.opacity = 1; });
  },
  steps: [
    { cap: tx`Two switch rules decide everything: a p-channel part is on when its gate is 0, an n-channel part when its gate is 1.`, add: "rule tt o0 o1 o2 o3" },
    { cap: tx`Pull-up: the A–B pair in parallel, in series with the \(\bar A\)–\(\bar B\) pair. Current reaches Out only if both pairs pass it.`, add: "hu1 hu2 eu Lu Lu2" },
    { cap: tx`Pull-down: an A–B stack in parallel with an \(\bar A\)–\(\bar B\) stack. Either stack with both parts on drains Out to ground.`, add: "hd ed Ld", drop: "hu1 hu2" },
    { cap: tx`For each row, find which network connects. Exactly one should, every time. Fill in the Out column.`, drop: "hd", add: "Lout" },
    { cap: tx`Out = 1 only when A and B differ: 0, 1, 1, 0. This gate is an exclusive OR (XOR), built from 12 transistors.`, drop: "Lout", set: { r: 3.999 }, from: { r: 0 }, dur: 6 }
  ]
};
