"""Render an LTspice .asc to SVG using the real .asy symbol drawings, so a schematic can be reviewed without LTspice.
Usage: python3 ascview.py <file.asc> <asy folder> <out.svg>
Handles WIRE, FLAG (ground, net labels, IOPIN ports), SYMBOL (R0/R90/R180/R270/M0), SYMATTR InstName/Value, WINDOW
overrides and TEXT. Text is drawn at LTspice's size (size 2 is about 26 units tall) and placed by LTspice's rules:
WINDOW positions are in the symbol's own frame and rotate with it; a net label on a wire's end runs away from the wire
(vertical on a vertical wire); a label mid-wire sits centred above it. Close to LTspice, not pixel-identical."""
import sys, re, math, pathlib
asc, asydir, out = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]
BLUE, INK = "#1a3fd0", "#000"
FS = {0: 13, 1: 16, 2: 24, 3: 32}       # LTspice font size index -> SVG font size

def rot(x, y, r):
    return {"R0": (x, y), "R90": (-y, x), "R180": (-x, -y), "R270": (y, -x), "M0": (-x, y), "M180": (x, -y)}[r]
def screen_just(j, r):
    if r == "R0": return j
    if r == "M0": return {"Left": "Right", "Right": "Left"}.get(j, j)
    if r == "R180": return {"Left": "Right", "Right": "Left", "Top": "Bottom", "Bottom": "Top"}.get(j, j)
    if r == "R90": return {"VTop": "Top", "VBottom": "Bottom", "VCenter": "Center"}.get(j, j)
    if r == "R270": return {"VTop": "Bottom", "VBottom": "Top", "VCenter": "Center"}.get(j, j)
    return j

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
def line(a, b, c, d, col=BLUE, w=2): els.append(f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'); pt(a, b); pt(c, d)
def text(x, y, s, just="Left", size=2, col=INK, vertical=False):
    s = s.replace("&", "&amp;").replace("<", "&lt;")
    anchor = {"Left": "start", "Right": "end"}.get(just, "middle")
    base = {"Top": "hanging", "Bottom": "text-after-edge"}.get(just, "middle")
    tr = f' transform="rotate(-90 {x} {y})"' if vertical else ""
    els.append(f'<text x="{x}" y="{y}" fill="{col}" font-size="{FS[size]}" text-anchor="{anchor}" dominant-baseline="{base}"{tr}>{s}</text>'); pt(x, y)

lines = pathlib.Path(asc).read_text(errors="ignore").splitlines()
wires = [tuple(map(int, l.split()[1:5])) for l in lines if l.startswith("WIRE")]
def wire_dirs(p):
    out = []
    for x1, y1, x2, y2 in wires:
        for (ax, ay), (bx, by) in (((x1, y1), (x2, y2)), ((x2, y2), (x1, y1))):
            if (ax, ay) == p: out.append("L" if bx < ax else "R" if bx > ax else "U" if by < ay else "D")
    return out
iopins = {(int(l.split()[1]), int(l.split()[2])) for l in lines if l.startswith("IOPIN")}

ends, sym = {}, None
def flush():
    if not sym: return
    name, X, Y, r, attrs, wins = sym
    g = load_asy(name)
    T = lambda x, y: (X + rot(x, y, r)[0], Y + rot(x, y, r)[1])
    for a, b, c, d in g["lines"]: line(*T(a, b), *T(c, d))
    for a, b, c, d in g["rects"]:
        P = [T(a, b), T(c, b), T(c, d), T(a, d)]
        els.append('<polygon points="' + " ".join(pt(*p) for p in P) + f'" fill="none" stroke="{BLUE}" stroke-width="2"/>')
    for a, b, c, d, sx, sy, ex, ey in g["arcs"]:
        cx, cy, rx, ry = (a + c) / 2, (b + d) / 2, abs(c - a) / 2, abs(d - b) / 2
        def onell(px, py):
            t = math.atan2((py - cy) / (ry or 1), (px - cx) / (rx or 1)); return cx + rx * math.cos(t), cy + ry * math.sin(t), t
        x1_, y1_, t1 = onell(sx, sy); x2_, y2_, t2 = onell(ex, ey)
        sweep = (t1 - t2) % (2 * math.pi)                       # LTspice arcs run counterclockwise (on screen) from start to end
        P1, P2 = T(x1_, y1_), T(x2_, y2_)
        flip = r in ("M0", "M180")
        els.append(f'<path d="M{P1[0]} {P1[1]} A{rx} {ry} 0 {1 if sweep > math.pi else 0} {1 if flip else 0} {P2[0]} {P2[1]}" fill="none" stroke="{BLUE}" stroke-width="2"/>')
        pt(*P1); pt(*P2)
    for a, b, c, d in g["circles"]:
        (x1, y1), (x2, y2) = T(a, b), T(c, d)
        els.append(f'<ellipse cx="{(x1+x2)/2}" cy="{(y1+y2)/2}" rx="{abs(x2-x1)/2}" ry="{abs(y2-y1)/2}" fill="none" stroke="{BLUE}" stroke-width="1.5"/>')
        pt(x1, y1); pt(x2, y2)
    for k, val in ((0, attrs.get("InstName", "")), (3, attrs.get("Value", ""))):
        w = wins.get(k) or g["win"].get(k)
        if not w: continue
        wx, wy, j = w                                            # both the .asy and the .asc give windows in the symbol's frame
        tx, ty = T(wx, wy)
        if k == 3 and val[:1].isdigit(): val = re.sub(r"(?<=\d)u$", "µ", val)
        text(tx, ty, val, screen_just(j, r))

for ln in lines:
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
        _, x, y, nm = ln.split()[:4]; x, y = int(x), int(y); ds = wire_dirs((x, y))
        if nm == "0":
            d = ds[0] if len(ds) == 1 else "U"
            # the ground symbol, drawn pointing down, then turned to point away from its wire
            G = [(0, 0, 0, 16), (-16, 16, 16, 16), (-16, 16, 0, 32), (16, 16, 0, 32)]
            turn = {"U": lambda a, b: (a, b), "D": lambda a, b: (a, -b), "R": lambda a, b: (-b, a), "L": lambda a, b: (b, a)}[d]
            for a, b, c, e in G:
                (p, q), (s_, t) = turn(a, b), turn(c, e); line(x + p, y + q, x + s_, y + t)
        else:
            io = (x, y) in iopins
            if len(ds) != 1: text(x, y - 14, nm, "Center")
            elif ds[0] == "L": text(x + (14 if io else 6), y, nm, "Left")
            elif ds[0] == "R": text(x - (14 if io else 6), y, nm, "Right")
            elif ds[0] == "D": text(x - 2, y - 6, nm, "Left", vertical=True)
            else: text(x - 2, y + 6, nm, "Right", vertical=True)
            if io and len(ds) == 1 and ds[0] in "LR":
                n = len(nm) * 13 + 20; sg = 1 if ds[0] == "L" else -1
                P = [(x, y), (x + sg * 10, y - 14), (x + sg * n, y - 14), (x + sg * n, y + 14), (x + sg * 10, y + 14)]
                els.append('<polygon points="' + " ".join(pt(*p) for p in P) + f'" fill="none" stroke="{BLUE}" stroke-width="2"/>')
    elif ln.startswith("TEXT"):
        flush(); sym = None
        m = re.match(r"TEXT (-?\d+) (-?\d+) \w+ (\d) (.)(.*)", ln)
        if m: text(int(m[1]), int(m[2]), m[5], "Left", int(m[3]), BLUE if m[4] == ";" else INK)
flush()
for (x, y), n in ends.items():
    if n >= 3: els.append(f'<rect x="{x-4}" y="{y-4}" width="8" height="8" fill="{BLUE}"/>')
x0, y0, x1, y1 = min(xs) - 40, min(ys) - 40, max(xs) + 260, max(ys) + 40
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1-x0} {y1-y0}" width="{x1-x0}" height="{y1-y0}" '
       f'font-family="Arial, Helvetica, sans-serif" font-weight="bold"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="#c0c0c0"/>'
       + "".join(els) + "</svg>")
pathlib.Path(out).write_text(svg)
print("wrote", out, f"{x1-x0}x{y1-y0}")
