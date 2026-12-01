/* ---------- Lesson 32 scenes: Green's theorem ---------- */

/* small arrows at each side's midpoint showing which way the loop runs */
function sideTicks(k, n, V, o = {}) {
  const names = V.map((p, i) => {
    const q = V[(i + 1) % V.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], s = o.s ?? .3;
    k.arrow(n + i, { c: o.c || "ink", r: o.r ?? .02 }).set([m[0] - d[0] * s, m[1] - d[1] * s, .03], [m[0] + d[0] * s, m[1] + d[1] * s, .03]);
    return n + i;
  });
  k.alias(n, names.join(" "));
}
/* points along a polygon's edges, each with its outward normal (polygon listed counterclockwise) */
function edgeNormals(V, per = 2) {
  const out = [];
  V.forEach((p, i) => {
    const q = V[(i + 1) % V.length], L = hypot(q[0] - p[0], q[1] - p[1]), nrm = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
    for (let j = 1; j <= per; j++) { const f = j / (per + 1); out.push({ p: [lerp(p[0], q[0], f), lerp(p[1], q[1], f), .03], n: nrm }); }
  });
  return out;
}

S["ex32-1"] = (() => {
  const V = [[1, 1], [4, 1], [4, 5], [1, 5]], walk = polyWalk(V), F = (x, y) => [x * x * y, y - 3], px = [1.6, 2.5, 3.4];
  return {
    cam: { y: -1.95, p: .5, d: 4.4, at: [2.5, 3, -.6] },
    P: { t: 0, w: 0, s: 4 },
    build(k) {
      k.scale(.32, .32, .32, [2.5, 3, 0]);
      k.grid("grid", [0, 5, 1], [0, 6, 1], 0, { o: .2 });
      k.axes("axes", [-.3, 5.6], [-.3, 6.6], null);
      floorField(k, "fld", F, [.5, 4.5, .5], [.5, 5.5, .5], { c: "s1", r: .009, pow: .6, o: .7 });
      k.tube("loop", closed(V), { c: "ink", r: .016 });
      sideTicks(k, "ticks", V);
      k.dot("bd", { c: "cursor", r: .07 });
      px.forEach((x, i) => paddle(k, "pd" + i, [x, 3, 0], .11, { c: "bad" }));
      k.alias("pds", "pd0 pd1 pd2");
      k.surf("sp", (u, v) => [u, v, -u * u / 8], [1, 4, 30], [1, 5, 4], { c: "bad", o: .28 });
      k.surf("fill", (u, v) => [u, v, -u * u / 8], [0, 1, 30], [1, 5, 4], { c: "bad", o: .78 });
      k.curt("wall", 2, { c: "bad", o: .9 });
      k.flat("reg", V, .004, { c: "accent", o: .16 });
      const at = [0, 6.4, 0];
      k.label("LPQ", at, tx`P=x^2y,\ \ Q=y-3`, { line: false });
      k.label("Lc", [4, 1, -2], tx`Q_x-P_y=-x^2`, { c: "bad", dx: 80, dy: 10 });
      k.label("Li", at, tx`\displaystyle\int_1^4\!\!\int_1^5 -x^2\,dy\,dx`, { line: false });
      k.label("Lin", at, tx`\displaystyle\int_1^4 -4x^2\,dx`, { line: false });
      k.label("Ans", [4, 3, -2], tx`\oint_C=-84`, { c: "glow", dx: 80, dy: 10 });
    },
    update(P, k) {
      k.o.bd.at(walk(P.t).p);
      px.forEach((x, i) => k.o["pd" + i].spin(-x * x * 2.2 * P.w));
      if (k._s !== P.s) {
        k._s = P.s; const s = P.s;
        k.o.fill.map((u, v) => { const x = lerp(1, s, u); return [x, v, -x * x / 8]; });
        k.o.wall.set([[s, 1, 0, -s * s / 8], [s, 5, 0, -s * s / 8]]);
      }
    },
    steps: [
      { cap: tx`Walk the rectangle counterclockwise: four sides, four line integrals. \(P=x^2y\) goes with \(dx\) and \(Q=y-3\) with \(dy\).`, add: "grid axes fld loop ticks bd LPQ", from: { t: 0 }, set: { t: 1 }, dur: 3.2 },
      { cap: tx`The spin density is \(Q_x-P_y=-x^2\). The wheels turn clockwise, faster to the right. The red sheet hangs \(x^2\) below the floor, at \(\tfrac18\) scale.`, drop: "LPQ", add: "pds sp Lc", from: { w: 0 }, set: { w: 1 }, dur: 3 },
      { cap: tx`Green's theorem swaps the four line integrals for one double integral of \(-x^2\) over the shaded rectangle.`, drop: "Lc", add: "reg Li" },
      { cap: tx`Integrate in \(y\) first. Each slice is a wall 4 wide and \(x^2\) deep. Sweep it from \(x=1\) to \(x=4\).`, drop: "Li pds", add: "fill wall Lin", from: { s: 1.001 }, set: { s: 4 }, dur: 3.2 },
      { cap: tx`\(-\tfrac43(64-1)=-84\). The filled volume below the floor is the circulation.`, drop: "Lin", add: "Ans" }
    ]
  };
})();

