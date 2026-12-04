"""Write the DC Output Power Supply schematic (Figure 4 of the project document) as an LTspice .asc file, with the five
values the student calculates (R5, Rbias2, R1, Rf, Cf) left as "?". Every pin position comes from LTspice's own .asy
symbol files. Two checks run before anything is written:
  1. connectivity: the netlist built from the drawing's geometry must match the intended one;
  2. layout: no label may overlap another label, a wire or a part, and no part may overlap another. Label sizes are
     measured from a real LTspice screenshot (size-2 text: about 13-15 units a character, 26 units tall).
Also writes asc-preview.svg, which draws the boxes the layout check uses.

Run:  python3 lessons/dc-power-supply-project/asc.py [--filled]      (--filled writes the 6 V design values instead)
"""
import sys, pathlib
FILLED = "--filled" in sys.argv
HERE = pathlib.Path(__file__).resolve().parent
OUTDIR = pathlib.Path("/Users/joelr/Documents/BYUI Assignments/Semester 7")
NAME = "DC Output Power Supply 6V (values filled).asc" if FILLED else "DC Output Power Supply 6V (blank values).asc"

# pin offsets (x, y) from LTspice's .asy files, unrotated
PINS = {
    "res": {"A": (16, 16), "B": (16, 96)},
    "cap": {"A": (16, 0), "B": (16, 64)},
    "polcap": {"+": (16, 0), "-": (16, 64)},
    "diode": {"A": (16, 0), "K": (16, 64)},
    "zener": {"A": (16, 0), "K": (16, 64)},
    "LED": {"A": (16, 0), "K": (16, 64)},
    "nmos": {"D": (48, 0), "G": (0, 80), "S": (48, 96)},
    "npn": {"C": (64, 0), "B": (0, 48), "E": (64, 96)},
    "OpAmps\\\\LT1013": {"In+": (-32, 80), "In-": (-32, 48), "V+": (0, 32), "V-": (0, 96), "OUT": (32, 64)},
    "References\\\\LT1004-2.5": {"VOUT": (0, -32), "GND": (0, 32)},
    "voltage": {"+": (0, 16), "-": (0, 96)},
}
# the drawn body of each symbol, unrotated (x1, y1, x2, y2), trimmed to the part that matters for overlaps
BODY = {
    "res": (0, 24, 32, 88), "cap": (0, 20, 32, 44), "polcap": (-4, 12, 36, 48), "diode": (0, 16, 32, 48),
    "zener": (-4, 16, 36, 48), "LED": (0, 16, 72, 56), "nmos": (8, 8, 48, 88), "npn": (16, 8, 64, 88),
    "OpAmps\\\\LT1013": (-32, 32, 32, 96), "References\\\\LT1004-2.5": (-20, -16, 20, 16), "voltage": (-24, 24, 24, 88),
}
# the .asy files' own label windows: {0: InstName, 3: Value} -> (x, y, justification)
WIN = {
    "res": {0: (36, 40, "Left"), 3: (36, 76, "Left")}, "cap": {0: (24, 8, "Left"), 3: (24, 56, "Left")},
    "polcap": {0: (24, 8, "Left"), 3: (24, 57, "Left")}, "diode": {0: (24, 0, "Left"), 3: (24, 64, "Left")},
    "zener": {0: (24, 0, "Left"), 3: (24, 64, "Left")}, "LED": {0: (24, 0, "Left"), 3: (24, 64, "Left")},
    "nmos": {0: (56, 32, "Left"), 3: (56, 72, "Left")}, "npn": {0: (56, 32, "Left"), 3: (56, 68, "Left")},
    "OpAmps\\\\LT1013": {0: (16, 32, "Left"), 3: (16, 96, "Left")},
    "References\\\\LT1004-2.5": {0: (30, -32, "Left"), 3: (16, 32, "Left")}, "voltage": {0: (24, 16, "Left"), 3: (24, 96, "Left")},
}
def rot(p, r):
    x, y = p
    return {"R0": (x, y), "R90": (-y, x), "R180": (-x, -y), "R270": (y, -x), "M0": (-x, y), "M180": (x, -y)}[r]
