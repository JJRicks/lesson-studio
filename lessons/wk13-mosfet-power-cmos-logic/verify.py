"""MOSFET HW 3 and Digital CMOS HW: every answer on the page, worked exactly with SymPy, then checked against the
homework's hint ranges. The logic problems are checked by switch-level simulation of each transistor network.

Sah's equations (n-channel), the course's convention (beta/2 in the square law):
  cutoff      VGS <= VT:          ID = 0
  triode      VDS <  VGS - VT:    ID = beta [ (VGS - VT) VDS - VDS^2 / 2 ]
  saturation  VDS >= VGS - VT:    ID = (beta / 2) (VGS - VT)^2
Run:  python3 lessons/wk13-mosfet-power-cmos-logic/verify.py
"""
from itertools import product
from sympy import Rational as R, sqrt, N, nsimplify, simplify, symbols, solve

ok = True
def check(name, cond):
    global ok
    ok &= bool(cond)
    print(("  ok  " if cond else "  FAIL ") + name)

def sah(beta, vov, vds):
    if vov <= 0: return 0, "cutoff"
    if vds < vov: return beta * (vov * vds - vds ** 2 / 2), "triode"
    return beta / 2 * vov ** 2, "saturation"

# ================= MOSFET HW 3 =================
print("M1: diode-connected NMOS, ID = 0.5 A")
VT, bn, ID = R(2), R(120, 1000), R(1, 2)
vov = sqrt(2 * ID / bn)
Vin = VT + vov
print(f"  overdrive = sqrt(2 ID / bn) = {vov} = {N(vov, 6)} V;  Vin = {Vin} = {N(Vin, 6)} V")
i, reg = sah(bn, Vin - VT, Vin)
check("gate tied to drain means VDS = VGS >= VGS - VT: saturation", reg == "saturation")
check("plugging back gives 0.5 A", simplify(i - ID) == 0)
print(f"  wrong-convention value (no 1/2): {N(VT + sqrt(ID / bn), 5)} V")

print("\nM2a: AOTFL296L beta from VT = 2.9 V, ID = 66 A at VDS = VGS = 5 V")
VT2, VGS2, ID2 = R(29, 10), R(5), R(66)
check("test point in saturation: VDS = 5 >= VGS - VT = 2.1", VGS2 >= VGS2 - VT2)
b2 = 2 * ID2 / (VGS2 - VT2) ** 2
print(f"  beta_n = 2(66)/(2.1)^2 = {b2} = {N(b2, 6)} A/V^2")

print("M2b: RDS(on) = VDS/ID with the VDS^2/2 term dropped")
b, vg, vt, vds = symbols("beta V_GS V_T V_DS", positive=True)
expr = simplify(vds / (b * (vg - vt) * vds))
print(f"  RDS(on) = {expr}")
check("derived expression is 1/(beta (VGS - VT))", simplify(expr - 1 / (b * (vg - vt))) == 0)

print("M2c: RDS(on) at VGS = 5 V")
Ron = 1 / (b2 * (VGS2 - VT2))
print(f"  RDS(on) = 1/(beta_n * 2.1) = {Ron} = {N(Ron * 1000, 6)} mOhm  (also (VGS - VT)/(2 ID) = {N((VGS2 - VT2) / (2 * ID2) * 1000, 6)} mOhm)")
check("inside the hint, 10 to 20 mOhm", R(10, 1000) <= Ron <= R(20, 1000))
print(f"  extra: at VGS = 10 V it would be {N(1 / (b2 * (10 - VT2)) * 1000, 4)} mOhm")

print("\nM3a: thermal limit, theta = 45 C/W, Tj max = 175 C, Ta = 25 C, VDS = 5 V")
th, Tj, Ta = R(45), R(175), R(25)
Pmax = (Tj - Ta) / th
I3a = Pmax / 5
print(f"  Pmax = (175 - 25)/45 = {Pmax} = {N(Pmax, 6)} W;  ID = Pmax/5 = {I3a} = {N(I3a, 6)} A")
check("inside the hint, 0.5 to 1.0 A", R(1, 2) <= I3a <= 1)
print("M3b: same, VDS = 0.2 V")
I3b = Pmax / R(2, 10)
print(f"  ID = Pmax/0.2 = {I3b} = {N(I3b, 6)} A  ({N(I3b / I3a, 4)} times part a)")
i5, reg5 = sah(b2, VGS2 - VT2, R(2, 10))
print(f"  extra: at VGS = 5 V and VDS = 0.2 V Sah's triode current is {N(i5, 5)} A ({reg5});"
      f" holding 16.67 A at 0.2 V needs RDS = {N(R(2, 10) / I3b * 1000, 4)} mOhm")
vneed = symbols("v", positive=True)
sol = [s for s in solve(b2 * ((vneed) * R(2, 10) - R(2, 10) ** 2 / 2) - I3b, vneed)]
print(f"  extra: overdrive needed for 16.67 A at 0.2 V: {N(sol[0], 5)} V, so VGS = {N(sol[0] + VT2, 5)} V")

