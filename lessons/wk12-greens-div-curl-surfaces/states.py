"""Drive each interactive to its extremes: report script errors, then screenshot each state.
Copy this into a new lesson, change SLUG, STATES and LIGHT, and run:  python3 lessons/<slug>/states.py [outdir]
Each state is (section selector, actions); actions click a control or set a slider's value and fire input/change."""
import json, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "tools"))
from build import build
from common import CACHE, chrome, probe

SLUG = "wk12-greens-div-curl-surfaces"
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist/shots" / SLUG / "states"
OUT.mkdir(parents=True, exist_ok=True)
C = lambda sel: ["click", sel]
V = lambda sel, v: ["val", sel, v]
STATES = {
  "hero-fount-div":  ("#top", [C('#heroSeg [data-k="fount"]'), C('#heroShade [data-k="div"]'), V("#heroR", 2.2)]),
  "hero-hill":       ("#top", [C('#heroSeg [data-k="hill"]'), V("#heroR", .4)]),
  "hero-river":      ("#top", [C('#heroSeg [data-k="river"]'), C("#heroPlay")]),
  "reg-ring-stuck":  ("#regPanel", [C('#regSeg [data-k="ring"]'), V("#regS", 1)]),
  "reg-two":         ("#regPanel", [C('#regSeg [data-k="two"]'), V("#regS", .5)]),
  "reg-disk-point":  ("#regPanel", [C('#regSeg [data-k="disk"]'), V("#regS", 1)]),
  "path-swirl":      ("#pathPanel", [C('#pathSeg [data-k="swirl"]')]),
  "tile-1":          ("#tilePanel", [V("#tileN", 1)]),
  "tile-14":         ("#tilePanel", [V("#tileN", 14)]),
  "div-speed":       ("#divPanel", [C('#divSeg [data-k="speed"]')]),
  "div-saddle":      ("#divPanel", [C('#divSeg [data-k="saddle"]')]),
  "div-drain":       ("#divPanel", [C('#divSeg [data-k="drain"]')]),
  "curl-vortex":     ("#curlPanel", [C('#curlSeg [data-k="vortex"]')]),
  "curl-river":      ("#curlPanel", [C('#curlSeg [data-k="river"]')]),
  "curl-hill":       ("#curlPanel", [C('#curlSeg [data-k="hill"]')]),
  "surf-sphere-pole": ("#surfPanel", [C('#surfSeg [data-k="sphere"]'), V("#surfU", 0), V("#surfV", .3)]),
  "surf-cone-tip":   ("#surfPanel", [C('#surfSeg [data-k="cone"]'), V("#surfU", 0)]),
  "surf-mobius-end": ("#surfPanel", [C('#surfSeg [data-k="mobius"]'), V("#surfU", 1), V("#surfV", .5)]),
  "surf-mobius-start": ("#surfPanel", [C('#surfSeg [data-k="mobius"]'), V("#surfU", 0), V("#surfV", .5)]),
  "surf-cyl-flip":   ("#surfPanel", [C('#surfSeg [data-k="cyl"]'), C("#surfFlip"), V("#surfV", 1)]),
  "surf-para":       ("#surfPanel", [C('#surfSeg [data-k="para"]'), V("#surfU", 1), V("#surfV", 0)]),
}
LIGHT = {"hero-hill", "reg-ring-stuck", "tile-14", "div-speed", "curl-vortex", "surf-sphere-pole", "surf-para"}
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
