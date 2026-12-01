/* ---------- Lesson 33 scenes: divergence and curl ---------- */

S["ex33-1"] = (() => {
  const F = (x, y) => [-x + y, -8 * x - y];
  return {
    cam: { ...TOP, d: 4.4, at: [0, -.05, 0] },
    P: {},
    build(k) {
      k.scale(.6, .6, .6, [0, 0, 0]);
      k.grid("grid", [-1.5, 1.5, .5], [-1.5, 1.5, .5], 0, { o: .2 });
      k.axes("axes", [-1.7, 1.8], [-1.7, 1.8], null);
      floorField(k, "fld", F, [-1.5, 1.5, .375], [-1.5, 1.5, .375], { c: "s1", r: .008, pow: .6, o: .55 });
      compRow(k, "rP", rng(-1.2, 1.2, 7).map(x => [x, 0, .03]), p => [F(p[0], 0)[0] * .4, 0, 0], { c: "glow" });
      compRow(k, "rQ", rng(-1.2, 1.2, 7).map(y => [0, y, .03]), p => [0, F(0, p[1])[1] * .4, 0], { c: "s2" });
      ringFlux(k, "rf", [0, 0], .9, F, { n: 20, s: .16 });
      k.label("LPx", [1.2, 0, 0], tx`P=-x+y,\ \ P_x=-1`, { c: "glow", dx: 80, dy: -24 });
      k.label("LQy", [0, 1.2, 0], tx`Q=-8x-y,\ \ Q_y=-1`, { c: "s2", dx: 90, dy: -10 });
      k.label("Ans", [.9, -.9, 0], tx`\operatorname{div}\mathbf F=-2`, { c: "glow", dx: 80, dy: 20 });
    },
    steps: [
      { cap: tx`Along the \(x\)-axis, the \(P\) parts (orange) point toward the middle from both sides. \(P\) drops as \(x\) grows, so \(P_x=-1\).`, add: "grid axes fld rP LPx" },
      { cap: tx`Along the \(y\)-axis, the \(Q\) parts (teal) also point toward the middle. \(Q\) drops as \(y\) grows, so \(Q_y=-1\).`, add: "rQ LQy" },
      { cap: tx`\(\operatorname{div}\mathbf F=-2\) at every point. Around the circle, the red inflow outweighs the green outflow.`, drop: "rP rQ LPx LQy", add: "rf Ans" }
    ]
  };
})();

S["ex33-2"] = (() => {
  const p0 = [-1, -1, -2], F = p => [8 * exp(p[0] ** 2 * p[1] ** 2), 6 * exp(p[0] * p[2]), -4 * exp(p[1] * p[2])], s = .012, e = Math.E;
  const bx = p0[0] + .95, by = p0[1];
  return {
    cam: { y: -1.95, p: .3, d: 4.2, at: [-.75, -1, -2] },
    P: {},
    build(k) {
      k.scale(1, 1, 1, [-.75, -1, -2]);
      cubeFlux(k, "cb", p0, .3).set(F, s);
      k.dot("pt", { c: "ink", r: .035, p: p0 });
      k.label("Lpt", p0, tx`(-1,-1,-2)`, { dx: -50, dy: 40 });
      k.block("b1", { c: "s1", o: .9 }).set([bx - .06, by - .06, p0[2]], [bx + .06, by + .06, p0[2] - 16 * e * s]);
      k.block("b2", { c: "glow", o: .9 }).set([bx + .14, by - .06, p0[2]], [bx + .26, by + .06, p0[2] + 4 * e * e * s]);
      k.block("bn", { c: "bad", o: .9 }).set([bx + .34, by - .06, p0[2]], [bx + .46, by + .06, p0[2] + (4 * e * e - 16 * e) * s]);
      k.seg("zero", { c: "muted", r: .006 }).set([bx - .12, by, p0[2]], [bx + .52, by, p0[2]]);
      k.label("LPx", [p0[0] - .3, p0[1], p0[2] + .3], tx`P_x=16xy^2e^{x^2y^2}`, { c: "s1", dx: -70, dy: -50 });
      k.label("LQy", [p0[0], p0[1] + .3, p0[2] + .3], tx`Q_y=0`, { c: "s2", dx: -50, dy: -50 });
      k.label("LRz", [p0[0], p0[1], p0[2] + .3], tx`R_z=-4ye^{yz}`, { c: "glow", dx: -70, dy: -60 });
      k.label("Lb1", [bx, by, p0[2] - 16 * e * s], tx`-16e`, { c: "s1", dx: -30, dy: 16 });
      k.label("Lb2", [bx + .2, by, p0[2] + 4 * e * e * s], tx`4e^2`, { c: "glow", dx: 20, dy: -16 });
      k.label("Ans", [bx + .4, by, p0[2] + (4 * e * e - 16 * e) * s], tx`4e^2-16e\approx-13.94`, { c: "bad", dx: 80, dy: 30 });
    },
    steps: [
      { cap: tx`A tiny box at \((-1,-1,-2)\). The blue arrows are \(P\) through the left and right faces. More enters on the left than leaves on the right.`, add: "cbbox cbx pt Lpt LPx" },
      { cap: tx`The teal arrows are \(Q=6e^{xz}\) through the front and back faces. \(Q\) has no \(y\), so in equals out: \(Q_y=0\).`, drop: "LPx", add: "cby LQy" },
      { cap: tx`The orange arrows are \(R\) through the top and bottom. \(R\) is negative, so it flows down, and more leaves the bottom than enters the top.`, drop: "LQy", add: "cbz LRz" },
      { cap: tx`At the point, \(P_x=-16e\) and \(R_z=4e^2\). The bars compare them: the net inflow in \(x\) is larger.`, drop: "LRz Lpt", add: "b1 b2 zero Lb1 Lb2" },
      { cap: tx`\(4e^2-16e\approx-13.94\). Negative: a little more fluid enters this point than leaves.`, add: "bn Ans" }
    ]
  };
})();

