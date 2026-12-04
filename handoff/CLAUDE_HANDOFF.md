# Lesson Studio handoff

Read all of this before starting. A fresh agent tested an earlier version from a clean clone, and most of what's here comes from where it got stuck.

## 1. What this makes

One self-contained HTML page per lesson, opened locally by Joel, a BYU-Idaho engineering student, to learn the material. His words for what he loves: "beautiful, animated, interactive", "that clean style", and the "electron particle generator". The page is for understanding, so a correct, clear page beats a flashy one.

## 2. The brief, in Joel's words

The original request, which still governs every lesson:

> create a beautiful, animated, interactive website lesson that clearly and simply breaks down each topic (gives a high level overview, then dives into details) using easy to understand scannable language, analogies, examples, explanations of base concepts from first principles, assumes no knowledge, and makes sure every concept is covered. Should be organized in the order of problems on the homework, and after the explanation for each topic have a section that works through each respective problem for that topic step by step and hides the final answer behind a clickable reveal.

On guided notes:

> we only need one or two problems of each type, because this is a set of teaching documents / guided notes not actually a homework assignment. the goal is to learn the individual topics

On worked examples:

> For each of the worked examples, would you be able to create a steppable labeled and simple 3D animation to really help visualize what is happening and how each part comes into play?

On a page that explained the steps but not the reasons:

> there's quite a bit about what to *do*, but not as much about what any of it actually *means* and *why* we care

And on the rebuilt page:

> really want to lock it in, I love this style

**This is a standing rule for every lesson: the *what* and the *why we care* come before any *how*.** `lessons/wk10-additional-bjt-circuits/` is the model to copy.

- **The page opens with the big picture.** Right after the hero comes a "big picture" topic. It names the one problem the week's material solves and says, in a sentence each, how every part or problem fits into it. The hero's demo shows that problem live. wk10's hero shows a weak sensor's wave reaching a speaker at 1% when wired straight, 45% through a follower, and 93% through a Darlington.
- **Every topic answers two questions before any formula.** *What is it?* That means plain words for what the thing is and does. *Why do we care?* That means the problem it solves, what goes wrong without it, and where it shows up in real devices.
- **Make the "why" concrete, with a number where possible, and use the homework's own circuit when that's not a spoiler.** wk10's cascade topic shows the homework's amplifier falling from a gain of −164 to −6 when the load is hung on it directly. Its regulator topic shows an op-amp supplying microamps while the load draws most of an amp.
- **Each part's big-idea box states the payoff, not just the topic.** "Feed one follower's emitter into another's base, and a tiny input current controls amps" beats "This part covers Darlington pairs."
- **Worked steps can stay procedural.** The topic before them carries the meaning. Where it helps, an answer reveal ends with one line on what the number means, such as "about 137 times the input, upside down" or "600 mA, far more than the op-amp could supply by itself."

On lessons for fun:

> Fully animated and interactive ... I love what you did with the electron particle generator, that sort of thing is lovely

## 3. First, decide what kind of lesson this is

If the prompt states a kind, that wins. Otherwise read the document's content, because filenames lie: `Diode Circuits HW 2 condensed.docx` actually held the BJT Calculation homework. If a name and its content disagree, build from the content and tell Joel.

| kind | how to recognize it | what to do |
|---|---|---|
| Homework | Point values, numbered problems to hand in | Work **every** problem, in order. Group problems under topics, with the explanation before its problems. |
| Guided notes | "Lesson NN", blank space for in-class examples, practice with answers | Teach every topic. Work **one or two examples of each problem type**. Prefer in-lesson examples. Use a practice problem only if it's the sole example of its type. |
| Just for fun | Joel names a topic | A shorter page led by a live, physically grounded animation. Include worked problems only if asked. |

If the source teaches a method without an example, add one from a standard textbook and mark it `<span class="bonus">extra, not in notes</span>`.

## 4. Workflow

**1. Read everything.** Put source files in `sources/`. Extract text with `pdftotext -layout file.pdf -` or `textutil -convert txt -stdout file.docx`. Look at every figure: render PDF pages with `pdftoppm -r 50 -png`, and unzip a docx to read `word/media/`. Circuit values and problem data often exist only in images. Match each image to its problem using the order in `word/document.xml`.

**2. Scaffold.** `python3 tools/new_lesson.py <slug> "<Title>"`. Use `wk9-triple-integrals` style slugs for coursework and a descriptive slug for anything else. The starter passes QA as it stands, so keep it passing as you go. Its demo content and `scenes/example.js` are placeholders to replace. In `lesson.json`, set `libs`, and set `output` to the absolute path for the finished page. Unless told otherwise, that's next to the source.

**3. Solve and verify, before designing anything.** Put every answer through `lessons/<slug>/verify.py`, using SymPy or numerics. Check them against any hint ranges and printed solutions. For simulator homework, reproduce the model yourself, as `gallery/bjt-characterization-lesson.html` did by solving LTspice's transistor models. For a physical device, fit a small model to datasheet numbers, report how close it lands, and drive the animations from it so the visuals are physically real. If an answer sits near a threshold, carry full digits and say which convention you used, both in the reveal and to Joel.

