/* helpers for this week's scenes (a-helpers.js is the wk10 field kit, copied as is) */

/* a paddle wheel whose axle points along "x", "y" or "z"; .spin(angle) turns it about the axle */
function paddleAx(k, n, at, size, axis = "z", o = {}) {
  const m = k.mat({ c: o.c || "ink", o: o.o ?? 1, emi: .05 }), outer = new T3.Group(), G = new T3.Group(), w = size * .16, h = size * .55;
  for (let i = 0; i < 2; i++) { const b = new T3.Mesh(new T3.BoxGeometry(size * 2, w, h), m); b.rotation.z = i * PI / 2; G.add(b); }
  const hub = new T3.Mesh(new T3.CylinderGeometry(w * 1.5, w * 1.5, h * 1.6, 16), m); hub.rotation.x = PI / 2; G.add(hub);
  const ax = new T3.Mesh(new T3.CylinderGeometry(w * .35, w * .35, h * 4, 8), k.mat({ c: "muted", o: .8 })); ax.rotation.x = PI / 2; G.add(ax);
  outer.add(G);
  if (axis === "x") outer.rotation.y = PI / 2; else if (axis === "y") outer.rotation.x = -PI / 2;
  outer.position.copy(k.W(at));
  return k.reg(n, outer, [m, ax.material], { spin(a) { G.rotation.z = a; return this; } });
}

/* arrows on the six faces of a small box centred at c with half-width h, for the flow through each face.
   .set(F, s) aims each arrow along F's normal component there: into the box if it enters, out if it leaves.
   aliases: n+"x", n+"y", n+"z" (one pair of faces each) and n (the box edges) */
function cubeFlux(k, n, c, h, o = {}) {
  const cols = o.cols || ["s1", "s2", "glow"];
  boxEdges(k, n + "box", c.map(v => v - h), c.map(v => v + h), { o: .7 });
  "xyz".split("").forEach((a, i) => {
    k.arrow(n + a + "0", { c: cols[i], r: o.r ?? .02 }); k.arrow(n + a + "1", { c: cols[i], r: o.r ?? .02 });
    k.alias(n + a, `${n}${a}0 ${n}${a}1`);
  });
  return {
    set(F, s) {
      "xyz".split("").forEach((a, i) => [0, 1].forEach(j => {
        const sg = j ? 1 : -1, p = c.slice(); p[i] += sg * h;
        const comp = F(p)[i] * s, q = p.slice(), out = comp * sg > 0;
        // the arrow runs along +axis if comp > 0. It leaves the box on the + face and enters on the - face
        if (out) { q[i] += comp; aset(k.o[n + a + j], p, q); }
        else aset(k.o[n + a + j], p.map((v, m) => m === i ? v - comp : v), p);
      }));
      return this;
    }
  };
}

/* the part of a 2D field crossing a circle: green arrows leave, red arrows enter. Returns .set(F) */
function ringFlux(k, n, c, R, F, o = {}) {
  const N = o.n ?? 16, s = o.s ?? .3, z = o.z ?? .02, pts = rng(0, TAU, N + 1).slice(0, N).map(a => [c[0] + R * cos(a), c[1] + R * sin(a), z]);
  const nrm = p => { const dx = p[0] - c[0], dy = p[1] - c[1], L = hypot(dx, dy); return [dx / L, dy / L]; };
  const part = (p, sign) => { const f = F(p[0], p[1]), m = nrm(p), d = (f[0] * m[0] + f[1] * m[1]) * s; return d * sign > 0 ? [m[0] * d, m[1] * d, 0] : [0, 0, 0]; };
  const A = arrows(k, n + "o", pts, p => part(p, 1), { c: "good", r: o.r ?? .012 }), B = arrows(k, n + "i", pts, p => part(p, -1), { c: "bad", r: o.r ?? .012 });
  k.tube(n + "c", ringPts(c, R, z * .5, 96), { c: "ink", r: .007, o: .6 });
  k.alias(n, `${n}o ${n}i ${n}c`);
  return { set(G) { F = G; A.set(p => part(p, 1)); B.set(p => part(p, -1)); } };
}

/* the same for a sphere in 3D: points spread evenly over it */
function sphereFlux(k, n, c, R, F, o = {}) {
  const N = o.n ?? 26, s = o.s ?? .12, pts = [];
  for (let i = 0; i < N; i++) { const z = 1 - 2 * (i + .5) / N, r = sqrt(1 - z * z), a = i * 2.39996; pts.push([c[0] + R * r * cos(a), c[1] + R * r * sin(a), c[2] + R * z]); }
  const part = (p, sign) => { const f = F(p), m = [(p[0] - c[0]) / R, (p[1] - c[1]) / R, (p[2] - c[2]) / R], d = (f[0] * m[0] + f[1] * m[1] + f[2] * m[2]) * s; return d * sign > 0 ? m.map(v => v * d) : [0, 0, 0]; };
  const A = arrows(k, n + "o", pts, p => part(p, 1), { c: "good", r: o.r ?? .012 }), B = arrows(k, n + "i", pts, p => part(p, -1), { c: "bad", r: o.r ?? .012 });
  k.surf(n + "s", (u, v) => [c[0] + R * sin(u) * cos(v), c[1] + R * sin(u) * sin(v), c[2] + R * cos(u)], [0, PI, 24], [0, TAU, 40], { c: "muted", o: .16 });
  k.alias(n, `${n}o ${n}i ${n}s`);
  return { set(G) { F = G; A.set(p => part(p, 1)); B.set(p => part(p, -1)); } };
}

/* walk once around a polygon: t in [0, 1] gives a point and the unit direction of travel */
function polyWalk(V) {
  const L = V.map((p, i) => { const q = V[(i + 1) % V.length]; return hypot(q[0] - p[0], q[1] - p[1]); }), tot = L.reduce((a, b) => a + b, 0);
  return t => {
    let d = ((t % 1) + 1) % 1 * tot, i = 0;
    while (d > L[i] && i < V.length - 1) { d -= L[i]; i++; }
    const p = V[i], q = V[(i + 1) % V.length], f = d / L[i];
    return { p: [lerp(p[0], q[0], f), lerp(p[1], q[1], f), 0], d: [(q[0] - p[0]) / L[i], (q[1] - p[1]) / L[i], 0] };
  };
}
const closed = V => [...V, V[0]].map(p => [p[0], p[1], p[2] ?? 0]);

/* arrows for one component of a field along a row of points: comp(p) is a vector [a, b, c] */
const compRow = (k, n, pts, comp, o = {}) => arrows(k, n, pts, comp, { r: .013, ...o });
