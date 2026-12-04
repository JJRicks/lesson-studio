"""Render an LTspice .asc to SVG using the real .asy symbol drawings, so a schematic can be reviewed without LTspice.
Usage: python3 ascview.py <file.asc> <asy folder> <out.svg>
Handles WIRE, FLAG, SYMBOL (R0/R90/R180/R270/M0), SYMATTR InstName/Value, WINDOW overrides and TEXT. Close to what
LTspice draws, not pixel-identical: text uses a generic font and arcs are drawn as their bounding-box ellipse segment."""
import sys, re, math, pathlib
asc, asydir, out = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]

def rot(x, y, r):
    return {"R0": (x, y), "R90": (-y, x), "R180": (-x, -y), "R270": (y, -x), "M0": (-x, y), "M180": (x, -y)}[r]

def load_asy(name):
    f = asydir / (name.split("\\")[-1] + ".asy")
    g = {"lines": [], "rects": [], "circles": [], "arcs": [], "win": {}}
    for ln in f.read_text(errors="ignore").splitlines():
        p = ln.split()
        if not p: continue
        if p[0] == "LINE": g["lines"].append(tuple(map(int, p[2:6])))
        elif p[0] == "RECTANGLE": g["rects"].append(tuple(map(int, p[2:6])))
        elif p[0] == "CIRCLE": g["circles"].append(tuple(map(int, p[2:6])))
        elif p[0] == "ARC": g["arcs"].append(tuple(map(int, p[2:10])))
        elif p[0] == "WINDOW": g["win"][int(p[1])] = (int(p[2]), int(p[3]), p[4])
    return g

els, xs, ys = [], [], []
def pt(x, y): xs.append(x); ys.append(y); return f"{x},{y}"
def line(a, b, c, d, col="#1a3fd0", w=2): els.append(f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'); pt(a, b); pt(c, d)
def text(x, y, s, col="#000", size=14, anchor="start"):
    s = s.replace("&", "&amp;").replace("<", "&lt;")
    els.append(f'<text x="{x}" y="{y}" fill="{col}" font-size="{size}" text-anchor="{anchor}" dominant-baseline="middle">{s}</text>'); pt(x, y)

lines = pathlib.Path(asc).read_text(errors="ignore").splitlines()
i, ends = 0, {}
sym = None
def flush():
    if not sym: return
    name, X, Y, r, attrs, wins = sym
    g = load_asy(name)
    T = lambda x, y: (X + rot(x, y, r)[0], Y + rot(x, y, r)[1])
    for a, b, c, d in g["lines"]: line(*T(a, b), *T(c, d))
    for a, b, c, d in g["rects"]:
        P = [T(a, b), T(c, b), T(c, d), T(a, d)]
        els.append('<polygon points="' + " ".join(pt(*p) for p in P) + '" fill="none" stroke="#1a3fd0" stroke-width="2"/>')
    for a, b, c, d, sx, sy, ex, ey in g["arcs"]:
        cx, cy, rx, ry = (a + c) / 2, (b + d) / 2, abs(c - a) / 2, abs(d - b) / 2
        def onell(px, py):
            t = math.atan2((py - cy) / (ry or 1), (px - cx) / (rx or 1)); return cx + rx * math.cos(t), cy + ry * math.sin(t), t
        x1_, y1_, t1 = onell(sx, sy); x2_, y2_, t2 = onell(ex, ey)
        sweep = (t1 - t2) % (2 * math.pi)                       # LTspice arcs run counterclockwise (on screen) from start to end
        P1, P2 = T(x1_, y1_), T(x2_, y2_)
        flip = r in ("M0", "M180")
        els.append(f'<path d="M{P1[0]} {P1[1]} A{rx} {ry} 0 {1 if sweep > math.pi else 0} {1 if flip else 0} {P2[0]} {P2[1]}" fill="none" stroke="#1a3fd0" stroke-width="2"/>')
        pt(*P1); pt(*P2)
    for a, b, c, d in g["circles"]:
        (x1, y1), (x2, y2) = T(a, b), T(c, d)
        els.append(f'<ellipse cx="{(x1+x2)/2}" cy="{(y1+y2)/2}" rx="{abs(x2-x1)/2}" ry="{abs(y2-y1)/2}" fill="none" stroke="#1a3fd0" stroke-width="1.5" stroke-dasharray="{"" if len(g["arcs"]) == 0 else ""}"/>')
        pt(x1, y1); pt(x2, y2)
    for k, val in ((0, attrs.get("InstName", "")), (3, attrs.get("Value", ""))):
        w = wins.get(k) or g["win"].get(k)
        if not w: continue
        wx, wy, al = w
        if k in wins: tx, ty = X + wx, Y + wy           # WINDOW lines in the .asc are already in rotated space
        else: tx, ty = T(wx, wy)
        anchor = "middle" if al in ("Center", "VCenter", "VTop", "VBottom", "Top", "Bottom") else ("end" if al == "Right" else "start")
        text(tx, ty, val, "#000" if k == 0 else "#333", 14 if k == 0 else 13, anchor)

for ln in lines:
    p = ln.split(" ", 1)
    if ln.startswith("WIRE"):
        a, b, c, d = map(int, ln.split()[1:5]); line(a, b, c, d)
        for q in ((a, b), (c, d)): ends[q] = ends.get(q, 0) + 1
    elif ln.startswith("SYMBOL"):
        flush(); _, name, X, Y, r = ln.split()[:5]; sym = (name, int(X), int(Y), r, {}, {})
    elif ln.startswith("SYMATTR") and sym:
        _, k, *v = ln.split(" "); sym[4][k] = " ".join(v)
    elif ln.startswith("WINDOW") and sym:
        _, k, x, y, al, *_ = ln.split(); sym[5][int(k)] = (int(x), int(y), al)
    elif ln.startswith("FLAG"):
        flush(); sym = None
        _, x, y, nm = ln.split()[:4]; x, y = int(x), int(y)
        if nm == "0":
            line(x, y, x, y + 16); line(x - 16, y + 16, x + 16, y + 16); line(x - 16, y + 16, x, y + 32); line(x + 16, y + 16, x, y + 32)
        else: text(x + 6, y - 12, nm, "#0a6a2a", 14)
    elif ln.startswith("TEXT"):
        flush(); sym = None
        m = re.match(r"TEXT (-?\d+) (-?\d+) \w+ (\d) (.)(.*)", ln)
        if m: text(int(m[1]), int(m[2]), m[5], "#1a3fd0" if m[4] == ";" else "#000", 11 + 2 * int(m[3]) if m[3] != "0" else 10)
flush()
for (x, y), n in ends.items():
    if n >= 3: els.append(f'<rect x="{x-4}" y="{y-4}" width="8" height="8" fill="#1a3fd0"/>')
x0, y0, x1, y1 = min(xs) - 30, min(ys) - 30, max(xs) + 200, max(ys) + 30
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1-x0} {y1-y0}" width="{x1-x0}" height="{y1-y0}" font-family="Consolas, Menlo, monospace"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="#d9d9d9"/>' + "".join(els) + "</svg>"
pathlib.Path(out).write_text(svg)
print("wrote", out, f"{x1-x0}x{y1-y0}")
