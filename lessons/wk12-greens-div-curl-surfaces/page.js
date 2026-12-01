/* Lessons 31–34: the live explorers. Shares a closure with engine/js/shell.js. */
const { sin, cos, hypot, abs, min, max, exp, sqrt, atan2 } = Math, PI = Math.PI, TAU = 2 * PI;
const MONO = `"JetBrains Mono", ui-monospace, monospace`;
const onSlide = (el, fn) => el.addEventListener("input", fn);
const num = (v, d = 2) => abs(v) < .5 * Math.pow(10, -d) ? (0).toFixed(d) : fx(v, d);
const lerp = (a, b, t) => a + (b - a) * t;

/* the plane at a fixed zoom: y runs ±yr about (cx, cy), and x fills the width */
function view(W, H, yr, cx = 0, cy = 0) {
  const s = H / (2 * yr), xr = W / (2 * s);
  return { s, W, H, x0: cx - xr, x1: cx + xr, y0: cy - yr, y1: cy + yr, X: x => W / 2 + (x - cx) * s, Y: y => H / 2 - (y - cy) * s, inv: (px, py) => [cx + (px - W / 2) / s, cy - (py - H / 2) / s] };
}
function gridAxes(c, V, T) {
  c.lineWidth = 1; c.strokeStyle = rgbS(T.grid); c.setLineDash([2, 4]);
  for (let g = Math.ceil(V.x0); g <= V.x1; g++) { c.beginPath(); c.moveTo(V.X(g), 0); c.lineTo(V.X(g), V.H); c.stroke(); }
  for (let g = Math.ceil(V.y0); g <= V.y1; g++) { c.beginPath(); c.moveTo(0, V.Y(g)); c.lineTo(V.W, V.Y(g)); c.stroke(); }
  c.setLineDash([]); c.strokeStyle = rgbS(T.muted, .5); c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(0, V.Y(0)); c.lineTo(V.W, V.Y(0)); c.moveTo(V.X(0), 0); c.lineTo(V.X(0), V.H); c.stroke();
}
/* an arrow in pixels; (dx, dy) already has y pointing down */
function arrowPx(c, x, y, dx, dy, col, lw = 1.6, hd = 7) {
  const L = hypot(dx, dy); if (L < .8) return;
  const ux = dx / L, uy = dy / L, h = min(hd, L * .45), ex = x + dx, ey = y + dy, w = h * .55;
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y); c.lineTo(ex - ux * h * .7, ey - uy * h * .7); c.stroke();
  c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - ux * h - uy * w, ey - uy * h + ux * w); c.lineTo(ex - ux * h + uy * w, ey - uy * h - ux * w); c.closePath(); c.fill();
}
/* a field drawn as arrows on a grid, each with its tail on its own point */
function fieldArrows(c, V, F, T, o = {}) {
  const sp = o.sp || .5, pts = []; let mx = 1e-9;
  for (let x = Math.ceil(V.x0 / sp) * sp; x <= V.x1 + 1e-9; x += sp) for (let y = Math.ceil(V.y0 / sp) * sp; y <= V.y1 + 1e-9; y += sp) {
    const f = F(x, y); if (!f) continue; const m = hypot(f[0], f[1]); if (!isFinite(m)) continue; pts.push([x, y, f, m]); mx = max(mx, m);
  }
  const L = sp * V.s * .84, cap = o.cap ? o.cap * mx : mx, k = L / cap;
  for (const [x, y, f, m] of pts) {
    if (m < 1e-6) continue;
    const len = min(m, cap) * k, col = o.col || rgbS(ramp(T, .1 + .9 * min(1, m / cap)), o.a ?? .8);
    arrowPx(c, V.X(x), V.Y(y), f[0] / m * len, -f[1] / m * len, col, o.lw ?? 1.3, 6);
  }
  return { mx, k: L / cap };
}
/* specks of fluid that drift with a field */
class Specks {
  constructor(n) { this.n = n; this.p = []; }
  spawn(V, mid) { return { x: V.x0 + Math.random() * (V.x1 - V.x0), y: V.y0 + Math.random() * (V.y1 - V.y0), age: mid ? Math.random() * 2.5 : 0, life: 2.2 + Math.random() * 2.6 }; }
  fill(V) { this.p = Array.from({ length: this.n }, () => this.spawn(V, true)); }
  step(dt, F, k, V) {
    if (!this.p.length) this.fill(V);
    this.p.forEach((q, i) => {
      const f = F(q.x, q.y) || [0, 0]; q.x += f[0] * k * dt; q.y += f[1] * k * dt; q.age += dt;
      if (!isFinite(q.x) || q.age > q.life || q.x < V.x0 - .1 || q.x > V.x1 + .1 || q.y < V.y0 - .1 || q.y > V.y1 + .1) this.p[i] = this.spawn(V, false);
    });
  }
  draw(c, V, col) {
    c.fillStyle = col;
    for (const q of this.p) {
      c.globalAlpha = clamp(min(q.age / .5, (q.life - q.age) / .5), 0, 1) * .85;
      c.beginPath(); c.arc(V.X(q.x), V.Y(q.y), 1.7, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
}
/* readout tiles with KaTeX keys. items: [[id, tex], ...]. Returns set(id, text, isTex) */
function readBox(el, items) {
  el.innerHTML = items.map(([id]) => `<div data-r="${id}"><div class="k"></div><div class="v"></div></div>`).join("");
  const cell = {};
  items.forEach(([id, t]) => { const d = el.querySelector(`[data-r="${id}"]`); tex(d.querySelector(".k"), t); cell[id] = d; });
  return (id, s, isTex) => { const v = cell[id].querySelector(".v"); if (isTex) { if (v.dataset.t !== s) { v.dataset.t = s; tex(v, s); } } else if (v.textContent !== s) v.textContent = s; };
}
/* pointer dragging: down(x, y) returns true to start a drag; move(x, y) follows it */
function drag(cv, down, move) {
  let on = false;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", e => { const p = at(e); if (down(...p)) { on = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} } });
  cv.addEventListener("pointermove", e => { if (on) move(...at(e)); });
  const end = () => { on = false; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
}
const fastest = (V, F) => { let m = 1e-9; for (let x = V.x0; x <= V.x1; x += .4) for (let y = V.y0; y <= V.y1; y += .4) { const f = F(x, y); if (f) { const q = hypot(f[0], f[1]); if (isFinite(q)) m = max(m, q); } } return m; };
/* a signed heat colour: green for positive, red for negative */
const heat = (T, v, vmax, a = .5) => rgbS(v >= 0 ? T.good : T.bad, min(1, abs(v) / (vmax || 1)) * a);
/* a curved arrow (part of a circle) in pixels, turning counterclockwise if ccw */
function turnArrow(c, x, y, r, ccw, col, lw = 2) {
  const a0 = ccw ? -.4 : PI + .4, a1 = ccw ? -.4 - 4.4 : PI + .4 + 4.4;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, a0, a1, ccw); c.stroke();
  const ex = x + r * cos(a1), ey = y + r * sin(a1), tx_ = ccw ? sin(a1) : -sin(a1), ty_ = ccw ? -cos(a1) : cos(a1), h = max(4, r * .55);
  c.fillStyle = col; c.beginPath(); c.moveTo(ex + tx_ * h * .6, ey + ty_ * h * .6);
  c.lineTo(ex - ty_ * h * .45 - tx_ * h * .3, ey + tx_ * h * .45 - ty_ * h * .3); c.lineTo(ex + ty_ * h * .45 - tx_ * h * .3, ey - tx_ * h * .45 - ty_ * h * .3); c.closePath(); c.fill();
}

/* ---------- the hero: Green's theorem, live ---------- */
const g4 = (x, y) => exp(-(x * x + y * y) / 4);
const HERO = {
  whirl: { F: (x, y) => { const g = 1.6 * g4(x, y); return [-y * g, x * g]; }, curl: (x, y) => 1.6 * g4(x, y) * (2 - (x * x + y * y) / 2), div: () => 0, tex: String.raw`\mathbf F=1.6\,e^{-r^2/4}\langle -y,\ x\rangle` },
  fount: { F: (x, y) => { const g = 1.6 * g4(x, y); return [x * g, y * g]; }, curl: () => 0, div: (x, y) => 1.6 * g4(x, y) * (2 - (x * x + y * y) / 2), tex: String.raw`\mathbf F=1.6\,e^{-r^2/4}\langle x,\ y\rangle` },
  hill: { F: (x, y) => [1.2 * cos(x) * cos(y), -1.2 * sin(x) * sin(y)], curl: () => 0, div: (x, y) => -2.4 * sin(x) * cos(y), tex: String.raw`\mathbf F=\nabla(1.2\sin x\cos y)` },
  river: { F: (x, y) => [1.4 - .3 * y * y, 0], curl: (x, y) => .6 * y, div: () => 0, tex: String.raw`\mathbf F=\langle 1.4-0.3y^2,\ 0\rangle` }
};
(function hero() {
  const cv = $("#heroCv"), btn = $("#heroPlay"), sr = $("#heroR"), specks = new Specks(260), LAP = 7;
  let heatCv = null, key = "whirl", shade = "curl", C = [.45, .25], R = +sr.value, th = 0, playing = !reduce, T = tokens(TOK), V = null, ks = 1, vmax = 1;
  const fld = () => HERO[key];
  const F = (x, y) => fld().F(x, y);
  function totals() {
    const f = fld(), N = 360; let circ = 0, flux = 0, ic = 0, id = 0;
    for (let i = 0; i < N; i++) {
      const t = (i + .5) / N * TAU, x = C[0] + R * cos(t), y = C[1] + R * sin(t), v = F(x, y);
      circ += (-v[0] * sin(t) + v[1] * cos(t)) * R * TAU / N; flux += (v[0] * cos(t) + v[1] * sin(t)) * R * TAU / N;
    }
    const nr = 60, na = 120;
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) {
      const r = (i + .5) / nr * R, a = (j + .5) / na * TAU, x = C[0] + r * cos(a), y = C[1] + r * sin(a), w = r * (R / nr) * (TAU / na);
      ic += f.curl(x, y) * w; id += f.div(x, y) * w;
    }
    return { circ, flux, ic, id };
  }
  function scaleVmax() { const f = fld()[shade]; vmax = 1e-9; for (let x = -4; x <= 4; x += .2) for (let y = -2.6; y <= 2.6; y += .2) vmax = max(vmax, abs(f(x, y))); }
  function draw() {
    const { c, W, H } = canvas2d(cv); V = view(W, H, 2.6);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    // inside the loop, shaded by spin or spread
    const q = fld()[shade], n = 48, o = heatCv || (heatCv = document.createElement("canvas")); o.width = o.height = n;
    const oc = o.getContext("2d");
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = C[0] - R + (i + .5) / n * 2 * R, y = C[1] + R - (j + .5) / n * 2 * R; oc.fillStyle = heat(T, q(x, y), vmax, .55); oc.fillRect(i, j, 1, 1); }
    c.save(); c.beginPath(); c.arc(V.X(C[0]), V.Y(C[1]), R * V.s, 0, TAU); c.clip(); c.imageSmoothingEnabled = true;
    c.drawImage(o, V.X(C[0] - R), V.Y(C[1] + R), 2 * R * V.s, 2 * R * V.s); c.restore();
    gridAxes(c, V, T);
    const { k } = fieldArrows(c, V, F, T, { sp: .45, a: .5, lw: 1.1 });
    specks.draw(c, V, rgbS(T.ink, .65));
    // the loop, counterclockwise
    const cx = V.X(C[0]), cy = V.Y(C[1]), rp = R * V.s;
    c.lineWidth = 4; c.lineCap = "round";
    for (let t = 0; t < TAU; t += .04) {
      const m = t + .02, x = C[0] + R * cos(m), y = C[1] + R * sin(m), f = F(x, y), g = -f[0] * sin(m) + f[1] * cos(m);
      c.strokeStyle = g > .04 ? rgbS(T.good, .9) : g < -.04 ? rgbS(T.bad, .9) : rgbS(T.muted, .9);
      c.beginPath(); c.arc(cx, cy, rp, -t, -(t + .045), true); c.stroke();
    }
    for (const t of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) arrowPx(c, cx + rp * cos(t), cy - rp * sin(t), -sin(t) * 10, -cos(t) * 10, rgbS(T.ink, .7), 2, 9);
    // the bead and the fluid at it
    const bx = C[0] + R * cos(th), by = C[1] + R * sin(th), f = F(bx, by);
    arrowPx(c, V.X(bx), V.Y(by), f[0] * k * 1.3, -f[1] * k * 1.3, rgbS(T.cursor), 3, 10);
    c.fillStyle = rgbS(T.plot); c.strokeStyle = rgbS(T.ink); c.lineWidth = 2.4; c.beginPath(); c.arc(V.X(bx), V.Y(by), 6.5, 0, TAU); c.fill(); c.stroke();
    // centre handle
    c.strokeStyle = rgbS(T.ink, .55); c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx - 6, cy); c.lineTo(cx + 6, cy); c.moveTo(cx, cy - 6); c.lineTo(cx, cy + 6); c.stroke();
    c.font = `11px ${MONO}`; c.fillStyle = rgbS(T.muted); c.textAlign = "left"; c.fillText("drag the loop", 10, H - 10);
  }
  function reads() {
    const t = totals();
    $("#hCirc").textContent = num(t.circ); $("#hCurl").textContent = num(t.ic);
    $("#hFlux").textContent = num(t.flux); $("#hDiv").textContent = num(t.id);
    $("#heroROut").textContent = fx(R, 2);
  }
  seg("#heroSeg", k => { key = k; scaleVmax(); ks = 1.4 / fastest(V, F); specks.fill(V); reads(); draw(); });
  seg("#heroShade", k => { shade = k; scaleVmax(); draw(); });
  onSlide(sr, () => { R = +sr.value; reads(); draw(); });
  let grab = null;
  drag(cv, (px, py) => { const [x, y] = V.inv(px, py); grab = [x - C[0], y - C[1]]; if (hypot(...grab) > R + .4) grab = [0, 0]; return true; },
    (px, py) => { const [x, y] = V.inv(px, py); C = [clamp(x - grab[0], V.x0 + R * .3, V.x1 - R * .3), clamp(y - grab[1], V.y0 + R * .3, V.y1 - R * .3)]; reads(); draw(); });
  btn.addEventListener("click", () => { playing = !playing; btn.textContent = playing ? "Pause" : "Play"; btn.setAttribute("aria-pressed", String(playing)); });
  if (reduce) { btn.disabled = true; btn.textContent = "Paused"; btn.setAttribute("aria-pressed", "false"); th = PI / 4; }
  themeListeners.push(() => { T = tokens(TOK); draw(); });
  new ResizeObserver(() => { draw(); if (!specks.p.length) specks.fill(V); }).observe(cv);
  draw(); scaleVmax(); ks = 1.4 / fastest(V, F); specks.fill(V); reads(); draw();
  whenVisible(cv, dt => { if (!playing) return; specks.step(dt, F, ks, V); th = (th + TAU / LAP * dt) % TAU; draw(); });
})();

