/* ---------- Lesson 31 scenes: conservative fields ---------- */
const E = Math.E, TOP = { y: -PI / 2, p: 1.08 };

S["ex31-1"] = (() => {
  const r = t => [t * t, t, t], F = p => [2 * p[0] * Math.log(p[1]), p[0] * p[0] / p[1] + p[2] * p[2], 2 * p[1] * p[2]];
  const fr = t => t ** 4 * Math.log(t) + t ** 3, H = 24, h = t => (fr(t) - 1) / H;
  return {
    cam: { y: -1.3, p: .26, d: 5.6, at: [4.2, 1.9, 3.3] },
    P: { t: 1, c: 1.0001 },
    build(k) {
      k.scale(.3, .3, .3, [4.2, 1.8, 1.4]);
      k.axes("axes", [0, 8.2], [0, 3.2], [0, 6.4]);
      k.rig = pathRig(k, { r, t0: 1, t1: E, h, hc: "s2", sV: .15, N: 81 });
      const pts = rng(1.12, 2.62, 6).map(r);
      arrows(k, "fld", pts, p => { const f = F(p), m = hypot(...f); return f.map(v => v / m * (.45 + .9 * m / 34)); }, { c: "glow", r: .014 });
      k.dot("e0", { c: "ink", r: .045, p: r(1) }); k.dot("e1", { c: "ink", r: .045, p: r(E) });
      k.seg("p0", { c: "cursor", r: .02 }).set(r(1), [1, 1, 1 + 1 / H]);
      k.seg("p1", { c: "cursor", r: .02 }).set(r(E), [E * E, E, E + fr(E) / H]);
      k.label("LF", [1.2, 1, 5.2], tx`\nabla f=\mathbf F,\ \ f=x^2\ln y+yz^2`, { c: "glow", line: false });
      k.label("L1", r(1), tx`\mathbf r(1)=(1,1,1)`, { dx: -40, dy: 34 });
      k.label("Le", r(E), tx`\mathbf r(e)=(e^2,e,e)`, { dx: 70, dy: 34 });
      k.label("Lf1", [1, 1, 1], tx`f=1`, { c: "cursor", dx: -46, dy: -30 });
      k.label("Lfe", [E * E, E, E + fr(E) / H], tx`f=e^4+e^3`, { c: "cursor", dx: 70, dy: -6 });
      k.label("LW", () => { const t = k.P.c, p = r(t); return [p[0], p[1], p[2] + h(t)]; }, tx`f(\text{now})-f(\text{start})`, { c: "s2", dx: -90, dy: -34 });
      k.label("Ans", [E * E, E, E + h(E)], tx`e^4+e^3-1\approx73.68`, { c: "glow", dx: 40, dy: -40 });
    },
    update(P, k) { k.rig.at(P.t); k.o.cur.upto(P.c); },
    steps: [
      { cap: tx`The orange arrows are \(\mathbf F\) along the curve. Since \(\mathbf F=\nabla f\), the work along any path is just a change in \(f\).`, add: "axes C fld LF bead" },
      { cap: tx`The curve starts at \(\mathbf r(1)=(1,1,1)\) and ends at \(\mathbf r(e)=(e^2,e,e)\). It runs mostly along \(x\), out to \(e^2\approx7.39\).`, add: "e0 e1 L1 Le", from: { t: 1 }, set: { t: E }, dur: 2.4 },
      { cap: tx`Each gold post's height is \(f\) at that end, drawn at \(\tfrac1{24}\) scale: \(f=1\) at the start, \(f=e^4+e^3\) at the end.`, drop: "LF L1 Le", add: "p0 p1 Lf1 Lfe" },
      { cap: tx`Ride the curve again. The wall's height is the work done so far, always \(f(\text{now})-f(\text{start})\). It ends at the difference of the posts.`, drop: "fld", add: "cur stk LW", from: { t: 1.0001, c: 1.0001 }, set: { t: E, c: E }, dur: 3.2 },
      { cap: tx`\(e^4+e^3-1\approx73.68\). Any other path between the same two points ends at the same height.`, drop: "LW Lfe", add: "Ans" }
    ]
  };
})();

