// Geometry for the orbit scene, kept free of React so it can be tested on its own.
//
// Eight cards circle the logo, then settle into the eight outer cells of a 3 by 3
// grid; the ninth card (the chance) grows out of the centre as the logo fades.
// The cards keep the same clockwise order on the ring and in the grid, and the
// settle moves them in polar coordinates, so their order never changes and
// their paths never cross.

export const W = 300; // card size in the grid
export const H = 156;
export const GAP = 16;
export const TITLE_BOTTOM = 208; // the stage reserves the space above this for the titles
const MARGIN = 14; // smallest clear space allowed between two orbiting cards

const TAU = Math.PI * 2;
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const ease = t => 1 - (1 - t) ** 3;
export const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const mix = (a, b, t) => a + (b - a) * t;
const wrapPi = a => a - TAU * Math.round(a / TAU);

// Grid cells clockwise from the top left; the angles are measured with y pointing down.
const CELLS = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
export const SLOT = CELLS.map(([c, r]) => {
  const x = c * (W + GAP);
  const y = r * (H + GAP);
  return { x, y, a: Math.atan2(y, x), r: Math.hypot(x, y) };
});
// On the ring the cards are evenly spaced, in the same order as the cells.
export const BASE = CELLS.map((_, i) => -0.75 * Math.PI + (i * TAU) / 8);

// Distance from the centre to an ellipse with radii rx and ry, in the direction a.
const ellipseR = (rx, ry, a) => (rx * ry) / Math.hypot(ry * Math.cos(a), rx * Math.sin(a));

const depthOf = a => (Math.sin(a) + 1) / 2; // 0 at the back (top), 1 at the front (bottom)
const depthScale = d => mix(0.8, 1, d);

// Largest ring that fits the stage with no two cards touching, at any point of the turn.
export function fitRing(w, h) {
  const cy = (TITLE_BOTTOM + h - 28) / 2; // ring centre, below the titles
  const fits = s => {
    const rx = w / 2 - (W * s) / 2 - 32;
    const ry = (h - 28 - TITLE_BOTTOM) / 2 - (H * s) / 2;
    if (rx < 60 || ry < 40) return null;
    for (let k = 0; k < 48; k++) {
      const off = (k / 48) * (TAU / 8);
      const boxes = BASE.map(b => {
        const a = b + off;
        const r = ellipseR(rx, ry, a);
        const sc = s * depthScale(depthOf(a));
        return { x: Math.cos(a) * r, y: Math.sin(a) * r, w: W * sc, h: H * sc };
      });
      for (let i = 0; i < 8; i++) {
        for (let j = i + 1; j < 8; j++) {
          const A = boxes[i];
          const B = boxes[j];
          if (Math.abs(A.x - B.x) < (A.w + B.w) / 2 + MARGIN && Math.abs(A.y - B.y) < (A.h + B.h) / 2 + MARGIN) return null;
        }
      }
    }
    return { rx, ry };
  };
  let lo = 0.3;
  let hi = 1;
  let best = fits(lo) && { s: lo, ...fits(lo) };
  for (let it = 0; it < 22; it++) {
    const mid = (lo + hi) / 2;
    const f = fits(mid);
    if (f) { best = { s: mid, ...f }; lo = mid; } else hi = mid;
  }
  if (!best) best = { s: 0.3, rx: w * 0.3, ry: h * 0.2 };
  const gridH = 3 * H + 2 * GAP;
  const gy = Math.max(TITLE_BOTTOM + 8 + gridH / 2, Math.min(h / 2 + 40, h - 24 - gridH / 2));
  return { ...best, cy, gy, cx: w / 2 };
}

// Smooth start and stop with a steady speed in between (a trapezoid speed profile),
// so the ring never races through the middle of the scroll.
export function glide(t, a = 0.18) {
  const x = clamp01(t);
  const v = 1 / (1 - a);
  if (x < a) return (0.5 * v * x * x) / a;
  if (x > 1 - a) return 1 - (0.5 * v * (1 - x) * (1 - x)) / a;
  return v * (x - a / 2);
}
const smooth = (lo, hi, v) => { const t = clamp01((v - lo) / (hi - lo)); return t * t * (3 - 2 * t); };

