/* ---------- Lesson 34 scenes: surface integrals ---------- */

/* grid curves on a parametric surface: lines of constant u and of constant v */
function gridCurves(k, n, r, us, vs, U, V, o = {}) {
  const L = [...us.map(u => rng(V[0], V[1], 40).map(v => r(u, v))), ...vs.map(v => rng(U[0], U[1], 40).map(u => r(u, v)))];
  k.tubes(n, L, { c: o.c || "ink", r: o.r ?? .006, o: o.o ?? .55 });
}
const vadd = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vunit = a => { const m = hypot(...a) || 1; return a.map(v => v / m); };

S["ex34-1"] = (() => {
  const z = (u, v) => 9 + 5 * u - 7 * v, path = t => [.42 * cos(TAU * t), .36 * sin(TAU * t)];
  return {
    cam: { y: 2.3, p: .45, d: 4.4, at: [0, 0, 7.4] },
    P: { t: 0 },
    build(k) {
      k.scale(.95, .95, .05, [0, 0, 8]);
      k.surf("pl", (u, v) => [u, v, z(u, v)], [-.6, .6, 12], [-.6, .6, 12], { c: "s1", o: .55 });
      gridCurves(k, "pg", (u, v) => [u, v, z(u, v) + .05], rng(-.6, .6, 7), rng(-.6, .6, 7), [-.6, .6], [-.6, .6], { c: "s1", o: .7 });
      k.grid("dom", [-.6, .6, .2], [-.6, .6, .2], 0, { o: .5 });
      k.flat("domf", [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]], 0, { c: "accent", o: .15 });
      k.dot("q", { c: "accent", r: .04 }); k.dot("qp", { c: "cursor", r: .05 }); k.seg("lift", { c: "cursor", r: .008 });
      k.label("Lz", [.6, -.6, z(.6, -.6)], tx`z=9+5x-7y`, { c: "s1", dx: 80, dy: -10 });
      k.label("Luv", [.6, .6, 0], tx`x=u,\ \ y=v`, { c: "accent", dx: 70, dy: 16 });
      k.label("Ans", [.6, -.6, z(.6, -.6)], tx`\mathbf r(u,v)=\langle u,\ v,\ 9+5u-7v\rangle`, { c: "glow", dx: 110, dy: 10 });
    },
    update(P, k) {
      const [u, v] = path(P.t);
      k.o.q.at([u, v, 0]); k.o.qp.at([u, v, z(u, v)]); k.o.lift.set([u, v, 0], [u, v, z(u, v)]);
    },
    steps: [
      { cap: tx`Solving for \(z\) turns the plane into a graph, \(z=9+5x-7y\). Heights are squashed here, because the plane is steep.`, add: "pl pg Lz" },
      { cap: tx`Use \(x=u\) and \(y=v\). Each point of the flat \(uv\)-square below lifts straight up to the plane, to the height the equation gives.`, add: "dom domf q qp lift Luv", from: { t: 0 }, set: { t: 1 }, dur: 3.4 },
      { cap: tx`\(\mathbf r(u,v)=\langle u,\,v,\,9+5u-7v\rangle\), for any \(u\) and \(v\).`, drop: "Lz", add: "Ans" }
    ]
  };
})();

