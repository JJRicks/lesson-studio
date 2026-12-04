"""DC Output Power Supply project, Vout = 6 V: every calculated value on the page, checked against the project
document's rules, Table 1's ranges and Figure 5's current-limit curve.
Run:  python3 lessons/dc-power-supply-project/verify.py
"""
from itertools import product
ok = True
def check(name, cond):
    global ok
    ok &= bool(cond); print(("  ok  " if cond else "  FAIL ") + name)

E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91]
E12C = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]
def e24(lo, hi):
    out = []
    for d in range(-2, 8):
        for m in E24:
            v = round(m * 10 ** (d - 1), 6)
            if lo <= v <= hi: out.append(v)
    return sorted(set(out))
def nearest(x):
    c = e24(x / 2, x * 2); return min(c, key=lambda v: abs(v - x)), c

VOUT = 6.0
# ---------- current limit ----------
TJ, TA, TH, VIN, VD, VR5 = 175, 50, 62.5, 21.0, 0.7, 0.66
P = (TJ - TA) / TH
VDS = VIN - VD - VR5 - VOUT
Ilim = P / VDS
print(f"Pmax = (175-50)/62.5 = {P} W;  VDS = 21 - 0.7 - 0.66 - 6 = {VDS:.2f} V;  Ilimit = {Ilim*1000:.2f} mA")
fig5 = lambda v: P / (VIN - VD - VR5 - v)
check("Figure 5 at 2.5 V reads about 117 mA", abs(fig5(2.5) * 1000 - 116.7) < 0.5)
check("Figure 5 at 9.0 V reads about 188 mA", abs(fig5(9.0) * 1000 - 187.8) < 1)
R5x = VR5 / Ilim
R5, cands = nearest(R5x)
lo, hi = max(v for v in cands if v <= R5x), min(v for v in cands if v >= R5x)
print(f"R5 = 0.66/Ilimit = {R5x:.4f} ohm; neighbours {lo} ({R5x-lo:.4f} away) and {hi} ({hi-R5x:.4f} away) -> {R5} ohm")
check("R5 is the nearer standard value", R5 == 4.7)
check("R5 inside Table 1's 3.6 to 6.2 ohm", 3.6 <= R5 <= 6.2)
Icalc = VR5 / R5
print(f"Icalc = 0.66/{R5} = {Icalc*1000:.2f} mA  (4.3 ohm would give {VR5/4.3*1000:.2f} mA)")
check("Icalc inside Table 3's 100 to 200 mA", 0.1 < Icalc < 0.2)
print(f"  M1 heat at Icalc, Vout = 6 V, Vin = 21 V: {Icalc*VDS:.3f} W -> TJ = {TA + Icalc*VDS*TH:.1f} C")
print(f"  with 4.3 ohm instead: TJ = {TA + VR5/4.3*VDS*TH:.1f} C, over the 175 C limit")
print(f"  shorted output (Vout = 0): VDS = {VIN-VD-VR5:.2f} V, P = {Icalc*(VIN-VD-VR5):.2f} W, TJ = {TA + Icalc*(VIN-VD-VR5)*TH:.0f} C (survives hours, not years)")

# ---------- Rbias2 ----------
VZ = 2.5
Rmax = (12 - VD - VZ) / 100e-6
Rmin = (21 - VD - VZ) / 1e-3
print(f"\nRbias2 window: ({21-VD} - 2.5)/1 mA = {Rmin/1e3:.1f} k  to  ({12-VD} - 2.5)/100 uA = {Rmax/1e3:.1f} k")
win = e24(Rmin, Rmax)
print("  standard values inside:", ", ".join(f"{v/1e3:g}k" for v in win))
RB = 39e3
check("39 k is inside the window", RB in win)
Ib21 = (21 - VD - VZ) / RB; Ib12 = (12 - VD - VZ) / RB
print(f"  Rbias2 = 39 k: IRbias2 = {Ib21*1e6:.1f} uA at Vin = 21 V, {Ib12*1e6:.1f} uA at 12 V"
      f"  (without the diode drop: {(21-VZ)/RB*1e6:.1f} uA)")
check("IRbias2 at 21 V is at most 1 mA", Ib21 <= 1e-3)
check("IRbias2 at 12 V is at least 100 uA", Ib12 >= 100e-6)
print(f"  margins: {Ib12/100e-6:.2f}x above 100 uA at 12 V, {1e-3/Ib21:.2f}x below 1 mA at 21 V")

# ---------- R1 and Rf ----------
print(f"\nR1, Rf: 2.5(1 + Rf/R1) = 6 -> Rf/R1 = {VOUT/2.5 - 1:.3f}")
pairs = []
for r1 in e24(2.5e3, 250e3):
    for rf in e24(1e3, 1e6):
        v = 2.5 * (1 + rf / r1); pairs.append((abs(v - VOUT), r1, rf, v))
pairs.sort()
for e, r1, rf, v in pairs[:8]: print(f"  R1 = {r1/1e3:g}k  Rf = {rf/1e3:g}k  -> {v:.4f} V  ({(v/VOUT-1)*100:+.2f}%)  IR1 = {2.5/r1*1e6:.1f} uA")
R1, RF = 13e3, 18e3
VO = 2.5 * (1 + RF / R1); IR1 = 2.5 / R1
check("13k/18k is the best standard pair", abs(VO - VOUT) == pairs[0][0])
check("Vout within 10%", abs(VO / VOUT - 1) < .10)
check("IR1 between 10 uA and 1 mA", 10e-6 < IR1 < 1e-3)
print(f"  chosen: R1 = 13 k, Rf = 18 k -> Vref = Vout = {VO:.4f} V, IR1 = {IR1*1e6:.2f} uA")

# ---------- Cf and ripple ----------
fR = 120
Cx = Icalc / (fR * 1.5)
CF = [560e-6, 680e-6, 820e-6, 1000e-6]
Cf = min(c for c in CF if c >= Cx)
print(f"\nCf = Icalc/(fR * 1.5 V) = {Cx*1e6:.1f} uF -> next stocked value up: {Cf*1e6:.0f} uF")
VR = 0.9 * Icalc / (fR * Cf)
print(f"  VR at 0.9 Icalc = {0.9*Icalc*1000:.2f} mA/(120 * {Cf*1e6:.0f} uF) = {VR:.4f} V pk-pk")
check("Cf inside 560 to 1000 uF", 560e-6 <= Cf <= 1000e-6)
check("ripple below 2.0 V pk-pk", VR < 2.0)
for c in CF: print(f"  (for reference) {c*1e6:.0f} uF: VR at Icalc = {Icalc/(fR*c):.3f} V, at 0.9 Icalc = {0.9*Icalc/(fR*c):.3f} V")

# ---------- Table 2 load resistors (bonus) ----------
print("\nTable 2 loads (bonus): R = 6 V / (k * Icalc)")
for k in (.3, .6, .9, 1.0): print(f"  {int(k*100)}%: {VOUT/(k*Icalc):.1f} ohm, P = {VOUT**2/(VOUT/(k*Icalc)):.3f} W")

print("\nALL CHECKS PASS" if ok else "\nSOME CHECKS FAILED")