S["ex33-3"] = (() => {
  const Fa = p => [2 * p[0], p[1], 2 * p[2]], Fb = p => [4 * p[1] + 2 * p[2], 3 * p[0] - 4 * p[1] + 4 * p[2], p[0] + p[1] + 4 * p[2]];
  const pts = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) pts.push([x * 1.1, y * 1.1, z * 1.1]);
  let mx = 0; pts.forEach(p => { mx = max(mx, hypot(...Fa(p)), hypot(...Fb(p))); });
  const Fm = m => p => { const a = Fa(p), b = Fb(p); return a.map((v, i) => lerp(v, b[i], m)); };
  const show = f => p => { const v = f(p), m = hypot(...v); return m < 1e-6 ? [0, 0, 0] : v.map(c => c / m * .45 * Math.pow(m / mx, .5)); };
  return {
    cam: { y: -2.2, p: .35, d: 5.4, at: [0, 0, 0] },
    P: { m: 0 },
    build(k) {
      k.scale(.55, .55, .55, [0, 0, 0]);
      k.axes("axes", [-1.6, 1.8], [-1.6, 1.8], [-1.6, 1.8]);
      k.fl = arrows(k, "fld", pts, show(Fm(0)), { c: "s1", r: .011, o: .7 });
      k.sf = sphereFlux(k, "sf", [0, 0, 0], .7, Fm(0), { n: 34, s: .09 });
      const at = [-1.4, 1.4, 1.9];
      k.label("La", at, tx`(a)\ \langle2x,\,y,\,2z\rangle:\ \ 2+1+2`, { line: false });
      k.label("Lb", at, tx`(b)\ \ P_x+Q_y+R_z=0-4+4`, { line: false });
      k.label("Ans", at, tx`(a)\ \text{no}\qquad(b)\ \text{yes, it can}`, { c: "glow", line: false });
    },
    update(P, k) { if (k._m !== P.m) { k._m = P.m; k.fl.set(show(Fm(P.m))); k.sf.set(Fm(P.m)); } },
    steps: [
      { cap: tx`(a) points away from the origin everywhere. Every arrow on the sphere leaves it (green). Add \(2+1+2\).`, add: "axes fld sf La" },
      { cap: tx`(b) is a tilted swirl. Some arrows leave the sphere (green) and some enter (red). Add \(0-4+4\).`, drop: "La", add: "Lb", from: { m: 0 }, set: { m: 1 }, dur: 2.6 },
      { cap: tx`(a) has divergence 5, a source everywhere, so no magnet makes it. (b) has divergence 0, so it passes the test.`, drop: "Lb", add: "Ans" }
    ]
  };
})();

