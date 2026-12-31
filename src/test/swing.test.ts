import { expect, it } from "vitest";
import { MAX_ANGLE, advance, hang, isStill, push, sagAt, tug } from "@/lib/swing";

const run = (list: ReturnType<typeof hang>[], seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    advance(list, 1 / 60);
    each?.();
  }
};

it("swings out to about the asked angle, comes back past the middle, and settles", () => {
  const print = hang(0.5, 0);
  push(print, 12);
  let most = 0;
  let least = 0;
  run([print], 1, () => {
    most = Math.max(most, print.angle);
    least = Math.min(least, print.angle);
  });
  expect(most).toBeGreaterThan(9);
  expect(most).toBeLessThan(12.5);
  expect(least).toBeLessThan(-6);
  run([print], 6);
  expect(isStill(print)).toBe(true);
});

it("never goes over the top, however often it is pushed or how long a frame takes", () => {
  const print = hang(0.5, 3);
  for (let i = 0; i < 200; i++) {
    push(print, 30);
    advance([print], 5);
    expect(Math.abs(print.angle)).toBeLessThan(MAX_ANGLE * 1.05);
  }
});

it("pulls the line down most where the weight hangs, and not at its ends", () => {
  const list = [hang(0.25, 0), hang(0.75, 1)];
  list[0].pull = 5;
  tug(list[0], 6);
  run(list, 4);
  expect(sagAt(list, 0.25)).toBeCloseTo(5, 1);
  expect(sagAt(list, 0.75)).toBeLessThan(2);
  expect(sagAt(list, 0)).toBe(0);
  expect(sagAt(list, 1)).toBe(0);
});