def screen_just(j, r):
    """How LTspice shows a window's justification once the symbol is rotated. Checked against a real screenshot for
    R0, M0, R180 (Left -> Right), R90 (VTop/VBottom -> Top/Bottom) and R270 (VTop -> Bottom, VBottom -> Top)."""
    if r == "R0": return j
    if r == "M0": return {"Left": "Right", "Right": "Left"}.get(j, j)
    if r == "R180": return {"Left": "Right", "Right": "Left", "Top": "Bottom", "Bottom": "Top"}[j]
    if r == "R90": return {"VTop": "Top", "VBottom": "Bottom", "VCenter": "Center"}[j]
    if r == "R270": return {"VTop": "Bottom", "VBottom": "Top", "VCenter": "Center"}[j]
    raise ValueError((j, r))

V = dict(R5="4.7", Rbias2="39k", R1="13k", Rf="18k", Cf="820u") if FILLED else dict(R5="?", Rbias2="?", R1="?", Rf="?", Cf="?")
WIDE = dict(R5="4.7", Rbias2="39k", R1="13k", Rf="18k", Cf="820u")      # the layout check uses whichever is wider

# window overrides for rotated parts, in the symbol's own frame (as LTspice writes them)
RES90 = {0: (0, 56, "VBottom"), 3: (32, 56, "VTop")}           # name above, value below a sideways resistor
CAP90 = {0: (0, 32, "VBottom"), 3: (32, 32, "VTop")}
DIO270 = {0: (32, 32, "VTop"), 3: (0, 32, "VBottom")}           # name above, value below a diode pointing right
Q1WIN = {0: (-56, 72, "Center"), 3: (-56, 108, "Center")}       # right of the base, under its wire; Center reads the same mirrored