S["ex34-2"] = (() => {
  const r = (u, v) => [2 * u * cos(v), 3 * u * sin(v), u * u], U = 1;
  return {
    cam: { y: -2.1, p: .42, d: 6, at: [0, 0, .7] },
    P: { v: 0, z: 0 },
    build(k) {
      k.scale(.4, .4, .55, [0, 0, .7]);
      k.axes("axes", [-2.9, 3.1], [-3.9, 4.1], [0, 2.3]);
      k.surf("full", (u, v) => r(u, v), [0, 1.3, 14], [0, TAU, 48], { c: "muted", o: .16 });
      k.surf("q", (u, v) => r(u, v), [0, 1.3, 14], [0, PI / 2, 16], { c: "s2", o: .85 });
      k.tubes("rf", [.5, 1, 1.3].map(u => rng(0, TAU, 73).map(v => [2 * u * cos(v), 3 * u * sin(v), 0])), { c: "s1", r: .012 });
      k.tubes("rl", [.5, 1, 1.3].map(u => rng(0, TAU, 73).map(v => r(u, v))), { c: "s1", r: .012 });
      k.dot("pt", { c: "cursor", r: .06 });
      const at = [-2.6, 3.6, 2.4];
      k.label("Lxy", at, tx`x=2u\cos v,\ \ y=3u\sin v`, { line: false });
      k.label("Lz", at, tx`\tfrac{x^2}4+\tfrac{y^2}9=u^2=z`, { line: false });
      k.label("Loct", at, tx`x,y\ge0:\ \ 0\le v\le\tfrac\pi2`, { c: "s2", line: false });
      k.label("Ans", at, tx`\langle2u\cos v,\ 3u\sin v,\ u^2\rangle`, { c: "glow", line: false });
    },
    update(P, k) { k.o.pt.at([2 * U * cos(P.v), 3 * U * sin(P.v), P.z * U * U]); },
    steps: [
      { cap: tx`Polar coordinates stretched by 2 in \(x\) and 3 in \(y\). Each fixed \(u\) traces an ellipse. The bead rides the \(u=1\) ellipse.`, add: "axes rf pt Lxy", from: { v: 0, z: 0 }, set: { v: TAU }, dur: 3 },
      { cap: tx`Then \(\tfrac{x^2}4+\tfrac{y^2}9=u^2\), so \(z=u^2\). Each ellipse rises to height \(u^2\), and together they form the paraboloid.`, drop: "rf Lxy", add: "full rl Lz", from: { z: 0 }, set: { z: 1 }, dur: 2.2 },
      { cap: tx`The first octant needs \(x,y\ge0\), so \(\cos v\ge0\) and \(\sin v\ge0\). That leaves a quarter turn of \(v\).`, drop: "Lz", add: "q Loct", from: { v: 0 }, set: { v: PI / 2 }, dur: 2 },
      { cap: tx`\(\langle2u\cos v,\,3u\sin v,\,u^2\rangle\) with \(u\ge0\) and \(0\le v\le\tfrac\pi2\).`, drop: "Loct", add: "Ans" }
    ]
  };
})();

S["ex34-3"] = (() => {
  const a = [-5, -8, 4], b = [-8, 4, -5], r = (u, v) => vadd(a.map(x => x * u), b, v), c0 = r(2.5, 0), N = vcross(a, b), Nh = vunit(N);
  const p = r(2.25, -.5), off = Nh.map(x => -x * .15);
  return {
    cam: { y: -.95, p: -.05, d: 4.4, at: c0 },
    P: { s: 3 },
    build(k) {
      k.scale(.085, .085, .085, c0);
      k.surf("pg", (u, v) => r(u, v), [2, 3, 4], [-1, 1, 8], { c: "accent", o: .3 });
      gridCurves(k, "lines", r, rng(2, 3, 5), rng(-1, 1, 5), [2, 3], [-1, 1], { o: .6 });
      k.surf("fill", (u, v) => r(u, v), [2, 3, 8], [-1, 1, 8], { c: "accent", o: .75 });
      k.arrow("tu", { c: "s1", r: .022 }).set(p, vadd(p, a, .5));
      k.arrow("tv", { c: "s2", r: .022 }).set(p, vadd(p, b, .5));
      k.arrow("N", { c: "glow", r: .024 }).set(p, vadd(p, Nh, 7));
      k.poly("patch", [p, vadd(p, a, .25), vadd(vadd(p, a, .25), b, .5), vadd(p, b, .5)].map(q => vadd(q, off)), { c: "glow", o: .8 });
      k.label("Ltu", vadd(p, a, .5), tx`\mathbf t_u=\langle-5,-8,4\rangle`, { c: "s1", dx: 70, dy: 20 });
      k.label("Ltv", vadd(p, b, .5), tx`\mathbf t_v=\langle-8,4,-5\rangle`, { c: "s2", dx: -70, dy: 20 });
      k.label("LN", vadd(p, Nh, 7), tx`\mathbf t_u\times\mathbf t_v=\langle24,-57,-84\rangle`, { c: "glow", dx: 100, dy: -10 });
      k.label("Llen", vadd(p, a, .25), tx`\|\mathbf t_u\times\mathbf t_v\|=\sqrt{10881}\approx104.3`, { c: "glow", dx: 120, dy: -30 });
      k.label("Ans", c0, tx`2\sqrt{10881}\approx208.62`, { c: "glow", dx: 120, dy: -60 });
    },
    update(P, k) { if (k._s !== P.s) { k._s = P.s; k.o.fill.map((u, v) => r(lerp(2, P.s, (u - 2)), v)); } },
    steps: [
      { cap: tx`Both tangent vectors are constant, so the surface is a flat parallelogram. Blue \(\mathbf t_u\) runs along one set of grid lines, teal \(\mathbf t_v\) along the other.`, add: "pg lines tu tv Ltu Ltv" },
      { cap: tx`Their cross product \(\langle24,-57,-84\rangle\) (orange, drawn shortened) sticks straight out of the surface.`, drop: "Ltu Ltv", add: "N LN" },
      { cap: tx`Its length \(\sqrt{10881}\approx104.3\) is the orange patch's area per unit of \(\Delta u\,\Delta v\). Here every patch stretches by the same amount.`, drop: "LN", add: "patch Llen" },
      { cap: tx`Fill the surface patch by patch over the whole domain, \(2\le u\le3\) and \(-1\le v\le1\), which has area 2.`, drop: "patch Llen", add: "fill", from: { s: 2.001 }, set: { s: 3 }, dur: 3 },
      { cap: tx`\(\int_{-1}^{1}\!\int_2^3\sqrt{10881}\,du\,dv=2\sqrt{10881}\approx208.62\).`, add: "Ans" }
    ]
  };
})();