S["ex31-2"] = (() => {
  const F = (x, y) => [2 * x * y ** 3, 3 * x * x * y * y + cos(y)], g = (x, y, m) => x * x * y ** 3 + m * sin(y);
  return {
    cam: { y: -2.15, p: .5, d: 5.4, at: [0, 0, -.1] },
    P: { m: 0 },
    build(k) {
      k.scale(.55, .55, .16, [0, 0, 0]);
      k.grid("grid", [-1.2, 1.2, .3], [-1.2, 1.2, .3], 0, { o: .2 });
      k.axes("axes", [-1.5, 1.6], [-1.5, 1.6], null);
      floorField(k, "fld", F, [-1.2, 1.2, .3], [-1.2, 1.2, .3], { c: "s1", r: .009, pow: .6, o: .75 });
      k.surf("S", (u, v) => [u, v, g(u, v, 0)], [-1.2, 1.2, 36], [-1.2, 1.2, 36], { ramp: [-3.4, 3.4], o: .62 });
      k.tubes("xs", [-.9, 0, .9].map(y => rng(-1.2, 1.2, 40).map(x => [x, y, g(x, y, 0) + .03])), { c: "s1", r: .012 });
      k.tubes("ys", [-.9, .9].map(x => rng(-1.2, 1.2, 40).map(y => [x, y, g(x, y, 0) + .03])), { c: "s2", r: .012 });
      fin(k, "hp", [-1.5, -1.2], [-1.5, 1.2], s => 2 * cos(s), -1.2, 1.2, { c: "glow" });
      k.label("Lg", [-1.2, 1.2, 2.6], tx`f=x^2y^3+h(y)`, { line: false });
      k.label("Lfy", [-1.2, 1.2, 2.6], tx`f_y=3x^2y^2+h'(y)`, { c: "s2", line: false });
      k.label("Lh", [-1.5, 0, 2], tx`h'(y)=\cos y`, { c: "glow", dx: -40, dy: -24 });
      k.label("Ans", [-1.2, 1.2, 2.6], tx`f=x^2y^3+\sin y`, { c: "glow", line: false });
    },
    update(P, k) { if (k._m !== P.m) { k._m = P.m; k.o.S.map((u, v) => [u, v, g(u, v, P.m)]); } },
    steps: [
      { cap: tx`The blue arrows are \(\mathbf F\). Integrating \(P\) in \(x\) gives the surface \(x^2y^3\). Along the blue \(x\)-slices its slope already equals \(P\).`, add: "grid axes fld S xs Lg" },
      { cap: tx`Now walk in the \(y\) direction, along the teal slices. That slope is \(f_y=3x^2y^2+h'(y)\), and it has to equal \(Q\).`, drop: "xs Lg", add: "ys Lfy" },
      { cap: tx`Matching \(Q\) leaves \(h'(y)=\cos y\), the orange fin (drawn twice as tall). It has no \(x\) in it, as it must.`, drop: "Lfy", add: "hps Lh" },
      { cap: tx`Integrate \(h'\) and add \(h(y)\) to the surface. Every \(y\)-slice bends by the same amount, and now both slopes match \(\mathbf F\).`, drop: "ys Lh", from: { m: 0 }, set: { m: 1 }, dur: 2.4 },
      { cap: tx`\(f=x^2y^3+\sin y\). Its gradient is exactly \(\mathbf F\).`, drop: "hps", add: "Ans" }
    ]
  };
})();