/* ---------- Lesson 31: shrink the loop ---------- */
(function regions() {
  const cv = $("#regCv"), sl = $("#regS"), st = $("#regStatus");
  const set = readBox($("#regReads"), [["c", String.raw`\text{Connected?}`], ["s", String.raw`\text{Simply connected?}`], ["l", String.raw`\text{The loop}`], ["v", String.raw`\text{Vortex }\oint\mathbf F\cdot d\mathbf r`]]);
  let kind = "disk", s = +sl.value, T = tokens(TOK);
  const vortex = (x, y) => { const r2 = x * x + y * y; return r2 < .3 ? null : [-y / r2, x / r2]; };
  function draw() {
    const { c, W, H } = canvas2d(cv), V = view(W, H, 2.4);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    gridAxes(c, V, T);
    const fillR = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(V.X(x), V.Y(y), r * V.s, 0, TAU); c.fill(); };
    const ring = (x, y, r, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.arc(V.X(x), V.Y(y), max(.5, r * V.s), 0, TAU); c.stroke(); c.setLineDash([]); };
    const reg = rgbS(T.accent, .16), edge = rgbS(T.accent, .7);
    let loopC = [0, 0], loopR = 0, stuck = false;
    if (kind === "disk") {
      fillR(0, 0, 2, reg); ring(0, 0, 2, edge, 1.5);
      loopC = [.3, .15]; loopR = lerp(1.5, 0, s);
    } else if (kind === "ring") {
      fillR(0, 0, 2.1, reg); fillR(0, 0, .75, rgbS(T.plot)); ring(0, 0, 2.1, edge, 1.5); ring(0, 0, .75, edge, 1.5);
      c.font = `11px ${MONO}`; c.fillStyle = rgbS(T.muted); c.textAlign = "center"; c.fillText("hole", V.X(0), V.Y(0) + 4);
      fieldArrows(c, { ...V, x0: -2.1, x1: 2.1, y0: -2.1, y1: 2.1 }, (x, y) => { const r = hypot(x, y); return r < .9 || r > 2 ? null : vortex(x, y); }, T, { sp: .42, col: rgbS(T.s1, .55), lw: 1.1 });
      loopC = [0, 0]; const want = lerp(1.45, 0, s); loopR = max(want, .82); stuck = want < .82;
    } else {
      fillR(-1.4, 0, .95, reg); fillR(1.45, 0, .95, reg); ring(-1.4, 0, .95, edge, 1.5); ring(1.45, 0, .95, edge, 1.5);
      const A = [-1.65, .35], B = [1.7, -.3];
      for (let i = 0; i < 60; i++) {
        const t0 = i / 60, t1 = (i + 1) / 60, m = (t0 + t1) / 2, x = lerp(A[0], B[0], m), y = lerp(A[1], B[1], m);
        const inside = hypot(x + 1.4, y) < .95 || hypot(x - 1.45, y) < .95;
        c.strokeStyle = inside ? rgbS(T.ink, .7) : rgbS(T.bad); c.lineWidth = 2.4; c.setLineDash([5, 4]);
        c.beginPath(); c.moveTo(V.X(lerp(A[0], B[0], t0)), V.Y(lerp(A[1], B[1], t0))); c.lineTo(V.X(lerp(A[0], B[0], t1)), V.Y(lerp(A[1], B[1], t1))); c.stroke();
      }
      c.setLineDash([]);
      for (const [p, n] of [[A, "P₁"], [B, "P₂"]]) { c.fillStyle = rgbS(T.ink); c.beginPath(); c.arc(V.X(p[0]), V.Y(p[1]), 5, 0, TAU); c.fill(); c.font = `12px ${MONO}`; c.textAlign = "center"; c.fillText(n, V.X(p[0]), V.Y(p[1]) - 10); }
      loopC = [-1.4, -.1]; loopR = lerp(.7, 0, s);
    }
    if (loopR > .01) {
      const col = stuck ? rgbS(T.bad) : rgbS(T.good);
      ring(loopC[0], loopC[1], loopR, col, 3);
      arrowPx(c, V.X(loopC[0] + loopR), V.Y(loopC[1]), 0, -9, col, 2.4, 9);
    } else { c.fillStyle = rgbS(T.good); c.beginPath(); c.arc(V.X(loopC[0]), V.Y(loopC[1]), 4.5, 0, TAU); c.fill(); }
    // readouts
    const yes = "yes", no = "no";
    set("c", kind === "two" ? no : yes); set("s", kind === "disk" ? yes : no);
    set("l", stuck ? "stuck on the hole" : loopR <= .01 ? "shrunk to a point" : "still shrinking");
    set("v", kind === "ring" ? "2π ≈ 6.28 (not 0)" : "–");
    st.textContent = kind === "disk" ? "one piece, no holes" : kind === "ring" ? "one piece, one hole" : "two separate pieces";
    $("#regSOut").textContent = Math.round(s * 100) + "%";
  }
  seg("#regSeg", k => { kind = k; draw(); });
  onSlide(sl, () => { s = +sl.value; draw(); });
  themeListeners.push(() => { T = tokens(TOK); draw(); });
  new ResizeObserver(draw).observe(cv); draw();
})();

