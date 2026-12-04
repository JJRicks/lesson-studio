/* Drawing helpers for this lesson's 2D scenes. Card helpers (budget, ruler, pick, op, lines, ring) come from the wk7
   lesson; axes comes from wk13. Coordinates are the scene's box units, y down. Cards draw with { side: true }. */
const BOX = { view: "2d", box: [12, 6, 776, 372], side: [488, 12, 292, 352] };
const CX = 632;
const SC = {
  box(k, n, x, y, w, h, title = "") { return k.group(n, s => SC.card(s, x, y, w, h, title), { side: true }); },
  card(s, x, y, w, h, title) { s.rect(x, y, w, h, "soft"); if (title) s.text([x + 12, y + 17], title, { cls: "sm" }); },
  /* a stacked bar: the loop's supply voltage, split among the parts that spend it. parts: [{ v, c, t }] */
  budget(k, n, x, y, w, title, total, parts) {
    return k.group(n, s => {
      SC.card(s, x, y, w, 92, title);
      const bw = w - 24, sc = bw / total; let cx = x + 12;
      parts.forEach((p, i) => {
        const pw = Math.max(p.v * sc, 3), r = s.rect(cx, y + 30, pw, 22, "fillc");
        r.setAttribute("style", `--c:var(--${p.c});opacity:.78`);
        const last = i === parts.length - 1, first = i === 0, tx = first ? x + 12 : last ? x + w - 12 : cx + pw / 2;
        s.text([tx, y + (i % 2 ? 82 : 66)], p.t, { cls: "sm", anchor: first ? "start" : last ? "end" : "middle", c: p.tc || "ink" });
        cx += pw;
      });
    }, { side: true });
  },
  /* a linear stretch of the E24 list with an optional arrow at the calculated value */
  ruler(k, n, x, y, w, title, ticks, lo, hi, mark) {
    return k.group(n, s => {
      SC.card(s, x, y, w, 92, title);
      const X = v => x + 22 + (v - lo) / (hi - lo) * (w - 44), yy = y + 54;
      s.wire([[x + 16, yy], [x + w - 16, yy]], "w thin");
      ticks.forEach(t => { s.wire([[X(t), yy - 9], [X(t), yy + 9]]); s.text([X(t), yy + 23], t.toFixed(1), { anchor: "middle", cls: "sm" }); });
      if (mark != null) { const g = s.group(); g.g.setAttribute("style", "--c:var(--cursor)"); g.wire([[X(mark), yy - 30], [X(mark), yy + 4]], "w tint"); g.head([X(mark), yy + 4], [X(mark), yy - 30], 9, "head tint"); }
      k.rx = k.rx || {}; k.rx[n] = X;
    }, { side: true });
  },
  /* a highlight ring on one tick of a ruler made above */
  pick(k, n, ruler, v, y, c = "good") {
    return k.group(n, s => { const x = k.rx[ruler](v), g = s.group(); g.g.setAttribute("style", `--c:var(--${c})`); svgEl("circle", { cx: x, cy: y + 54, r: 12, class: "w tint" }, g.g); }, { side: true });
  },
  /* an LTspice-style printout. rows: [[name, value]] */
  op(k, n, x, y, w, rows, title = "--- Operating Point ---") {
    return k.group(n, s => {
      SC.card(s, x, y, w, 30 + rows.length * 24, title);
      rows.forEach(([a, b], i) => { s.text([x + 14, y + 42 + i * 24], a); s.text([x + w - 14, y + 42 + i * 24], b, { anchor: "end", c: b === "?" ? "muted" : "ink" }); });
    }, { side: true });
  },
  /* a text card: lines of plain text */
  lines(k, n, x, y, w, title, rows, o = {}) {
    return k.group(n, s => {
      SC.card(s, x, y, w, 30 + rows.length * (o.lh || 20), title);
      rows.forEach((r, i) => s.text([x + 14, y + 40 + i * (o.lh || 20)], r, { cls: o.cls === undefined ? "sm" : o.cls, c: o.c || "ink" }));
    }, { side: true });
  },
  ring(k, n, p, rx, ry, c = "cursor") {
    return k.group(n, s => { const g = s.group(); g.g.setAttribute("style", `--c:var(--${c})`); svgEl("ellipse", { cx: p[0], cy: p[1], rx, ry, class: "w tint" }, g.g); });
  }
};

/* a small plot inside a side card: a frame with axis names, and maps X(v), Y(v). o = { x: [lo, hi], y: [lo, hi], xl, yl, lm } */
function axes(k, n, x, y, w, h, o) {
  const L = x + (o.lm || 34), R = x + w - 14, T = y + 26, B = y + h - 26;
  const X = v => L + (v - o.x[0]) / (o.x[1] - o.x[0]) * (R - L), Y = v => B - (v - o.y[0]) / (o.y[1] - o.y[0]) * (B - T);
  const q = k.group(n, s => {
    SC.card(s, x, y, w, h, o.title || "");
    s.wire([[L, T - 4], [L, B], [R, B]], "w thin");
    s.text([R, B + 14], o.xl || "", { anchor: "end", cls: "sm" }); s.text([L + 6, T - 6], o.yl || "", { cls: "sm" });
    (o.yt || []).forEach(([v, t]) => { s.wire([[L - 3, Y(v)], [R, Y(v)]], "w dash"); s.text([L - 6, Y(v)], t, { anchor: "end", cls: "sm" }); });
    (o.xt || []).forEach(([v, t]) => { s.wire([[X(v), B], [X(v), T]], "w dash"); s.text([X(v), B + 14], t, { anchor: "middle", cls: "sm" }); });
  }, { side: true });
  return Object.assign(q, { X, Y, L, R, T, B });
}
