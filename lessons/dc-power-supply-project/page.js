/* DC Output Power Supply: the live interactives. The hero is a 3.3 V practice build (R5 = 5.6 Ω); the other demos start
   on example values, never the 6 V design's answers. */
let T = tokens(TOK);
const redraws = [];
themeListeners.push(() => { T = tokens(TOK); redraws.forEach(f => f()); });
const cell = (k, v, hl) => `<div${hl ? ' class="hl"' : ""}><div class="k">${k}</div><div class="v">${v}</div></div>`;
function tag(c, x, y, s, col, align = "left", size = 11, w = 600) { c.font = `${w} ${size}px ${css("--f-mono")}`; c.textAlign = align; c.fillStyle = col; c.fillText(s, x, y); c.textAlign = "left"; }
function line(c, pts, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, col, r = 5.5) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
/* a plot frame: dashed grid, tick labels, X/Y maps. o = { x: [lo, hi, ticks, fmt], y: [...], l, log } */
function frame(cv, o) {
  const { c, W, H } = canvas2d(cv), l = o.l || 58, r = W - 16, top = 22, bot = H - 30, ly = v => o.logy ? Math.log10(v) : v;
  const X = v => l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (r - l), Y = v => bot - (ly(v) - ly(o.y[0])) / (ly(o.y[1]) - ly(o.y[0])) * (bot - top);
  c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
  c.strokeStyle = rgbS(T.grid); c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath();
  for (const t of o.x[2]) { c.moveTo(X(t), top); c.lineTo(X(t), bot); } for (const t of o.y[2]) { c.moveTo(l, Y(t)); c.lineTo(r, Y(t)); } c.stroke(); c.setLineDash([]);
  c.strokeStyle = rgbS(T.muted, .7); c.strokeRect(l, top, r - l, bot - top);
  for (const t of o.x[2]) tag(c, X(t), bot + 17, o.x[3](t), rgbS(T.muted), "center", 10.5, 500);
  for (const t of o.y[2]) tag(c, l - 6, Y(t) + 4, o.y[3](t), rgbS(T.muted), "right", 10.5, 500);
  const clip = () => { c.save(); c.beginPath(); c.rect(l, top, r - l, bot - top); c.clip(); };
  return { c, W, H, l, r, top, bot, X, Y, clip };
}
/* parse "4.7", "27k", "1.5M", "680u" */
function parseVal(s) {
  const m = String(s).trim().replace(/[Ωω]|ohms?/gi, "").replace(/,/g, "").match(/^([0-9]*\.?[0-9]+)\s*([kKmMuµ]|meg)?\s*[fF]?$/);
  if (!m) return NaN;
  const f = { k: 1e3, K: 1e3, M: 1e6, meg: 1e6, m: 1e-3, u: 1e-6, "µ": 1e-6 }[m[2]] || 1;
  return +m[1] * f;
}
const isE24 = v => E24ALL.some(e => Math.abs(e / v - 1) < 1e-6);
const okc = (ok, s) => `<span class="${ok ? "okc" : "badc"}">${s}</span>`;

