/* MOSFET power and CMOS logic: the live interactives. Every demo uses practice parts and 2-input gates, never the
   homework's numbers or 3-input gates. */
let T = tokens(TOK);
const redraws = [];
themeListeners.push(() => { T = tokens(TOK); redraws.forEach(f => f()); });
const cell = (k, v, hl) => `<div${hl ? ' class="hl"' : ""}><div class="k">${k}</div><div class="v">${v}</div></div>`;
function tag(c, x, y, s, col, align = "left", size = 11, w = 600) { c.font = `${w} ${size}px ${css("--f-mono")}`; c.textAlign = align; c.fillStyle = col; c.fillText(s, x, y); c.textAlign = "left"; }
function line(c, pts, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, col, r = 5.5) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
/* a plot frame: dashed grid, tick labels, and X/Y maps. o = { x: [lo, hi, ticks, fmt], y: [lo, hi, ticks, fmt], log, l } */
function frame(cv, o) {
  const { c, W, H } = canvas2d(cv), l = o.l || 58, r = W - 16, top = 22, bot = H - 30, lg = v => o.log ? Math.log10(v) : v;
  const X = v => l + (lg(v) - lg(o.x[0])) / (lg(o.x[1]) - lg(o.x[0])) * (r - l), Y = v => bot - (lg(v) - lg(o.y[0])) / (lg(o.y[1]) - lg(o.y[0])) * (bot - top);
  c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
  c.strokeStyle = rgbS(T.grid); c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath();
  for (const t of o.x[2]) { c.moveTo(X(t), top); c.lineTo(X(t), bot); } for (const t of o.y[2]) { c.moveTo(l, Y(t)); c.lineTo(r, Y(t)); } c.stroke(); c.setLineDash([]);
  c.strokeStyle = rgbS(T.muted, .7); c.strokeRect(l, top, r - l, bot - top);
  for (const t of o.x[2]) tag(c, X(t), bot + 17, o.x[3](t), rgbS(T.muted), "center", 10.5, 500);
  for (const t of o.y[2]) tag(c, l - 6, Y(t) + 4, o.y[3](t), rgbS(T.muted), "right", 10.5, 500);
  const clip = () => { c.save(); c.beginPath(); c.rect(l, top, r - l, bot - top); c.clip(); };
  return { c, W, H, l, r, top, bot, X, Y, clip };
}
const fV = t => t + "V", fA = t => t >= 1 || t === 0 ? t + "A" : Math.round(t * 1000) + "mA";
const ticks = (hi, n = 5) => { const st = [.1, .2, .25, .5, 1, 2, 2.5, 5, 10].find(s => hi / s <= n) || 10; const a = []; for (let v = 0; v <= hi + 1e-9; v += st) a.push(+v.toFixed(4)); return a; };