/* ---------- Lesson 31: three paths, one answer? ---------- */
(function paths() {
  const cv = $("#pathCv"), st = $("#pathStatus");
  const set = readBox($("#pathReads"), [["a", String.raw`\text{Straight}`], ["b", String.raw`\text{Bowed}`], ["c", String.raw`\text{Wiggly}`], ["f", String.raw`f(B)-f(A)`]]);
  const FLD = {
    hill: { f: (x, y) => 1.2 * sin(x) * cos(.8 * y) + .3 * x, F: (x, y) => [1.2 * cos(x) * cos(.8 * y) + .3, -.96 * sin(x) * sin(.8 * y)] },
    swirl: { f: null, F: (x, y) => [-.5 * y, .5 * x] }
  };
  let key = "hill", A = [-2.2, -1.1], B = [1.9, 1.1], T = tokens(TOK), tau = 0, hold = 0, V = null, fr = null;
  const cols = () => [T.s1, T.s2, T.glow];
  const path = (i, s) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = hypot(dx, dy) || 1, n = [-dy / L, dx / L], off = i === 0 ? 0 : i === 1 ? .32 * L * sin(PI * s) : -.16 * L * sin(3 * PI * s);
    return [A[0] + dx * s + n[0] * off, A[1] + dy * s + n[1] * off];
  };
  const work = (i, s1) => {
    const F = FLD[key].F, N = 240; let w = 0;
    for (let j = 0; j < N; j++) { const a = path(i, s1 * j / N), b = path(i, s1 * (j + 1) / N), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = F(...m); w += f[0] * (b[0] - a[0]) + f[1] * (b[1] - a[1]); }
    return w;
  };
  function shadeCache(W, H) {
    const o = document.createElement("canvas"); o.width = Math.ceil(W / 6); o.height = Math.ceil(H / 6);
    const c = o.getContext("2d"), f = FLD.hill.f; let lo = 1e9, hi = -1e9; const vals = [];
    for (let i = 0; i < o.width; i++) for (let j = 0; j < o.height; j++) { const [x, y] = V.inv(i * 6 + 3, j * 6 + 3), v = f(x, y); vals.push([i, j, v]); lo = min(lo, v); hi = max(hi, v); }
    for (const [i, j, v] of vals) { c.fillStyle = rgbS(ramp(T, (v - lo) / (hi - lo)), .32); c.fillRect(i, j, 1, 1); }
    return o;
  }
  function draw() {
    const { c, W, H } = canvas2d(cv); V = view(W, H, 2.4);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    if (key === "hill") { if (!fr || fr.W !== W || fr.H !== H || fr.T !== T) fr = { W, H, T, img: shadeCache(W, H) }; c.imageSmoothingEnabled = true; c.drawImage(fr.img, 0, 0, fr.img.width * 6, fr.img.height * 6); }
    gridAxes(c, V, T);
    fieldArrows(c, V, FLD[key].F, T, { sp: .5, a: .45, lw: 1.1 });
    const cl = cols();
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = rgbS(cl[i]); c.lineWidth = 3; c.lineCap = "round"; c.beginPath();
      for (let j = 0; j <= 80; j++) { const p = path(i, j / 80); j ? c.lineTo(V.X(p[0]), V.Y(p[1])) : c.moveTo(V.X(p[0]), V.Y(p[1])); }
      c.stroke();
      const p = path(i, tau); c.fillStyle = rgbS(T.plot); c.strokeStyle = rgbS(cl[i]); c.lineWidth = 2.6; c.beginPath(); c.arc(V.X(p[0]), V.Y(p[1]), 6, 0, TAU); c.fill(); c.stroke();
      c.font = `600 11px ${MONO}`; c.fillStyle = rgbS(cl[i]); c.textAlign = "left"; c.fillText(minus(num(work(i, tau))), V.X(p[0]) + 9, V.Y(p[1]) - 8);
    }
    for (const [p, n] of [[A, "A"], [B, "B"]]) {
      c.fillStyle = rgbS(T.ink); c.beginPath(); c.arc(V.X(p[0]), V.Y(p[1]), 8, 0, TAU); c.fill();
      c.fillStyle = rgbS(T.plot); c.font = `700 11px ${MONO}`; c.textAlign = "center"; c.fillText(n, V.X(p[0]), V.Y(p[1]) + 4);
    }
  }
  function reads() {
    const w = [0, 1, 2].map(i => work(i, 1));
    set("a", minus(num(w[0]))); set("b", minus(num(w[1]))); set("c", minus(num(w[2])));
    if (key === "hill") { const f = FLD.hill.f; set("f", minus(num(f(...B) - f(...A)))); st.textContent = "all three agree"; }
    else { set("f", "no f exists"); st.textContent = "the paths disagree"; }
  }
  let grab = null;
  drag(cv, (px, py) => { const pa = [V.X(A[0]), V.Y(A[1])], pb = [V.X(B[0]), V.Y(B[1])]; grab = hypot(px - pa[0], py - pa[1]) < 20 ? "A" : hypot(px - pb[0], py - pb[1]) < 20 ? "B" : null; return !!grab; },
    (px, py) => { const p = V.inv(px, py), q = [clamp(p[0], V.x0 + .2, V.x1 - .2), clamp(p[1], V.y0 + .2, V.y1 - .2)]; if (grab === "A") A = q; else B = q; reads(); draw(); });
  seg("#pathSeg", k => { key = k; reads(); draw(); });
  themeListeners.push(() => { T = tokens(TOK); fr = null; draw(); });
  new ResizeObserver(draw).observe(cv);
  if (reduce) tau = 1;
  draw(); reads();
  whenVisible(cv, dt => { if (hold > 0) { hold -= dt; if (hold <= 0) tau = 0; } else { tau = min(1, tau + dt / 3.5); if (tau >= 1) hold = 1.6; } draw(); });
})();