**4. Plan.** Start with the week's story: the one problem the material solves, and how each part fits into it. Then list topics in document order. For each one, write what it is, why we care (with a concrete consequence or number), the big idea, the first-principles build-up, an everyday analogy, the interactive, and the worked examples. If you can't say why a topic matters, research it before writing. Ask what the reader should be able to do on the page, not only read.

**5. Write `body.html`.** See section 5.

**6. Build the interactives** in `page.js`. See section 7. Open the hero with the single most striking live thing.

**7. Build a stepper for every worked example.** Use 3D when the maths or physics has real geometry. For circuits, use the 2D schematic stepper: Joel said "probably no need for 3D when it comes to circuits, but animated interactive diagrams for sure." See section 8.

**8. QA.** See section 9.

**9. Deliver.** See section 10.

## 5. Page anatomy and writing

Copy the markup from `lessons/_starter/body.html`, which has working examples of the common components. `lessons/wk8-multivariable/body.html` shows the rest: `.seg`, `.btn`, `canvas.p3`, `.cursorbox`, `.legend`, `.sw`, `.badge` and `.setup`.

The page opens **hero → the big picture → foundations → parts**. Every topic runs: **what it is → why we care → first principles → analogy → formal statement → interactive → worked examples**. See section 2 for what "why we care" needs to contain. Worked examples sit right after the topic they belong to.

| class | use |
|---|---|
| `.hero.load` | title, one-paragraph lede, `.chips`, and the signature interactive |
| `.part` + `.part-head` | one per lesson or homework section |
| `.big` | the idea in two sentences |
| `.topic` | one concept; give it `id` and `data-title` so the sidebar tracks it |
| `.analogy` | an everyday picture |
| `.thm` | a boxed definition or theorem from the source |
| `.mbox` | a displayed equation |
| `.key` | the one sentence to remember |
| `.warn` | a mistake people really make |
| `details.deeper` | optional depth |
| `details.quick` | a one-line self-check |
| `article.prob` | a worked example: `.ask`, then `ol.steps` where every `li` starts with an `h5`, then `details.reveal` |
| `.mcq` | multiple choice; `data-answer` names the right button's `data-k`, and `engine/js/shell.js` handles the clicks |

Inside an interactive:

| class | use |
|---|---|
| `.panel` | the instrument frame around any interactive |
| `.panel-head` with `.t` and `.status` | its title bar, and a live status line |
| `canvas.p2` (set a height) / `canvas.p3` | a 2D canvas / a 3D `Plot3D` canvas |
| `.ctlgrid` with `.sl` | a grid of sliders: `<div class="sl"><label for="id"><span>Name</span> <b id="out"></b></label><input type="range" id="id"></div>` |
| `.seg` | a segmented toggle; wire it with `seg("#id", key => ...)`, buttons carry `data-k` and `aria-pressed` |
| `.btn`, `.btn.ghost` | buttons |
| `.reads` with `.read`, `.k`, `.v` | readout tiles |
| `.cursorbox` | readout tiles built from plain `div`s with `.k` and `.v`, for `innerHTML` updates |
| `.note`, `.legend`, `.sw`, `.badge`, `.setup` | caption text, colour key, colour swatch, status pill, a text strip inside a panel |

Writing rules:
- Say what each thing is and why it matters before showing how to compute it. A topic that only explains the steps is unfinished.
- Assume no prior knowledge, and define every term the first time.
- Use short, plain sentences, the way a knowledgeable person would explain it out loud.
- Say what the reader sees and does, and name things as they'd recognize them.
- Avoid em-dash asides, "not X, but Y" framing, colon-then-reveal sentences, emoji as markers, and words like "simply" or "obviously".
- Written steps stop one line before the final answer: "Compute it." The answer appears only in `details.reveal`, the stepper's answer step, and the hidden answer key.
- End with a cheat sheet, common mistakes, and a fully hidden answer key.
- Say where the numbers came from in the footer.

Maths is KaTeX, written as `\(inline\)` and `\[display\]` in `body.html`. Use `\le`, never a raw `<`, and write `&amp;` for alignment ampersands.

## 6. Design system

`engine/css/base.css` is the system, and Joel likes it. Reuse it rather than inventing a new look. Page-only styles go in `lesson.css`.

- **Colours:** every colour is a token with light and dark values (`--bg --surface --surface-2 --ink --muted --line --accent --glow --cursor --good --bad --plot --grid --s1 --s2 --s3 --t1 --t2 --t3 --t4`). Never write a literal colour that only works in one theme. A new token needs a value on `:root` and in both dark blocks.
- **Layout:** sticky sidebar plus a 780px reading column, collapsing to a drawer at 1000px. It must work at phone width with no sideways page scroll.
- **Motion:** animations start from a complete, readable first frame, respect `prefers-reduced-motion`, and only run while on screen. Animate transforms, never `opacity:0` on page load.

## 7. Interactives

`page.js` shares a closure with `engine/js/shell.js`, which provides:

| name | what |
|---|---|
| `$`, `$$` | query one, query all as an array |
| `css("--x")`, `tokens(TOK)` | read a token / read the palette in section 6 as RGB arrays: `T = tokens(TOK); rgbS(T.accent, .5)`. Hyphens become underscores: `T.surface_2`. For a soft token, use `css()` or add it to `TOK` |
| `rgbS`, `lerpC`, `ramp(T, t)` | RGB array to CSS colour, mix two, the height colour ramp |
| `clamp`, `fx(v, digits)`, `minus` | clamp, format with a real minus sign, swap hyphens for minus signs |
| `tex(el, "x^2", display)` | render TeX into an element |
| `seg("#id", fn)` | wire a `.seg` toggle |
| `canvas2d(cv)` | size a canvas for the screen, returns `{ c, W, H }` |
| `whenVisible(el, dt => ...)` | a frame loop that runs only on screen, and never under reduced motion |
| `themeListeners.push(fn)` | re-read tokens and redraw on theme change |
| `reduce`, `store` | reduced-motion flag, safe `localStorage` |

`lessons/_starter/page.js` shows them working together.

**Important limits:**
- `page.js` runs before three.js loads, in a separate closure, so a hero can't use the 3D stepper kit. Use `Plot3D` or a hand-written canvas.
- `Plot3D` is for boxes and height surfaces. It squeezes z to fit, which distorts angles, unless you pass `iso: true` in `bounds`. It has no arrowheads, keeps its axes at a corner, and spins by default. For vectors, copy the small projected renderer in `lessons/dot-product-angle/page.js`.
- Never preset an interactive to a worked example's numbers. It shows the answer.

Where to find things:
- **`Plot3D`** (`engine/js/plot3d.js`, add `"plot3d"` to `libs`): a dependency-free canvas 3D renderer for box and surface scenes, with drag to rotate. `new Plot3D(canvas, { build, tick, yaw, pitch, spin })`, then `.rebuild()`. `build(T)` returns `{ bounds: { a, b, c, d, zlo, zhi, iso }, groups: [{ at, faces: [{ p, col, n, a, two, st, sa, lw }] }], lines: [{ p, col, a, w }], labels: { b, d, o, z } }`. Helpers `boxFaces`, `surfaceGroups` and `surfaceWire` make those parts, and `riemannScene` in `lessons/wk8-multivariable/page.js` shows them in use.
- **`lessons/wk8-multivariable/page.js`**: Riemann box explorers, a gradient explorer with contours by marching squares and a draggable point, an optimization builder with a heat map, a Fubini slicer with a live plot, and a sweep-line region explorer.
- **`lessons/dot-product-angle/`**: a live hand-written 3D vector hero, and a topic-sized lesson to copy the shape of.
- **`gallery/6v6-tetrode-lesson.html`**: **`class TubeSim`**, the particle engine Joel loved, where particles spawn at a rate set by a physical model. Also a live scope, Web Audio playing the model's waveform, a plate-curve load line, and an animated schematic.
- **`gallery/bjt-characterization-lesson.html`**: **`class Plot`**, LTspice-style plots with draggable cursors, the electron-flow canvas, `.dc` command decoders, and "run the sweep" animations.
- **`gallery/bjt-calculation-lesson.html`**: **`playground()`**, a live circuit with sliders, animated current flow and a load-line chart.
- **`lessons/wk7-bjt-led-relay-drivers/`**: the circuits reference. Live SVG schematics with current dots in `page.js` (a pin-flip hero, a pnp sweep, a relay cutaway with hysteresis, a flyback scope), Gummel-Poon BJT and LED solvers in `shared.js`, and six 2D steppers.
- **Schematic kit** (`engine/js/schematic.js`, add `"schematic"` to `libs`): `new Schem(svgGroup)` draws parts in viewBox units, y down: `res`, `diode`, `led(a, k, {c})` with `.set(brightness)`, `bjt(B, {pnp})` returning pins `{B, C, E}`, `vsrc` and `vac` returning `{top, bot}`, `isrc(c, {dep, up})` (a current source, a diamond when `dep`) returning `{top, bot, flip(up)}`, `cap(a, b, {pol})`, `gnd`, `net(p, {w, left})` (an LTspice net flag), `opamp(c, {h, w, flip})` (a triangle whose left edge is centred on `c`, + input on top) returning pins `{P, N, O}`, `mosfet(G, {p, sTop, left})` (the 3-terminal LTspice symbol: `p` flips the arrow, `sTop` puts the source on top for a p-channel part) returning pins `{G, D, S}` and `thru`, the path through the channel for a `flow`, `coil`, `lever(pivot, len)` with `.set(deg)`, `lamp` with `.set`, `rect`, `text`, `wire`, `node`, `arrow`. `flow(pts, {c, gap})` makes moving current dots: set `.speed`, then call `Schem.tick(flows, dt)` each frame. Classes `w`, `tint` (colour from `--c`), `fillc`, `soft`, `sm`.
- **`LtPlot`** (`lessons/wk11-mosfet-characterization/page.js`): an LTspice-style SVG plot with a dashed grid, linear or log axes, dashed reference lines, shaded regions drawn under the traces, a cursor you drag or move with the arrow keys that snaps to sweep points, and a Run animation that draws stepped traces one after another. The same lesson's `ltPane` in `scenes/00-kit.js` is the stepper version, and its `shared.js` has LTspice's VDMOS (MOSFET) model in JS.
- **Check your answer before revealing** (`CHECK` at the end of `lessons/wk10-additional-bjt-circuits/page.js`): a small form above each reveal. It accepts an answer that matches to three significant figures, plus an alternate such as the exact β + 1 version with its own message. It also catches a flipped sign and a factor of 1000. The targets live in the script, so they don't count as spoilers.
- **`lessons/mosfet-playground/`**: a playground page, not a homework lesson: no articles, no steppers (`libs: ["katex", "schematic"]`). Its `lesson.css` turns the shell into one wide column with the contents list as a drawer at every width, and lays a sticky control column beside live views (`.bgrid`, `.bside`; the panel uses `overflow:clip` so sticky still works inside it). `page.js` has a reusable canvas plot `frame()` (linear or log axes, SI-prefixed ticks, a second y axis, banded sub-plots), `mkSl()` for sliders built from specs (linear, log, or log with an exact 0 at the far left), click-to-explain readouts rendered with KaTeX, constraint rows with meters, a particle cross-section whose density follows the channel charge, and a circuit lab where each template is `{ ctl, suggest, solve, paint, plotA, plotB, reads, notes, checks }`. Slider ids are made from their keys, so keep them distinct from every element id on the page: a slider keyed `A` once took the id of a canvas called `labA`.
- **`shared.js`** in a lesson folder is copied into both the `page.js` closure and the stepper closure. Put circuit drawings and solvers there so the hero and the worked examples draw the same circuit.