# (instance, symbol, x, y, rotation, value, window overrides)
PARTS = [
    ("D1", "diode", 112, 64, "R270", "1N4007", DIO270),
    ("D2", "diode", 112, 336, "R270", "1N4007", DIO270),
    ("Cf", "polcap", 304, 168, "R90", V["Cf"], CAP90),
    ("Rbias1", "res", 288, 320, "R0", "220", None),
    ("D3", "LED", 288, 448, "R0", "QTLP690C", {3: (24, 80, "Left")}),     # value below the light arrows
    ("DZ1", "zener", 320, 624, "R180", "BZX84C12L", None),
    ("Rbias2", "res", 496, 272, "R0", V["Rbias2"], None),
    ("LM385", "References\\\\LT1004-2.5", 512, 592, "R0", "LT1004-2.5", None),
    ("C1", "cap", 720, 560, "R0", "0.1u", None),
    ("R1", "res", 864, 336, "R90", V["R1"], RES90),
    ("Rf", "res", 944, 336, "R90", V["Rf"], RES90),
    ("U1A", "OpAmps\\\\LT1013", 912, 448, "R0", "LT1013", None),
    ("U1B", "OpAmps\\\\LT1013", 1232, 448, "R0", "LT1013", None),
    ("C2", "cap", 1344, 336, "R90", "0.01u", CAP90),
    ("R2", "res", 1264, 240, "R90", "1k", RES90),
    ("R3", "res", 1392, 144, "R0", "10k", None),
    ("Q1", "npn", 1568, 144, "M0", "2N3904", Q1WIN),
    ("R4", "res", 1648, 112, "R90", "1k", RES90),
    ("M1", "nmos", 1664, 48, "R0", "AOTF296L", None),
    ("R5", "res", 1696, 208, "R0", V["R5"], None),
    ("R6", "res", 1488, 400, "R0", "1Meg", None),
    ("C3", "cap", 1600, 416, "R0", "0.1u", None),
    ("Cout", "polcap", 1696, 416, "R0", "22u", None),
    # test bench, below the drawing: a center-tapped transformer as two sine sources, and a load
    ("V1", "voltage", 96, 976, "R0", "SINE(0 18 60)", None),
    ("V2", "voltage", 352, 976, "R0", "SINE(0 18 60 0 0 180)", None),
    ("Rload", "res", 1696, 944, "R0", "100", None),
]
WIRES = [
    # inputs, rectifier and the Vfiltered rail
    (32, 48, 112, 48), (176, 48, 304, 48), (304, 48, 400, 48), (400, 48, 512, 48), (512, 48, 1712, 48),
    (32, 320, 112, 320), (176, 320, 304, 320), (304, 48, 304, 184), (304, 184, 304, 320), (240, 184, 176, 184),
    # LED indicator
    (304, 320, 304, 336), (304, 416, 304, 448), (304, 512, 304, 560), (304, 624, 304, 656),
    # reference
    (512, 48, 512, 288), (512, 368, 512, 528), (512, 528, 512, 560), (512, 624, 512, 656),
    (512, 528, 624, 528), (624, 528, 736, 528), (736, 528, 880, 528), (736, 528, 736, 560), (736, 624, 736, 656),
    # U1A and its gain resistors
    (880, 496, 848, 496), (848, 496, 848, 352), (768, 352, 736, 352), (736, 352, 736, 384), (928, 352, 1088, 352),
    (1088, 352, 1088, 512), (944, 512, 1088, 512), (912, 480, 912, 432), (912, 432, 944, 432), (912, 544, 912, 576),
    # Vref to U1B
    (1088, 512, 1088, 528), (1088, 528, 1136, 528), (1136, 528, 1200, 528),
    # U1B, its feedback and supplies
    (1200, 496, 1168, 496), (1168, 496, 1168, 352), (1168, 352, 1168, 256), (1168, 352, 1280, 352),
    (1344, 352, 1408, 352), (1264, 512, 1408, 512), (1408, 512, 1408, 352), (1408, 352, 1408, 240),
    (1232, 480, 1232, 432), (1232, 432, 1264, 432), (1232, 544, 1232, 576),
    (1248, 256, 1504, 256),
    # gate drive, current limit and MOSFET
    (1408, 160, 1408, 128), (1408, 128, 1504, 128), (1504, 128, 1504, 144), (1504, 128, 1552, 128), (1632, 128, 1664, 128),
    (1712, 144, 1712, 192), (1568, 192, 1712, 192), (1712, 192, 1712, 224),
    # output
    (1504, 240, 1504, 256), (1504, 256, 1504, 384), (1504, 384, 1504, 416), (1504, 384, 1616, 384), (1616, 384, 1616, 416),
    (1616, 384, 1712, 384), (1712, 304, 1712, 384), (1712, 384, 1712, 416), (1712, 384, 1840, 384),
    (1504, 496, 1504, 512), (1616, 480, 1616, 512), (1712, 480, 1712, 512), (1504, 512, 1616, 512), (1616, 512, 1712, 512),
    (1712, 512, 1712, 528),
    # test bench
    (96, 992, 96, 944), (96, 1072, 96, 1104), (352, 992, 352, 944), (352, 1072, 352, 1104),
    (1712, 960, 1712, 928), (1712, 1040, 1712, 1072),
]
FLAGS = [  # (x, y, net name); "0" is ground
    (32, 48, "In1"), (32, 320, "In2"), (176, 184, "0"), (400, 48, "Vfiltered"), (304, 656, "0"), (512, 656, "0"),
    (736, 656, "0"), (624, 528, "V_2.5V"), (736, 384, "0"), (912, 576, "0"), (1136, 528, "Vref"), (944, 432, "Vfiltered"),
    (1264, 432, "Vfiltered"), (1232, 576, "0"), (1712, 528, "0"), (1840, 384, "Vout"),
    (96, 944, "In1"), (96, 1104, "0"), (352, 944, "In2"), (352, 1104, "0"), (1712, 928, "Vout"), (1712, 1072, "0"),
]
IOPINS = {(32, 48): "In", (32, 320): "In", (1840, 384): "Out"}
TEXTS = [  # (x, y, text, size); ";" is a comment, "!" a SPICE directive
    (560, -72, ";DC Output Power Supply with Current Limit (Vout = 6 V)", 2),
    (560, -40, ";Your Name", 2),
    (208, 224, ";50V", 1), (80, 184, ";Gnd", 2), (1744, 544, ";Gnd", 2),
    (200, 592, ";12V", 1), (232, 480, ";Red", 1),
    (512, 744, ";LM385-2.5 reference: simulated with its twin, the LT1004-2.5", 1),
    (512, 768, ";U1 = LM358N dual op-amp: simulated with the pin-compatible LT1013", 1),
    (512, 792, ";M1 = AOTF296L (100 V, TO-220F): simulated with the approximate VDMOS model in the test bench", 1),
    (24, 848, ";--- Test bench: delete everything below this line for your report figure ---", 2),
    (512, 912, ";Center-tapped transformer: two 60 Hz sines, 180 degrees apart. Set the peak to match your transformer.", 1),
    (1296, 1000, ";Load: set Rload for your test point", 1),
    (512, 960, "!.tran 0 0.5 0.3 20u", 2),
    (512, 1136, "!.model AOTF296L VDMOS(Vto=2.9 Kp=29.9 Rd=6m Rs=4m Rg=1 Rb=8m Lambda=0.02 Cgs=2.5n Cgdmax=1n Cgdmin=40p Cjo=0.6n Is=1p ksubthres=0.1 Vds=100 Ron=16m Qg=40n mfg=AOS)", 1),
    (512, 1160, ";AOTF296L model: approximate, fitted to VT = 2.9 V and ID = 66 A at VGS = VDS = 5 V (MOSFET HW 3).", 1),
]
if not FILLED:
    TEXTS.append((560, -8, ";Fill in R5, Rbias2, R1, Rf and Cf (shown as ?) before simulating.", 2))