S["ex33-4"] = (() => {
  const F = (x, y) => [3 * x ** 3 * y * y, -3 * x * x * y ** 3];
  return {
    cam: { ...TOP, d: 4.4, at: [0, -.05, 0] },
    P: {},
    build(k) {
      k.scale(.6, .6, .6, [0, 0, 0]);
      k.grid("grid", [-1.4, 1.4, .35], [-1.4, 1.4, .35], 0, { o: .2 });
      k.axes("axes", [-1.6, 1.7], [-1.6, 1.7], null);
      floorField(k, "fld", F, [-1.4, 1.4, .35], [-1.4, 1.4, .35], { c: "s1", r: .008, pow: .5, o: .55 });
      compRow(k, "rP", rng(-1.2, 1.2, 9).map(x => [x, .9, .03]), p => [F(p[0], .9)[0] * .14, 0, 0], { c: "glow" });
      compRow(k, "rQ", rng(-1.2, 1.2, 9).map(y => [.9, y, .03]), p => [0, F(.9, p[1])[1] * .14, 0], { c: "s2" });
      ringFlux(k, "rf", [0, 0], 1, F, { n: 32, s: 1.1 });
      k.label("LPx", [-1.2, .9, 0], tx`P_x=9x^2y^2`, { c: "glow", dx: -70, dy: -16 });
      k.label("LQy", [.9, -1.2, 0], tx`Q_y=-9x^2y^2`, { c: "s2", dx: 80, dy: 20 });
      k.label("Ans", [1, -1, 0], tx`\operatorname{div}\mathbf F=0`, { c: "glow", dx: 80, dy: 20 });
    },
    steps: [
      { cap: tx`Along \(y=0.9\), the \(P\) parts (orange) point away from the middle and grow outward. The flow stretches in \(x\): \(P_x=9x^2y^2\).`, add: "grid axes fld rP LPx" },
      { cap: tx`Along \(x=0.9\), the \(Q\) parts (teal) point toward the middle. The flow squeezes in \(y\): \(Q_y=-9x^2y^2\).`, add: "rQ LQy" },
      { cap: tx`The stretch and the squeeze cancel: \(\operatorname{div}\mathbf F=0\). Around the circle, each green outflow is matched by a red inflow.`, drop: "rP rQ LPx LQy", add: "rf Ans" }
    ]
  };
})();

S["ex33-5"] = (() => {
  const F = (x, y) => [6 * y * y, 7 * x * y * y], ys = [-.6, .6, 1.2, 2], curl = y => 7 * y * y - 12 * y;
  return {
    cam: { ...TOP, d: 4.1, at: [.5, .55, 0] },
    P: { w: 0 },
    build(k) {
      k.scale(.42, .42, .42, [.5, .6, 0]);
      k.grid("grid", [-1, 2, .5], [-1, 2.2, .4], 0, { o: .2 });
      k.axes("axes", [-1.2, 2.4], [-1.2, 2.6], null);
      floorField(k, "fld", F, [-1, 2, .375], [-1, 2.2, .4], { c: "s1", r: .009, pow: .5, o: .55 });
      compRow(k, "rQ", rng(-.8, 1.8, 6).map(x => [x, 1, .03]), p => [0, F(p[0], 1)[1] * .05, 0], { c: "s2" });
      compRow(k, "rP", rng(-.8, 2, 8).map(y => [0, y, .03]), p => [F(0, p[1])[0] * .03, 0, 0], { c: "glow" });
      ys.forEach((y, i) => paddle(k, "pd" + i, [1.35, y, 0], .1, { c: curl(y) > 0 ? "good" : "bad" }));
      k.alias("pds", ys.map((y, i) => "pd" + i).join(" "));
      k.label("LQx", [1.8, 1, 0], tx`Q_x=7y^2`, { c: "s2", dx: 70, dy: -10 });
      k.label("LPy", [0, 2, 0], tx`P_y=12y`, { c: "glow", dx: -60, dy: -20 });
      k.label("Ans", [1.35, 2, 0], tx`(7y^2-12y)\,\mathbf k`, { c: "glow", dx: 100, dy: -10 });
    },
    update(P, k) { ys.forEach((y, i) => k.o["pd" + i].spin(curl(y) * 1.2 * P.w)); },
    steps: [
      { cap: tx`Along \(y=1\), the \(Q\) parts (teal) grow as you move right. How fast they grow is \(Q_x=7y^2\).`, add: "grid axes fld rQ LQx" },
      { cap: tx`Along \(x=0\), the \(P\) parts (orange) grow as you move up, the other way across the river. That rate is \(P_y=12y\).`, add: "rP LPy" },
      { cap: tx`\((7y^2-12y)\,\mathbf k\). The green wheels (at \(y=-0.6\) and \(2\)) turn counterclockwise. The red ones between turn clockwise.`, drop: "rQ rP LQx LPy", add: "pds Ans", from: { w: 0 }, set: { w: 1 }, dur: 4 }
    ]
  };
})();

