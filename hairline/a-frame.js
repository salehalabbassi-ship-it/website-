/**
 * A-frame: the NEXA mark as a structure going up, on a slab that carries its
 * plan. Two raking legs lie on the plan and are raised about the line of
 * their feet; a tie beam is hoisted between them until it seats; a round cap
 * is lowered onto the apex. The pointer's height says how far the build has
 * got, and the read-out names the stage: plan, frame, tie, cap. At rest the
 * frame stands finished over its plan, the cap bright. The slider is the
 * stagger between the three parts, as a share of the build.
 *
 * The pattern: one continuous number on a spring, read from the pointer's
 * screen height, which never moves. The stage is named from the spring's
 * target, never from the pose on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

// The mark's proportions, twice over: legs 30 wide to 34 tall, the bar 20 of 34 down, the dot twice a leg's width.
const HALF = 30, RISE = 68, T = 8.6, D = 6, RC = 8.4;
const TIE0 = 24, TIE1 = 32, TW0 = 1, TW1 = 5, CW0 = -1, CW1 = D + 1;
const LIFT = 16, B = 1.3, UP = Math.PI / 2;
const SX0 = -41, SX1 = 41, SY0 = -6.6, SY1 = 82, SB = 5;
// The camera is turned from 45 to 22 degrees so the frame faces the reader enough to be read as the mark. VIEW points at it.
const AZ = 22, K = 0.5, EL = Math.sqrt(1 - K * K);
const VIEW = [Math.sin(AZ * Math.PI / 180) * EL, Math.cos(AZ * Math.PI / 180) * EL, K];
const NAMES = ["plan", "frame", "tie", "cap"];

/** A point of the frame's own plane (u along the feet, v up the frame, w through it), raised by th about the feet: flat at 0, upright at a quarter turn. */
const stand = (P, th) => {
  const s = Math.sin(th), c = Math.cos(th);
  return (u, v, w) => P(u, v * c - w * s, v * s + w * c);
};
/** Where a leg's inner face is, along the feet, at height v. */
const inner = (v) => HALF * (1 - v / RISE) - T / 2;

/** One raking leg: the hull of its foot and its top, and one crease along the face that shows. */
function leg(W, foot, side, s, c) {
  const pts = foot.map((q) => W(q.u, 0, q.v)).concat(foot.map((q) => W(q.u - side * HALF, RISE, q.v)));
  // of its two broad faces and its two narrow ones, the crease runs where the two that face the reader meet
  const w = VIEW[1] * s > VIEW[2] * c ? B : D - B;
  const e = (VIEW[0] * RISE + side * HALF * (VIEW[1] * c + VIEW[2] * s) > 0 ? 1 : -1) * (T / 2 - B);
  return { sil: poly(hull(pts)), crease: seg(W(side * HALF + e, 1.5, w), W(e, RISE - 1.5, w)) };
}

/** The tie beam with its foot at height z: its ends are cut to the rake of the legs, so it seats between them. */
function tie(W, end, z) {
  const pts = [];
  for (const q of end) for (const s of [-1, 1]) pts.push(W(s * inner(TIE0 + q.v), z + q.v, q.u));
  const top = z + TIE1 - TIE0, h = inner(TIE1) - B;
  return { sil: poly(hull(pts)), crease: seg(W(-h, top, TW0 + B), W(h, top, TW0 + B)) };
}

/** The cap, a round boss through the apex, lifted by `lift`. */
function cap(W, disc, rim, lift) {
  const pts = [];
  for (const q of disc) pts.push(W(q.u, RISE + lift + q.v, CW0), W(q.u, RISE + lift + q.v, CW1));
  return { sil: poly(hull(pts)), crease: poly(rim.map((q) => W(q.u, RISE + lift + q.v, CW0))) };
}