Gallery pages are plain HTML, so read their source and copy what you need into `page.js`. Repeated code worth keeping belongs in `engine/`.

## 8. Steppers

Add `"stepper3d"` to `libs`, or `"stepper2d"` and `"schematic"` for circuits (section 8b).
Both use the same viewer, step contract and QA. Files in `lessons/<slug>/scenes/` are concatenated in sort order, and each registers scenes under the worked example's article id. The engine moves the card's steps into a viewer with Back, Replay, Next and numbered dots, sticks it to the top of tall screens, lights up the written step, and lets a click on a written step jump the scene.

**The contract.** `steps` has exactly one entry per `<li>` in `ol.steps`, plus one final answer step. That answer step stays locked until the card's reveal is opened. Every `article.prob` needs a scene, unless its id is listed in `no_scene` in `lesson.json`. `check.py` fails on a scene with no article, an article with no scene, or a scene registered twice.

```js
S["ex1"] = {                       // the <article class="prob"> id
  cam: { y: -1.05, p: .42, d: 6.4, at: [.5, .5, .6] },  // yaw, pitch, distance, look-at in maths coordinates
  P: { s: 1 },                     // numbers that animate between steps
  build(k, P) { ... },             // create named objects and labels, once. Note the argument order: k first
  update(P, k) { ... },            // move things to match P, every frame. Note the argument order: P first
  steps: [
    { cap: tx`What to look at. Keep it under about 200 characters.`,
      add: "names to fade in", drop: "names to fade out",
      set: { s: .3 },              // where P ends up after this step
      from: { s: 0 },              // start here on Next or Replay; use it for sweeps
      win: { s: [.4, 1] },         // run this number during part of the step
      cam: { y: -1.2, p: .4 },     // only the fields that change
      dur: 3.5 }                   // seconds, default 1.1
  ]
};
```

Visibility, numbers and camera accumulate from step to step, so Back and jumping both work. Step 1's `from` plays once, the first time half of the viewer is on screen. `tx` is `String.raw`, so captions use single backslashes. Captions set the height of the sticky viewer, which is why they stay short.

Available in scene files: `sin cos tan acos atan2 sqrt hypot exp min max abs floor round PI TAU rng(a, b, n) lerp clamp01 ease tx`, plus `rectSolid`. Reach objects with `k.o.<name>`, and stash your own helpers on `k` in `build`.

**Scale.** All coordinates are maths coordinates, z up. `k.scale(sx, sy, sz, center)` comes first and is a plain multiply, not a fit, so pick values that put the scene within about ±1.5. **Use equal scales whenever an angle, a perpendicular or a circle matters.** Unequal z-scales are fine for heights, but they draw false angles.

| call | makes |
|---|---|
| `k.surf(name, (u,v)=>[x,y,z], [u0,u1,nu], [v0,v1,nv], opts)` | any parametric surface; `.map(fn)` re-shapes it. Only surfaces accept `ramp: [zlo, zhi]`, which colours by height |
| `k.poly(name, pts, opts)` / `k.flat(name, pts2D, z, opts)` | convex polygon; `.set(pts)` moves it |
| `k.curt(name, n, opts)` | wall on a polyline; `.set([[x,y,zTop,zBottom],...])` with exactly n points |
| `k.tube(name, pts, opts)` / `k.tubes(name, [pts...], opts)` | thick curves; opts `r` is the radius |
| `k.seg(name, opts)` | line; `.set(a, b)` |
| `k.arrow(name, opts)` | arrow; `.set(a, b)`, tip stored in `.b` |
| `k.wedge(name, opts)` | filled angle marker; `.set(apex, dirA, dirB, radius, fraction)`, where `fraction` opens it part-way for a sweep |
| `k.dot(name, {r, p})` | point; `.at(p)`, position stored in `.p` |
| `k.ball(name, opts)` / `k.block(name, opts)` | sphere `.at(p, worldRadius)` / box `.set(a, b)` |
| `k.grid(name, [x0,x1,dx], [y0,y1,dy], z)` / `k.axes(name, X, Y, Z, {at})` | floor grid / labeled axes; pass `null` to skip an axis |
| `k.label(name, pos or ()=>pos, tex, opts)` | math label pinned to a point |
| `k.alias(name, "a b c")` | a group name for `add` and `drop` |
| `k.cut("x")` | clip plane keeping everything below a value; pass `.pl` in `clip: [...]`, move with `.set(v)` |
| `rectSolid(k, f, X, Y, ramp)` | a solid over a rectangle that sweeps along x: objects `R Re top w1 w2 w3 w4 ghost slice`, alias `solid`, methods `.cut .set(g) .slice(s)` |