S["ex32-2"] = (() => {
  const F = (x, y) => [5 * x - 5 * y - 9, -2 * x - y * y + y - 1], H = .75;
  const spots = [[0, 0], [.55, 0], [-.55, 0], [0, .55], [0, -.55]];
  const cw = t => [cos(-t), sin(-t), 0];
  return {
    cam: { y: -1.75, p: .62, d: 5.3, at: [0, 0, 0] },
    P: { t: 0, w: 0 },
    build(k) {
      k.scale(.85, .85, .85, [0, 0, 0]);
      k.grid("grid", [-1.5, 1.5, .5], [-1.5, 1.5, .5], 0, { o: .2 });
      k.axes("axes", [-1.6, 1.7], [-1.6, 1.7], null);
      floorField(k, "fld", F, [-1.5, 1.5, .375], [-1.5, 1.5, .375], { c: "s1", r: .008, pow: .6, o: .65 });
      k.tube("ring", ringPts([0, 0], 1, .01), { c: "ink", r: .014 });
      const tk = [0, 1, 2, 3].map(i => { const a = PI / 4 + i * PI / 2, p = [cos(a), sin(a)], d = [sin(a), -cos(a)]; k.arrow("tk" + i, { c: "ink", r: .018 }).set([p[0] - d[0] * .14, p[1] - d[1] * .14, .03], [p[0] + d[0] * .14, p[1] + d[1] * .14, .03]); return "tk" + i; });
      k.alias("ticks", tk.join(" "));
      k.dot("bd", { c: "cursor", r: .06 });
      spots.forEach((p, i) => paddle(k, "pd" + i, [p[0], p[1], 0], .13, { c: "good" }));
      k.alias("pds", spots.map((p, i) => "pd" + i).join(" "));
      k.surf("upT", (u, v) => [u * cos(v), u * sin(v), H], [0, 1, 6], [0, TAU, 48], { c: "good", o: .55 });
      k.surf("upW", (u, v) => [cos(v), sin(v), u * H], [0, 1, 2], [0, TAU, 48], { c: "good", o: .4 });
      k.surf("dnT", (u, v) => [u * cos(v), u * sin(v), -H], [0, 1, 6], [0, TAU, 48], { c: "bad", o: .55 });
      k.surf("dnW", (u, v) => [cos(v), sin(v), -u * H], [0, 1, 2], [0, TAU, 48], { c: "bad", o: .4 });
      k.alias("up", "upT upW"); k.alias("dn", "dnT dnW");
      const at = [-1.5, 1.6, 0];
      k.label("LPQ", at, tx`P=5x-5y-9,\ \ Q=-2x-y^2+y-1`, { line: false });
      k.label("Lc", at, tx`Q_x-P_y=-2-(-5)=3`, { c: "good", line: false });
      k.label("Lv", [0, 0, H], tx`\iint 3\,dA=3\pi`, { c: "good", dx: 120, dy: -40 });
      k.label("Lf", [0, 0, -H], tx`\text{clockwise: flip the sign}`, { c: "bad", dx: 130, dy: 30 });
      k.label("Ans", [0, 0, -H], tx`\oint_C=-3\pi\approx-9.42`, { c: "glow", dx: 130, dy: 30 });
    },
    update(P, k) {
      k.o.bd.at(cw(P.t));
      spots.forEach((p, i) => k.o["pd" + i].spin(6 * P.w));
    },
    steps: [
      { cap: tx`The bead walks the unit circle clockwise, which is backwards for Green's theorem. Keep that for the end.`, add: "grid axes fld ring ticks bd LPQ", from: { t: 0 }, set: { t: TAU }, dur: 3.6 },
      { cap: tx`\(Q_x-P_y=-2-(-5)=3\) at every point, so every paddle wheel spins counterclockwise at the same rate.`, drop: "LPQ", add: "pds Lc", from: { w: 0 }, set: { w: 1 }, dur: 3 },
      { cap: tx`Counterclockwise, Green gives \(\iint 3\,dA\): a slab 3 tall (drawn at \(\tfrac14\)) over the disk, with volume \(3\pi\).`, drop: "Lc", add: "up Lv" },
      { cap: tx`The loop really runs clockwise. Reversing every \(d\mathbf r\) flips the slab below the floor.`, drop: "up Lv", add: "dn Lf", from: { t: 0 }, set: { t: TAU }, dur: 3 },
      { cap: tx`\(-3\pi\approx-9.42\). The field spins counterclockwise, and the loop walks against it.`, drop: "Lf", add: "Ans" }
    ]
  };
})();