/** The plan on the slab: the frame as it lies before it is raised. */
function plan(P, disc) {
  const flat = (pts, r) => poly(fillet(pts, pts.map(() => r)).map((p) => P(p[0], p[1], 0)));
  const one = (s) => flat([[s * HALF - T / 2, 0], [s * HALF + T / 2, 0], [T / 2, RISE], [-T / 2, RISE]], 1.2);
  const bar = flat([[-inner(TIE0), TIE0], [inner(TIE0), TIE0], [inner(TIE1), TIE1], [-inner(TIE1), TIE1]], 1);
  return one(-1) + one(1) + bar + poly(disc.map((q) => P(q.u, RISE + q.v, 0)));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;

  // The camera is fitted to the slab and to the cap at its highest, so no stage of the build leaves the frame.
  const C = Cam(AZ, K, 1.86);
  fit(C, [[SX0, SY0, -SB], [SX1, SY1, -SB], [SX1, SY0, -SB], [SX0, SY1, -SB], [0, CW0, RISE + LIFT + RC], [RC, -CW1, RISE + LIFT]], 200, 166);
  const P = proj(C), front = facing(C), W90 = stand(P, UP);
  const foot = (s) => rrect(s * HALF - T / 2, 0, s * HALF + T / 2, D, 1.2, 3);
  const feet = [foot(-1), foot(1)], end = rrect(TW0, 0, TW1, TIE1 - TIE0, 1, 3);
  const disc = circ(RC, 32), rim = circ(RC - B, 32);

  // Back to front: the slab, its plan, the cap's drop, then the parts. The tie sits between the legs, so the far leg is under it and the near leg over it.
  const g = mk("g", {}, svg);
  const [sr, si] = rings(SX0, SY0, SX1, SY1, 8, 2);
  put(solid(g), prism(P, front, sr, si, -SB, 0));
  const lines = mk("path", { class: "nf dash", d: plan(P, disc) }, g);
  const drop = mk("path", { class: "nf dash" }, g);
  const legL = solid(g), beam = solid(g), legR = solid(g), boss = solid(g);

  // The pointer's height is read between the plan's apex on the slab and the frame's apex in the air: two fixed screen points.
  const yLow = P(0, RISE, 0)[1], yHigh = P(0, -D / 2, RISE)[1];
  const sp = spring(1, { eps: 0.0005 });
  let drawn = NaN, bossFront = true;

  function draw(p) {
    if (p === drawn) return;
    drawn = p;
    const len = 1 - 2 * gap;
    const part = (k) => { const q = clamp((p - k * gap) / len, 0, 1); return q * q * (3 - 2 * q); };
    const th = part(0) * UP, W = stand(P, th), s = Math.sin(th), c = Math.cos(th);
    put(legL, leg(W, feet[0], -1, s, c));
    put(legR, leg(W, feet[1], 1, s, c));
    put(beam, tie(W90, end, TIE0 * part(1)));
    const lift = LIFT * (1 - part(2));
    put(boss, cap(W90, disc, rim, lift));
    drop.setAttribute("d", lift > 0.4 ? seg(P(0, -D / 2, 0), P(0, -D / 2, RISE + lift - RC)) : "");
    // Legs still leaning are nearer than the cap; once upright, the cap wraps their tops.
    const want = th > UP * 0.96;
    if (want !== bossFront) { bossFront = want; (want ? legR.g : drop).after(boss.g); }
  }

  const loop = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    draw(sp.x);
    return moving;
  });
  bag.add(loop.unregister);

  /** Names stage k and gives it the one bright stroke; -1 is rest, where the cap keeps it. */
  function choose(k) {
    const lit = k < 0 ? 3 : k;
    lines.classList.toggle("hi", lit === 0);
    legL.sil.classList.toggle("hi", lit === 1); legR.sil.classList.toggle("hi", lit === 1);
    beam.sil.classList.toggle("hi", lit === 2);
    boss.sil.classList.toggle("hi", lit === 3);
    read.textContent = k < 0 ? "rest" : NAMES[k];
  }

  /** The stage a target names: each part's turn ends half-way between its start and the next part's landing. */
  function stageOf(t) {
    const len = 1 - 2 * gap;
    return t < 0.05 ? 0 : t < (gap + len) / 2 ? 1 : t < (3 * gap + len) / 2 ? 2 : 3;
  }

  bag.add(pointer(stage, {
    move: (pt) => { sp.t = clamp((yLow - pt[1]) / (yLow - yHigh), 0, 1); choose(stageOf(sp.t)); loop.wake(); },
    leave: () => { sp.t = 1; choose(-1); loop.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  choose(-1);

  return {
    set: (v) => { gap = v; drawn = NaN; loop.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "a-frame",
  means: "The NEXA mark goes up as a frame: legs raised from the plan, a tie hoisted between them, a cap set on top.",
  rules: [1, 3, 5, 8],
  range: [0.08, 0.2, 0.32],
  tour: [[177, 244], [205, 166], [225, 90], null],
  mount,
});
