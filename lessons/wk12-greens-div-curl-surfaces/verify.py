"""Every worked answer on the page, checked with SymPy. Run: python3 verify.py"""
from sympy import *

x, y, z, t, u, v = symbols("x y z t u v", real=True)
ok = lambda c, m: print(("ok   " if c else "FAIL ") + m)
grad = lambda f, V=(x, y, z): [diff(f, w) for w in V]
def div(F, V=(x, y, z)): return simplify(sum(diff(F[i], V[i]) for i in range(len(F))))
def curl(F):
    P, Q, R = F
    return [simplify(diff(R, y) - diff(Q, z)), simplify(diff(P, z) - diff(R, x)), simplify(diff(Q, x) - diff(P, y))]
def line(F, r, a, b):
    sub = dict(zip((x, y, z), r))
    return simplify(integrate(sum(F[i].subs(sub) * diff(r[i], t) for i in range(len(r))), (t, a, b)))

print("== Lesson 31: conservative fields ==")
F = [2*x*log(y), x**2/y + z**2, 2*y*z]; f = x**2*log(y) + y*z**2
ok(all(simplify(a - b) == 0 for a, b in zip(grad(f), F)), "31-1 f is a potential for F")
r = (t**2, t, t); ftl = f.subs({x: E**2, y: E, z: E}) - f.subs({x: 1, y: 1, z: 1}); direct = line(F, r, 1, E)
ok(simplify(ftl - direct) == 0, f"31-1 FTLI = direct line integral = {simplify(ftl)} ≈ {N(ftl):.4f}")

F = [2*x*y**3, 3*x**2*y**2 + cos(y)]; f = x**2*y**3 + sin(y)
ok(all(simplify(a - b) == 0 for a, b in zip(grad(f, (x, y)), F)), "31-2 potential x^2 y^3 + sin y")
F = [2*x*y, x**2 + 2*y*z**3, 3*y**2*z**2 + 2*z]; f = x**2*y + y**2*z**3 + z**2
ok(all(simplify(a - b) == 0 for a, b in zip(grad(f), F)), "31-3 potential x^2 y + y^2 z^3 + z^2")

P, Q = -Rational(17, 9)*x**7*y**9, -Rational(5, 2)*x**8*y**8
print(f"     31-4 Py = {diff(P, y)}, Qx = {diff(Q, x)}  -> conservative? {simplify(diff(P, y) - diff(Q, x)) == 0}")
F = [-6*y**3*z**5, -18*x*y**2*z**5, -30*x*y**3*z**4]
ok(curl(F) == [0, 0, 0], "31-5 cross partials all match: conservative")
ok(all(simplify(a - b) == 0 for a, b in zip(grad(-6*x*y**3*z**5), F)), "31-5 potential -6 x y^3 z^5")

F = [6*x*y/z, 3*x**2/z, -3*x**2*y/z**2]; f = 3*x**2*y/z
ok(all(simplify(a - b) == 0 for a, b in zip(grad(f), F)), "31-6 potential 3x^2 y / z")
w = f.subs({x: 1, y: -2, z: 2}) - f.subs({x: -2, y: -2, z: 1})
straight = line(F, (-2 + 3*t, -2 + 0*t, 1 + t), 0, 1)
ok(simplify(w - straight) == 0, f"31-6 work = {w} (a straight path agrees)")
# practice
ok(all(simplify(a - b) == 0 for a, b in zip(grad(7*exp(x*y**4), (x, y)), [7*y**4*exp(x*y**4), 28*x*y**3*exp(x*y**4)])), "31 practice 1: 7 e^(x y^4)")
ok(curl([-48*x**5*y**4*z**3, -32*x**6*y**3*z**3, -24*x**6*y**4*z**2]) == [0, 0, 0], "31 practice 2: conservative")
ok((4*x**2*y).subs({x: 1, y: 1}) - 0 == 4, "31 practice 3: 4")