/* ---------- Lesson 32: cut the region into tiny loops ---------- */
(function tiles() {
  const cv = $("#tileCv"), sl = $("#tileN"), st = $("#tileStatus");
  const set = readBox($("#tileReads"), [["s", String.raw`\textstyle\sum\text{ little loops}`], ["b", String.raw`\oint\text{ big loop}`], ["a", String.raw`\textstyle\sum (Q_x-P_y)\,\Delta A`], ["i", String.raw`\iint (Q_x-P_y)\,dA`]]);
  const X = [-2.4, 2.4], Y = [-1.5, 1.5], P = (x, y) => -1.2 * sin(y), Q = (x, y) => 1.2 * sin(x), curl = (x, y) => 1.2 * (cos(x) + cos(y));
  const circ = (a, b, c_, d) => 1.2 * ((b - a) * (sin(d) - sin(c_)) + (d - c_) * (sin(b) - sin(a)));
  let n = +sl.value, T = tokens(TOK);
  function draw() {
    const { c, W, H } = canvas2d(cv), V = view(W, H, 1.9);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    gridAxes(c, V, T);
    fieldArrows(c, V, (x, y) => [P(x, y), Q(x, y)], T, { sp: .4, a: .35, lw: 1 });
    const nx = n, ny = max(1, Math.round(n * (Y[1] - Y[0]) / (X[1] - X[0]))), dx = (X[1] - X[0]) / nx, dy = (Y[1] - Y[0]) / ny;
    let sum = 0, approx = 0, vmax = 1e-9; const cells = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = X[0] + i * dx, b = a + dx, c0 = Y[0] + j * dy, d = c0 + dy, w = circ(a, b, c0, d);
      cells.push([a, b, c0, d, w]); sum += w; approx += curl((a + b) / 2, (c0 + d) / 2) * dx * dy; vmax = max(vmax, abs(w / (dx * dy)));
    }
    for (const [a, b, c0, d, w] of cells) {
      c.fillStyle = heat(T, w / (dx * dy), 2.4, .5); c.fillRect(V.X(a), V.Y(d), (b - a) * V.s, (d - c0) * V.s);
      c.strokeStyle = rgbS(T.ink, .28); c.lineWidth = 1; c.setLineDash([3, 3]); c.strokeRect(V.X(a), V.Y(d), (b - a) * V.s, (d - c0) * V.s); c.setLineDash([]);
      const r = min(b - a, d - c0) * V.s * .22;
      if (r > 5 && abs(w) > .02 * dx * dy) turnArrow(c, V.X((a + b) / 2), V.Y((c0 + d) / 2), min(r, 22), w > 0, rgbS(w > 0 ? T.good : T.bad, .95), r > 10 ? 2 : 1.4);
    }
    // the outer loop
    c.strokeStyle = rgbS(T.ink); c.lineWidth = 3; c.strokeRect(V.X(X[0]), V.Y(Y[1]), (X[1] - X[0]) * V.s, (Y[1] - Y[0]) * V.s);
    const mids = [[0, Y[0], 1, 0], [X[1], 0, 0, 1], [0, Y[1], -1, 0], [X[0], 0, 0, -1]];
    for (const [x, y, ux, uy] of mids) arrowPx(c, V.X(x) - ux * 7, V.Y(y) + uy * 7, ux * 14, -uy * 14, rgbS(T.ink), 2.4, 10);
    const big = circ(X[0], X[1], Y[0], Y[1]);
    set("s", num(sum, 3)); set("b", num(big, 3)); set("a", num(approx, 3)); set("i", num(big, 3));
    $("#tileNOut").textContent = `${nx} × ${ny}`;
    st.textContent = `${nx * ny} little loop${nx * ny > 1 ? "s" : ""}`;
  }
  onSlide(sl, () => { n = +sl.value; draw(); });
  themeListeners.push(() => { T = tokens(TOK); draw(); });
  new ResizeObserver(draw).observe(cv); draw();
})();