Shared options: `c` (any token name without `--`), `o` (opacity), `clip`, `lit: false`, `emi` (self-glow; keep it low, because dark-theme colours overexpose), `sh` (shininess), `po` (draw behind coplanar lines).

Label options: `c`, `dx`, `dy` (offset in pixels, which draws a leader line unless `line: false`), `when: () => bool`, `sm`, `plain`. Labels can't change after they're built, so make two and swap them with `add` and `drop`. For label text, use `cursor` rather than `s3`, which is too pale on the light theme.

**What makes a good scene.** Joel asked for "simple". Each step shows one new idea, and the picture does what the written step does:
- Show what the algebra means. "Eliminate λ" drew the whole line of points where the gradients can line up, and "use the constraint" lit up where that line crosses the constraint.
- Sweep slices to show integrals, and leave a translucent `ghost` so the reader sees what's left to fill.
- Move the camera to the view that proves the point. A sphere touching a plane reads best edge-on, a contour map from straight above, and an angle between two vectors face-on to their plane.
- Keep labels few, and drop old ones as new ones arrive.
- Translucent surfaces go at opacity .2 to .4 for context, and .7 to .95 for the subject.

**Framing the camera.** On a laptop the stage is about 2.1:1 (`clamp(250px, 38vh, 360px)` tall, 26° FOV). At distance `d` it shows about `.46d` of height and `.92d` of width, in scaled units. Fit both. Flat, wide scenes run out of width first. Tall ones (a box, a surface, a curtain) run out of height first, and need a bigger `d` than the width suggests: wk10's box needed 6 where 5.2 looked right from the width. Other camera facts:
- A step's `cam` merges onto the previous step's, so a scene can start close on a small subject, pull back for context, then close in again (wk10 `ex28-2`).
- `cam.at` is in maths coordinates and gets multiplied by `k.scale`. With a z-scale of 20, an `at` z of .4 aims 8 units up and the scene vanishes from the frame. Keep it tiny.
- Labels clamp to the stage edges, so one anchored off-screen sits on the edge over other things. Anchor it on-screen and push it sideways with `dx` and `line: false`.
- Rotating an object pivots about its own origin, so build it centred where it should spin.

**Field and line-integral helpers.** wk10's `scenes/a-helpers.js` has helpers to copy for any lesson on vector fields or curves. `arrows` draws a whole field of arrows as one object, and `.set(fn)` re-aims them. `floorField` lays a 2D field on the floor. `pathRig` draws a curve with a bead, its velocity, the field at the bead and the field's tangent part, plus an optional height stick and curtain; call `.at(t)` in `update`. `curtain` stands a wall on a curve up to a height `h(t)`, for a scalar line integral, and `.upto(t)` grows it along the curve. `fin` draws a one-variable factor as an area standing on a straight edge, which shows a separable double integral as two factors. `paddle` is a paddle wheel with `.spin(angle)`, for circulation. `cloud` scatters one dot per grain of mass. `ticks` marks parameter values on a curve, `along(r, a, b, n)` samples a curve, and `aset` sets an arrow that might have zero length, which three.js can't aim.

### 8b. 2D circuit steppers

A scene with `view: "2d"` draws an SVG inside `box: [x0, y0, w, h]` (viewBox units, y down). The step fields (`add drop set from win dur cap`) work the same, and there's no camera. `update(P, k, t)` also gets the time, for flicker and AC.

| call | makes |
|---|---|
| `k.sch` | the always-visible `Schem` layer: draw the circuit here in `build` |
| `k.group(name, s => {...}, {under, side})` | a named layer that steps add and drop; `s` is a `Schem` |
| `k.flow(name, pts, {c, gap})` | current dots; set `k.o.name.speed` in `update` |
| `k.loop(name, pts, {c})` | a soft highlight under a KVL loop |
| `k.text(name, p, str)` | text with `.set(str)` |
| `k.rect(name, x, y, w, h, {c})` | a bar with `.set(x, y, w, h)` |
| `k.plot(name, {c})` | a trace with `.set(pts)`, for a scope |
| `k.label(name, p, tex, {c, dx, dy, line, when})` | an HTML KaTeX tag, offset in pixels. `line: false` places it right on `p` |

`update` runs after the step fades, so it can override a group's opacity, for example to crossfade two drawings with `P.m`.