S["ex32-3"] = (() => {
  const V = [[-2, -5], [-1, -5], [-1, -1], [-2, -1]], F = (x, y) => [-9 * x + y ** 3, -6 * x ** 3 + y];
  const cwV = [[-2, -1], [-1, -1], [-1, -5], [-2, -5]], walk = polyWalk(cwV), N = edgeNormals(V, 2);
  return {
    cam: { y: .32, p: .78, d: 3.9, at: [-1.5, -3, -.3] },
    P: { f: 1, t: 0 },
    build(k) {
      k.scale(.38, .38, .38, [-1.5, -3, 0]);
      k.grid("grid", [-3, 0, .5], [-6, 0, .5], 0, { o: .2 });
      floorField(k, "fld", F, [-3, 0, .5], [-6, 0, .5], { c: "s1", r: .008, pow: .45, o: .6 });
      k.tube("loop", closed(V), { c: "ink", r: .016 });
      k.block("slab", { c: "bad", o: .45 }).set([-2, -5, -.8], [-1, -1, 0]);
      arrows(k, "nrm", N.map(e => e.p), p => [0, 0, 0], { c: "good", r: .016 });
      k.dot("bd", { c: "cursor", r: .06 }); k.arrow("Nb", { c: "good", r: .02 });
      const at = [-3, -6, 0];
      k.label("Ld", [-1, -3, -.8], tx`P_x+Q_y=-9+1=-8`, { c: "bad", dx: 60, dy: 40 });
      k.label("Lv", [-1, -3, -.8], tx`\text{outward flux}=-8\cdot4`, { c: "bad", dx: 60, dy: 40 });
      k.label("Lin", () => walk(k.P.t).p, tx`\mathbf N\ \text{on the right points in}`, { c: "good", dx: 90, dy: -40 });
      k.label("Ans", [-1, -3, -.8], tx`\text{flux}=32`, { c: "glow", dx: 60, dy: 40 });
    },
    update(P, k) {
      if (k._f !== P.f) { k._f = P.f; k.o.nrm.set(p => { const e = N.find(q => q.p === p); return [e.n[0] * .55 * P.f, e.n[1] * .55 * P.f, 0]; }); }
      const w = walk(P.t), r = [w.d[1], -w.d[0]];
      k.o.bd.at(w.p); aset(k.o.Nb, w.p, [w.p[0] + r[0] * .55, w.p[1] + r[1] * .55, w.p[2]]);
    },
    steps: [
      { cap: tx`\(P_x+Q_y=-9+1=-8\) everywhere, so the fluid drains at every point. The red slab hangs 8 deep, at \(\tfrac1{10}\) scale.`, add: "grid fld loop slab Ld" },
      { cap: tx`Counterclockwise, the normals point out, and the outward flux is the slab's volume: \(-8\) times the area, 4.`, drop: "Ld", add: "nrm Lv", set: { f: 1 } },
      { cap: tx`The loop really runs clockwise. The normal on the right of travel points into the region, so the sign flips.`, drop: "Lv", add: "bd Nb Lin", from: { f: 1, t: 0 }, set: { f: -1, t: 1 }, win: { f: [0, .4] }, dur: 3.6 },
      { cap: tx`Flux \(=32\) with the right-hand normal. The outward flux is \(-32\). Either way, fluid crosses the edge inward.`, drop: "Lin", add: "Ans" }
    ]
  };
})();