/* ---------- hero: a 3.3 V practice build, from open circuit to a dead short ---------- */
(function hero() {
  const box = $("#heroSch"), cv = $("#heroCv"), sR = $("#heroR"), sV = $("#heroV"), reads = $("#heroReads"), status = $("#heroStatus");
  const VREF = 3.3, R5 = 5.6, ILIM = PS.VBE / R5;
  const s = Schem.svg(box, [0, 10, 480, 360], "The regulator and current limit: op-amp U1-B drives MOSFET M1's gate through R3 and R4. M1 feeds the load through R5. Transistor Q1's base and emitter sit across R5, and its collector pulls on the gate drive.");
  const h = drawLimit(s), fm = s.flow(h.f.main, { c: "t3", gap: 16 }), fq = s.flow(h.f.steal, { c: "bad", gap: 12 });
  const tR = s.text([440, 340], "", { cls: "sm" }), tV = s.text([352, 52], "", { cls: "sm" }), tO = s.text([382, 318], "", { anchor: "middle", cls: "sm", c: "cursor" });
  s.text([364, 226], "5.6 Ω", { cls: "sm" });
  let q;
  const rOf = u => u <= .004 ? 0 : u >= .985 ? Infinity : Math.pow(10, -.3 + 3.9 * u);
  function solve() {
    const RL = rOf(+sR.value), vf = +sV.value - PS.VD;
    let I = RL === Infinity ? 0 : RL === 0 ? ILIM : Math.min(VREF / RL, ILIM);
    const lim = RL !== Infinity && (RL === 0 || VREF / RL >= ILIM);
    const vo = RL === Infinity ? VREF : lim ? I * RL : VREF;
    const vds = Math.max(0, vf - vo - I * R5), p = vds * I, tj = PS.TA + PS.TH * p;
    q = { RL, vf, I, lim, vo, vds, p, tj };
  }
  function plot() {
    const P = frame(cv, { x: [0, .15, [0, .03, .06, .09, .12, .15], v => Math.round(v * 1000) + "mA"], y: [0, 4, [0, 1, 2, 3, 4], v => v + "V"] }), c = P.c;
    P.clip();
    line(c, [[P.X(0), P.Y(VREF)], [P.X(ILIM), P.Y(VREF)], [P.X(ILIM), P.Y(0)]], rgbS(T.accent), 2.6);
    line(c, [[P.X(ILIM), P.top], [P.X(ILIM), P.bot]], rgbS(T.bad, .6), 1.2, [4, 4]);
    dot(c, P.X(q.I), P.Y(q.vo), rgbS(q.lim ? T.bad : T.good), 6.5);
    c.restore();
    tag(c, P.l + 8, P.Y(VREF) - 8, "regulating: Vout stays at 3.3 V", rgbS(T.accent), "left", 11);
    tag(c, P.X(ILIM) - 6, P.top + 16, "limit 117.9 mA", rgbS(T.bad), "right", 11);
    tag(c, P.l + 8, P.bot - 8, "load current →", rgbS(T.muted), "left", 10.5, 500);
  }
  function upd() {
    solve(); plot();
    const rs = q.RL === Infinity ? "open" : q.RL === 0 ? "short" : eng(q.RL, "Ω", 3);
    $("#heroROut").textContent = rs; $("#heroVOut").textContent = (+sV.value).toFixed(1) + " V";
    tR.textContent = rs; tV.textContent = q.vf.toFixed(1) + " V"; tO.textContent = q.vo.toFixed(2) + " V";
    status.textContent = q.lim ? "current limit: Q1 is on, the voltage gives way" : "regulating: Vout = Vref";
    const hot = q.tj > PS.TJ;
    reads.innerHTML = cell("Vout", q.vo.toFixed(2) + " V", true) + cell("load current", eng(q.I, "A", 3), true) + cell("Q1", q.lim ? okc(false, "on: limiting") : "off") +
      cell("M1's heat", eng(q.p, "W", 3)) + cell("M1 junction (50 °C box)", okc(!hot, q.tj.toFixed(0) + " °C")) + cell("verdict", hot ? okc(false, "over 175 °C: hours, not years") : okc(true, "safe"));
    fm.speed = spdI(q.I); fq.speed = q.lim ? 30 : 0; fq.el.style.display = q.lim ? "" : "none";
  }
  sR.addEventListener("input", upd); sV.addEventListener("input", upd); upd();
  redraws.push(plot); new ResizeObserver(plot).observe(cv);
  whenVisible(box, dt => Schem.tick(s.flows, dt));
})();