**What worked for circuits:**
- Dots show conventional current. Make their speed follow the current, like `speedOf(I)` in the wk7 `shared.js`, and use one colour per loop: base `t1`, collector `t3`, AC `cursor`.
- Light the loop being solved with `k.loop`, and put the numbers in **side cards** at the right of the box. These are a voltage-budget bar, an E24 ruler with an arrow at the calculated value, and an LTspice `.op` printout whose values say `?` until the answer step. Copy `SC` from `lessons/wk7-bjt-led-relay-drivers/scenes/00-kit.js`.
- Declare the column the cards use as `side: [x, y, w, h]`, and draw the cards with `{ side: true }` (the `SC` helpers already do). Under 600px the engine then draws the circuit full width and moves the cards below it, scaled up. Otherwise a 740-wide scene shrinks its text to about 6px on a phone. Leave `side` out if the circuit itself reaches into that column.
- Write labels with inline division, `1.8\text{ V}/20\text{ mA}`. A `\frac` in a label renders too small to read.
- Demos in `page.js` use example part values. When the homework fixes a part (an 800 Ω relay), the demo uses a different one (400 Ω) and says so, or it shows the answer.
- To redraw a circuit (R1 swinging down beside R2), draw the moving part in a `k.sch.group()` and set its transform from `P`. `drawCoupling` and `drawAmp` in the wk8 BJT amplifier's `shared.js` show it, including fading the wire stub the part leaves behind. Hide the flow on the new path until the fold ends: `if (P.f < .97) k.o.fa2.el.style.display = "none"`. `update` runs after visibility, so this wins.
- Frames only keep coming while some flow has a nonzero speed, so a scrolling side plot needs at least one moving flow in that step.
- `k.rect` tint opacity goes on `.r`: `z.r.style.opacity = .16`.
- `k.flow` draws in the circuit layer. Dots inside a side card need `SC.sflow` from the wk9 BJT amplifier's `00-kit.js`, or they stay behind when the cards move below a narrow circuit.
- A side card fits about 34 characters per row of mono `sm` text. Longer rows run past the card's edge, so read the sheets for it.
- Keep a highlight ring tight around the part (`rx` 15 for an upright resistor). Part labels sit 16 units to the side, and a wider ring cuts through them.
- For LTspice plots in a stepper, copy `piPane` from wk9 `scenes/p2.js`. It leaves a left margin for the axis values, because values printed at the right edge collided with the wave's peaks. For a live plot in `page.js`, copy `scopePanes` and `dragTime` from wk9 (dashed grid, ms labels and a cursor you can drag).

## 9. QA

```sh
python3 lessons/<slug>/verify.py                       # answers
python3 tools/check.py <slug>                          # must exit 0
python3 tools/sheets.py <slug>                         # every step, dark
python3 tools/sheets.py <slug> --light                 # every step, light
python3 tools/shot.py <slug> "#top"                    # the real page, one whole section at a time
python3 tools/shot.py <slug> "#topic1" --width 500     # phone width, which reveals layout problems check.py can't see
python3 tools/shot.py <slug> "#ex1" --step 3 --mid     # dot 3 with its numbers halfway through a sweep
```

These all build to `dist/` and never touch a delivered page.

**`check.py`** covers script errors, KaTeX failures, leftover raw TeX, sideways overflow, a reveal on every example, scenes matched to examples, step counts, unknown object names, answers showing too early, and the real stepping and lock flow in real-time Chrome.

**`spoilers.json`** drives the early-answer scan. Each example id lists regexes checked against its scene's pre-answer captions and labels and its card outside the reveal. `_page` is required: it lists regexes checked across the whole page outside reveals, so put each answer's distinctive form there, like `"53\\.4"`. Captions are scanned as raw TeX, and other text as rendered text plus TeX source. Keep patterns specific, or they'll match real step content.

**Read for meaning before you read for layout.** For every topic, point to the sentence that says what it is and the sentence that says why we care. Check that the big-picture topic names every part of the page. If any of these is missing, write it before polishing anything else.

**A passing `check.py` doesn't mean the page is right.** Open every contact sheet and read it like a student, step by step. Sheets show each step's end state at real size. Fix these on sight: labels colliding, objects cropped by the frame, a plane seen edge-on when its face matters, a scene too small in its frame, a caption describing something the picture doesn't show, a colour named in a caption that doesn't match what's drawn, and a label too pale to read. The test agent made about a dozen fixes on a one-example lesson after `check.py` had already passed, so expect that.