S["ex33-6"] = (() => {
  const F = p => [p[2] ** 3, 9 * p[0] * p[1] ** 2, 2 * p[0] ** 2 * p[2] ** 3], c = [1, 1, 1];
  const pts = []; for (const x of [.4, 1, 1.6]) for (const y of [.4, 1, 1.6]) for (const z of [.4, 1, 1.6]) if (x !== 1 || y !== 1 || z !== 1) pts.push([x, y, z]);
  let mx = 0; pts.forEach(p => { mx = max(mx, hypot(...F(p))); });
  return {
    cam: { y: -2.25, p: .38, d: 4.4, at: [1, 1, 1.15] },
    P: { w: 0 },
    build(k) {
      k.scale(.7, .7, .7, c);
      boxEdges(k, "box", [.3, .3, .3], [1.7, 1.7, 1.7], { o: .4 });
      arrows(k, "fld", pts, p => { const f = F(p), m = hypot(...f); return f.map(v => v / m * .3 * Math.pow(m / mx, .3)); }, { c: "s1", r: .009, o: .5 });
      paddleAx(k, "px", c, .16, "x", { c: "muted" }); paddleAx(k, "py", c, .16, "y", { c: "s2" }); paddleAx(k, "pz", c, .16, "z", { c: "glow" });
      k.arrow("ca", { c: "bad", r: .028 }).set(c, [1, 1 - .1, 1 + .9]);
      k.label("Li", c, tx`R_y-Q_z=0-0`, { dx: 120, dy: -40 });
      k.label("Lj", c, tx`P_z-R_x=3z^2-4xz^3\ \ (-1\text{ here})`, { c: "s2", dx: 150, dy: -40 });
      k.label("Lk", c, tx`Q_x-P_y=9y^2\ \ (9\text{ here})`, { c: "glow", dx: 130, dy: -40 });
      k.label("Ans", [1, .9, 1.9], tx`\nabla\times\mathbf F=\langle0,\ 3z^2-4xz^3,\ 9y^2\rangle`, { c: "bad", dx: 150, dy: -10 });
    },
    update(P, k) { k.o.px.spin(0); k.o.py.spin(-1 * 2.5 * P.w); k.o.pz.spin(9 * 1.2 * P.w); },
    steps: [
      { cap: tx`At \((1,1,1)\), a wheel with its axle along \(x\) feels \(R_y-Q_z=0-0\). It doesn't turn at all.`, add: "box fld px Li", from: { w: 0 }, set: { w: 1 }, dur: 2.4 },
      { cap: tx`Axle along \(y\): \(P_z-R_x=3z^2-4xz^3\), which is \(-1\) here. It turns slowly, clockwise seen from the \(+y\) end.`, drop: "px Li", add: "py Lj", from: { w: 0 }, set: { w: 1 }, dur: 3 },
      { cap: tx`Axle along \(z\): \(Q_x-P_y=9y^2\), which is 9 here. This wheel spins fastest.`, drop: "py Lj", add: "pz Lk", from: { w: 0 }, set: { w: 1 }, dur: 3 },
      { cap: tx`Assemble the parts. At \((1,1,1)\) the red arrow \(\langle0,-1,9\rangle\) is the axle the field spins around fastest.`, drop: "Lk", add: "ca Ans", from: { w: 0 }, set: { w: 1 }, dur: 3 }
    ]
  };
})();