S["ex31-3"] = (() => {
  const st = [
    p => [2 * p[0] * p[1], p[0] * p[0] + 2 * p[1] * p[2] ** 3, 3 * p[1] ** 2 * p[2] ** 2 + 2 * p[2]],
    p => [0, 2 * p[1] * p[2] ** 3, 3 * p[1] ** 2 * p[2] ** 2 + 2 * p[2]],
    p => [0, 0, 2 * p[2]],
    () => [0, 0, 0]
  ];
  const pts = []; for (const x of [-.9, 0, .9]) for (const y of [-.9, 0, .9]) for (const z of [-.9, 0, .9]) pts.push([x, y, z]);
  let mx = 0; pts.forEach(p => { mx = max(mx, hypot(...st[0](p))); });
  const left = (p, s) => { const i = min(2, floor(s)), f = s - i, a = st[i](p), b = st[i + 1](p); return a.map((v, j) => lerp(v, b[j], f)); };
  const show = v => { const m = hypot(...v); return m < 1e-6 ? [0, 0, 0] : v.map(c => c / m * .6 * Math.pow(m / mx, .6)); };
  return {
    cam: { y: -2.25, p: .42, d: 5.6, at: [0, 0, 0] },
    P: { s: 0 },
    build(k) {
      k.scale(.6, .6, .6, [0, 0, 0]);
      boxEdges(k, "box", [-1.1, -1.1, -1.1], [1.1, 1.1, 1.1]);
      k.axes("axes", [-1.3, 1.5], [-1.3, 1.5], [-1.3, 1.5]);
      pts.forEach((p, i) => k.dot("pt" + i, { c: "muted", r: .022, p }));
      k.alias("pts", pts.map((p, i) => "pt" + i).join(" "));
      arrows(k, "lf", pts, p => show(left(p, 0)), { c: "glow", r: .014 });
      const at = [-1.1, 1.1, 1.7];
      k.label("L1", at, tx`f=x^2y+g(y,z)`, { line: false });
      k.label("L2", at, tx`f=x^2y+y^2z^3+h(z)`, { line: false });
      k.label("L3", at, tx`\text{leftover}=\langle0,0,h'(z)\rangle=\langle0,0,2z\rangle`, { c: "glow", line: false });
      k.label("Ans", at, tx`f=x^2y+y^2z^3+z^2`, { c: "glow", line: false });
    },
    update(P, k) { if (k._s !== P.s) { k._s = P.s; k.o.lf.set(p => show(left(p, P.s))); } },
    steps: [
      { cap: tx`The orange arrows are the part of \(\mathbf F\) that \(f\) doesn't explain yet. Taking \(x^2y\) supplies all of \(P\), so they lose their \(x\)-parts.`, add: "box axes pts lf L1", from: { s: 0 }, set: { s: 1 }, dur: 2.8 },
      { cap: tx`Matching \(Q\) adds \(y^2z^3\) and explains the \(y\)-parts. What's left points straight up or down.`, drop: "L1", add: "L2", from: { s: 1 }, set: { s: 2 }, dur: 2.6 },
      { cap: tx`From the side: the leftover is \(h'(z)=2z\). It points up in the top layer, down in the bottom layer, and is zero in the middle.`, drop: "L2", add: "L3", cam: { y: -PI / 2, p: .08 } },
      { cap: tx`Integrate \(h'(z)\) and add \(h(z)\) to \(f\). That uses up the last leftover, and every arrow shrinks to nothing.`, drop: "L3", from: { s: 2 }, set: { s: 3 }, cam: { y: -2.25, p: .42 }, dur: 2.2 },
      { cap: tx`\(f=x^2y+y^2z^3+z^2\). Nothing of \(\mathbf F\) is left unexplained, so \(\nabla f=\mathbf F\).`, add: "Ans" }
    ]
  };
})();