INTENDED = {
    "In1": ["D1.A", "V1.+"], "In2": ["D2.A", "V2.+"],
    "Vfiltered": ["D1.K", "D2.K", "Cf.+", "Rbias1.A", "Rbias2.A", "U1A.V+", "U1B.V+", "M1.D"],
    "0": ["Cf.-", "DZ1.A", "LM385.GND", "C1.B", "U1A.V-", "U1B.V-", "R1.B", "R6.B", "C3.B", "Cout.-", "V1.-", "V2.-", "Rload.B"],
    "led1": ["Rbias1.B", "D3.A"], "led2": ["D3.K", "DZ1.K"],
    "V_2.5V": ["Rbias2.B", "LM385.VOUT", "C1.A", "U1A.In+"],
    "fbA": ["U1A.In-", "R1.A", "Rf.B"], "Vref": ["Rf.A", "U1A.OUT", "U1B.In+"],
    "fbB": ["U1B.In-", "R2.B", "C2.B"], "outB": ["U1B.OUT", "C2.A", "R3.B"],
    "gd": ["R3.A", "Q1.C", "R4.B"], "gate": ["R4.A", "M1.G"], "src": ["M1.S", "Q1.B", "R5.A"],
    "Vout": ["R5.B", "Q1.E", "R2.A", "R6.A", "C3.A", "Cout.+", "Rload.A"],
}

# ---------- check 1: connectivity ----------
pins = {}
for inst, sym, x, y, r, *_ in PARTS:
    for pn, off in PINS[sym].items():
        dx, dy = rot(off, r); pins[f"{inst}.{pn}"] = (x + dx, y + dy)
parent = {}
def find(p):
    parent.setdefault(p, p)
    while parent[p] != p: parent[p] = parent[parent[p]]; p = parent[p]
    return p
def union(a, b): parent[find(a)] = find(b)
for x1, y1, x2, y2 in WIRES: union((x1, y1), (x2, y2))
first = {}
for x, y, nm in FLAGS:                      # LTspice joins every flag with the same name into one net
    if nm in first: union((x, y), first[nm])
    else: first[nm] = (x, y)
def on_interior(p, w):
    x1, y1, x2, y2 = w
    if (x1, y1) == p or (x2, y2) == p: return False
    if x1 == x2 == p[0]: return min(y1, y2) < p[1] < max(y1, y2)
    if y1 == y2 == p[1]: return min(x1, x2) < p[0] < max(x1, x2)
    return False
problems = []
ends = {(w[0], w[1]) for w in WIRES} | {(w[2], w[3]) for w in WIRES}
for p in list(pins.values()) + [(f[0], f[1]) for f in FLAGS] + list(ends):
    for w in WIRES:
        if on_interior(p, w): problems.append(f"point {p} lands inside wire {w} (ambiguous in LTspice)")
for x1, y1, x2, y2 in WIRES:
    if x1 != x2 and y1 != y2: problems.append(f"diagonal wire {(x1, y1, x2, y2)}")
touched = set(ends) | {(f[0], f[1]) for f in FLAGS}
for n, p in pins.items():
    if p not in touched and sum(1 for q in pins.values() if q == p) < 2: problems.append(f"pin {n} at {p} is not connected to anything")
names = {}
for x, y, nm in FLAGS: names.setdefault(find((x, y)), set()).add(nm)
nets = {}
for n, p in pins.items(): nets.setdefault(find(p), []).append(n)
want = {tuple(sorted(v)): k for k, v in INTENDED.items()}
seen = set()
for root, members in nets.items():
    key, labels = tuple(sorted(members)), sorted(names.get(root, []))
    if key not in want: problems.append(f"unexpected net {list(key)} {labels}")
    else:
        seen.add(key); nm = want[key]
        if nm in ("Vfiltered", "0", "In1", "In2", "Vout", "V_2.5V", "Vref") and nm not in labels: problems.append(f"net {nm} lacks its label {labels}")
        if len(set(labels)) > 1: problems.append(f"net {nm} has two names {labels}")