S["ex34-4"] = (() => {
  const r = (u, v) => [u, 2 * u * u + v * v, 5], f = u => 2 * u + 125, u0 = 1.2;
  const roof = m => (u, v) => [u, 2 * u * u + v * v, 5 + f(u) / 150 * lerp(1, 2 * v, m)];
  return {
    cam: { y: -.2, p: .72, d: 3.8, at: [1, 4.6, 5.3] },
    P: { v: .6, m: 0 },
    build(k) {
      k.scale(.55, .24, .24, [1, 4.5, 5]);
      k.axes("axes", [0, 2.5], [0, 10], null, { at: [0, 0, 5] });
      k.surf("S", r, [0, 2, 24], [0, 1, 12], { c: "accent", o: .45 });
      gridCurves(k, "lines", (u, v) => [u, 2 * u * u + v * v, 5.01], rng(0, 2, 9), rng(0, 1, 5), [0, 2], [0, 1]);
      k.seg("post", { c: "muted", r: .006 }).set([0, 0, 3.6], [0, 0, 5]);
      k.dot("bd", { c: "cursor", r: .05 });
      k.arrow("tu", { c: "s1", r: .02 }); k.arrow("tv", { c: "s2", r: .02 }); k.arrow("N", { c: "glow", r: .022 });
      k.surf("roof", roof(0), [0, 2, 24], [0, 1, 12], { c: "s3", o: .45 });
      const at = [0, 9.5, 8.6];
      k.label("Lflat", [0, 0, 3.6], tx`\text{flat, at height }z=5`, { c: "accent", dx: -70, dy: 20 });
      k.label("Ltu", r(u0, .6), tx`\mathbf t_u=\langle1,4u,0\rangle`, { c: "s1", dx: 90, dy: 30 });
      k.label("Ltv", r(u0, .6), tx`\mathbf t_v=\langle0,2v,0\rangle`, { c: "s2", dx: -80, dy: 34 });
      k.label("LN", () => [u0, 2 * u0 * u0 + k.P.v ** 2, 5 + 2 * k.P.v], tx`\|\mathbf t_u\times\mathbf t_v\|=2v`, { c: "glow", dx: 90, dy: -20 });
      k.label("Lf", at, tx`2x+z^3=2u+125`, { c: "s3", line: false });
      k.label("Li", at, tx`\displaystyle\int_0^2\!\!\int_0^1(2u+125)\,2v\,dv\,du`, { c: "s3", line: false });
      k.label("Ans", at, tx`\iint_S(2x+z^3)\,dS=254`, { c: "glow", line: false });
    },
    update(P, k) {
      const p = r(u0, P.v);
      k.o.bd.at(p); aset(k.o.tu, p, vadd(p, [1, 4 * u0, 0], .35)); aset(k.o.tv, p, vadd(p, [0, 2 * P.v, 0], .9)); aset(k.o.N, p, vadd(p, [0, 0, 2 * P.v]));
      if (k._m !== P.m) { k._m = P.m; k.o.roof.map(roof(P.m)); }
    },
    steps: [
      { cap: tx`The surface lies flat in the plane \(z=5\). At the bead, blue \(\mathbf t_u=\langle1,4u,0\rangle\) and teal \(\mathbf t_v=\langle0,2v,0\rangle\) both lie in that plane.`, add: "axes post S lines Lflat bd tu tv Ltu Ltv" },
      { cap: tx`Their cross product \(\langle0,0,2v\rangle\) points straight up. Slide \(v\) from 0 to 1: the stretch \(2v\) grows, and the grid cells near \(v=0\) are thin.`, drop: "Ltu Ltv", add: "N LN", from: { v: .04 }, set: { v: 1 }, dur: 3 },
      { cap: tx`On the surface \(2x+z^3=2u+125\). The roof's height is that value, at \(\tfrac1{150}\) scale. The \(z^3=125\) part makes it nearly flat.`, drop: "LN N tu tv bd", add: "roof Lf", set: { m: 0 } },
      { cap: tx`Multiply by the stretch \(2v\). The roof now tilts down to zero along the \(v=0\) edge. The volume under it is the integral.`, drop: "Lf", add: "Li", from: { m: 0 }, set: { m: 1 }, dur: 2.6 },
      { cap: tx`\(\int_0^1 2v\,dv=1\) and \(\int_0^2(2u+125)\,du=254\), so the integral is 254.`, drop: "Li", add: "Ans" }
    ]
  };
})();