/* ---------- hero: a CMOS gate, live ---------- */
(function hero() {
  const box = $("#heroSch"), cv = $("#heroCv"), reads = $("#heroReads"), status = $("#heroStatus"), bA = $("#inA"), bB = $("#inB");
  const ALT = { inv: "A CMOS inverter: a p-channel transistor from Vdd to Out with gate A, and an n-channel transistor from Out to ground with gate A. A load capacitor hangs from Out.",
    nand: "A 2-input CMOS NAND: two p-channel transistors in parallel from Vdd to Out, gates A and B, and two n-channel transistors in series from Out to ground. A load capacitor hangs from Out.",
    nor: "A 2-input CMOS NOR: two p-channel transistors in series from Vdd to Out, gates A and B, and two n-channel transistors in parallel from Out to ground. A load capacitor hangs from Out." };
  const WIN = 6, TAU = .22;
  let kind = "inv", A = 0, B = 0, s, g, fu, fd, capTop, V = 5, hist = [], now = 0;
  function draw() {
    box.replaceChildren(); s = Schem.svg(box, [0, 0, 100, 100], ALT[kind]);
    g = drawGate(s, kind, kind === "inv" ? ["A"] : ["A", "B"]);
    const cx = g.X + 40, cy = g.outY; s.node([cx, cy]); s.cap([cx, cy + 12], [cx, cy + 72]); s.wire([[cx, cy], [cx, cy + 12]]); s.gnd([cx, cy + 72]);
    s.text([cx + 22, cy + 42], "Cload", { cls: "sm" }); capTop = [cx, cy + 36];
    fu = s.flow([[0, 0], [0, 0]], { c: "t1", gap: 14 }); fd = s.flow([[0, 0], [0, 0]], { c: "t3", gap: 14 });
    const bb = s.root.getBBox(), pad = 14;
    s.root.setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + 2 * pad, bb.height + 2 * pad].map(v => v.toFixed(1)).join(" "));
    box.style.setProperty("--ar", ((bb.width + 2 * pad) / (bb.height + 2 * pad)).toFixed(3));
  }
  const inputs = () => kind === "inv" ? [A] : [A, B];
  const logic = () => { const x = inputs(); return kind === "inv" ? !A : kind === "nand" ? !(A && B) : !(A || B); };
  /* the conducting path and its resistance, in units of one inverter transistor */
  function net() {
    const x = inputs(), up = logic(), par = (kind === "nor") === up ? false : true;
    if (up) {
      const on = x.map(v => !v);
      if (kind === "nor") return { up, R: 2, pts: [[g.X, g.railY - 8], [g.X, g.railY], ...g.P.flatMap(f => f.thru.slice().reverse()), [g.X, g.outY], capTop], on };
      const i = on.indexOf(true), k = on.filter(Boolean).length, xi = g.xs[i];
      return { up, R: 1 / k, pts: [[g.X, g.railY - 8], [g.X, g.railY], [xi, g.railY], ...g.P[i].thru.slice().reverse(), [xi, g.outY], [g.X, g.outY], capTop], on };
    }
    const on = x.map(v => !!v);
    if (kind !== "nor") return { up, R: x.length, pts: [capTop, [g.X + 40, g.outY], [g.X, g.outY], ...g.N.flatMap(f => f.thru), [g.X, g.gndY + 6]], on };
    const i = on.indexOf(true), k = on.filter(Boolean).length, xi = g.xs[i], gx = (g.xs[0] + g.X) / 2;
    return { up, R: 1 / k, pts: [capTop, [g.X + 40, g.outY], [g.X, g.outY], [xi, g.outY], ...g.N[i].thru, [xi, g.gndY], [gx, g.gndY], [gx, g.gndY + 6]], on };
  }
  let n;
  function update() {
    n = net(); const x = inputs();
    g.P.forEach((f, i) => f.set(x[i] ? "off" : "on")); g.N.forEach((f, i) => f.set(x[i] ? "on" : "off"));
    (n.up ? fu : fd).el.setAttribute("d", pd(n.pts));
    bA.textContent = "A = " + A; bA.setAttribute("aria-pressed", A ? "true" : "false");
    bB.textContent = "B = " + B; bB.setAttribute("aria-pressed", B ? "true" : "false"); bB.style.display = kind === "inv" ? "none" : "";
    if (reduce) V = n.up ? 5 : 0;
    readout();
  }
  function readout() {
    const settled = Math.abs((n.up ? 5 : 0) - V) < .05, name = { inv: "inverter", nand: "NAND", nor: "NOR" }[kind];
    status.textContent = `Out = ${n.up ? 1 : 0} · ${n.up ? "pull-up connects Out to Vdd" : "pull-down connects Out to ground"}`;
    reads.innerHTML = cell("Out", (n.up ? "1" : "0") + ` <span class="lc">(${V.toFixed(2)} V)</span>`, true) +
      cell("conducting network", n.up ? "p-channel pull-up" : "n-channel pull-down") +
      cell("current from Vdd to ground", settled ? "none, settled" : n.up ? "charging Cload" : "draining Cload") +
      cell(`this edge's resistance`, (n.R === 1 ? "1×" : n.R.toFixed(n.R < 1 ? 1 : 0) + "×") + " an inverter's");
  }
  function scope() {
    const { c, W, H } = canvas2d(cv), l = 44, r = W - 12, bands = kind === "inv" ? [["A", 0]] : [["A", 0], ["B", 1]];
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    const top = 16, bot = H - 26, digH = 34, gap = 14, aTop = top + bands.length * (digH + gap), X = t => r - (now - t) / WIN * (r - l);
    const Y = v => bot - v / 5.4 * (bot - aTop);
    c.strokeStyle = rgbS(T.grid); c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath();
    for (const v of [0, 2.5, 5]) { c.moveTo(l, Y(v)); c.lineTo(r, Y(v)); } c.stroke(); c.setLineDash([]);
    bands.forEach(([nm, k], bi) => {
      const y0 = top + bi * (digH + gap) + digH, y1 = y0 - digH + 6, pts = [];
      hist.forEach((h, i) => { const v = h[1 + k]; const y = v ? y1 : y0; if (i) pts.push([X(h[0]), pts[pts.length - 1][1]]); pts.push([X(h[0]), y]); });
      line(c, pts, rgbS(T.t2), 2); tag(c, l - 8, y0 - digH / 2 + 7, nm, rgbS(T.ink), "right", 12);
    });
    line(c, hist.map(h => [X(h[0]), Y(h[3])]), rgbS(T.accent), 2.6);
    tag(c, l - 8, Y(5) + 4, "5V", rgbS(T.muted), "right", 10.5, 500); tag(c, l - 8, Y(0) + 4, "0V", rgbS(T.muted), "right", 10.5, 500);
    tag(c, l + 6, aTop + 2, "Out", rgbS(T.accent), "left", 12);
    tag(c, r, H - 8, "last 6 seconds →", rgbS(T.muted), "right", 10.5, 500);
  }
  function seed() { hist = []; for (let t = now - WIN - .1; t <= now; t += .05) hist.push([t, A, B, V]); }
  function step(dt) {
    dt = Math.min(dt, .05); now += dt;
    const tgt = n.up ? 5 : 0, tau = TAU * n.R, d0 = Math.abs(tgt - V);
    V += (tgt - V) * (1 - Math.exp(-dt / tau));
    const moving = d0 > .03;
    fu.el.style.display = n.up && moving ? "" : "none"; fd.el.style.display = !n.up && moving ? "" : "none";
    const sp = 25 + 75 * Math.min(1, d0 / 5) / n.R; fu.speed = sp; fd.speed = sp;
    hist.push([now, A, B, V]); while (hist.length && hist[0][0] < now - WIN - .2) hist.shift();
    Schem.tick(s.flows, dt); scope();
    if (moving || d0 > 0.005) readout();
  }
  function setKind(k) { kind = k; draw(); update(); V = n.up ? 5 : 0; seed(); scope(); readout(); }
  seg("#heroSeg", setKind);
  bA.addEventListener("click", () => { A = 1 - A; update(); if (reduce) { hist.push([now, A, B, V]); scope(); } });
  bB.addEventListener("click", () => { B = 1 - B; update(); if (reduce) { hist.push([now, A, B, V]); scope(); } });
  setKind("inv");
  fu.el.style.display = "none"; fd.el.style.display = "none";
  redraws.push(scope); new ResizeObserver(scope).observe(cv);
  whenVisible(cv, step);
})();