print("\nM4: op-amp + source follower, 4.5 V reference, 51 ohm load, VT = 1.5 V, beta = 200 mA/V^2")
Vref, RL, VT4, b4, Vsup = R(9, 2), R(51), R(3, 2), R(2, 10), R(12)
Vout = Vref                          # ideal op-amp with negative feedback: V- = V+
I4 = Vout / RL                       # the gate takes no current, so all of ID goes through Rload
vov4 = sqrt(2 * I4 / b4)
VG = Vout + VT4 + vov4
print(f"  Vout = 4.5 V; ID = 4.5/51 = {N(I4 * 1000, 6)} mA; overdrive = {N(vov4, 6)} V; VGS = {N(VT4 + vov4, 6)} V")
print(f"  VGate = Vout + VGS = {N(VG, 7)} V")
check("saturation: VDS = 12 - 4.5 = 7.5 V >= overdrive", Vsup - Vout >= vov4)
check("inside the hint, 6.5 to 7.5 V", R(13, 2) <= VG <= R(15, 2))
print(f"  extras: wrong convention (no 1/2) gives {N(Vout + VT4 + sqrt(I4 / b4), 5)} V; M1 dissipates {N((Vsup - Vout) * I4, 4)} W,"
      f" the load {N(Vout * I4, 4)} W")

# ================= Digital CMOS HW =================
print("\nD1/D2: weak levels (a numeric illustration with VDD = 5 V, VT = 1 V)")
print("  n-channel pull-up: VGS = VDD - Vout must stay > VT, so Vout stops at VDD - VT = 4 V")
print("  p-channel pull-down: VSG = Vout - 0 must stay > |VT|, so Vout stops at |VT| = 1 V")

print("\nD3/D4: sizing. Channel resistance is proportional to L/(mu W). Reference inverter: nMOS W, pMOS 2W (mu_n/mu_p = 2)")
def stack_R(widths_series):  # series widths -> resistance in units of the W-wide nMOS
    return sum(1 / w for w in widths_series)
# D3: three nMOS in series (pull-down), three pMOS in parallel (pull-up)
wn3, wp3 = 3, 2
check("NAND3 pull-down: three 3W nMOS in series = one W nMOS", stack_R([R(wn3)] * 3) == 1)
check("NAND3 pull-up worst case (one pMOS on): a 2W pMOS = the inverter's pMOS", R(2, 1) / wp3 == 1)
# D4: three nMOS in parallel, three pMOS in series
wn4, wp4 = 1, 6
check("NOR3 pull-down worst case (one nMOS on) = one W nMOS", R(1) / wn4 == 1)
check("NOR3 pull-up: three 6W pMOS in series (mu ratio 2) = one 2W pMOS", sum(R(2) / wp4 for _ in range(3)) == 1)
print(f"  D3 (NAND3): nMOS {wn3}W each, pMOS {wp3}W each;  D4 (NOR3): nMOS {wn4}W each, pMOS {wp4}W each")

def nand3(a, b, c): return int(not (a and b and c))
def nor3(a, b, c): return int(not (a or b or c))
# switch-level check of the two drawn networks
def net_nand3(a, b, c):
    up = (not a) or (not b) or (not c)          # three pMOS in parallel
    down = a and b and c                         # three nMOS in series
    assert up != down
    return int(up)
def net_nor3(a, b, c):
    up = (not a) and (not b) and (not c)
    down = a or b or c
    assert up != down
    return int(up)
check("D3's network is a 3-input NAND for all 8 inputs", all(net_nand3(*x) == nand3(*x) for x in product((0, 1), repeat=3)))
check("D4's network is a 3-input NOR for all 8 inputs", all(net_nor3(*x) == nor3(*x) for x in product((0, 1), repeat=3)))

print("\nD5: the complex gate, switch level")
rows = []
for B, A in product((0, 1), repeat=2):
    nA, nB = 1 - A, 1 - B
    up = ((not A) or (not B)) and ((not nA) or (not nB))     # (A || B) pMOS pair in series with (A' || B') pair
    down = (A and B) or (nA and nB)                          # A-B series stack in parallel with A'-B' stack
    check(f"B={B} A={A}: exactly one network conducts", bool(up) != bool(down))
    rows.append((B, A, int(bool(up))))
print("  B A | Out"); [print(f"  {b} {a} |  {o}") for b, a, o in rows]
check("Out = A XOR B", all(o == (a ^ b) for b, a, o in rows))

print("\nDemo values used by the interactives (never the homework's)")
print("  diode demo: VT = 1.5 V, beta = 0.18 A/V^2;  thermal demo: TO-220 62.5 C/W, Tj max 150 C;"
      "  follower demo: VT = 2 V, beta = 0.3 A/V^2, 12 V supply;  logic demos: 2-input gates only")
check("demo diode part differs from M1", (R(3, 2), R(18, 100)) != (VT, bn))
check("demo follower part differs from M4", (R(2), R(3, 10)) != (VT4, b4))

print("\nALL CHECKS PASS" if ok else "\nSOME CHECKS FAILED")