for k, v in INTENDED.items():
    if tuple(sorted(v)) not in seen: problems.append(f"missing net {k}: {v}")
if problems:
    print("CONNECTIVITY PROBLEMS:"); [print("  " + p) for p in problems]; sys.exit(1)
print(f"connectivity ok: {len(INTENDED)} nets, {len(pins)} pins, {len(WIRES)} wires")

# ---------- check 2: layout (nothing overlaps) ----------
def text_w(s, size):
    """Width of LTspice's bold label text, in schematic units, fitted to a screenshot (Rbias2 79, 1N4007 90, LT1004-2.5 131)."""
    w = 0
    for c in s:
        if c in "ilIjtfr.,:;!|'()[]- ": w += 7.5
        elif c in "mwMW": w += 19.5
        elif c.isupper() or c.isdigit() or c in "?_=+µu/": w += 14.8
        else: w += 13.5
    return w * (1 if size == 2 else .68)
text_h = lambda size: 26 if size == 2 else 18
def box_for(ax, ay, just, w, h):
    return {"Left": (ax, ay - h / 2, ax + w, ay + h / 2), "Right": (ax - w, ay - h / 2, ax, ay + h / 2),
            "Center": (ax - w / 2, ay - h / 2, ax + w / 2, ay + h / 2), "Top": (ax - w / 2, ay, ax + w / 2, ay + h),
            "Bottom": (ax - w / 2, ay - h, ax + w / 2, ay)}[just]
def tbox(x1, y1, x2, y2):
    return (min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2))

texts, bodies = [], []            # (label, box)
for inst, sym, x, y, r, val, ov in PARTS:
    (a, b), (c, d) = rot(BODY[sym][:2], r), rot(BODY[sym][2:], r)
    bodies.append((inst, tbox(x + a, y + b, x + c, y + d)))
    wins = dict(WIN[sym]); wins.update(ov or {})
    for k, s in ((0, inst), (3, WIDE.get(inst, val) if inst in ("Cf", "Rbias2", "R1", "Rf", "R5") else val)):
        wx, wy, j = wins[k]; dx, dy = rot((wx, wy), r)
        s = s.replace("u", "µ") if k == 3 and s[:1].isdigit() else s
        texts.append((f"{inst} {'name' if k == 0 else 'value'}", box_for(x + dx, y + dy, screen_just(j, r), text_w(s, 2), 26)))
def wire_dirs(p):
    out = []
    for x1, y1, x2, y2 in WIRES:
        for (ax, ay), (bx, by) in (((x1, y1), (x2, y2)), ((x2, y2), (x1, y1))):
            if (ax, ay) == p: out.append("L" if bx < ax else "R" if bx > ax else "U" if by < ay else "D")
    return out
for x, y, nm in FLAGS:
    ds = wire_dirs((x, y))
    if nm == "0":                 # the ground symbol points away from its wire
        d = ds[0] if len(ds) == 1 else "U"
        bodies.append((f"gnd@{x},{y}", {"U": (x - 16, y, x + 16, y + 32), "D": (x - 16, y - 32, x + 16, y), "R": (x - 32, y - 16, x, y + 16), "L": (x, y - 16, x + 32, y + 16)}[d]))
        continue
    w = text_w(nm, 2) + (30 if (x, y) in IOPINS else 0)
    if len(ds) != 1: b = (x - w / 2, y - 29, x + w / 2, y - 3)             # mid-wire: centred above
    else: b = {"L": (x + 4, y - 13, x + 4 + w, y + 13), "R": (x - 4 - w, y - 13, x - 4, y + 13),
               "D": (x - 15, y - 4 - w, x + 13, y - 2), "U": (x - 15, y + 2, x + 13, y + 4 + w)}[ds[0]]
    texts.append((f"flag {nm}@{x},{y}", b))
for x, y, s, size in TEXTS: texts.append((f"text '{s[1:30]}'", box_for(x, y, "Left", text_w(s[1:], size), text_h(size))))

def hit(a, b, pad=0):
    return a[0] < b[2] - pad and b[0] < a[2] - pad and a[1] < b[3] - pad and b[1] < a[3] - pad