/* ---------- 1a: Figure 5, live ---------- */
(function limPanel() {
  const cv = $("#limCv"), sl = $("#limV"), reads = $("#limReads");
  function draw() {
    const v = +sl.value, P = frame(cv, { x: [2, 9.5, [2, 3, 4, 5, 6, 7, 8, 9], t => t + "V"], y: [.11, .2, [.12, .14, .16, .18, .2], t => Math.round(t * 1000) + "mA"] }), c = P.c;
    $("#limVOut").textContent = v.toFixed(2) + " V";
    const pts = []; for (let k = 0; k <= 140; k++) { const x = 2.5 + k / 140 * 6.5; pts.push([P.X(x), P.Y(ilimFor(x))]); }
    P.clip(); line(c, pts, rgbS(T.bad), 2.6);
    line(c, [[P.X(v), P.bot], [P.X(v), P.Y(ilimFor(v))], [P.l, P.Y(ilimFor(v))]], rgbS(T.ink, .45), 1.2, [3, 3]);
    dot(c, P.X(v), P.Y(ilimFor(v)), rgbS(T.cursor), 6); c.restore();
    /* the voltage budget, drawn along the top */
    const bx = P.l + 10, bw = Math.min(330, P.r - P.l - 20), by = P.top + 10, parts = [[PS.VD, T.t2, "D1"], [PS.VIN - PS.VD - PS.VBE - v, T.bad, "M1"], [PS.VBE, T.t1, ""], [v, T.good, "Vout"]];
    let x = bx; parts.forEach(([pv, col, nm]) => { const w = pv / PS.VIN * bw; c.fillStyle = rgbS(col, .8); c.fillRect(x, by, w, 16); if (nm && w > 26) tag(c, x + w / 2, by + 12, nm, rgbS(T.plot), "center", 10); x += w; });
    tag(c, bx, by + 30, "where 21 V goes", rgbS(T.muted), "left", 10.5, 500);
    tag(c, P.r - 6, P.bot - 8, "output voltage", rgbS(T.muted), "right", 10.5, 500);
    const vds = PS.VIN - PS.VD - PS.VBE - v;
    reads.innerHTML = cell("heat budget", "2.00 W") + cell("M1's worst-case V<sub>DS</sub>", vds.toFixed(2) + " V") + cell("I<sub>limit</sub> = 2 W/V<sub>DS</sub>", eng(ilimFor(v), "A", 4), true);
  }
  sl.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- 1b: snap any value to the standard 5% series ---------- */
(function e24Panel() {
  const inp = $("#e24X"), cv = $("#e24Cv"), reads = $("#e24Reads");
  function draw() {
    const x = parseVal(inp.value), { c, W, H } = canvas2d(cv);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    if (!(x > 0)) { tag(c, 16, 40, "Type a positive value, like 4.5 or 27k.", rgbS(T.muted), "left", 12, 500); reads.innerHTML = ""; return; }
    const n = e24near(x), d = Math.floor(Math.log10(x)), lo = Math.pow(10, d), l = 24, r = W - 24, X = v => l + Math.log10(v / lo) * (r - l), y = 62;
    line(c, [[l, y], [r, y]], rgbS(T.muted), 1.5);
    E24.forEach((m, i) => { const v = m * lo / 10, xx = X(v), big = [10, 15, 22, 33, 47, 68].includes(m); line(c, [[xx, y - (big ? 10 : 6)], [xx, y + (big ? 10 : 6)]], rgbS(T.ink, .7), 1.4); tag(c, xx, y + (i % 2 ? 40 : 26), String(+(v).toPrecision(2)).replace(/e\+?(\d)/, "e$1"), rgbS(T.muted), "center", 9.5, 500); });
    line(c, [[r, y - 10], [r, y + 10]], rgbS(T.ink, .7), 1.4);
    const xn = X(n.near >= lo * 10 ? lo * 10 : n.near);
    c.strokeStyle = rgbS(T.good); c.lineWidth = 2.4; c.beginPath(); c.arc(n.near >= lo * 10 ? r : xn, y, 11, 0, 6.3); c.stroke();
    const xa = X(x); line(c, [[xa, y - 40], [xa, y - 14]], rgbS(T.cursor), 2.2); c.fillStyle = rgbS(T.cursor); c.beginPath(); c.moveTo(xa, y - 10); c.lineTo(xa - 5, y - 18); c.lineTo(xa + 5, y - 18); c.fill();
    tag(c, xa > W - 100 ? xa - 6 : xa + 6, y - 32, "your value", rgbS(T.cursor), xa > W - 100 ? "right" : "left", 11);
    const fmt = v => eng(v, "Ω", 3);
    reads.innerHTML = cell("your value", fmt(x)) + cell("standard below", `${fmt(n.lo)} <span class="lc">(${((n.lo / x - 1) * 100).toFixed(1)}%)</span>`) +
      cell("standard above", `${fmt(n.hi)} <span class="lc">(+${((n.hi / x - 1) * 100).toFixed(1)}%)</span>`) + cell("nearer", fmt(n.near), true);
  }
  inp.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- 2: the LM385's current across the input range ---------- */
(function refPanel() {
  const cv = $("#refCv"), sl = $("#refR"), reads = $("#refReads"), status = $("#refStatus");
  const VALS = E24ALL.filter(v => v >= 4.7e3 && v <= 300e3);
  sl.max = VALS.length - 1; sl.value = VALS.indexOf(100e3);
  function draw() {
    const R = VALS[+sl.value], P = frame(cv, { x: [12, 21, [12, 13, 14, 15, 16, 17, 18, 19, 20, 21], t => t + "V"], y: [0, 2, [0, .5, 1, 1.5, 2], t => t + "mA"] }), c = P.c;
    $("#refROut").textContent = eng(R, "Ω", 2);
    const I = vin => (vin - PS.VD - PS.VZ) / R * 1000, i12 = I(12), i21 = I(21), ok12 = i12 >= .1, ok21 = i21 <= 1;
    P.clip();
    c.fillStyle = rgbS(T.good, .12); c.fillRect(P.l, P.Y(1), P.r - P.l, P.Y(.1) - P.Y(1));
    line(c, [[P.l, P.Y(1)], [P.r, P.Y(1)]], rgbS(T.good), 1.2, [5, 4]); line(c, [[P.l, P.Y(.1)], [P.r, P.Y(.1)]], rgbS(T.good), 1.2, [5, 4]);
    line(c, [[P.X(12), P.Y(i12)], [P.X(21), P.Y(i21)]], rgbS(ok12 && ok21 ? T.accent : T.bad), 2.8);
    dot(c, P.X(12), P.Y(i12), rgbS(ok12 ? T.good : T.bad)); dot(c, P.X(21), P.Y(i21), rgbS(ok21 ? T.good : T.bad));
    c.restore();
    tag(c, P.r - 6, P.Y(1) - 6, "1 mA: most it should get", rgbS(T.good), "right", 10.5); tag(c, P.r - 6, P.Y(.1) + 14, "100 µA: least it needs", rgbS(T.good), "right", 10.5);
    tag(c, P.r - 6, P.bot - 8, "input voltage", rgbS(T.muted), "right", 10.5, 500);
    status.textContent = ok12 && ok21 ? "inside the window" : !ok12 ? "too big: starves the LM385 at 12 V" : "too small: floods the LM385 at 21 V";
    status.className = "status " + (ok12 && ok21 ? "okc" : "badc");
    reads.innerHTML = cell("current at 12 V in", okc(ok12, (i12 * 1000).toFixed(1) + " µA")) + cell("current at 21 V in", okc(ok21, (i21 * 1000).toFixed(1) + " µA")) +
      cell("window", "17.8 kΩ to 88 kΩ") + cell("this resistor", okc(ok12 && ok21, eng(R, "Ω", 2)), true);
  }
  sl.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- 3: pick R1 and Rf ---------- */
(function ampPanel() {
  const sT = $("#ampT"), s1 = $("#ampR1"), sf = $("#ampRf"), reads = $("#ampReads"), status = $("#ampStatus"), list = $("#ampList");
  const V1 = E24ALL.filter(v => v >= 1e3 && v <= 330e3), VF = E24ALL.filter(v => v >= 1e3 && v <= 1e6);
  s1.max = V1.length - 1; sf.max = VF.length - 1; s1.value = V1.indexOf(10e3); sf.value = VF.indexOf(10e3);
  function upd() {
    const t = +sT.value, R1 = V1[+s1.value], Rf = VF[+sf.value], vo = 2.5 * (1 + Rf / R1), err = (vo / t - 1) * 100, i1 = 2.5 / R1, iok = i1 > 10e-6 && i1 < 1e-3;
    $("#ampTOut").textContent = t.toFixed(2) + " V"; $("#ampR1Out").textContent = eng(R1, "Ω", 2); $("#ampRfOut").textContent = eng(Rf, "Ω", 2);
    const good = Math.abs(err) <= 10 && iok;
    status.textContent = good ? (Math.abs(err) < 1 ? "within 1%: excellent" : "within ±10%: allowed") : !iok ? "R1 out of range" : "more than 10% off";
    status.className = "status " + (good ? "okc" : "badc");
    reads.innerHTML = cell("V<sub>out</sub> = 2.5(1 + Rf/R1)", vo.toFixed(3) + " V", true) + cell("error from target", okc(Math.abs(err) <= 10, (err >= 0 ? "+" : "") + err.toFixed(2) + "%")) +
      cell("ratio Rf/R1 (want " + (t / 2.5 - 1).toFixed(3) + ")", (Rf / R1).toFixed(3)) + cell("I<sub>R1</sub> = 2.5/R1", okc(iok, eng(i1, "A", 3)));
  }
  function find() {
    const t = +sT.value, rows = [];
    for (const R1 of E24ALL.filter(v => v >= 2.5e3 && v <= 250e3)) for (const Rf of E24ALL.filter(v => v >= 100 && v <= 2e6)) { const vo = 2.5 * (1 + Rf / R1); rows.push([Math.abs(vo - t), R1, Rf, vo]); }
    rows.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const seen = new Set(), top = [];
    for (const r of rows) { const key = (r[2] / r[1]).toFixed(5) + "|" + Math.round(Math.log10(r[1])); if (seen.has(key)) continue; seen.add(key); top.push(r); if (top.length === 6) break; }
    list.innerHTML = `<table><thead><tr><th>R1</th><th>Rf</th><th>V<sub>out</sub></th><th>error</th><th>I<sub>R1</sub></th></tr></thead><tbody>` +
      top.map(([e, R1, Rf, vo]) => `<tr><td>${eng(R1, "Ω", 2)}</td><td>${eng(Rf, "Ω", 2)}</td><td>${vo.toFixed(3)} V</td><td>${((vo / t - 1) * 100).toFixed(2)}%</td><td>${eng(2.5 / R1, "A", 3)}</td></tr>`).join("") + "</tbody></table>";
  }
  [sT, s1, sf].forEach(e => e.addEventListener("input", upd)); sT.addEventListener("input", () => { list.innerHTML = ""; });
  $("#ampFind").addEventListener("click", find); upd();
})();

/* ---------- 4: ripple on Vfiltered ---------- */
(function ripPanel() {
  const cv = $("#ripCv"), sl = $("#ripI"), reads = $("#ripReads"), status = $("#ripStatus"), VPK = 18;
  let C = 560e-6;
  function sim(I) {
    const dt = 2e-5, out = []; let v = VPK - PS.VD;
    for (let t = 0; t <= .05; t += dt) { const rect = Math.abs(VPK * Math.sin(2 * Math.PI * 60 * t)) - PS.VD; v = Math.max(v - I * dt / C, rect); out.push([t, v, rect]); }
    return out.filter(p => p[0] >= .02).map(p => [p[0] - .02, p[1], p[2]]);
  }
  function draw() {
    const I = +sl.value / 1000, P = frame(cv, { x: [0, .03, [0, .005, .01, .015, .02, .025, .03], t => Math.round(t * 1000) + "ms"], y: [0, 20, [0, 5, 10, 15, 20], t => t + "V"] }), c = P.c;
    $("#ripIOut").textContent = Math.round(I * 1000) + " mA";
    const tr = sim(I), vs = tr.map(p => p[1]), vr = Math.max(...vs) - Math.min(...vs), est = I / (PS.FR * C);
    P.clip();
    line(c, tr.map(p => [P.X(p[0]), P.Y(Math.max(0, p[2]))]), rgbS(T.muted, .7), 1.6);
    line(c, tr.map(p => [P.X(p[0]), P.Y(p[1])]), rgbS(T.accent), 2.6);
    c.restore();
    tag(c, P.r - 6, P.bot - 8, "time", rgbS(T.muted), "right", 10.5, 500);
    tag(c, P.l + 8, P.top + 16, "blue: Vfiltered   grey: rectified input", rgbS(T.ink, .7), "left", 10.5);
    const ok = est < 2;
    status.textContent = ok ? "ripple under 2 V" : "ripple over 2 V"; status.className = "status " + (ok ? "okc" : "badc");
    reads.innerHTML = cell("V<sub>R</sub> = I/(120 C<sub>f</sub>)", okc(ok, est.toFixed(3) + " V pk-pk"), true) + cell("simulated ripple", vr.toFixed(3) + " V pk-pk") +
      cell("lowest Vfiltered", Math.min(...vs).toFixed(2) + " V") + cell("charge lost per gap", eng(I / PS.FR, "C", 3));
  }
  seg("#ripSeg", k => { C = +k * 1e-6; draw(); });
  sl.addEventListener("input", draw); draw(); redraws.push(draw); new ResizeObserver(draw).observe(cv);
})();

/* ---------- the value checker, like calcCheck_Student.m ---------- */
(function chkPanel() {
  const out = $("#chkOut"), status = $("#chkStatus");
  $("#chkForm").addEventListener("submit", e => {
    e.preventDefault();
    const vo = parseVal($("#chkVout").value), R5 = parseVal($("#chkR5").value), Rb = parseVal($("#chkRb").value), R1 = parseVal($("#chkR1").value), Rf = parseVal($("#chkRf").value);
    let cf = parseVal($("#chkCf").value); if (cf > .1) cf *= 1e-6;           // a bare number is microfarads
    const rows = [], add = (ok, what, msg) => rows.push([ok, what, msg]);
    if (!(vo >= 2.5 && vo <= 9)) add(false, "V<sub>out</sub>", "Choose an output voltage from 2.5 to 9.0 V.");
    else {
      add(true, "V<sub>out</sub>", `${vo} V is inside 2.5–9.0 V.`);
      const il = ilimFor(vo), r5x = PS.VBE / il, n = e24near(r5x);
      if (!(R5 > 0)) add(false, "R5", "Enter R5.");
      else {
        const ic = PS.VBE / R5, tj = PS.TA + PS.TH * ic * (PS.VIN - PS.VD - PS.VBE - vo);
        add(isE24(R5), "R5 standard", isE24(R5) ? `${eng(R5, "Ω", 2)} is a standard 5% value.` : `${eng(R5, "Ω", 3)} isn't a standard 5% value.`);
        add(R5 >= 3.6 && R5 <= 6.2, "R5 range", `Table 1 wants 3.6–6.2 Ω.`);
        add(Math.abs(R5 - n.near) < 1e-6, "R5 nearest", Math.abs(R5 - n.near) < 1e-6 ? `It's the standard value nearest ${r5x.toFixed(3)} Ω (from I<sub>limit</sub> = ${eng(il, "A", 4)}).` : `The calculated R5 is ${r5x.toFixed(3)} Ω, so the nearest standard value is ${eng(n.near, "Ω", 2)}.`);
        add(tj <= PS.TJ + .5, "M1 at I<sub>calc</sub>", `I<sub>calc</sub> = ${eng(ic, "A", 4)}, putting M1's junction at ${tj.toFixed(1)} °C in the worst case${tj > PS.TJ + .5 ? ", over 175 °C" : ""}.`);
        if (cf > 0) {
          const ok = PS.CAPS.some(c => Math.abs(c - cf) < 1e-9), need = ic / (PS.FR * 1.5), vr = .9 * ic / (PS.FR * cf);
          add(ok, "C<sub>f</sub> stocked", ok ? `${Math.round(cf * 1e6)} µF is one of the stocked values.` : "Choose 560, 680, 820 or 1000 µF.");
          add(cf >= need * .999, "C<sub>f</sub> size", `1.5 V of ripple at I<sub>calc</sub> needs at least ${(need * 1e6).toFixed(1)} µF.`);
          add(vr < 2, "ripple at 0.9 I<sub>calc</sub>", `V<sub>R</sub> = ${vr.toFixed(3)} V pk-pk${vr < 2 ? ", under 2.0 V" : ", over the 2.0 V limit"}.`);
        } else add(false, "C<sub>f</sub>", "Enter C<sub>f</sub> in µF.");
      }
      if (Rb > 0) {
        const i21 = (PS.VIN - PS.VD - PS.VZ) / Rb, i12 = (PS.VMIN - PS.VD - PS.VZ) / Rb;
        add(isE24(Rb), "R<sub>bias2</sub> standard", isE24(Rb) ? `${eng(Rb, "Ω", 2)} is a standard 5% value.` : `${eng(Rb, "Ω", 3)} isn't a standard 5% value.`);
        add(i21 <= 1e-3 && i12 >= 100e-6, "LM385 current", `${(i12 * 1e6).toFixed(1)} µA at 12 V in and ${(i21 * 1e6).toFixed(1)} µA at 21 V in. It needs 100 µA to 1 mA.`);
      } else add(false, "R<sub>bias2</sub>", "Enter R<sub>bias2</sub>.");
      if (R1 > 0 && Rf > 0) {
        const v = 2.5 * (1 + Rf / R1), err = (v / vo - 1) * 100, i1 = 2.5 / R1;
        add(isE24(R1) && isE24(Rf), "R1, Rf standard", isE24(R1) && isE24(Rf) ? "Both are standard 5% values." : "Use standard 5% values for both.");
        add(i1 > 10e-6 && i1 < 1e-3, "I<sub>R1</sub>", `2.5 V/R1 = ${eng(i1, "A", 3)}. It needs 10 µA to 1 mA (R1 from 2.5 to 250 kΩ).`);
        add(Math.abs(err) <= 10, "Vref", `2.5(1 + Rf/R1) = ${v.toFixed(3)} V, ${err >= 0 ? "+" : ""}${err.toFixed(2)}% from ${vo} V. The project allows ±10%.`);
      } else add(false, "R1 and Rf", "Enter both R1 and Rf.");
    }
    const bad = rows.filter(r => !r[0]).length;
    status.textContent = bad ? `${bad} thing${bad > 1 ? "s" : ""} to fix` : "all checks pass"; status.className = "status " + (bad ? "badc" : "okc");
    out.innerHTML = rows.map(([ok, w, m]) => `<div class="chkrow ${ok ? "ok" : "no"}"><span class="mark">${ok ? "✓" : "✗"}</span><b>${w}</b><span>${m}</span></div>`).join("");
  });
})();

/* ---------- check your answer before revealing (from wk10 and wk12) ---------- */
const CHECK = {
  c1a: ["I<sub>limit</sub>", "mA", 146.628, [], [[122.4, "That uses 3.3 V. Use your Vout = 6 V in VDS = 21 − 0.7 − 0.66 − Vout."], [175.953, "That's with a 25 °C room. The project uses a 50 °C enclosure: (175 − 50)/62.5 = 2 W."], [133.333, "That leaves out both drops. VDS = 21 − 0.7 − 0.66 − 6 = 13.64 V."], [139.86, "That leaves out the 0.66 V across R5."], [139.47, "That leaves out the 0.7 V across D1."]]],
  c1b: ["I<sub>calc</sub>", "mA", 140.426, [], [[146.628, "That's I<sub>limit</sub>. Pick the standard R5 first, then recompute 0.66 V/R5."], [153.488, "That's with 4.3 Ω. 4.501 Ω is a little nearer 4.7 Ω than 4.3 Ω."]]],
  c4a: ["calculated C<sub>f</sub>", "µF", 780.084, [[820, "That's the right stocked value. The calculated value before rounding is what this box checks."]], [[814.6, "That uses I<sub>limit</sub>. Use I<sub>calc</sub> from Step 1b."], [1560.2, "Use fR = 120 Hz, not 60 Hz."]]],
  c4b: ["V<sub>R</sub>", "V", 1.28443, [[1.05323, "Right for a 1000 µF C<sub>f</sub>. With the 820 µF from Step 4a it's 1.284 V."], [1.54921, "Right for 680 µF, though 680 µF is below the 780 µF the design needs."]], [[1.42715, "That's at the full I<sub>calc</sub>. Use 0.9 × I<sub>calc</sub>."], [2.56886, "Use fR = 120 Hz, not 60 Hz."]]]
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
      const v = Number(input.value.replace(/[−–]/g, "-").replace(/,/g, "").replace(/[a-zA-ZΩµ°/²^\s-]+$/, "").trim());
      let r, ok = false;
      const alt = alts.find(a => sig3(v, a[0])), hint = hints.find(h => sig3(v, h[0]));
      if (!input.value.trim() || !isFinite(v)) r = `Enter a number in ${unit}.`;
      else if (sig3(v, target)) { ok = true; r = "That matches to three significant figures."; }
      else if (alt) { ok = true; r = alt[1]; }
      else if (hint) r = hint[1];
      else if (sig3(v / 1000, target) || sig3(v * 1000, target)) r = `Off by a factor of 1000. Enter it in ${unit}.`;
      else r = "Not yet. Go back through the steps above.";
      msg.innerHTML = r; msg.className = "checkmsg " + (ok ? "ok" : "no");
    });
    rev.before(d);
  }
});