/* ---------- M1: the diode connection lands in saturation ---------- */
(function diodePanel() {
  const cv = $("#diodeCv"), sl = $("#diodeV"), reads = $("#diodeReads"), VT = 1.5, b = .18;
  function draw() {
    const vin = +sl.value, P = frame(cv, { x: [0, 6, [0, 1, 2, 3, 4, 5, 6], fV], y: [0, 2, [0, .5, 1, 1.5, 2], fA] }), c = P.c;
    $("#diodeVOut").textContent = vin.toFixed(2) + " V";
    P.clip();
    /* the triode zone: left of the edge parabola ID = (β/2)VDS² */
    c.fillStyle = css("--nreg"); c.globalAlpha = .6; c.beginPath(); c.moveTo(P.X(0), P.Y(0));
    for (let k = 0; k <= 60; k++) { const v = k / 60 * 5; c.lineTo(P.X(v), P.Y(b / 2 * v * v)); }
    c.lineTo(P.X(0), P.top); c.closePath(); c.fill(); c.globalAlpha = 1;
    const edge = []; for (let k = 0; k <= 60; k++) { const v = k / 60 * 5; edge.push([P.X(v), P.Y(b / 2 * v * v)]); }
    line(c, edge, rgbS(T.ink, .55), 1.3, [2, 3]);
    for (let vg = 2; vg <= 6.01; vg += .5) {
      const pts = []; for (let k = 0; k <= 120; k++) { const v = k / 20; pts.push([P.X(v), P.Y(sah(b, vg - VT, v).i)]); }
      line(c, pts, rgbS(T.muted, .55), 1.2);
    }
    const loc = []; for (let k = 0; k <= 120; k++) { const v = k / 20; loc.push([P.X(v), P.Y(sah(b, v - VT, v).i)]); }
    line(c, loc, rgbS(T.cursor), 2.2, [6, 4]);
    if (vin > VT) { const pts = []; for (let k = 0; k <= 120; k++) { const v = k / 20; pts.push([P.X(v), P.Y(sah(b, vin - VT, v).i)]); } line(c, pts, rgbS(T.accent), 2.6); }
    const q = sah(b, vin - VT, vin);
    dot(c, P.X(vin), P.Y(q.i), rgbS(T.cursor), 6);
    c.restore();
    tag(c, P.l + 8, P.top + 16, "triode", rgbS(T.ink, .7), "left", 11);
    tag(c, P.r - 6, P.top + 16, "dashed: VDS = VGS (the diode connection)", rgbS(T.cursor), "right", 10.5);
    tag(c, P.r - 6, P.bot - 8, "VDS", rgbS(T.muted), "right", 10.5, 500);
    reads.innerHTML = cell("V<sub>GS</sub> = V<sub>DS</sub>", vin.toFixed(2) + " V") + cell("edge, V<sub>GS</sub> − V<sub>T</sub>", vin > VT ? (vin - VT).toFixed(2) + " V" : "–") +
      cell("region", q.reg, true) + cell("I<sub>D</sub>", eng(q.i, "A", 3), true);
  }
  sl.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- M2b: the straight-line approximation ---------- */
(function rdsPanel() {
  const cv = $("#rdsCv"), sG = $("#rdsG"), sD = $("#rdsD"), reads = $("#rdsReads"), VT = 1.5, b = .18;
  function draw() {
    const vg = +sG.value, vd = +sD.value, vov = vg - VT, ymax = Math.max(.5, b * vov * 3 * 1.04), yt = ticks(ymax);
    const P = frame(cv, { x: [0, 3, [0, .5, 1, 1.5, 2, 2.5, 3], fV], y: [0, yt[yt.length - 1], yt, fA] }), c = P.c;
    $("#rdsGOut").textContent = vg.toFixed(2) + " V"; $("#rdsDOut").textContent = vd.toFixed(2) + " V";
    P.clip();
    if (vov < 3) { c.fillStyle = css("--act"); c.globalAlpha = .55; c.fillRect(P.X(vov), P.top, P.r - P.X(vov), P.bot - P.top); c.globalAlpha = 1; }
    const full = [], lin = []; for (let k = 0; k <= 150; k++) { const v = k / 50; full.push([P.X(v), P.Y(sah(b, vov, v).i)]); lin.push([P.X(v), P.Y(b * vov * v)]); }
    line(c, lin, rgbS(T.cursor), 2.2, [7, 4]); line(c, full, rgbS(T.accent), 2.8);
    const iF = sah(b, vov, vd).i, iL = b * vov * vd;
    line(c, [[P.X(vd), P.Y(iF)], [P.X(vd), P.Y(iL)]], rgbS(T.bad), 2);
    dot(c, P.X(vd), P.Y(iF), rgbS(T.accent), 5.5); dot(c, P.X(vd), P.Y(iL), rgbS(T.cursor), 5.5);
    c.restore();
    tag(c, P.l + 8, P.top + 16, "blue: Sah's full equation", rgbS(T.accent), "left", 10.5);
    tag(c, P.l + 8, P.top + 32, "orange: squared term dropped", rgbS(T.cursor), "left", 10.5);
    if (vov < 3) tag(c, P.X(vov) + 5, P.bot - 8, "saturation", rgbS(T.ink, .7), "left", 10.5);
    tag(c, P.r - 6, P.bot - 8, "VDS", rgbS(T.muted), "right", 10.5, 500);
    const err = (iL / iF - 1) * 100;
    reads.innerHTML = cell("full I<sub>D</sub>", eng(iF, "A", 3)) + cell("straight-line I<sub>D</sub>", eng(iL, "A", 3)) +
      cell("line overstates by", err.toFixed(1) + "%", err < 10) + cell("the line's resistance", eng(1 / (b * vov), "Ω", 3), true);
  }
  sG.addEventListener("input", draw); sD.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- M3: the safe region on log axes ---------- */
(function heatPanel() {
  const cv = $("#heatCv"), sV = $("#heatV"), sI = $("#heatI"), sT = $("#heatT"), reads = $("#heatReads"), status = $("#heatStatus"), TJM = 150;
  const PK = { to220: [62.5, "TO-220"], sink: [8, "TO-220 + heatsink"], sot: [250, "SOT-23"] };
  let pk = "to220";
  const lv = v => v >= 1 ? +v.toPrecision(3) + " V" : eng(v, "V", 3), la = i => eng(i, "A", 3);
  function draw() {
    const vds = Math.pow(10, +sV.value), id = Math.pow(10, +sI.value), ta = +sT.value, th = PK[pk][0], pmax = (TJM - ta) / th, p = vds * id, tj = ta + p * th, ok = tj <= TJM;
    const xs = [.01, .1, 1, 10], ys = [.01, .1, 1, 10, 100];
    const P = frame(cv, { log: true, x: [.01, 40, xs, v => v < 1 ? (v * 1000) + "mV" : v + "V"], y: [.01, 100, ys, v => v < 1 ? (v * 1000) + "mA" : v + "A"], l: 62 }), c = P.c;
    $("#heatVOut").textContent = lv(vds); $("#heatIOut").textContent = la(id); $("#heatTOut").textContent = ta + " °C";
    P.clip();
    if (pmax > 0) {
      c.fillStyle = rgbS(T.bad, .14); c.beginPath(); c.moveTo(P.X(.01), P.Y(pmax / .01)); c.lineTo(P.X(40), P.Y(pmax / 40)); c.lineTo(P.X(40), P.top); c.lineTo(P.X(.01), P.top); c.closePath(); c.fill();
      line(c, [[P.X(.01), P.Y(pmax / .01)], [P.X(40), P.Y(pmax / 40)]], rgbS(T.bad), 2.6);
    }
    line(c, [[P.X(vds), P.bot], [P.X(vds), P.Y(id)], [P.l, P.Y(id)]], rgbS(T.ink, .45), 1.2, [3, 3]);
    dot(c, P.X(vds), P.Y(id), rgbS(ok ? T.good : T.bad), 6.5);
    c.restore();
    tag(c, P.r - 8, P.top + 16, "too hot: TJ above 150 °C", rgbS(T.bad), "right", 11);
    tag(c, P.l + 8, P.bot - 10, `limit: ID = ${eng(pmax, "W", 3)} / VDS`, rgbS(T.bad), "left", 11);
    tag(c, P.r - 6, P.bot - 8, "VDS (log)", rgbS(T.muted), "right", 10.5, 500);
    status.textContent = ok ? `safe · TJ = ${tj.toFixed(0)} °C` : `too hot · TJ = ${tj.toFixed(0)} °C`;
    reads.innerHTML = cell("heat, P = V<sub>DS</sub>I<sub>D</sub>", eng(p, "W", 3)) + cell("junction T<sub>J</sub>", `<span class="${ok ? "okc" : "badc"}">${tj.toFixed(0)} °C</span>`, true) +
      cell("heat budget P<sub>max</sub>", eng(pmax, "W", 3)) + cell(`most I<sub>D</sub> at ${lv(vds)}`, la(pmax / vds), true);
  }
  seg("#heatSeg", k => { pk = k; draw(); });
  [sV, sI, sT].forEach(e => e.addEventListener("input", draw)); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- M4: the op-amp regulator ---------- */
(function folPanel() {
  const box = $("#folSch"), sV = $("#folV"), sR = $("#folR"), reads = $("#folReads"), status = $("#folStatus"), VT = 2, b = .3, VS = 12, OPMAX = 10.5;
  const s = Schem.svg(box, [20, 20, 430, 340], "An op-amp's output drives the gate of an n-channel MOSFET. The drain is on 12 V, the source feeds a load resistor, and the load voltage returns to the op-amp's minus input. The reference voltage goes to the plus input.");
  const h = drawReg(s, { vref: "", name: "practice part" }), f = s.flow(h.f.main, { c: "t3", gap: 16 });
  const tg = s.text([252, 172], "", { anchor: "middle", cls: "sm", c: "cursor" });
  /* the drain current for a gate voltage and output voltage */
  const idOf = (vg, vo) => sah(b, vg - vo - VT, VS - vo).i;
  function solve(vr, R) {
    let lo = vr, hi = 40; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (idOf(m, vr) < vr / R) lo = m; else hi = m; }
    let vg = (lo + hi) / 2, vo = vr, held = true;
    if (vg > OPMAX) { vg = OPMAX; held = false; let a = 0, c = vr; for (let k = 0; k < 80; k++) { const m = (a + c) / 2; if (idOf(vg, m) > m / R) a = m; else c = m; } vo = (a + c) / 2; }
    const i = vo / R; return { vg, vo, i, held, reg: sah(b, vg - vo - VT, VS - vo).reg };
  }
  function upd() {
    const vr = +sV.value, R = +sR.value, q = solve(vr, R);
    $("#folVOut").textContent = vr.toFixed(2) + " V"; $("#folROut").textContent = R + " Ω";
    h.t.vref.textContent = vr.toFixed(1) + "V"; h.t.rl.textContent = R + " Ω"; tg.textContent = q.vg.toFixed(2) + " V";
    status.textContent = q.held ? "regulating: Vout = reference" : "out of reach: the gate is maxed at 10.5 V";
    reads.innerHTML = cell("V<sub>out</sub>", q.vo.toFixed(3) + " V", true) + cell("I<sub>D</sub> = V<sub>out</sub>/R", eng(q.i, "A", 3)) +
      cell("V<sub>GS</sub> needed", (q.vg - q.vo).toFixed(3) + " V") + cell("V<sub>Gate</sub> = V<sub>out</sub> + V<sub>GS</sub>", `<span class="${q.held ? "" : "badc"}">${q.vg.toFixed(3)} V</span>`, true) +
      cell("op-amp's output current", "0 (insulated gate)") + cell("M1's heat", eng((VS - q.vo) * q.i, "W", 3)) + cell("M1's region", q.reg) + cell("load's power", eng(q.vo * q.i, "W", 3));
    f.speed = spdI(q.i);
  }
  sV.addEventListener("input", upd); sR.addEventListener("input", upd); upd();
  whenVisible(box, dt => Schem.tick(s.flows, dt));
})();

/* ---------- C1 and C2: the right part against the wrong part ---------- */
(function weakPanel() {
  const cv = $("#weakCv"), sl = $("#weakT"), reads = $("#weakReads"), VDD = 5, C = 50e-15, B = 200e-6, TMAX = 1.5e-9;
  let dir = "up";
  /* the current that moves the output toward its goal, for the right ("r") and wrong ("w") part at output voltage v */
  const cur = (who, v, vt) => dir === "up"
    ? (who === "r" ? sah(B, VDD - vt, VDD - v).i : sah(B, VDD - v - vt, VDD - v).i)
    : (who === "r" ? sah(B, VDD - vt, v).i : sah(B, v - vt, v).i);
  function run(who, vt) {
    const n = 1500, dt = TMAX / n, out = []; let v = dir === "up" ? 0 : VDD;
    for (let k = 0; k <= n; k++) { out.push([k * dt, v]); const i = cur(who, v, vt); v += (dir === "up" ? 1 : -1) * i * dt / C; }
    return out;
  }
  const cross = (tr, lvl) => { for (const [t, v] of tr) if (dir === "up" ? v >= lvl : v <= lvl) return t; return null; };
  function draw() {
    const vt = +sl.value, P = frame(cv, { x: [0, 1.5e-9, [0, .25e-9, .5e-9, .75e-9, 1e-9, 1.25e-9, 1.5e-9], t => (t * 1e9) + "ns"], y: [0, 5.5, [0, 1, 2, 3, 4, 5], fV] }), c = P.c;
    $("#weakTOut").textContent = vt.toFixed(2) + " V";
    const r = run("r", vt), w = run("w", vt), stall = dir === "up" ? VDD - vt : vt, goal = dir === "up" ? 4.5 : .5;
    P.clip();
    line(c, [[P.l, P.Y(stall)], [P.r, P.Y(stall)]], rgbS(T.bad, .7), 1.2, [5, 4]);
    line(c, r.map(([t, v]) => [P.X(t), P.Y(v)]), rgbS(T.good), 2.8);
    line(c, w.map(([t, v]) => [P.X(t), P.Y(v)]), rgbS(T.bad), 2.8);
    c.restore();
    const up = dir === "up";
    tag(c, (P.l + P.r) / 2 + 60, P.Y(stall) - 8, up ? `stall level: Vdd − VT = ${stall.toFixed(2)} V` : `stall level: |VT| = ${stall.toFixed(2)} V`, rgbS(T.bad), "right", 11);
    tag(c, P.l + 10, P.top + 16, up ? "green: p-channel pull-up" : "green: n-channel pull-down", rgbS(T.good), "left", 11);
    tag(c, P.l + 10, P.top + 32, up ? "red: n-channel pull-up" : "red: p-channel pull-down", rgbS(T.bad), "left", 11);
    tag(c, P.r - 6, P.bot - 8, "time", rgbS(T.muted), "right", 10.5, 500);
    const tr = cross(r, goal), tw = cross(w, goal), fmt = t => t == null ? "never" : (t * 1e12).toFixed(0) + " ps";
    reads.innerHTML = cell("right part reaches", up ? "5.00 V" : "0.00 V", true) + cell("wrong part stalls at", stall.toFixed(2) + " V", true) +
      cell(`right part: time to ${goal} V`, fmt(tr)) + cell(`wrong part: time to ${goal} V`, fmt(tw));
  }
  seg("#weakSeg", k => { dir = k; draw(); });
  sl.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- C3 and C4: size a network, race the inverter ---------- */
(function sizePanel() {
  const cv = $("#sizeCv"), sN = $("#sizeN"), sW = $("#sizeW"), reads = $("#sizeReads"), status = $("#sizeStatus");
  let ty = "n", arr = "s";
  function draw() {
    const n = +sN.value, w = +sW.value, base = ty === "n" ? 1 : 2, Re = base / w, R = arr === "s" ? n * Re : Re;
    $("#sizeNOut").textContent = n; $("#sizeWOut").textContent = w + "W";
    const { c, W, H } = canvas2d(cv); c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    /* left: the network, channels drawn as bars whose thickness is the width */
    const lw = Math.min(260, W * .38), cx = lw / 2, top = 34, bot = H - 34, col = rgbS(ty === "n" ? T.t3 : T.t1), wire = rgbS(T.accent);
    const thick = v => Math.max(3, Math.min(54, v * 5.2));
    tag(c, cx, 18, ty === "n" ? "Out" : "Vdd", rgbS(T.ink), "center", 12); tag(c, cx, H - 10, ty === "n" ? "ground" : "Out", rgbS(T.ink), "center", 12);
    if (arr === "s") {
      const seg = (bot - top) / n;
      line(c, [[cx, top - 6], [cx, bot + 6]], wire, 2);
      for (let i = 0; i < n; i++) { const y = top + seg * (i + .5), t = thick(w); c.fillStyle = col; c.fillRect(cx - t / 2, y - Math.min(22, seg * .3), t, Math.min(44, seg * .6)); }
    } else {
      const xs = Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * Math.min(64, (lw - 30) / n));
      line(c, [[xs[0], top], [xs[n - 1], top]], wire, 2); line(c, [[xs[0], bot], [xs[n - 1], bot]], wire, 2);
      line(c, [[cx, top - 6], [cx, top]], wire, 2); line(c, [[cx, bot], [cx, bot + 6]], wire, 2);
      xs.forEach((x, i) => { line(c, [[x, top], [x, bot]], wire, 2); const t = thick(w); c.fillStyle = i === 0 ? col : rgbS(ty === "n" ? T.t3 : T.t1, .3); c.fillRect(x - t / 2, (top + bot) / 2 - 24, t, 48); });
      tag(c, cx, (top + bot) / 2 + 44, "worst case: only one is on", rgbS(T.muted), "center", 10.5, 500);
    }
    /* right: the switching edge against the inverter's */
    const l = lw + 46, r = W - 14, pt = 22, pb = H - 30, tm = 4, X = t => l + t / tm * (r - l), Y = v => pb - v / 5.4 * (pb - pt);
    c.strokeStyle = rgbS(T.grid); c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); for (const v of [0, 2.5, 5]) { c.moveTo(l, Y(v)); c.lineTo(r, Y(v)); } c.stroke(); c.setLineDash([]);
    c.strokeStyle = rgbS(T.muted, .7); c.strokeRect(l, pt, r - l, pb - pt);
    const fall = ty === "n", f = (t, k) => fall ? 5 * Math.exp(-t / k) : 5 * (1 - Math.exp(-t / k)), ref = [], you = [];
    for (let i = 0; i <= 160; i++) { const t = i / 160 * tm; ref.push([X(t), Y(f(t, 1))]); you.push([X(t), Y(f(t, R))]); }
    line(c, ref, rgbS(T.ink, .6), 2, [6, 4]); line(c, you, col, 2.8);
    const t50 = R * Math.LN2; if (t50 < tm) { line(c, [[X(t50), Y(2.5)], [X(t50), pb]], col, 1.2, [3, 3]); }
    tag(c, l + 8, pt + 16, "dashed: the reference inverter", rgbS(T.ink, .7), "left", 10.5); tag(c, l + 8, pt + 32, "solid: your network", col, "left", 10.5);
    tag(c, r - 6, pb - 8, "time, in inverter RC units", rgbS(T.muted), "right", 10.5, 500);
    tag(c, l - 6, Y(5) + 4, "5V", rgbS(T.muted), "right", 10.5, 500); tag(c, l - 6, Y(0) + 4, "0V", rgbS(T.muted), "right", 10.5, 500);
    const match = Math.abs(R - 1) < .01;
    status.textContent = match ? "matches the inverter ✓" : R > 1 ? `${R.toFixed(2)}× slower than the inverter` : `${(1 / R).toFixed(2)}× faster, but bigger than needed`;
    status.className = "status " + (match ? "okc" : R > 1 ? "badc" : "");
    reads.innerHTML = cell("each part's R", `${Re.toFixed(3)} × R<sub>inv</sub>`) + cell(arr === "s" ? "stack's R (they add)" : "worst case R (one on)", `${R.toFixed(3)} × R<sub>inv</sub>`, true) +
      cell("edge speed", match ? "same as inverter" : R > 1 ? R.toFixed(2) + "× slower" : (1 / R).toFixed(2) + "× faster") + cell("total channel width", (n * w).toFixed(1) + "W");
  }
  seg("#sizeType", k => { ty = k; draw(); }); seg("#sizeArr", k => { arr = k; draw(); });
  sN.addEventListener("input", draw); sW.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- check your answer before revealing (from wk10 and wk12) ---------- */
const CHECK = {
  m1: ["Vin", "V", 4.88675, [], [[4.0412, "That leaves out the ½ in the square law. ID = (βn/2)(VGS − VT)²."], [2.88675, "That's the overdrive VGS − VT. Add VT back on."]]],
  m2a: ["βn", "A/V²", 29.932, [], [[14.966, "That's ID/(VGS − VT)². The square law has βn/2 in front, so βn is twice that."], [5.28, "That uses VGS alone. The overdrive is VGS − VT = 2.1 V."]]],
  m2c: ["RDS(on)", "mΩ", 15.9091, [], [[4.70588, "That's with a 10 V gate drive. The datasheet's test drive is 5 V."], [31.8182, "Check βn: the square law has a ½ in front, so βn is 2ID/(VGS − VT)²."]]],
  m3a: ["ID", "A", .666667, [], [[3.33333, "That's the power budget in watts. Divide it by VDS."], [.777778, "That uses TJ max alone. The budget is the rise, 175 − 25 = 150 °C."]]],
  m3b: ["ID", "A", 16.6667, [], [[3.33333, "That's the power budget in watts. Divide it by VDS = 0.2 V."], [19.4444, "That uses TJ max alone. The budget is the rise, 175 − 25 = 150 °C."]]],
  m4: ["VGate", "V", 6.93934, [], [[2.43934, "That's VGS. The source sits at Vout = 4.5 V, so add them."], [6.66421, "That leaves out the ½ in the square law."], [5.43934, "That's Vout + overdrive. Add VT too: VGS = VT + overdrive."]]]
};
const sig3 = (v, x) => Math.abs(v - x) <= .5 * Math.pow(10, Math.floor(Math.log10(Math.abs(x))) - 2) * 1.02;
document.addEventListener("DOMContentLoaded", () => {
  for (const [id, [name, unit, target, alts, hints]] of Object.entries(CHECK)) {
    const art = document.getElementById(id), rev = art && art.querySelector("details.reveal"); if (!rev) continue;
    const d = document.createElement("details"); d.className = "deeper check";
    d.innerHTML = `<summary>Check your answer before revealing</summary><div><form><label><span>Your ${name}, in ${unit}</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="a number"></label><button type="submit" class="btn">Check</button></form><p class="checkmsg" role="status"></p></div>`;
    const input = d.querySelector("input"), msg = d.querySelector(".checkmsg");
    d.querySelector("form").addEventListener("submit", e => {
      e.preventDefault();
      const v = Number(input.value.replace(/[−–]/g, "-").replace(/,/g, "").replace(/[a-zA-ZΩµ°/²^\s]+$/, "").trim());
      let r, ok = false;
      const alt = alts.find(a => sig3(v, a[0])), hint = hints.find(h => sig3(v, h[0]));
      if (!input.value.trim() || !isFinite(v)) r = `Enter a number in ${unit}.`;
      else if (sig3(v, target)) { ok = true; r = "That matches to three significant figures."; }
      else if (alt) { ok = true; r = alt[1]; }
      else if (hint) r = hint[1];
      else if (sig3(-v, target)) r = "Right size, wrong sign.";
      else if (sig3(v / 1000, target) || sig3(v * 1000, target)) r = `Off by a factor of 1000. Enter it in ${unit}.`;
      else r = "Not yet. Go back through the steps above.";
      msg.textContent = r; msg.className = "checkmsg " + (ok ? "ok" : "no");
    });
    rev.before(d);
  }
});