S["ex33-7"] = (() => {
  const F = p => [4, -3 * p[0] ** 3 * p[2], -2 * p[1] ** 3 - 4], c = [1, 1, 1];
  const pts = []; for (const x of [.2, 1.8]) for (const y of [.2, 1.8]) for (const z of [.2, 1.8]) pts.push([x, y, z]);
  return {
    cam: { y: -2.1, p: .35, d: 3.6, at: [1, 1, 1] },
    P: {},
    build(k) {
      k.scale(.9, .9, .9, c);
      cubeFlux(k, "cb", c, .35).set(F, .07);
      const at = [.3, 1.7, 1.75];
      k.label("LPx", c, tx`P=4:\ \ P_x=0`, { c: "s1", dx: 120, dy: -50 });
      k.label("LQy", c, tx`Q=-3x^3z:\ \ Q_y=0`, { c: "s2", dx: 130, dy: -50 });
      k.label("LRz", c, tx`R=-2y^3-4:\ \ R_z=0`, { c: "glow", dx: 130, dy: -50 });
      k.label("Ans", c, tx`\operatorname{div}\mathbf F=0:\ \text{can be a curl}`, { c: "glow", dx: 140, dy: -50 });
    },
    steps: [
      { cap: tx`\(P=4\) everywhere. The blue arrows show as much entering the left face as leaving the right, so \(P_x=0\).`, add: "cbbox cbx LPx" },
      { cap: tx`\(Q=-3x^3z\) has no \(y\), so the teal arrows through the front and back faces match too: \(Q_y=0\).`, drop: "LPx", add: "cby LQy" },
      { cap: tx`\(R=-2y^3-4\) has no \(z\), so the orange arrows through the top and bottom match as well: \(R_z=0\).`, drop: "LQy", add: "cbz LRz" },
      { cap: tx`Every pair of faces balances, so \(\operatorname{div}\mathbf F=0\). That's what a curl looks like, so \(\mathbf F\) can be one.`, drop: "LRz", add: "Ans" }
    ]
  };
})();

S["ex33-8"] = (() => {
  const F = (x, y) => [-6 * x + y, -6 * x - 8 * y], spots = [[0, 0], [.8, .8], [-.8, .8], [.8, -.8], [-.8, -.8]];
  return {
    cam: { ...TOP, d: 4.4, at: [0, -.05, 0] },
    P: { w: 0 },
    build(k) {
      k.scale(.6, .6, .6, [0, 0, 0]);
      k.grid("grid", [-1.5, 1.5, .5], [-1.5, 1.5, .5], 0, { o: .2 });
      k.axes("axes", [-1.7, 1.8], [-1.7, 1.8], null);
      floorField(k, "fld", F, [-1.5, 1.5, .375], [-1.5, 1.5, .375], { c: "s1", r: .008, pow: .6, o: .55 });
      compRow(k, "rQ", rng(-1.2, 1.2, 7).map(x => [x, 0, .03]), p => [0, F(p[0], 0)[1] * .09, 0], { c: "s2" });
      compRow(k, "rP", rng(-1.2, 1.2, 7).map(y => [0, y, .03]), p => [F(0, p[1])[0] * .3, 0, 0], { c: "glow" });
      spots.forEach((p, i) => paddle(k, "pd" + i, [p[0], p[1], 0], .14, { c: "bad" }));
      k.alias("pds", spots.map((p, i) => "pd" + i).join(" "));
      k.label("LF", [0, -1.5, 0], tx`\operatorname{curl}\mathbf F=(Q_x-P_y)\,\mathbf k`, { dy: 26, line: false });
      k.label("LQ", [1.2, 0, 0], tx`Q_x=-6`, { c: "s2", dx: 50, dy: 24 });
      k.label("LP", [0, 1.2, 0], tx`P_y=1`, { c: "glow", dx: 50, dy: -10 });
      k.label("Ans", [0, -1.5, 0], tx`\operatorname{curl}\mathbf F=-7\,\mathbf k\ne\mathbf 0`, { c: "bad", dy: 26, line: false });
    },
    update(P, k) { spots.forEach((p, i) => k.o["pd" + i].spin(-14 * P.w)); },
    steps: [
      { cap: tx`A 2D field, so its curl is \((Q_x-P_y)\,\mathbf k\). The domain is all of \(\mathbb R^2\), which has no holes.`, add: "grid axes fld LF" },
      { cap: tx`Along \(y=0\), the \(Q\) parts (teal) change at \(Q_x=-6\). Along \(x=0\), the \(P\) parts (orange) change at \(P_y=1\).`, add: "rQ rP LQ LP" },
      { cap: tx`\(\operatorname{curl}\mathbf F=-7\,\mathbf k\). Every wheel turns clockwise at the same rate, so \(\mathbf F\) is not conservative.`, drop: "rQ rP LQ LP LF", add: "pds Ans", from: { w: 0 }, set: { w: 1 }, dur: 4 }
    ]
  };
})();