`sheets.py` and `shot.py` only capture a demo's default state. Check every toggle, and every slider at both ends, with a script that injects clicks and `input` events before the screenshot. Copy wk10's `states.py`: list each state as a section selector plus actions, and it runs them all in one real-time page to collect script errors and missing controls, then screenshots each state with the rest of the page hidden. Pass `--force-prefers-reduced-motion` to `chrome()` so an animated state jumps to its finish (the demo's handler needs `if (reduce) p = want`). Time-driven canvases need `probe()` and `canvas.toDataURL()`. The wk8 BJT amplifier's tangent line was only wrong at the top of its slider.

Then look at every section of the page itself with `shot.py`, in both themes and at 500px. Report honestly what you couldn't test: audio you couldn't hear, touch on a real phone, real GPUs (headless Chrome uses software rendering), and motion you only saw as stills.

## 10. Deliver

- `python3 tools/build.py <slug>` copies the page to `output`. It's the only tool that does. The filename follows `lagrange-double-integrals-lesson.html`. It's a local file: publish it to the web only if Joel asks.
- Commit the lesson source and push to `main`.
- Message Joel with: the link to the file; anything surprising about the source; the answers table for homework; which assumptions affect answers; what was added beyond the source; what you checked and what you didn't. Keep it short.

## 11. Pitfalls

- **Scenes need their article.** If a scene seems to do nothing, its `S[...]` key probably doesn't match the `<article>` id.
- **Radians.** `sin 6` means 6 radians. Say so on the page.
- **Don't trust a garbled problem statement.** Read it, say how you interpreted it, and tell Joel.
- **Sweep labels can pile up at the end of a sweep.** Check the end state in the sheets, and drop labels that collide there.
- **Start animated history full.** A scrolling scope should be seeded with more history than its window, or its first frame is part empty.
- **Grid and flex children need `min-width:0`,** or a long equation widens the page.
- **Scratch folders get wiped between sessions.** Everything that matters lives in this repo.
- **Arrows that point at the camera vanish.** A normal or flux arrow aimed straight at the viewer draws as a dot. Aim the camera about 50 to 70 degrees off the arrows, and keep it on their side of a translucent surface (wk12 `ex34-3` and `ex34-5`).
- **A long, thin flat region looks like a line edge-on.** wk12's strip in the plane \(z = 5\) only read once the camera looked down on it and its short side was stretched with an unequal `k.scale`.
- **Level surfaces of a potential** draw best as \(x = g(y, z)\) (or whichever variable solves cleanly), so the sheet stays single-valued and bounded (wk12 `ex31-6`).
- **`check.py` only counts KaTeX errors.** To find the failing formula, render every `\(...\)`, `\[...\]` and scene `tx` string with Node and `engine/vendor/katex/katex.min.js` (`throwOnError: true`). One culprit: `175\,^\circ` fails with "Got group of unknown type: 'internal'". Write `175\,{}^\circ`.
- **`k.text` draws in the circuit layer, under the side cards.** Text placed inside a card is hidden behind it. Draw it with `k.group(name, s => s.text(...), { side: true })` and keep the element to update (wk13 `d5`'s truth table).
- **CMOS gates** (wk13 `shared.js`): `fet()` draws a MOSFET with a lettered gate lead in its own group, and `.set("on" | "off")` recolours it by overriding `--accent` on that group. `drawGate(s, "inv" | "nand" | "nor", letters)` lays out a whole gate and returns each part's `thru` path for current dots; `drawXor` is the 8-transistor complex gate.
- **`.btn` ignores the `hidden` attribute.** Hide one with `style.display = "none"`.
- **If `sheets.py` times out on one example**, a stray headless Chrome is usually holding the profile. `pkill -f lesson-studio/.cache/chrome`, then rerun.
- **Check a drawing's moving parts in both states.** The wk7 relay cutaway's armature rotated the wrong way, so "released" drew the contacts touching. Only a screenshot showed it.
- **Monospace fonts lack `½`** and draw something like `%`. Write `LI²/2`.
- **Uppercase labels and variables don't mix.** `.katex` is exempt from `text-transform`, but plain-text variables aren't: `r` becomes `R` and `ρ` becomes `Ρ`. Use math markup or override the label, as this lesson's `.read .k` does. `.cursorbox .k`, `.eyebrow`, `.panel-head .t`, `th` and `.toc .grp` are uppercased too, which turned `β` into `B`, `π` into `Π`, `Zin` into `ZIN` and `25 mV` into `25 MV`. Wrap the word in `<span class="lc">`, set `text-transform:none`, or reword.
- **`∥` is missing from both page fonts** and draws like `ı`. Write `\parallel` in math, or `||` in a readout label.
- **On a canvas, `Ω` can draw like a `0`** in the mono font, so wk12's `12Ω` tick labels read `120`. Leave units off canvas tick labels and name them once in an axis title.
- **LTspice signs.** `I(R)` is positive flowing into pin 1, which is the top of a resistor placed without rotating. A `bi` or `current` source pushes its current along its arrow, out of the top node and into the bottom one. Rotating either part 180° flips the sign of a simulated gain, so say which way the parts face (wk9's `ltLab` has a toggle for each).
- **Don't clamp one coordinate of a line's endpoint.** Clamping `y` alone changes the slope, so a tangent stops touching its curve. Move the endpoint along the line instead.
- **A schematic's size limit goes on `.schbox .sch`.** A `max-height` on `.schbox` lets the drawing spill out of its box.
- **`shared.js` can't declare `TAU`.** The stepper's closure already has one.
- **Plot3D zoom is the `bounds`.** Tightening them zooms in, and geometry may exceed them. Shorten the axes to match, or they run off the canvas. Labels are pixel offsets, so re-check them after any zoom.
- **Plot3D extras.** `frame:false` drops the floor and box. `text:[{p,s,col,dx,dy}]` adds labels.
- **A solid that must hide what's inside needs `o:1`.** Below .995 opacity an object doesn't write depth, so later objects draw over it.
- **A `.quick` summary is a flex row.** Wrap its text and math in one `<span>`, or each piece becomes its own column.
- **β or β + 1.** The ECEN 350 course takes I_B ≈ I_E/β and Z_in(base) = β(r_e′ + r_e). Give that as the answer, show the exact β + 1 value next to it in the reveal and the answer key, and accept both in any answer checker. The two differ by about 1% per transistor, so a Darlington's answers differ by 2%.
- **A dash pattern restarts on every `moveTo`.** A marching-squares contour drawn as hundreds of tiny segments shows solid however it's dashed, so don't call it dashed in the text.
- **Long `\displaystyle` integrals wrap mid-expression in a cheat-sheet card.** Put the left side and `= ...` in separate `.eqs` lines.
- **macOS has no `timeout` command.** Use a Python `subprocess` timeout instead.
- **LTspice's models without LTspice.** Joel runs LTspice in a Parallels VM, so its library isn't on the Mac. Public copies of `standard.bjt`, `standard.mos` and the rest are on GitHub: `gh search code "BSS84 VDMOS" --filename standard.mos` finds them. Compare two copies, because older libraries lack parameters (the MOSFET models gained `ksubthres`, which moves a 250 µA threshold by about 90 mV).
- **The instructor's example plots are data.** Their cursor boxes print values to 7 or 8 digits. Reproduce those exactly before trusting a model. wk11's VDMOS solver matched 248.70405 µA and −1.0008349 mA, which proved the equations: Id = (Kp/2)·vgst² in saturation and Kp·(mtriode·Vds)(vgst − mtriode·Vds/2) in triode, with vgst = ksubthres·ln(1 + e^((Vgs − Vto)/ksubthres)) and the drops across Rs and Rd solved first.
- **Writing an LTspice `.asc` for Joel** (`lessons/dc-power-supply-project/asc.py`). LTspice can't run on the Mac, so the generator checks its own wiring. It lists each part's pins, unions wire ends, pins and same-named flags into nets, and fails on a pin that touches nothing, a point that lands mid-wire (LTspice joins it there, silently), a diagonal wire, or any net that differs from the `INTENDED` list. A second check fails on any label that overlaps another label, a wire or a part. **LTspice's labels are big:** size-2 text runs about 13–15 units a character and 26 units tall (fitted to Joel's screenshot), so a layout that looks roomy with small preview text collides in LTspice. A net label on the end of a vertical wire is drawn vertically, about 100 units tall for `Vfiltered`; feed an op-amp supply from a short stub that turns sideways, so its label reads horizontally. `WINDOW` positions in the `.asc` are in the symbol's own frame and rotate with it (an R90 resistor's `VBottom` shows as a horizontal label above it; R270 swaps `VTop` and `VBottom`; M0 and R180 swap `Left` and `Right`). On a mirrored part use `Center`, which reads the same either way. `ascview.py <file.asc> <folder of .asy> out.svg` draws the result from the real symbol files at LTspice's text size for a look in headless Chrome; it reproduced every overlap in Joel's screenshot of the first version. Pin offsets, before rotation: `res` A (16,16) B (16,96); `cap`/`polcap` (16,0) and (16,64); `diode`/`zener`/`LED` A (16,0) K (16,64); `nmos` D (48,0) G (0,80) S (48,96); `npn` C (64,0) B (0,48) E (64,96); `voltage` + (0,16) − (0,96); `OpAmps\\LT1013` In+ (−32,80) In− (−32,48) V+ (0,32) V− (0,96) OUT (32,64); `References\\LT1004-2.5` VOUT (0,−32) GND (0,32). Rotations: R90 maps (x,y) to (−y,x), R180 to (−x,−y), R270 to (y,−x), M0 to (−x,y). Get the `.asy` files from a public LTspice library copy, as for models.
- **Stand-ins for parts LTspice lacks.** LM358 → `LT1013` (same pinout, single supply, inputs to ground), LM385-2.5 → `LT1004-2.5`, AOTF296L → a `VDMOS` `.model` fitted to the datasheet numbers used in MOSFET HW 3. Say so in a comment on the schematic, and put any test bench (sources, load, `.tran`) under a "delete for your report" line. Ship the blank-values file only, and keep a filled copy in `dist/` in case Joel asks.

If you edit `engine/` or `tools/`:
- Under `--virtual-time-budget` Chrome fires almost no animation frames, so animations look broken when they aren't. `tools/common.py probe()` runs in real time and reports over a local POST for this reason. Headless viewports are also about 143px shorter than `--window-size`, with a 500px minimum width.
- `overflow:hidden` on a card disables `position:sticky` inside it, hence `overflow:clip` on `article.prob`. Sticky also can't escape a grid item's row, hence `.v3wrap`.
- Browsers cap WebGL contexts at about 16, so the stepper shares one renderer and copies frames into each example's canvas.
- After any engine change, run `check.py` on every folder in `lessons/`.
- `Object.assign` copies a getter's current value, not the getter. Use `Object.defineProperty` to forward a setter, as `Kit2.flow` does for `speed`.
- An SVG `<use>` copy doesn't get the page's CSS, so its cards render black. That's why the 2D split layout moves one layer instead of mirroring it.
- KaTeX output is nested spans. A bare `.x span` rule hits every one of them, which is how math in step titles got a mono font and 6px gaps. Use `.x>span:not(.katex)`.
- `T3.TubeGeometry` samples a path by arc length, so a path with unequal sides lost its corners. `Poly.getUtoTmapping` returns `u` to keep them.
- A `.thm` box needs `grid-template-columns:minmax(0,1fr)`, or a wide equation pushes the page sideways.

## 12. Repo rules

- Instructors' PDFs and docx files never get committed. They belong in `sources/`, which is git-ignored.
- The finished lessons restate problems and contain worked answers, so this repo stays private.
- Don't rewrite other lessons. They're the reference library.
- If you learn something that would have saved you time, add it to this guide in the same commit.
