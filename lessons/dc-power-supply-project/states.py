"""Drive each interactive to its extremes: report script errors, then screenshot each state.
Copy this into a new lesson, change SLUG, STATES and LIGHT, and run:  python3 lessons/<slug>/states.py [outdir]
Each state is (section selector, actions); actions click a control or set a slider's value and fire input/change."""
import json, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "tools"))
from build import build
from common import CACHE, chrome, probe

SLUG = "dc-power-supply-project"
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist/shots" / SLUG / "states"
OUT.mkdir(parents=True, exist_ok=True)
C = lambda sel: ["click", sel]
V = lambda sel, v: ["val", sel, v]
STATES = {
  "hero-default":  ("#top", []),
  "hero-open":     ("#top", [V("#heroR", 1)]),
  "hero-limit":    ("#top", [V("#heroR", .45)]),
  "hero-short":    ("#top", [V("#heroR", 0)]),
  "hero-12v":      ("#top", [V("#heroV", 12), V("#heroR", .5)]),
  "lim-25":        ("#limPanel", [V("#limV", 2.5)]),
  "lim-9":         ("#limPanel", [V("#limV", 9)]),
  "e24-mid":       ("#e24Panel", [V("#e24X", "5.392")]),
  "e24-small":     ("#e24Panel", [V("#e24X", "0.98")]),
  "e24-meg":       ("#e24Panel", [V("#e24X", "9.6M")]),
  "e24-bad":       ("#e24Panel", [V("#e24X", "abc")]),
  "ref-low":       ("#refPanel", [V("#refR", 0)]),
  "ref-mid":       ("#refPanel", [V("#refR", 20)]),
  "ref-high":      ("#refPanel", [V("#refR", 99)]),
  "amp-find":      ("#ampPanel", [V("#ampT", 3.3), C("#ampFind")]),
  "amp-ends":      ("#ampPanel", [V("#ampT", 9), V("#ampR1", 0), V("#ampRf", 999)]),
  "rip-1000":      ("#ripPanel", [C('#ripSeg [data-k="1000"]'), V("#ripI", 250)]),
  "rip-zero":      ("#ripPanel", [V("#ripI", 0)]),
  "chk-empty":     ("#chkPanel", [C("#chkForm .btn")]),
  "chk-practice":  ("#chkPanel", [V("#chkVout", "3.3"), V("#chkR5", "5.6"), V("#chkRb", "27k"), V("#chkR1", "10k"), V("#chkRf", "3.3k"), V("#chkCf", "680"), C("#chkForm .btn")]),
}
LIGHT = {"hero-limit", "lim-9", "ref-mid", "amp-find", "rip-1000", "chk-practice"}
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