print("== Lesson 32: Green's theorem ==")
P, Q = x**2*y, y - 3
g = integrate(integrate(diff(Q, x) - diff(P, y), (y, 1, 5)), (x, 1, 4))
d = sum(line([P, Q], r, 0, 1) for r in [(1 + 3*t, 1), (4, 1 + 4*t), (4 - 3*t, 5), (1, 5 - 4*t)])
ok(g == d, f"32-1 circulation = {g} (the four sides agree)")
P, Q = 5*x - 5*y - 9, -2*x - y**2 + y - 1
ccw = line([P, Q], (cos(t), sin(t)), 0, 2*pi); cw = -ccw
ok(simplify(ccw - 3*pi) == 0, f"32-2 counterclockwise {ccw}; clockwise answer {cw}")
P, Q = -9*x + y**3, -6*x**3 + y
dv = diff(P, x) + diff(Q, y); out = integrate(integrate(dv, (y, -5, -1)), (x, -2, -1))
fl = lambda P, Q, r: integrate(P.subs({x: r[0], y: r[1]})*diff(r[1], t) - Q.subs({x: r[0], y: r[1]})*diff(r[0], t), (t, 0, 1))
sides = sum(fl(P, Q, r) for r in [(-2 + t, -5), (-1, -5 + 4*t), (-1 - t, -1), (-2, -1 - 4*t)])   # counterclockwise
ok(out == sides, f"32-3 div = {dv}; outward flux = {out}; clockwise (normal to the right of travel) = {-out}")
P, Q = 9*x**2 - x - 4*y - 4, 8*x**2 + 8*x + 4*y + 6
dv = expand(diff(P, x) + diff(Q, y)); out = integrate(integrate(dv, (y, 0, 7 - Rational(7, 8)*x)), (x, 0, 8))
sides = sum(fl(P, Q, r) for r in [(8*t, 0), (8 - 8*t, 7*t), (0, 7 - 7*t)])
ok(out == sides, f"32-4 div = {dv}; outward flux = {out}; clockwise = {-out}")
P, Q = sqrt(-3*x**3 + 9), -8*x*y   # practice 1: only Qx - Py matters
ok(integrate(integrate(diff(Q, x) - diff(P, y), (y, 0, 3*x)), (x, 0, 1)) == -12, "32 practice 1: -12")
ok(integrate(integrate((-3 - 5)*v, (v, 0, 3)), (u, 0, 2*pi)) == -72*pi, "32 practice 2: -72 pi")

print("== Lesson 33: divergence and curl ==")
print(f"     33-1 div = {div([-x + y, -8*x - y], (x, y))}")
d2 = div([-cos(6*x), sin(6*y)], (x, y)); print(f"     33-2 (notes ex 2) div = {d2} at (2pi, pi/2) = {d2.subs({x: 2*pi, y: pi/2})}")
d3 = div([8*exp(x**2*y**2), 6*exp(x*z), -4*exp(y*z)]); v3 = d3.subs({x: -1, y: -1, z: -2})
print(f"     33-3 div = {d3}; at (-1,-1,-2) = {simplify(v3)} ≈ {N(v3):.4f}")
print(f"     magnetic (a) div = {div([2*x, y, 2*z])}, (b) div = {div([4*y + 2*z, 3*x - 4*y + 4*z, x + y + 4*z])}")
print(f"     source-free (a) div = {div([3*x**3*y**2, -3*x**2*y**3], (x, y))}")
print(f"     source-free (b) div = {div([cos(8*x) + 8*x*sin(2*y), 8*y*sin(4*x) + cos(8*y)], (x, y))}")
dv = div([-4*x, -6*x*y], (x, y)); print(f"     fluid: div = {dv} at (1,-2) = {dv.subs({x: 1, y: -2})}")
c2 = simplify(diff(7*x*y**2, x) - diff(6*y**2, y)); print(f"     33-6 2D curl = ({c2}) k")
print(f"     33-7 3D curl (practice 3) = {curl([z**3, 9*x*y**2, 2*x**2*z**3])}")
print(f"     33-8 div of <4, -3x^3 z, -2y^3 - 4> = {div([4, -3*x**3*z, -2*y**3 - 4])}")
print(f"     33-9 curl of <-6x + y, -6x - 8y> = ({diff(-6*x - 8*y, x) - diff(-6*x + y, y)}) k")
ok(div([7*x**3*y**3*z**3, -8*x*z**3, -2*x*y**3*z]).subs({x: 3, y: -2, z: 1}) == -1464, "33 practice 1: -1464")
dv = div([-2*x**2 + 2*x*y - x, -4*x*y + 3*y**2 + 9*y], (x, y)); ok(simplify(dv - (-8*x + 8*y + 8)) == 0, f"33 practice 2: div = {dv} = 0 on y = x - 1")