S["ex34-5"] = (() => {
  const r = (u, v) => [v, u, u * v], F = p => [-4 * p[1] * p[2], 2 * p[0] * p[1], -4 * p[0] * p[1]];
  const uv = []; for (const u of [.4, 1, 1.6]) for (const v of [.6, 1.6, 2.6, 3.6]) uv.push([u, v]);
  const pts = uv.map(([u, v]) => r(u, v)), nOf = p => [p[1], p[0], -1], fn = p => { const f = F(p), n = nOf(p); return f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; };
  let mx = 0; pts.forEach(p => { mx = max(mx, hypot(...F(p))); });
  const along = (p, sg) => { const d = fn(p), nh = vunit(nOf(p)); return d * sg > 0 ? nh.map(x => x * abs(d) * .09) : [0, 0, 0]; };
  return {
    cam: { y: 1.25, p: .3, d: 5.4, at: [2, 1, 3.4] },
    P: { s: 2 },
    build(k) {
      k.scale(.3, .3, .2, [2, 1, 3]);
      k.axes("axes", [0, 4.6], [0, 2.6], [0, 9]);
      k.surf("S", r, [0, 2, 16], [0, 4, 24], { ramp: [0, 8], o: .6 });
      k.surf("fill", r, [0, 2, 16], [0, 4, 24], { c: "glow", o: .7 });
      arrows(k, "nrm", pts, p => nOf(p).map(x => x * .3), { c: "glow", r: .013 });
      arrows(k, "fa", pts, p => { const f = F(p), m = hypot(...f); return f.map(x => x / m * .9 * Math.pow(m / mx, .3)); }, { c: "s1", r: .013 });
      arrows(k, "dp", pts, p => along(p, 1), { c: "good", r: .016 });
      arrows(k, "dn", pts, p => along(p, -1), { c: "bad", r: .016 });
      const at = [0, 2.6, 10];
      k.label("LN", at, tx`\mathbf t_u\times\mathbf t_v=\langle u,\,v,\,-1\rangle`, { c: "glow", line: false });
      k.label("LF", at, tx`\mathbf F=\langle-4u^2v,\ 2uv,\ -4uv\rangle`, { c: "s1", line: false });
      k.label("Ld", at, tx`\mathbf F\cdot\mathbf N=-4u^3v+2uv^2+4uv`, { line: false });
      k.label("Li", at, tx`\displaystyle\int_0^2\!\!\int_0^4(-4u^3v+2uv^2+4uv)\,dv\,du`, { line: false });
      k.label("Ans", at, tx`\tfrac{64}3\approx21.33`, { c: "glow", line: false });
    },
    update(P, k) { if (k._s !== P.s) { k._s = P.s; k.o.fill.map((u, v) => r(u / 2 * P.s, v)); } },
    steps: [
      { cap: tx`The saddle \(z=xy\). Its normals \(\langle u,v,-1\rangle\) (orange) all point down through it, tipping more where \(u\) and \(v\) are big.`, add: "axes S nrm LN" },
      { cap: tx`The field on the surface (blue, lengths squeezed). Substituting \(x=v\), \(y=u\), \(z=uv\) gives \(\langle-4u^2v,\,2uv,\,-4uv\rangle\).`, drop: "LN", add: "fa LF" },
      { cap: tx`\(\mathbf F\cdot\mathbf N\) at each point: green where the flow crosses the normal's way, red where it crosses against it.`, drop: "fa LF", add: "dp dn Ld" },
      { cap: tx`Add \(\mathbf F\cdot\mathbf N\) over the whole \(uv\)-rectangle, \(0\le u\le2\) and \(0\le v\le4\).`, drop: "Ld", add: "fill Li", from: { s: .001 }, set: { s: 2 }, dur: 3 },
      { cap: tx`\(\tfrac{64}3\approx21.33\). Positive: the net flow goes the normal's way, down through the saddle.`, drop: "Li fill", add: "Ans" }
    ]
  };
})();