/* ---------- Lesson 33: divergence and curl probes ---------- */
const PROBE = {
  fount: { F: (x, y) => [.6 * x, .6 * y], div: () => 1.2, curl: () => 0, tex: String.raw`\langle 0.6x,\ 0.6y\rangle` },
  drain: { F: (x, y) => [-.6 * x, -.6 * y], div: () => -1.2, curl: () => 0, tex: String.raw`\langle -0.6x,\ -0.6y\rangle` },
  whirl: { F: (x, y) => [-.6 * y, .6 * x], div: () => 0, curl: () => 1.2, tex: String.raw`\langle -0.6y,\ 0.6x\rangle` },
  speed: { F: (x, y) => [.5 * exp(x / 2.5), 0], div: x => .2 * exp(x / 2.5), curl: () => 0, tex: String.raw`\langle 0.5e^{x/2.5},\ 0\rangle` },
  saddle: { F: (x, y) => [.5 * x, -.5 * y], div: () => 0, curl: () => 0, tex: String.raw`\langle 0.5x,\ -0.5y\rangle` },
  river: { F: (x, y) => [1 - .16 * y * y, 0], div: () => 0, curl: (x, y) => .32 * y, tex: String.raw`\langle 1-0.16y^2,\ 0\rangle` },
  vortex: { F: (x, y) => { const r2 = x * x + y * y; return r2 < .02 ? null : [-.6 * y / r2, .6 * x / r2]; }, div: () => 0, curl: (x, y) => (x * x + y * y < .02 ? NaN : 0), tex: String.raw`\tfrac{0.6}{x^2+y^2}\langle -y,\ x\rangle` },
  hill: { F: (x, y) => [1.2 * cos(x) * cos(.8 * y), -.96 * sin(x) * sin(.8 * y)], div: (x, y) => -1.2 * sin(x) * cos(.8 * y) - .768 * sin(x) * cos(.8 * y), curl: () => 0, tex: String.raw`\nabla(1.2\sin x\cos 0.8y)` }
};
function probeLab(pre, mode, first) {
  const cv = $(`#${pre}Cv`), st = $(`#${pre}Status`), specks = new Specks(200), RAD = .5;
  const items = mode === "div"
    ? [["F", String.raw`\mathbf F`], ["at", String.raw`\mathbf F\text{ at the probe}`], ["q", String.raw`\operatorname{div}\mathbf F\text{ at the probe}`], ["m", String.raw`\text{net outflow} \div \text{area}`]]
    : [["F", String.raw`\mathbf F`], ["at", String.raw`\mathbf F\text{ at the probe}`], ["q", String.raw`\operatorname{curl}\text{ at the probe}`], ["m", String.raw`\text{circulation} \div \text{area}`]];
  const set = readBox($(`#${pre}Reads`), items);
  let key = first, C = [1.2, .7], T = tokens(TOK), V = null, ks = 1, ang = 0, vmax = 1, heatImg = null;
  const fld = () => PROBE[key], F = (x, y) => fld().F(x, y), Q = (x, y) => fld()[mode](x, y);
  function heatCache(W, H) {
    const o = document.createElement("canvas"), s = 8; o.width = Math.ceil(W / s); o.height = Math.ceil(H / s);
    const c = o.getContext("2d"); vmax = 1e-9; const vals = [];
    for (let i = 0; i < o.width; i++) for (let j = 0; j < o.height; j++) { const [x, y] = V.inv(i * s + s / 2, j * s + s / 2), v = Q(x, y); vals.push([i, j, v]); if (isFinite(v)) vmax = max(vmax, abs(v)); }
    vmax = max(vmax, .6);
    for (const [i, j, v] of vals) { if (!isFinite(v)) continue; c.fillStyle = heat(T, v, vmax, .3); c.fillRect(i, j, 1, 1); }
    return { img: o, s, W, H, key, T };
  }
  function measure() {
    const N = 96; let out = 0, cir = 0;
    for (let i = 0; i < N; i++) {
      const t = (i + .5) / N * TAU, f = F(C[0] + RAD * cos(t), C[1] + RAD * sin(t)) || [0, 0];
      out += (f[0] * cos(t) + f[1] * sin(t)) * RAD * TAU / N; cir += (-f[0] * sin(t) + f[1] * cos(t)) * RAD * TAU / N;
    }
    return mode === "div" ? out / (PI * RAD * RAD) : cir / (PI * RAD * RAD);
  }
  function draw() {
    const { c, W, H } = canvas2d(cv); V = view(W, H, 2.4);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    if (!heatImg || heatImg.W !== W || heatImg.H !== H || heatImg.key !== key || heatImg.T !== T) heatImg = heatCache(W, H);
    c.imageSmoothingEnabled = true; c.drawImage(heatImg.img, 0, 0, heatImg.img.width * heatImg.s, heatImg.img.height * heatImg.s);
    gridAxes(c, V, T);
    const { k } = fieldArrows(c, V, F, T, { sp: .5, a: .45, lw: 1.1, cap: key === "vortex" ? .35 : 0 });
    specks.draw(c, V, rgbS(T.ink, .6));
    if (key === "vortex") { c.fillStyle = rgbS(T.ink); c.beginPath(); c.arc(V.X(0), V.Y(0), 4, 0, TAU); c.fill(); }
    // the probe
    const px = V.X(C[0]), py = V.Y(C[1]), rp = RAD * V.s;
    c.fillStyle = rgbS(T.surface, .35); c.beginPath(); c.arc(px, py, rp, 0, TAU); c.fill();
    c.strokeStyle = rgbS(T.ink, .85); c.lineWidth = 2; c.beginPath(); c.arc(px, py, rp, 0, TAU); c.stroke();
    const kk = min(k * 2.4, 46 / max(.3, fastest({ x0: C[0] - RAD, x1: C[0] + RAD, y0: C[1] - RAD, y1: C[1] + RAD }, F)));
    for (let i = 0; i < 16; i++) {
      const t = i / 16 * TAU, x = C[0] + RAD * cos(t), y = C[1] + RAD * sin(t), f = F(x, y); if (!f) continue;
      if (mode === "div") { const d = f[0] * cos(t) + f[1] * sin(t); arrowPx(c, V.X(x), V.Y(y), cos(t) * d * kk, -sin(t) * d * kk, rgbS(d >= 0 ? T.good : T.bad), 2.2, 7); }
      else { const d = -f[0] * sin(t) + f[1] * cos(t); arrowPx(c, V.X(x), V.Y(y), -sin(t) * d * kk, -cos(t) * d * kk, rgbS(d >= 0 ? T.good : T.bad), 2.2, 7); }
    }
    if (mode === "curl") {   // the paddle wheel
      c.save(); c.translate(px, py); c.rotate(-ang); c.strokeStyle = rgbS(T.ink); c.lineWidth = 4; c.lineCap = "round";
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * rp * .78, sin(a) * rp * .78); c.stroke(); }
      c.fillStyle = rgbS(T.cursor); c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); c.restore();
    } else { c.fillStyle = rgbS(T.cursor); c.beginPath(); c.arc(px, py, 4.5, 0, TAU); c.fill(); }
    c.font = `11px ${MONO}`; c.fillStyle = rgbS(T.muted); c.textAlign = "left"; c.fillText("drag the probe", 10, H - 10);
  }
  function reads() {
    const f = F(...C), q = Q(...C), m = measure();
    set("F", fld().tex, true);
    set("at", f ? `⟨${minus(num(f[0]))}, ${minus(num(f[1]))}⟩` : "undefined");
    set("q", isFinite(q) ? minus(num(q)) : "undefined");
    set("m", minus(num(m)));
    st.textContent = !isFinite(q) ? "at the hole" : mode === "div" ? (q > .02 ? "source: more flows out" : q < -.02 ? "sink: more flows in" : "balanced: in = out") : (q > .02 ? "spins counterclockwise" : q < -.02 ? "spins clockwise" : "no spin");
  }
  drag(cv, (px, py) => { const p = V.inv(px, py); C = [clamp(p[0], V.x0 + RAD, V.x1 - RAD), clamp(p[1], V.y0 + RAD, V.y1 - RAD)]; reads(); draw(); return true; },
    (px, py) => { const p = V.inv(px, py); C = [clamp(p[0], V.x0 + RAD, V.x1 - RAD), clamp(p[1], V.y0 + RAD, V.y1 - RAD)]; reads(); draw(); });
  seg(`#${pre}Seg`, k => { key = k; ks = 1.2 / fastest(V, (x, y) => { const f = F(x, y); return f && hypot(...f) < 3 ? f : null; }); specks.fill(V); reads(); draw(); });
  themeListeners.push(() => { T = tokens(TOK); draw(); });
  new ResizeObserver(() => { draw(); if (!specks.p.length) specks.fill(V); }).observe(cv);
  draw(); ks = 1.2 / fastest(V, (x, y) => { const f = F(x, y); return f && hypot(...f) < 3 ? f : null; }); specks.fill(V); reads(); draw();
  whenVisible(cv, dt => { specks.step(dt, (x, y) => F(x, y) || [0, 0], ks, V); const q = Q(...C); if (isFinite(q)) ang += q / 2 * dt * 2.2; draw(); });
}
probeLab("div", "div", "fount");
probeLab("curl", "curl", "whirl");