S["ex32-4"] = (() => {
  const V = [[0, 0], [8, 0], [0, 7]], F = (x, y) => [9 * x * x - x - 4 * y - 4, 8 * x * x + 8 * x + 4 * y + 6], N = edgeNormals(V, 3);
  const top = x => (18 * x + 3) / 60, yt = x => 7 - 7 * x / 8;
  return {
    cam: { y: -1.8, p: .38, d: 5.3, at: [3.4, 2.8, .8] },
    P: { s: 8, f: 1 },
    build(k) {
      k.scale(.22, .22, .42, [3.4, 2.8, 0]);
      k.grid("grid", [0, 8, 1], [0, 7, 1], 0, { o: .2 });
      k.axes("axes", [-.3, 9], [-.3, 8], null);
      floorField(k, "fld", F, [.5, 8, 1], [.5, 7, 1], { c: "s1", r: .009, pow: .5, o: .4 });
      k.tube("tri", closed(V), { c: "ink", r: .02 });
      k.surf("top", (u, v) => { const x = 8 * u; return [x, v * yt(x), top(x)]; }, [0, 1, 24], [0, 1, 6], { c: "s3", o: .3 });
      k.surf("fill", (u, v) => { const x = 8 * u; return [x, v * yt(x), top(x)]; }, [0, 1, 24], [0, 1, 6], { c: "s3", o: .8 });
      k.curt("wall", 2, { c: "glow", o: .9 });
      k.tube("slant", [[8, 0, .02], [0, 7, .02]], { c: "glow", r: .03 });
      k.seg("strip", { c: "ink", r: .03 }).set([4, 0, .02], [4, 3.5, .02]);
      arrows(k, "nrm", N.map(e => e.p), () => [0, 0, 0], { c: "good", r: .022 });
      const at = [-.5, 7.8, 0];
      k.label("Ld", [8, 0, top(8)], tx`P_x+Q_y=18x+3`, { c: "s3", dx: 60, dy: -20 });
      k.label("Ly", [4, 3.5, 0], tx`y=7-\tfrac78x`, { c: "glow", dx: 60, dy: -30 });
      k.label("Lin", [4, 1.7, top(4)], tx`(18x+3)\left(7-\tfrac78x\right)`, { c: "glow", dx: 90, dy: -50 });
      k.label("Lfl", at, tx`\text{clockwise: flip the sign}`, { c: "good", line: false });
      k.label("Ans", at, tx`\text{flux}=-1428`, { c: "glow", line: false });
    },
    update(P, k) {
      if (k._s !== P.s) {
        k._s = P.s; const s = P.s;
        k.o.fill.map((u, v) => { const x = s * u; return [x, v * yt(x), top(x)]; });
        k.o.wall.set([[s, 0, top(s), 0], [s, yt(s), top(s), 0]]);
      }
      if (k._f !== P.f) { k._f = P.f; k.o.nrm.set(p => { const e = N.find(q => q.p === p); return [e.n[0] * .9 * P.f, e.n[1] * .9 * P.f, 0]; }); }
    },
    steps: [
      { cap: tx`\(P_x+Q_y=18x+3\). The roof's height is the spread at each point, at \(\tfrac1{60}\) scale. It rises toward the right.`, add: "grid axes fld tri top Ld" },
      { cap: tx`The slanted side is \(y=7-\tfrac78x\). At each \(x\), the region runs from \(y=0\) up to that line.`, drop: "Ld", add: "slant strip Ly" },
      { cap: tx`The integrand has no \(y\), so each slice is a rectangle: height \(18x+3\) times width \(7-\tfrac78x\).`, drop: "strip", add: "wall Lin", set: { s: 4 } },
      { cap: tx`Sweep the slice from \(x=0\) to \(8\) for the outward flux. Clockwise turns the right-hand normals inward, which flips the sign.`, drop: "Lin Ly slant", add: "fill nrm Lfl", from: { s: .001, f: 1 }, set: { s: 8, f: -1 }, win: { s: [0, .7], f: [.75, 1] }, dur: 4 },
      { cap: tx`Outward flux 1428, so with the clockwise normal the flux is \(-1428\). The fluid spreads out everywhere inside.`, drop: "Lfl wall", add: "Ans" }
    ]
  };
})();
