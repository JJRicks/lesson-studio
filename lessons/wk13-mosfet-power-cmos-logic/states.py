"""Drive each interactive to its extremes: report script errors, then screenshot each state.
Copy this into a new lesson, change SLUG, STATES and LIGHT, and run:  python3 lessons/<slug>/states.py [outdir]
Each state is (section selector, actions); actions click a control or set a slider's value and fire input/change."""
import json, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "tools"))
from build import build
from common import CACHE, chrome, probe

SLUG = "wk13-mosfet-power-cmos-logic"
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist/shots" / SLUG / "states"
OUT.mkdir(parents=True, exist_ok=True)
C = lambda sel: ["click", sel]
V = lambda sel, v: ["val", sel, v]
STATES = {
  "hero-inv":       ("#top", []),
  "hero-inv-1":     ("#top", [C("#inA")]),
  "hero-nand-10":   ("#top", [C('#heroSeg [data-k="nand"]'), C("#inA")]),
  "hero-nand-11":   ("#top", [C('#heroSeg [data-k="nand"]'), C("#inA"), C("#inB")]),
  "hero-nor-01":    ("#top", [C('#heroSeg [data-k="nor"]'), C("#inB")]),
  "diode-off":      ("#diodePanel", [V("#diodeV", 1)]),
  "diode-max":      ("#diodePanel", [V("#diodeV", 6)]),
  "rds-lo":         ("#rdsPanel", [V("#rdsG", 2.5), V("#rdsD", 3)]),
  "rds-hi":         ("#rdsPanel", [V("#rdsG", 10), V("#rdsD", .05)]),
  "heat-switch":    ("#heatPanel", [V("#heatV", -1.5), V("#heatI", 1)]),
  "heat-hot":       ("#heatPanel", [V("#heatV", 1.2), V("#heatI", 0), V("#heatT", 100)]),
  "heat-sot":       ("#heatPanel", [C('#heatSeg [data-k="sot"]')]),
  "heat-sink":      ("#heatPanel", [C('#heatSeg [data-k="sink"]'), V("#heatV", 1.6), V("#heatI", 2)]),
  "fol-default":    ("#folPanel", []),
  "fol-fail":       ("#folPanel", [V("#folV", 10), V("#folR", 10)]),
  "fol-low":        ("#folPanel", [V("#folV", .5), V("#folR", 200)]),
  "weak-up-hiVT":   ("#weakPanel", [V("#weakT", 2)]),
  "weak-down":      ("#weakPanel", [C('#weakSeg [data-k="down"]'), V("#weakT", .3)]),
  "size-default":   ("#sizePanel", []),
  "size-p-par4":    ("#sizePanel", [C('#sizeType [data-k="p"]'), C('#sizeArr [data-k="p"]'), V("#sizeN", 4), V("#sizeW", 2)]),
  "size-n-s1-max":  ("#sizePanel", [V("#sizeN", 1), V("#sizeW", 12)]),
  "size-p-s4-min":  ("#sizePanel", [C('#sizeType [data-k="p"]'), V("#sizeN", 4), V("#sizeW", .5)]),
}
LIGHT = {"hero-nand-10", "heat-switch", "fol-default", "weak-down", "size-p-par4"}   # states shot in the light theme; the rest are dark
ACT = """function __act(list){const miss=[];for(const a of list){const el=document.querySelector(a[1]);if(!el){miss.push(a[1]);continue;}
 if(a[0]==="click")el.click();else{el.value=a[2];el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}}return miss;}"""
built = build(SLUG, deliver=False).read_text()

# 1) every state in one real-time page, collecting errors and missing controls
errjs = ACT + """const errs=[];addEventListener("error",e=>errs.push(String(e.message)));addEventListener("unhandledrejection",e=>errs.push(String(e.reason)));
const S=%s;let i=0;const keys=Object.keys(S);
function next(){if(i>=keys.length){setTimeout(()=>__report(errs),600);return;}const k=keys[i++],[sel,acts]=S[k];
 const T=document.querySelector(sel);if(T)T.scrollIntoView();const miss=__act(acts);if(miss.length)errs.push(k+": missing "+miss.join(","));setTimeout(next,450);}
setTimeout(next,1200);""" % json.dumps(STATES)
errs = probe(built, "states-err", errjs, 1280, 900, timeout=120)
print("errors:", errs or "none")

# 2) a screenshot per state, panel on its own at the top of the page
for name, (sel, acts) in STATES.items():
    hide = """const T=document.querySelector(%s);if(T){let e=T;while(e&&e.id!=="main"){[...e.parentElement.children].forEach(c=>{if(c!==e)c.style.display="none"});e=e.parentElement;}scrollTo(0,0);}dispatchEvent(new Event("resize"));""" % json.dumps(sel)
    js = ACT + "setTimeout(()=>{" + hide + "setTimeout(()=>__act(%s),300);},700);" % json.dumps(acts)
    theme = "light" if name in LIGHT else "dark"
    page = built.replace('<html lang="en">', f'<html lang="en" data-theme="{theme}">', 1)
    i = page.rindex("</body>"); page = page[:i] + "<script>" + js + "</script>" + page[i:]
    p = CACHE / "states.html"; p.write_text(page)
    png = OUT / f"{name}.png"
    chrome(p.as_uri(), 1280, 1000, f"--screenshot={png}", budget=4000, capture=False)
    print(png.name, theme)