S["ex31-4"] = (() => {
  const P_ = (x, y) => -17 / 9 * x ** 7 * y ** 9, Q_ = (x, y) => -2.5 * x ** 8 * y ** 8;
  return {
    cam: { ...TOP, d: 4.2, at: [0, -.05, 0] },
    P: { w: 0 },
    build(k) {
      k.scale(.6, .6, .6, [0, 0, 0]);
      k.grid("grid", [-1.2, 1.2, .3], [-1.2, 1.2, .3], 0, { o: .2 });
      k.axes("axes", [-1.4, 1.5], [-1.4, 1.5], null);
      floorField(k, "fld", (x, y) => [P_(x, y), Q_(x, y)], [-1.2, 1.2, .3], [-1.2, 1.2, .3], { c: "s1", r: .009, pow: .3, o: .6 });
      compRow(k, "rP", rng(-1.1, 1.1, 9).map(y => [1.1, y, .03]), p => [P_(p[0], p[1]) * .05, 0, 0], { c: "glow" });
      compRow(k, "rQ", rng(-1.1, 1.1, 9).map(x => [x, 1.1, .03]), p => [0, Q_(p[0], p[1]) * .04, 0], { c: "s2" });
      paddle(k, "pd", [1, 1, 0], .16, { c: "bad" });
      k.label("LF", [0, -1.25, 0], tx`\mathbf F=\left\langle-\tfrac{17}{9}x^7y^9,\ -\tfrac52x^8y^8\right\rangle`, { dy: 30, line: false });
      k.label("LPy", [1.1, -1.1, 0], tx`P_y=-17x^7y^8`, { c: "glow", dx: 90, dy: 10 });
      k.label("LQx", [-1.1, 1.1, 0], tx`Q_x=-20x^7y^8`, { c: "s2", dx: -90, dy: -14 });
      k.label("Ans", [1, 1, 0], tx`Q_x-P_y=-3x^7y^8\ne0`, { c: "bad", dx: 110, dy: 30 });
    },
    update(P, k) { k.o.pd.spin(P.w); },
    steps: [
      { cap: tx`Arrows near the middle are tiny because \(x^7y^9\) is tiny there. They grow fast toward the corners.`, add: "grid axes fld LF" },
      { cap: tx`The orange arrows are the \(P\) parts along \(x=1.1\). How fast they change as you move up is \(P_y=-17x^7y^8\).`, drop: "LF", add: "rP LPy" },
      { cap: tx`The teal arrows are the \(Q\) parts along \(y=1.1\). How fast they change as you move right is \(Q_x=-20x^7y^8\). Compare.`, add: "rQ LQx" },
      { cap: tx`The rates differ, so the paddle wheel at \((1,1)\) turns clockwise. \(\mathbf F\) is not conservative.`, drop: "rP rQ LPy LQx", add: "pd Ans", from: { w: 0 }, set: { w: -7 }, dur: 4 }
    ]
  };
})();

S["ex31-5"] = (() => {
  const F = p => [-6 * p[1] ** 3 * p[2] ** 5, -18 * p[0] * p[1] ** 2 * p[2] ** 5, -30 * p[0] * p[1] ** 3 * p[2] ** 4];
  const pts = []; for (const x of [.6, 1, 1.4]) for (const y of [.6, 1, 1.4]) for (const z of [.6, 1, 1.4]) if (x !== 1 || y !== 1 || z !== 1) pts.push([x, y, z]);
  let mx = 0; pts.forEach(p => { mx = max(mx, hypot(...F(p))); });
  const c = [1, 1, 1];
  return {
    cam: { y: -2.2, p: .4, d: 3.5, at: [1, 1, 1] },
    P: {},
    build(k) {
      k.scale(.8, .8, .8, c);
      boxEdges(k, "box", [.45, .45, .45], [1.55, 1.55, 1.55]);
      arrows(k, "fld", pts, p => { const f = F(p), m = hypot(...f); return f.map(v => v / m * .3 * Math.pow(m / mx, .3)); }, { c: "s1", r: .01, o: .7 });
      paddleAx(k, "pz", c, .2, "z", { c: "ink" }); paddleAx(k, "py", c, .2, "y", { c: "s2" }); paddleAx(k, "px", c, .2, "x", { c: "glow" });
      k.label("L1", c, tx`P_y=Q_x=-18y^2z^5`, { dx: 110, dy: -60 });
      k.label("L2", c, tx`P_z=R_x=-30y^3z^4`, { c: "s2", dx: 110, dy: -60 });
      k.label("L3", c, tx`Q_z=R_y=-90xy^2z^4`, { c: "glow", dx: 110, dy: -60 });
      k.label("Ans", c, tx`\text{conservative},\ f=-6xy^3z^5`, { c: "glow", dx: 120, dy: -60 });
    },
    steps: [
      { cap: tx`A paddle wheel lying flat at \((1,1,1)\) tests spin about the \(z\)-axis. \(P_y\) and \(Q_x\) match, so its pushes balance and it stays still.`, add: "box fld pz L1" },
      { cap: tx`Stand the wheel up to test spin about the \(y\)-axis. \(P_z\) and \(R_x\) match too. Still no turning.`, drop: "pz L1", add: "py L2" },
      { cap: tx`Turn it to test the \(x\)-axis. \(Q_z\) and \(R_y\) match as well. No spin about any axis, at any point.`, drop: "py L2", add: "px L3" },
      { cap: tx`All three pairs match on \(\mathbb R^3\), which has no holes. \(\mathbf F\) is conservative, with \(f=-6xy^3z^5\).`, drop: "L3", add: "pz py Ans" }
    ]
  };
})();