def seg_hits(w, b, pad=0):
    x1, y1, x2, y2 = w
    return hit((min(x1, x2), min(y1, y2), max(x1, x2) + .01, max(y1, y2) + .01), b, pad)
LOOSE = {inst for inst, sym, *_ in PARTS if sym in ("OpAmps\\\\LT1013", "polcap")}
pinset = {inst: {p for n, p in pins.items() if n.split(".")[0] == inst} for inst, *_ in PARTS}
lay = []
for i, (na, a) in enumerate(texts):
    for nb, b in texts[i + 1:]:
        if hit(a, b, 1): lay.append(f"{na} overlaps {nb}")
    for nb, b in bodies:            # an op-amp's or polarized cap's own labels sit inside its outline box by LTspice's design
        if (na.split()[0] != nb or nb not in LOOSE) and hit(a, b, 1): lay.append(f"{na} overlaps part {nb}")
    for w in WIRES:
        if seg_hits(w, a, 1): lay.append(f"{na} sits on wire {w}")
for i, (na, a) in enumerate(bodies):
    for nb, b in bodies[i + 1:]:
        if hit(a, b, 1): lay.append(f"part {na} overlaps part {nb}")
    own = pinset.get(na, set())
    for w in WIRES:
        if (w[0], w[1]) in own or (w[2], w[3]) in own: continue
        if na.startswith("gnd@") and (int(na[4:].split(",")[0]), int(na.split(",")[1])) in ((w[0], w[1]), (w[2], w[3])): continue
        if seg_hits(w, a, 3): lay.append(f"wire {w} runs through part {na}")
if lay:
    print("LAYOUT PROBLEMS:"); [print("  " + p) for p in lay]; sys.exit(1)
print(f"layout ok: {len(texts)} labels and {len(bodies)} parts, none overlapping")

# ---------- write the .asc ----------
xs = [b[2] for _, b in texts + bodies]; ys = [b[3] for _, b in texts + bodies]
L = ["Version 4", f"SHEET 1 {int(max(xs) // 16 * 16 + 64)} {int(max(ys) // 16 * 16 + 64)}"]
L += [f"WIRE {x1} {y1} {x2} {y2}" for x1, y1, x2, y2 in WIRES]
for x, y, nm in FLAGS:
    L.append(f"FLAG {x} {y} {nm}")
    if (x, y) in IOPINS and nm != "0": L.append(f"IOPIN {x} {y} {IOPINS[(x, y)]}")
for inst, sym, x, y, r, val, ov in PARTS:
    L.append(f"SYMBOL {sym} {x} {y} {r}")
    for k, (wx, wy, j) in sorted((ov or {}).items()): L.append(f"WINDOW {k} {wx} {wy} {j} 2")
    L.append(f"SYMATTR InstName {inst}")
    L.append(f"SYMATTR Value {val}")
for x, y, s, size in TEXTS: L.append(f"TEXT {x} {y} Left {size} {s}")
out = OUTDIR / NAME
out.write_text("\n".join(L) + "\n", encoding="ascii")
print("wrote", out)

# ---------- an SVG of what the layout check sees, for review only ----------
x0, y0 = min(b[0] for _, b in texts + bodies) - 20, min(b[1] for _, b in texts + bodies) - 20
W, H = max(xs) - x0 + 20, max(ys) - y0 + 20
S = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {W} {H}" width="{W}" height="{H}" font-family="Arial" font-weight="bold">',
     f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" fill="#fff"/>']
for x1, y1, x2, y2 in WIRES: S.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#2040c0" stroke-width="2"/>')
for n, b in bodies: S.append(f'<rect x="{b[0]}" y="{b[1]}" width="{b[2]-b[0]}" height="{b[3]-b[1]}" fill="#2040c022" stroke="#2040c0"/>')
for n, b in texts: S.append(f'<rect x="{b[0]}" y="{b[1]}" width="{b[2]-b[0]}" height="{b[3]-b[1]}" fill="#e0a00033" stroke="#c08000"/>'
                             f'<text x="{b[0]+2}" y="{b[3]-6}" font-size="11" fill="#000">{n.replace("&", "&amp;").replace("<", "&lt;")}</text>')
for n, (x, y) in pins.items(): S.append(f'<circle cx="{x}" cy="{y}" r="3" fill="#c03030"/>')
S.append("</svg>")
(HERE / "asc-preview.svg").write_text("\n".join(S))
