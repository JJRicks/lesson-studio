"""Write the DC Output Power Supply schematic (Figure 4 of the project document) as an LTspice .asc file, with the five
values the student calculates (R5, Rbias2, R1, Rf, Cf) left as "?". Every pin position comes from LTspice's own .asy
symbol files, and a connectivity check builds the netlist from the drawing's geometry and compares it with the intended
one before anything is written. Also writes an SVG preview of the drawing for review.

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
def rot(p, r):
    x, y = p
    return {"R0": (x, y), "R90": (-y, x), "R180": (-x, -y), "R270": (y, -x), "M0": (-x, y), "M180": (x, -y)}[r]

V = dict(R5="4.7", Rbias2="39k", R1="13k", Rf="18k", Cf="820u") if FILLED else dict(R5="?", Rbias2="?", R1="?", Rf="?", Cf="?")

# (instance, symbol, x, y, rotation, value, extra SYMATTR lines)
PARTS = [
    ("D1", "diode", 96, 64, "R270", "1N4007"),
    ("D2", "diode", 96, 256, "R270", "1N4007"),
    ("Cf", "polcap", 240, 128, "R90", V["Cf"]),
    ("Rbias1", "res", 224, 224, "R0", "220"),
    ("D3", "LED", 224, 336, "R0", "QTLP690C"),
    ("DZ1", "zener", 256, 480, "R180", "BZX84C12L"),
    ("Rbias2", "res", 368, 208, "R0", V["Rbias2"]),
    ("LM385", "References\\\\LT1004-2.5", 384, 496, "R0", "LT1004-2.5"),
    ("C1", "cap", 496, 464, "R0", "0.1u"),
    ("R1", "res", 576, 288, "R90", V["R1"]),
    ("Rf", "res", 656, 288, "R90", V["Rf"]),
    ("U1A", "OpAmps\\\\LT1013", 624, 384, "R0", "LT1013"),
    ("U1B", "OpAmps\\\\LT1013", 832, 368, "R0", "LT1013"),
    ("C2", "cap", 912, 320, "R90", "0.01u"),
    ("R2", "res", 864, 256, "R90", "1k"),
    ("R3", "res", 928, 160, "R0", "10k"),
    ("Q1", "npn", 1088, 160, "M0", "2N3904"),
    ("R4", "res", 1120, 112, "R90", "1k"),
    ("M1", "nmos", 1136, 48, "R0", "AOTF296L"),
    ("R5", "res", 1168, 208, "R0", V["R5"]),
    ("R6", "res", 1008, 320, "R0", "1Meg"),
    ("C3", "cap", 1088, 336, "R0", "0.1u"),
    ("Cout", "polcap", 1168, 336, "R0", "22u"),
    # test bench, below the drawing: a center-tapped transformer as two sine sources, and a load
    ("V1", "voltage", 96, 704, "R0", "SINE(0 18 60)"),
    ("V2", "voltage", 256, 704, "R0", "SINE(0 18 60 0 0 180)"),
    ("Rload", "res", 1392, 672, "R0", "100"),
]
WIRES = [
    # inputs and rectifier
    (32, 48, 96, 48), (160, 48, 240, 48), (32, 240, 96, 240), (160, 240, 240, 240),
    (240, 48, 240, 144), (240, 144, 240, 240), (176, 144, 112, 144),
    # the Vfiltered rail
    (240, 48, 304, 48), (304, 48, 384, 48), (384, 48, 1184, 48),
    # LED indicator
    (240, 320, 240, 336), (240, 400, 240, 416), (240, 480, 240, 496),
    # reference
    (384, 48, 384, 224), (384, 304, 384, 464), (384, 464, 448, 464), (448, 464, 512, 464), (512, 464, 592, 464),
    (384, 528, 384, 544), (512, 528, 512, 544),
    # U1A and its gain resistors
    (624, 416, 624, 400), (624, 480, 624, 496), (592, 432, 560, 432), (560, 432, 560, 304),
    (480, 304, 448, 304), (448, 304, 448, 320), (640, 304, 688, 304), (688, 304, 688, 448), (656, 448, 688, 448),
    (688, 448, 720, 448), (720, 448, 800, 448),
    # U1B, its feedback and supplies
    (832, 400, 832, 384), (832, 464, 832, 480), (800, 416, 768, 416), (768, 416, 768, 336), (768, 336, 768, 272),
    (768, 336, 848, 336), (912, 336, 944, 336), (864, 432, 944, 432), (944, 432, 944, 336), (944, 336, 944, 256),
    (848, 272, 1024, 272),
    # gate drive, current limit and MOSFET
    (944, 176, 944, 128), (944, 128, 1024, 128), (1024, 128, 1024, 160), (1104, 128, 1136, 128),
    (1184, 144, 1184, 208), (1088, 208, 1184, 208), (1184, 208, 1184, 224),
    # output
    (1024, 256, 1024, 272), (1024, 272, 1024, 320), (1024, 320, 1104, 320), (1104, 320, 1184, 320),
    (1184, 304, 1184, 320), (1184, 320, 1264, 320), (1024, 320, 1024, 336), (1104, 320, 1104, 336), (1184, 320, 1184, 336),
    (1024, 416, 1024, 432), (1104, 400, 1104, 432), (1184, 400, 1184, 432), (1024, 432, 1104, 432), (1104, 432, 1184, 432),
    (1184, 432, 1184, 448),
    # test bench
    (96, 720, 96, 688), (96, 800, 96, 816), (256, 720, 256, 688), (256, 800, 256, 816),
    (1408, 688, 1408, 656), (1408, 768, 1408, 800),
]
FLAGS = [  # (x, y, net name); "0" is ground
    (32, 48, "In1"), (32, 240, "In2"), (112, 144, "0"), (304, 48, "Vfiltered"), (240, 496, "0"), (384, 544, "0"),
    (512, 544, "0"), (448, 464, "V_2.5V"), (448, 320, "0"), (624, 496, "0"), (720, 448, "Vref"), (624, 400, "Vfiltered"),
    (832, 384, "Vfiltered"), (832, 480, "0"), (1184, 448, "0"), (1264, 320, "Vout"),
    (96, 688, "In1"), (96, 816, "0"), (256, 688, "In2"), (256, 816, "0"), (1408, 656, "Vout"), (1408, 800, "0"),
]
IOPINS = {(32, 48): "In", (32, 240): "In", (1264, 320): "Out"}
TEXTS = [
    (520, -40, ";DC Output Power Supply with Current Limit (Vout = 6 V)", 2),
    (520, -8, ";Your Name", 2),
    (168, 184, ";50V", 1), (40, 128, ";Gnd", 2), (1216, 464, ";Gnd", 2),
    (176, 448, ";12V", 1), (176, 368, ";Red", 1),
    (1232, 80, ";M1 = AOTF296L (100 V, TO-220F)", 1),
    (424, 592, ";LM385-2.5 reference: simulated with its twin, the LT1004-2.5", 1),
    (424, 616, ";U1 = LM358N dual op-amp: simulated with the pin-compatible LT1013", 1),
    (24, 648, ";--- Test bench: delete everything below this line for your report figure ---", 2),
    (336, 696, ";Center-tapped transformer: two 60 Hz sines, 180 degrees apart. Set the peak to match your transformer.", 1),
    (1040, 728, ";Load: set Rload for your test point", 1),
    (336, 744, "!.tran 0 0.5 0.3 20u", 2),
    (336, 840, "!.model AOTF296L VDMOS(Vto=2.9 Kp=29.9 Rd=6m Rs=4m Rg=1 Rb=8m Lambda=0.02 Cgs=2.5n Cgdmax=1n Cgdmin=40p Cjo=0.6n Is=1p ksubthres=0.1 Vds=100 Ron=16m Qg=40n mfg=AOS)", 1),
    (336, 864, ";AOTF296L model: approximate, fitted to VT = 2.9 V and ID = 66 A at VGS = VDS = 5 V (MOSFET HW 3).", 1),
]
if not FILLED:
    TEXTS.append((520, 24, ";Fill in R5, Rbias2, R1, Rf and Cf (shown as ?) before simulating.", 2))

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

# ---------- geometry and the connectivity check ----------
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
got = []
for root, members in nets.items():
    got.append((sorted(members), sorted(names.get(root, []))))
want = {tuple(sorted(v)): k for k, v in INTENDED.items()}
seen = set()
for members, labels in got:
    key = tuple(members)
    if key not in want: problems.append(f"unexpected net {members} {labels}")
    else:
        seen.add(key); nm = want[key]
        if nm in ("Vfiltered", "0", "In1", "In2", "Vout", "V_2.5V", "Vref") and nm not in labels: problems.append(f"net {nm} lacks its label {labels}")
        if len(set(labels)) > 1: problems.append(f"net {nm} has two names {labels}")
for k, v in INTENDED.items():
    if tuple(sorted(v)) not in seen: problems.append(f"missing net {k}: {v}")
if problems:
    print("CONNECTIVITY PROBLEMS:"); [print("  " + p) for p in problems]; sys.exit(1)
print(f"connectivity ok: {len(INTENDED)} nets, {len(pins)} pins, {len(WIRES)} wires")

# ---------- write the .asc ----------
L = ["Version 4", "SHEET 1 1680 900"]
L += [f"WIRE {x1} {y1} {x2} {y2}" for x1, y1, x2, y2 in WIRES]
for x, y, nm in FLAGS:
    L.append(f"FLAG {x} {y} {nm}")
    if (x, y) in IOPINS and nm != "0": L.append(f"IOPIN {x} {y} {IOPINS[(x, y)]}")
for inst, sym, x, y, r, val in PARTS:
    L.append(f"SYMBOL {sym} {x} {y} {r}")
    if sym == "res" and r == "R90": L += ["WINDOW 0 0 56 VBottom 2", "WINDOW 3 32 56 VTop 2"]
    if sym in ("cap", "polcap") and r == "R90": L += ["WINDOW 0 0 32 VBottom 2", "WINDOW 3 32 32 VTop 2"]
    if sym == "diode" and r == "R270": L += ["WINDOW 0 32 32 VTop 2", "WINDOW 3 0 32 VBottom 2"]
    L.append(f"SYMATTR InstName {inst}")
    L.append(f"SYMATTR Value {val}")
for x, y, s, size in TEXTS: L.append(f"TEXT {x} {y} Left {size} {s}")
out = OUTDIR / NAME
out.write_text("\n".join(L) + "\n", encoding="ascii")
print("wrote", out)

# ---------- an SVG preview, for review only ----------
S = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -60 1640 860" width="1640" height="860" font-family="monospace" font-size="13">',
     '<rect x="-20" y="-60" width="1640" height="860" fill="#fff"/>']
for x1, y1, x2, y2 in WIRES: S.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#2040c0" stroke-width="2"/>')
for n, (x, y) in pins.items(): S.append(f'<circle cx="{x}" cy="{y}" r="3" fill="#c03030"/>')
for inst, sym, x, y, r, val in PARTS:
    ps = [pins[f"{inst}.{pn}"] for pn in PINS[sym]]
    xs, ys = [p[0] for p in ps], [p[1] for p in ps]
    cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
    S.append(f'<polyline points="{" ".join(f"{px},{py}" for px, py in ps)}" fill="none" stroke="#999" stroke-dasharray="3 3"/>')
    S.append(f'<text x="{cx + 6}" y="{cy}" fill="#000">{inst} {val.replace("<", "&lt;")}</text>')
for x, y, nm in FLAGS: S.append(f'<text x="{x + 4}" y="{y - 4}" fill="#0a0">{"GND" if nm == "0" else nm}</text>')
S.append("</svg>")
(HERE / "asc-preview.svg").write_text("\n".join(S))