S["ex31-6"] = (() => {
  const A = [-2, -2, 1], B = [1, -2, 2], L = s => A.map((a, i) => lerp(a, B[i], s));
  const paths = [
    s => L(s),
    s => { const p = L(s); return [p[0], p[1] - .7 * sin(PI * s), p[2] + 1.1 * sin(PI * s)]; },
    s => { const p = L(s); return [p[0], p[1] + .8 * sin(PI * s), p[2] - .3 * sin(3 * PI * s)]; }
  ];
  const cols = ["s1", "s2", "cursor"];
  return {
    cam: { y: -2.25, p: .3, d: 5.2, at: [-.6, -2, 1.3] },
    P: { t: 0 },
    build(k) {
      k.scale(.42, .42, .42, [-.5, -2, 1.3]);
      k.grid("grid", [-3, 2, 1], [-3.5, -.5, 1], 0, { o: .2 });
      k.flat("floor", [[-3, -3.5], [2, -3.5], [2, -.5], [-3, -.5]], 0, { c: "bad", o: .12 });
      k.label("Lfl", [1.8, -.6, 0], tx`z=0:\ \mathbf F\ \text{undefined}`, { c: "bad", dx: 40, dy: 20 });
      k.dot("A", { c: "ink", r: .05, p: A }); k.dot("B", { c: "ink", r: .05, p: B });
      k.label("LA", A, tx`(-2,-2,1)`, { dx: -60, dy: 26 }); k.label("LB", B, tx`(1,-2,2)`, { dx: 60, dy: -20 });
      paths.forEach((f, i) => { k.tube("pa" + i, along(f, 0, 1, 90), { c: cols[i], r: .014 }); k.dot("bd" + i, { c: cols[i], r: .045, p: f(0) }); });
      k.alias("paths", "pa0 pa1 pa2");
      k.surf("SA", (y, z) => [-sqrt(8 * z / -y), y, z], [-3, -1.1, 16], [.4, 2.2, 16], { c: "s1", o: .4 });
      k.surf("SB", (y, z) => [sqrt(z / -y), y, z], [-3, -1.1, 16], [.6, 2.9, 16], { c: "s3", o: .45 });
      k.label("Lg", [-3, -.5, 3.2], tx`f=\tfrac{3x^2y}{z}+g(y,z)`, { line: false });
      k.label("Lf", [-3, -.5, 3.2], tx`f=\tfrac{3x^2y}{z}`, { line: false });
      k.label("LfA", [-sqrt(8 * 1.8 / 1.4), -1.4, 1.8], tx`f=-24`, { c: "s1", dx: -50, dy: -30 });
      k.label("LfB", [sqrt(2.6 / 2.8), -2.8, 2.6], tx`f=-3`, { c: "cursor", dx: 50, dy: -20 });
      k.label("Ans", B, tx`-3-(-24)=21`, { c: "glow", dx: 90, dy: -80 });
    },
    update(P, k) { paths.forEach((f, i) => k.o["bd" + i].at(f(P.t))); },
    steps: [
      { cap: tx`Only the endpoints are given, so three of the many possible paths are drawn. Integrating \(P\) in \(x\) starts the potential.`, add: "grid floor Lfl A B LA LB paths Lg" },
      { cap: tx`\(Q\) and \(R\) add nothing new, so \(f=\tfrac{3x^2y}{z}\). It blows up on the red floor \(z=0\), so every path stays above it.`, drop: "Lg", add: "Lf" },
      { cap: tx`The blue sheet is every point where \(f=-24\). The start \((-2,-2,1)\) sits on it.`, drop: "Lf", add: "SA LfA" },
      { cap: tx`The amber sheet is every point where \(f=-3\). The end \((1,-2,2)\) sits on it. Every path climbs from one sheet to the other.`, add: "SB LfB" },
      { cap: tx`All three beads gain the same \(-3-(-24)=21\), whatever route they take.`, add: "bd0 bd1 bd2 Ans", from: { t: 0 }, set: { t: 1 }, dur: 3 }
    ]
  };
})();