print("== Lesson 34: surface integrals ==")
print(f"     34-1 plane: z = {solve(-10*x + 14*y + 2*z - 18, z)[0]}")
r = Matrix([2*u*cos(v), 3*u*sin(v), u**2]); ok(simplify(r[0]**2/4 + r[1]**2/9 - r[2]) == 0, "34-2 <2u cos v, 3u sin v, u^2> lies on x^2/4 + y^2/9 = z")
r = Matrix([-5*u - 8*v, -8*u + 4*v, 4*u - 5*v]); n = r.diff(u).cross(r.diff(v))
ok(n.dot(n) == 10881, f"34-3 tu x tv = {list(n)}, |.|^2 = {n.dot(n)}, area = 2 sqrt(10881) ≈ {N(2*sqrt(10881)):.3f}")
r = Matrix([-5*u - 3*v, -3*u + 10*v, 10*u - 5*v]); n = r.diff(u).cross(r.diff(v)); ok(n.dot(n) == 13731, "34 practice 2: sqrt(13731)")
r = Matrix([u, 2*u**2 + v**2, 5]); n = r.diff(u).cross(r.diff(v)); fsub = (2*x + z**3).subs({x: r[0], y: r[1], z: r[2]})
s4 = integrate(integrate(fsub*sqrt(n.dot(n)), (u, 0, 2)), (v, 0, 1)); ok(s4 == 254, f"34-4 tu x tv = {list(n)}; integral = {s4}")
r = Matrix([v, u, u*v]); n = r.diff(u).cross(r.diff(v)); Fr = Matrix([-4*y*z, 2*x*y, -4*x*y]).subs({x: r[0], y: r[1], z: r[2]})
s5 = integrate(integrate(Fr.dot(n), (u, 0, 2)), (v, 0, 4)); print(f"     34-5 tu x tv = {list(n)}; F.N = {expand(Fr.dot(n))}; flux = {s5} ≈ {N(s5):.4f}")
r = Matrix([3*cos(u) - 3, 3*sin(u) - 6, v]); n = r.diff(u).cross(r.diff(v)); Fr = Matrix([z**2, 2*z, 2*x**2*y]).subs({x: r[0], y: r[1], z: r[2]})
s6 = integrate(integrate(simplify(Fr.dot(n)), (u, 0, pi/2)), (v, 1, 4)); print(f"     34-6 tu x tv = {list(n)}; F.N = {simplify(Fr.dot(n))}; flux = {s6}")
r = Matrix([2*v*cos(u), 2*v*sin(u), v**2]); n = r.diff(u).cross(r.diff(v))
nn = sqrt(factor(simplify(n.dot(n)))); s7 = N(integrate(5*r[1]**2*nn, (u, 0, pi/3)).subs(v, v), 15); s7 = N(Integral(simplify(integrate(5*r[1]**2*nn, (u, 0, pi/3))), (v, 0, 1))); ok(abs(s7 - 7.91) < .005, f"34 practice 3: {s7:.4f}")