// Scroll milestones.
export const DRIFT_FADE = [0.18, 0.28]; // the idle drift slows to a stop here
const LAND = [0.28, 0.72]; // the ring lands on a whole turn, turning forward only
const SETTLE = [0.72, 0.96]; // ring to grid
const SPEED = (Math.PI * 2) / 0.6; // turn per unit of scroll while the ring spins freely

// How far the ring has turned. It only ever turns forward as you scroll down:
//   up to the end of the drift   a steady scroll-driven turn plus the idle drift
//   while landing                 the drift has stopped, so where the ring is is known;
//                                 it carries on at the same speed and eases to a stop on
//                                 the next whole turn far enough ahead to never reverse
export function ringTurn(p, drift) {
  const ramp = 0.08;
  const base = q => SPEED * (q < ramp ? (q * q) / (2 * ramp) : q - ramp / 2);
  if (p <= LAND[0]) return drift + base(Math.max(0, p));
  const a0 = drift + base(LAND[0]);
  const L = LAND[1] - LAND[0];
  const m0 = SPEED * L; // arrive with the free-spinning speed, so there's no jolt
  const target = TAU * Math.ceil((a0 + m0 * 0.525) / TAU);
  const R = target - a0;
  const t = clamp01((p - LAND[0]) / L);
  // Cubic with that starting speed and zero end speed. Its speed stays positive
  // whenever R is at least m0 / 2, which R always is: no reversing.
  return a0 + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * R;
}

// The move from ring to grid has two overlapping parts, and neither can make cards collide:
//   gather  the cards rotate to their cells and draw in to a shrunken copy of the grid,
//           still at orbit size
//   grow    everything grows evenly about the centre of the grid. Growing positions and
//           sizes by the same factor keeps every gap open, so the two can overlap safely
//           and the motion never stops halfway.
const phases = p => {
  const t = clamp01((p - SETTLE[0]) / (SETTLE[1] - SETTLE[0]));
  return { gather: smooth(0, 0.62, t), grow: smooth(0.42, 1, t) };
};

// Where card i is, for scroll progress p (0 to 1 over the pinned section),
// entry progress e (0 to 1 as the section arrives) and idle drift (radians).
// Coordinates are relative to the stage's top-left corner and give the card centre.
export function cardFrame(i, p, e, drift, ring) {
  const { gather, grow } = phases(p);
  const appear = ease(clamp01(e));
  const spin = (1 - appear) * -0.9; // the cards spiral out of the logo
  const a = BASE[i] + ringTurn(p, drift) + spin + wrapPi(SLOT[i].a - BASE[i]) * gather;
  const d = depthOf(a);
  const r = mix(ellipseR(ring.rx, ring.ry, a) * appear, SLOT[i].r * ring.s, gather);
  const cy = mix(ring.cy, ring.gy, gather);
  const g = mix(1, 1 / ring.s, grow); // growth about the grid centre
  const x = ring.cx + Math.cos(a) * r * g;
  const y = ring.gy + (cy + Math.sin(a) * r - ring.gy) * g;
  return {
    x,
    y,
    s: mix(ring.s * depthScale(d) * appear, ring.s, gather) * g,
    o: mix(clamp01(appear * 2) * mix(0.62, 1, d), 1, gather),
    rx: mix(Math.sin(a) * 6 * appear, 0, gather),
    ry: mix(-Math.cos(a) * 14 * appear, 0, gather),
    z: Math.round(mix(d * 10, 5, gather)) + 1
  };
}

// The centre card (the chance) fades in where the logo was, then grows with the grid.
export function centreFrame(p, ring) {
  const { gather, grow } = phases(p);
  const g = mix(1, 1 / ring.s, grow);
  const cy = mix(ring.cy, ring.gy, gather);
  return {
    x: ring.cx,
    y: ring.gy + (cy - ring.gy) * g,
    s: ring.s * g,
    o: smooth(0.5, 1, gather),
    z: 12
  };
}

// How far the logo has faded into the centre card (0 to 1).
export const logoFade = p => phases(p).gather;
export const settleOf = p => clamp01((p - 0.68) / 0.26);
