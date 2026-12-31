/**
 * The movement in the drying yard. Every print is a small pendulum on its peg, and a print that is pulled takes
 * the line down with it, so its neighbors ride along. Plain numbers, no DOM, so it can be tested.
 */
export interface Pendulum {
  /** Where the peg sits on the line, from 0 to 1. */
  at: number;
  /** Degrees away from hanging still, and degrees per second. */
  angle: number;
  speed: number;
  /** How far the print pulls the line down, in pixels, how fast that changes, and where it is heading. */
  dip: number;
  dipSpeed: number;
  pull: number;
  /** Radians per second. No two are quite the same, so they drift out of step. */
  pace: number;
}

const DAMPING = 0.075;
const LINE_PACE = 17;
const LINE_DAMPING = 0.16;
export const MAX_ANGLE = 22;
const STEP = 1 / 120;

export const hang = (at: number, index: number): Pendulum => ({
  at,
  angle: 0,
  speed: 0,
  dip: 0,
  dipSpeed: 0,
  pull: 0,
  pace: 13.4 + ((index * 7) % 5) * 0.55,
});

/** Pushes a print so that it swings out by about this many degrees. */
export function push(p: Pendulum, degrees: number) {
  // The further out it already is, the less it can take.
  const limit = p.pace * Math.sqrt(Math.max(0, MAX_ANGLE ** 2 - p.angle ** 2));
  p.speed = Math.max(-limit, Math.min(limit, p.speed + degrees * p.pace));
}

export function tug(p: Pendulum, pixels: number) {
  p.dipSpeed += pixels * LINE_PACE;
}

export function advance(list: Pendulum[], seconds: number) {
  // After a pause in another tab, carry on from here instead of catching up.
  for (let left = Math.min(seconds, 0.05); left > 1e-6; left -= STEP) {
    const dt = Math.min(STEP, left);
    for (const p of list) {
      p.speed -= (p.pace * p.pace * p.angle + 2 * DAMPING * p.pace * p.speed) * dt;
      p.angle += p.speed * dt;
      p.dipSpeed -= (LINE_PACE * LINE_PACE * (p.dip - p.pull) + 2 * LINE_DAMPING * LINE_PACE * p.dipSpeed) * dt;
      p.dip += p.dipSpeed * dt;
    }
  }
}

export const isStill = (p: Pendulum) =>
  Math.abs(p.angle) < 0.03 && Math.abs(p.speed) < 0.4 && Math.abs(p.dip - p.pull) < 0.05 && Math.abs(p.dipSpeed) < 0.5;

export function settle(p: Pendulum) {
  Object.assign(p, { angle: 0, speed: 0, dip: p.pull, dipSpeed: 0 });
}

/** How far the line hangs below its usual curve at a point. A pull makes a corner there and straight ends. */
export const sagAt = (list: Pendulum[], at: number) =>
  list.reduce((sum, p) => sum + p.dip * (at < p.at ? at / p.at : (1 - at) / (1 - p.at)), 0);