/* ---------- Lesson 34: wrap a flat grid into a surface ---------- */
(function surfaces() {
  const cv = $("#surfCv"), dom = $("#surfDom"), su = $("#surfU"), sv = $("#surfV"), flipB = $("#surfFlip"), st = $("#surfStatus");
  const set = readBox($("#surfReads"), [["r", String.raw`\mathbf r(u,v)`], ["tu", String.raw`\mathbf t_u`], ["tv", String.raw`\mathbf t_v`], ["s", String.raw`\|\mathbf t_u\times\mathbf t_v\|`], ["p", String.raw`\text{patch} \approx \|\mathbf t_u\times\mathbf t_v\|\,\Delta u\,\Delta v`], ["A", String.raw`\text{total area}`]]);
  const SURF = {
    plane: { r: (u, v) => [u, v, .35 * u - .25 * v + .2], U: [-1.4, 1.4], V: [-1.2, 1.2], tex: String.raw`\langle u,\ v,\ 0.2+0.35u-0.25v\rangle`, dom: String.raw`-1.4\le u\le1.4,\ -1.2\le v\le1.2`, uL: "u", vL: "v" },
    cyl: { r: (u, v) => [cos(u), sin(u), v], U: [0, TAU], V: [-1, 1], tex: String.raw`\langle \cos u,\ \sin u,\ v\rangle`, dom: String.raw`0\le u\le2\pi,\ -1\le v\le1`, uL: "u", vL: "v" },
    cone: { r: (u, v) => [u * cos(v), u * sin(v), u - .7], U: [0, 1.4], V: [0, TAU], tex: String.raw`\langle u\cos v,\ u\sin v,\ u\rangle`, dom: String.raw`0\le u\le1.4,\ 0\le v\le2\pi`, uL: "u", vL: "v" },
    para: { r: (u, v) => [u * cos(v), u * sin(v), u * u - .7], U: [0, 1.2], V: [0, TAU], tex: String.raw`\langle u\cos v,\ u\sin v,\ u^2\rangle`, dom: String.raw`0\le u\le1.2,\ 0\le v\le2\pi`, uL: "u", vL: "v" },
    sphere: { r: (u, v) => [1.2 * sin(u) * cos(v), 1.2 * sin(u) * sin(v), 1.2 * cos(u)], U: [0, PI], V: [0, TAU], tex: String.raw`\langle 1.2\cos\theta\sin\phi,\ 1.2\sin\theta\sin\phi,\ 1.2\cos\phi\rangle`, dom: String.raw`u=\phi\in[0,\pi],\ v=\theta\in[0,2\pi]`, uL: "φ", vL: "θ" },
    mobius: { r: (u, v) => { const w = 1.1 + v / 2 * cos(u / 2); return [w * cos(u), w * sin(u), v / 2 * sin(u / 2)]; }, U: [0, TAU], V: [-.8, .8], tex: String.raw`\langle (1.1+\tfrac v2\cos\tfrac u2)\cos u,\ (1.1+\tfrac v2\cos\tfrac u2)\sin u,\ \tfrac v2\sin\tfrac u2\rangle`, dom: String.raw`0\le u\le2\pi,\ -0.8\le v\le0.8`, uL: "u", vL: "v" }
  };
  const NU = 12, NV = 8;
  let key = "plane", fu = +su.value, fvv = +sv.value, flip = false, T = tokens(TOK), yaw0 = -2.2, yaw = yaw0, pitch = .5, hold = 0, dragS = null, clock = 0, area = 0;
  const S = () => SURF[key];
  const uv = () => [lerp(S().U[0], S().U[1], fu), lerp(S().V[0], S().V[1], fvv)];
  const partial = (u, v) => {
    const r = S().r, e = 1e-4, a = r(u + e, v), b = r(u - e, v), c = r(u, v + e), d = r(u, v - e);
    return [a.map((x, i) => (x - b[i]) / (2 * e)), c.map((x, i) => (x - d[i]) / (2 * e))];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => hypot(a[0], a[1], a[2]);
  function totalArea() {
    const s = S(), n = 90, m = 60, du = (s.U[1] - s.U[0]) / n, dv = (s.V[1] - s.V[0]) / m; let A = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [a, b] = partial(s.U[0] + (i + .5) * du, s.V[0] + (j + .5) * dv); A += len(cross(a, b)) * du * dv; }
    return A;
  }
  const rock = reduce ? 0 : .35, sway = () => rock * sin(clock * .3);
  function draw() {
    const { c, W, H } = canvas2d(cv), s = S(), sc = min(W, H) / 3.5, ox = W / 2, oy = H / 2 + 6;
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), D = [cy * cp, sy * cp, sp];
    const P = p => [ox + sc * (-sy * p[0] + cy * p[1]), oy - sc * (-sp * cy * p[0] - sp * sy * p[1] + cp * p[2])], dep = p => p[0] * D[0] + p[1] * D[1] + p[2] * D[2];
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    // a faint floor grid and axes for orientation
    c.lineWidth = 1; c.strokeStyle = rgbS(T.grid);
    for (let i = -2; i <= 2; i++) { const a = P([i * .7, -1.4, -1.25]), b = P([i * .7, 1.4, -1.25]), e = P([-1.4, i * .7, -1.25]), f = P([1.4, i * .7, -1.25]); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.moveTo(...e); c.lineTo(...f); c.stroke(); }
    // the surface: small quads painted far to near
    const quads = [], gu = 30, gv = 20, [U0, U1] = s.U, [V0, V1] = s.V, L = [-.4, -.5, .77];
    for (let i = 0; i < gu; i++) for (let j = 0; j < gv; j++) {
      const u0 = lerp(U0, U1, i / gu), u1 = lerp(U0, U1, (i + 1) / gu), v0 = lerp(V0, V1, j / gv), v1 = lerp(V0, V1, (j + 1) / gv);
      const p = [s.r(u0, v0), s.r(u1, v0), s.r(u1, v1), s.r(u0, v1)], m = s.r((u0 + u1) / 2, (v0 + v1) / 2), [a, b] = partial((u0 + u1) / 2, (v0 + v1) / 2), n = cross(a, b), nl = len(n) || 1;
      quads.push({ p, d: dep(m), lit: abs((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl) });
    }
    quads.sort((a, b) => a.d - b.d);
    for (const q of quads) {
      const col = lerpC(T.surface_2, T.accent, .35 + .5 * q.lit);
      c.fillStyle = rgbS(col, .72); c.beginPath(); q.p.forEach((p, i) => { const r = P(p); i ? c.lineTo(...r) : c.moveTo(...r); }); c.closePath(); c.fill();
    }
    // grid curves
    c.strokeStyle = rgbS(T.ink, .32); c.lineWidth = 1;
    for (let i = 0; i <= NU; i++) { const u = lerp(U0, U1, i / NU); c.beginPath(); for (let j = 0; j <= 40; j++) { const r = P(s.r(u, lerp(V0, V1, j / 40))); j ? c.lineTo(...r) : c.moveTo(...r); } c.stroke(); }
    for (let j = 0; j <= NV; j++) { const v = lerp(V0, V1, j / NV); c.beginPath(); for (let i = 0; i <= 60; i++) { const r = P(s.r(lerp(U0, U1, i / 60), v)); i ? c.lineTo(...r) : c.moveTo(...r); } c.stroke(); }
    // the patch: one grid cell after wrapping
    const [u, v] = uv(), du = (U1 - U0) / NU, dv = (V1 - V0) / NV, ua = clamp(u - du / 2, U0, U1 - du), va = clamp(v - dv / 2, V0, V1 - dv);
    c.fillStyle = rgbS(T.glow, .55); c.strokeStyle = rgbS(T.glow); c.lineWidth = 1.5; c.beginPath();
    const edge = [];
    for (let i = 0; i <= 8; i++) edge.push(s.r(ua + du * i / 8, va));
    for (let i = 0; i <= 8; i++) edge.push(s.r(ua + du, va + dv * i / 8));
    for (let i = 8; i >= 0; i--) edge.push(s.r(ua + du * i / 8, va + dv));
    for (let i = 8; i >= 0; i--) edge.push(s.r(ua, va + dv * i / 8));
    edge.forEach((p, i) => { const r = P(p); i ? c.lineTo(...r) : c.moveTo(...r); }); c.closePath(); c.fill(); c.stroke();
    // the point, its tangent vectors and its normal
    const p0 = s.r(u, v), [tu, tv] = partial(u, v), n = cross(tu, tv), nl = len(n), q0 = P(p0);
    const arrow3 = (vec, col, w = 3) => {
      const B = P([p0[0] + vec[0], p0[1] + vec[1], p0[2] + vec[2]]), dx = B[0] - q0[0], dy = B[1] - q0[1];
      arrowPx(c, q0[0], q0[1], dx, dy, col, w, 11);
    };
    const capL = (vec, f) => { const L = len(vec) * f, g = L > .9 ? .9 / L : 1; return vec.map(x => x * f * g); };
    arrow3(capL(tu, du * 1.6), rgbS(T.s1)); arrow3(capL(tv, dv * 1.6), rgbS(T.s2));
    if (nl > 1e-6) arrow3(n.map(x => x / nl * .75 * (flip ? -1 : 1)), rgbS(T.glow), 3.4);
    c.fillStyle = rgbS(T.cursor); c.strokeStyle = rgbS(T.plot); c.lineWidth = 2; c.beginPath(); c.arc(q0[0], q0[1], 5.5, 0, TAU); c.fill(); c.stroke();
    c.font = `11px ${MONO}`; c.fillStyle = rgbS(T.muted); c.textAlign = "left"; c.fillText("drag to turn", 10, H - 10);
    drawDom(u, v, ua, va, du, dv);
    // readouts
    const f3 = a => `⟨${a.map(x => minus(num(x))).join(", ")}⟩`;
    set("r", f3(p0)); set("tu", f3(tu)); set("tv", f3(tv)); set("s", minus(num(nl, 3)));
    set("p", minus(num(nl * du * dv, 3))); set("A", minus(num(area, 3)));
    $("#surfUOut").textContent = `${s.uL} = ${minus(num(u))}`; $("#surfVOut").textContent = `${s.vL} = ${minus(num(v))}`;
    st.textContent = nl < 1e-3 ? "stretch factor 0: no tangent plane here" : key === "mobius" ? "slide u end to end and watch the normal" : "";
  }
  function drawDom(u, v, ua, va, du, dv) {
    const { c, W, H } = canvas2d(dom), s = S(), m = 22, X = x => m + (x - s.U[0]) / (s.U[1] - s.U[0]) * (W - 2 * m), Y = y => H - m - (y - s.V[0]) / (s.V[1] - s.V[0]) * (H - 2 * m);
    c.fillStyle = rgbS(T.plot); c.fillRect(0, 0, W, H);
    c.fillStyle = rgbS(T.accent, .14); c.fillRect(X(s.U[0]), Y(s.V[1]), X(s.U[1]) - X(s.U[0]), Y(s.V[0]) - Y(s.V[1]));
    c.strokeStyle = rgbS(T.ink, .3); c.lineWidth = 1;
    for (let i = 0; i <= NU; i++) { const x = X(lerp(s.U[0], s.U[1], i / NU)); c.beginPath(); c.moveTo(x, Y(s.V[0])); c.lineTo(x, Y(s.V[1])); c.stroke(); }
    for (let j = 0; j <= NV; j++) { const y = Y(lerp(s.V[0], s.V[1], j / NV)); c.beginPath(); c.moveTo(X(s.U[0]), y); c.lineTo(X(s.U[1]), y); c.stroke(); }
    c.fillStyle = rgbS(T.glow, .6); c.fillRect(X(ua), Y(va + dv), X(ua + du) - X(ua), Y(va) - Y(va + dv));
    arrowPx(c, X(u), Y(v), 22, 0, rgbS(T.s1), 2.4, 8); arrowPx(c, X(u), Y(v), 0, -22, rgbS(T.s2), 2.4, 8);
    c.fillStyle = rgbS(T.cursor); c.beginPath(); c.arc(X(u), Y(v), 4.5, 0, TAU); c.fill();
    c.font = `11px ${MONO}`; c.fillStyle = rgbS(T.muted); c.textAlign = "center"; c.fillText(s.uL, W / 2, H - 5); c.textAlign = "left"; c.fillText(s.vL, 4, H / 2);
  }
  function pick(k) { key = k; area = totalArea(); tex($("#surfEq"), String.raw`\begin{gathered}\mathbf r=` + S().tex + String.raw`\\[4pt]` + S().dom + String.raw`\end{gathered}`, true); draw(); }
  seg("#surfSeg", pick);
  onSlide(su, () => { fu = +su.value; draw(); }); onSlide(sv, () => { fvv = +sv.value; draw(); });
  flipB.addEventListener("click", () => { flip = !flip; flipB.setAttribute("aria-pressed", String(flip)); flipB.textContent = flip ? "Use tu × tv" : "Flip the normal"; draw(); });
  cv.addEventListener("pointerdown", e => { dragS = { x: e.clientX, y: e.clientY, yaw, pitch }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener("pointermove", e => { if (!dragS) return; yaw = dragS.yaw - (e.clientX - dragS.x) * .01; pitch = clamp(dragS.pitch + (e.clientY - dragS.y) * .007, -1.2, 1.5); yaw0 = yaw - sway(); hold = performance.now() + 6000; draw(); });
  const end = () => { dragS = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.style.touchAction = "none";
  cv.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") yaw -= .12; else if (e.key === "ArrowRight") yaw += .12; else if (e.key === "ArrowUp") pitch = clamp(pitch + .08, -1.2, 1.5); else if (e.key === "ArrowDown") pitch = clamp(pitch - .08, -1.2, 1.5); else return;
    e.preventDefault(); yaw0 = yaw - sway(); hold = performance.now() + 6000; draw();
  });
  themeListeners.push(() => { T = tokens(TOK); draw(); });
  new ResizeObserver(draw).observe(cv); new ResizeObserver(draw).observe(dom);
  pick("plane");
  whenVisible(cv, dt => { if (!dragS && performance.now() > hold) { clock += dt; yaw = yaw0 + sway(); draw(); } });
})();