S["ex34-6"] = (() => {
  const r = (u, v) => [3 * cos(u) - 3, 3 * sin(u) - 6, v], F = p => [p[2] ** 2, 2 * p[2], 2 * p[0] ** 2 * p[1]];
  const uv = []; for (const u of [PI / 10, PI / 4, 2 * PI / 5]) for (const v of [1.6, 2.6, 3.6]) uv.push([u, v]);
  const pts = uv.map(([u, v]) => r(u, v)), nOf = p => [p[0] + 3, p[1] + 6, 0];
  let mx = 0; pts.forEach(p => { mx = max(mx, hypot(...F(p))); });
  const dot = p => { const f = F(p), n = nOf(p); return f[0] * n[0] + f[1] * n[1]; };
  return {
    cam: { y: -.95, p: .4, d: 4.5, at: [-1.6, -4.6, 2.4] },
    P: { s: 4 },
    build(k) {
      k.scale(.3, .3, .3, [-1.6, -4.6, 2.4]);
      k.grid("grid", [-4, 1, 1], [-7, -2, 1], 0, { o: .2 });
      k.tube("ax", [[-3, -6, 0], [-3, -6, 4.6]], { c: "muted", r: .008 });
      k.surf("S", r, [0, PI / 2, 20], [1, 4, 6], { c: "accent", o: .4 });
      gridCurves(k, "lines", r, rng(0, PI / 2, 5), rng(1, 4, 4), [0, PI / 2], [1, 4]);
      k.surf("fill", r, [0, PI / 2, 20], [1, 4, 6], { c: "glow", o: .7 });
      arrows(k, "nrm", pts, p => nOf(p).map(x => x * .25), { c: "glow", r: .014 });
      arrows(k, "fa", pts, p => { const f = F(p), m = hypot(...f); return f.map(x => x / m * .9 * Math.pow(m / mx, .4)); }, { c: "s1", r: .013 });
      arrows(k, "fh", pts, p => { const f = F(p); return [f[0] * .06, f[1] * .06, 0]; }, { c: "s1", r: .015 });
      arrows(k, "dd", pts, p => vunit(nOf(p)).map(x => x * dot(p) * .035), { c: "good", r: .016 });
      k.label("Lax", [-3, -6, 4.6], tx`\text{axis through }(-3,-6)`, { dx: -40, dy: -20 });
      const at = [-4, -2, 5.6];
      k.label("LN", at, tx`\mathbf t_u\times\mathbf t_v=\langle3\cos u,\ 3\sin u,\ 0\rangle`, { c: "glow", line: false });
      k.label("LF", at, tx`\mathbf F=\langle v^2,\ 2v,\ 2x^2y\rangle`, { c: "s1", line: false });
      k.label("Ld", at, tx`\mathbf F\cdot\mathbf N=3v^2\cos u+6v\sin u`, { c: "good", line: false });
      k.label("Li", at, tx`\displaystyle\int_1^4\!\!\int_0^{\pi/2}(3v^2\cos u+6v\sin u)\,du\,dv`, { line: false });
      k.label("Ans", at, tx`\iint_S\mathbf F\cdot\mathbf N\,dS=108`, { c: "glow", line: false });
    },
    update(P, k) { if (k._s !== P.s) { k._s = P.s; k.o.fill.map((u, v) => r(u, lerp(1, P.s, (v - 1) / 3))); } },
    steps: [
      { cap: tx`The quarter-cylinder wraps around the vertical line through \((-3,-6)\). Its normals \(\langle3\cos u,3\sin u,0\rangle\) point straight out from that axis.`, add: "grid ax Lax S lines nrm LN" },
      { cap: tx`On the surface \(z=v\), so \(\mathbf F=\langle v^2,2v,2x^2y\rangle\). The big vertical part runs along the wall, so it never crosses it.`, drop: "LN Lax", add: "fa LF" },
      { cap: tx`Only the horizontal part of \(\mathbf F\) (blue) can cross. Dotting with the normal gives the green arrows, \(3v^2\cos u+6v\sin u\), largest high up.`, drop: "fa LF nrm", add: "fh dd Ld" },
      { cap: tx`Add it over \(0\le u\le\tfrac\pi2\) and \(1\le v\le4\). The \(u\) integrals of \(\cos u\) and \(\sin u\) are each 1.`, drop: "Ld fh", add: "fill Li", from: { s: 1.001 }, set: { s: 4 }, dur: 3 },
      { cap: tx`\(\int_1^4(3v^2+6v)\,dv=63+45=108\). Positive: the net flow leaves the cylinder outward.`, drop: "Li fill", add: "Ans" }
    ]
  };
})();
