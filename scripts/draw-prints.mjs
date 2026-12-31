// Draws the linocut print for every skill and writes src/art/prints.ts.
//
//   node scripts/draw-prints.mjs
//
// Each picture is built from a few plain shapes on a 120 x 120 sheet. The script then recuts
// every edge with a slightly unsteady hand, so curves turn into short blade strokes, and adds
// the stray gouge marks that a carved block leaves on paper.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Inks. k = key (dark), w = paper white, the rest are spot colors.
const INK = {
  k: "#14262b",
  w: "#fbf1dc",
  y: "#f6bd3f",
  r: "#e4532f",
  p: "#f4a3b8",
  b: "#6db7d6",
  g: "#4f9c81",
  v: "#8d78c9",
};

let seed = 1;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const jitter = (amount) => (random() - 0.5) * 2 * amount;
const f = (n) => String(Math.round(n * 10) / 10);

/** Recuts a closed outline: long edges get a few extra cuts, every point moves a little. */
function cut(outline, wobble = 0.7) {
  const area = outline.reduce((sum, [x, y], i) => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    return sum + x * ny - nx * y;
  }, 0);
  // One direction for all, so overlapping pieces of the same ink never cancel each other out.
  const points = area < 0 ? [...outline].reverse() : outline;
  const out = [];
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    out.push([x + jitter(wobble), y + jitter(wobble)]);
    const length = Math.hypot(nx - x, ny - y);
    const extra = Math.floor(length / 22);
    for (let s = 1; s <= extra; s++) {
      const t = s / (extra + 1);
      out.push([x + (nx - x) * t + jitter(wobble), y + (ny - y) * t + jitter(wobble)]);
    }
  });
  return `M${out.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
}

const turn = (points, degrees, [cx, cy]) => {
  const a = (degrees * Math.PI) / 180;
  return points.map(([x, y]) => [
    cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
    cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a),
  ]);
};

// Shapes. Each returns one piece: [ink, path].
const poly = (ink, points, wobble) => [ink, cut(points, wobble)];
const rect = (ink, x, y, w, h, degrees = 0) =>
  poly(ink, turn([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], degrees, [x + w / 2, y + h / 2]));
const oval = (ink, cx, cy, rx, ry = rx, degrees = 0, from = 0, to = 360) => {
  const span = to - from;
  const steps = Math.max(5, Math.round((Math.max(rx, ry) + 14) * (span / 360) * 0.62));
  const points = [];
  for (let i = 0; i < steps + (span < 360 ? 1 : 0); i++) {
    const a = ((from + (span * i) / steps) * Math.PI) / 180;
    points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return poly(ink, turn(points, degrees, [cx, cy]), Math.min(0.7, Math.max(rx, ry) / 8));
};
/** A pie slice, with its point at the center. */
const slice = (ink, cx, cy, r, from, to) => {
  const points = [[cx, cy]];
  const steps = Math.max(3, Math.round((to - from) / 24));
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    points.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return poly(ink, points, 0.4);
};
/** A stroke cut as a solid strip through the given points. */
const strip = (ink, points, width, endWidth = width) => {
  const left = [];
  const right = [];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const half = (width + ((endWidth - width) * i) / (points.length - 1)) / 2;
    const nx = (-(by - ay) / length) * half;
    const ny = ((bx - ax) / length) * half;
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  return poly(ink, [...left, ...right], Math.min(0.55, width / 5));
};
const curve = (p0, p1, p2, p3, steps = 9) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [0, 1].map((k) => u ** 3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t ** 3 * p3[k]);
  });

/** Pieces that move together when the picture comes to life. How they move is in globals.css, under .act. */
const part = (name, ...pieces) => pieces.map(([ink, d]) => [ink, d, name]);

const art = {
  // A weaver bird working ribbon through a loom.
  "changelog-weaver": () => [
    ...[28, 42, 56, 70, 84].map((x) => rect("k", x, 50, 5, 58)),
    rect("k", 18, 44, 82, 7),
    rect("k", 18, 105, 82, 7),
    ...[[58, "r"], [71, "w"], [84, "r"], [96, "w"]].flatMap(([y, ink], row) => [
      strip(ink, [[20, y + 2], [40, y], [62, y + 1], [80, y - 1], [97, y + 1]], 8),
      ...[28, 42, 56, 70, 84].filter((_, i) => i % 2 === row % 2).map((x) => rect("k", x, y - 6, 5, 13)),
    ]),
    strip("r", curve([97, 58], [116, 56], [112, 40], [92, 34]), 5, 3),
    poly("k", [[36, 26], [20, 38], [17, 45], [32, 43], [46, 38]]),
    oval("k", 58, 31, 25, 13, -8),
    poly("w", [[40, 27], [66, 27], [58, 37], [46, 38]]),
    strip("k", [[46, 30], [58, 33]], 2),
    ...part("peck", oval("k", 80, 21, 11), poly("r", [[89, 17], [104, 25], [88, 27]]), oval("w", 82, 19, 3)),
    strip("k", [[56, 42], [55, 48]], 3),
    strip("k", [[66, 41], [67, 48]], 3),
  ],
  // A bloodhound with its nose on a table of cells.
  "systematic-debugging": () => [
    ...[0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => rect((c + r) % 2 ? "w" : "k", 10 + c * 25, 84 + r * 14, 24, 13))),
    ...part("wag", strip("k", curve([20, 50], [4, 40], [8, 20], [20, 16]), 7, 3)),
    poly("r", [[18, 46], [40, 36], [66, 38], [74, 52], [68, 66], [30, 68], [16, 60]]),
    rect("r", 20, 58, 9, 27),
    rect("r", 34, 58, 8, 27),
    rect("r", 58, 58, 9, 27),
    ...part(
      "sniff",
      poly("r", [[62, 38], [82, 34], [98, 50], [108, 68], [106, 80], [92, 80], [78, 66], [66, 60]]),
      poly("k", [[70, 34], [82, 36], [84, 58], [78, 74], [68, 70], [64, 50]]),
      oval("k", 104, 77, 7, 6),
      oval("w", 93, 54, 3.6),
      oval("k", 94, 55, 1.8),
    ),
    strip("w", [[62, 37], [66, 50], [64, 60]], 4),
  ],
  // A framed landscape on an easel, with a caption slip under it.
  "alt-text-bench": () => [
    strip("k", [[60, 6], [60, 24]], 5),
    strip("k", [[40, 80], [26, 114]], 6),
    strip("k", [[80, 80], [94, 114]], 6),
    strip("k", [[60, 80], [60, 106]], 5),
    rect("k", 14, 18, 92, 62, -1),
    rect("b", 21, 25, 78, 48, -1),
    ...part("sunrise", oval("y", 80, 38, 9)),
    poly("w", [[21, 73], [44, 38], [62, 73]]),
    poly("k", [[44, 38], [62, 73], [47, 73], [50, 58]]),
    poly("r", [[50, 73], [72, 50], [99, 73]]),
    rect("w", 28, 84, 64, 13, 1),
    strip("k", [[34, 89], [74, 90]], 2.4),
    strip("k", [[34, 93], [60, 94]], 2.4),
  ],
  // An alembic: talk goes in, one drop comes out.
  "decision-distiller": () => [
    strip("k", curve([50, 24], [70, 2], [96, 12], [98, 58]), 9, 5),
    poly("k", [[42, 24], [58, 24], [60, 52], [40, 52]]),
    oval("k", 48, 72, 31),
    oval("w", 48, 72, 25),
    slice("y", 48, 72, 25, 8, 172),
    oval("k", 39, 82, 6, 5),
    poly("k", [[36, 86], [33, 92], [42, 87]]),
    oval("r", 57, 80, 7, 6),
    poly("r", [[60, 84], [64, 91], [54, 86]]),
    oval("k", 50, 91, 3),
    ...part("drip", poly("y", [[98, 66], [105, 80], [98, 88], [91, 80]])),
    rect("k", 84, 98, 28, 5),
    poly("k", [[88, 103], [108, 103], [104, 113], [92, 113]]),
    poly("k", [[30, 100], [66, 100], [74, 114], [22, 114]]),
    poly("y", [[40, 113], [44, 103], [48, 109], [52, 102], [57, 113]]),
  ],
  // An owl who has read the sources.
  "citation-checker": () => [
    rect("r", 16, 98, 84, 13),
    rect("w", 88, 101, 12, 7),
    rect("k", 24, 86, 78, 12, -1),
    rect("w", 24, 89, 10, 6),
    poly("k", [[34, 18], [48, 26], [72, 26], [86, 18], [92, 48], [88, 74], [74, 87], [46, 87], [32, 74], [28, 48]]),
    poly("g", [[42, 60], [78, 60], [74, 82], [46, 82]]),
    ...[[50, 66], [60, 66], [70, 66], [55, 74], [65, 74]].map(([x, y]) => poly("w", [[x - 3, y - 2], [x + 3, y - 2], [x, y + 3]], 0.3)),
    oval("w", 47, 43, 13),
    oval("w", 73, 43, 13),
    ...part("blink", oval("k", 49, 44, 6), oval("k", 71, 44, 6), oval("y", 51, 42, 2), oval("y", 73, 42, 2)),
    poly("y", [[55, 48], [65, 48], [60, 60]]),
    strip("y", [[50, 86], [50, 91]], 4),
    strip("y", [[70, 86], [70, 91]], 4),
  ],
  // A broom, and the cells it has just moved.
  "csv-janitor": () => [
    ...[[8, 66], [24, 58], [10, 86], [28, 78], [6, 104], [26, 98]].flatMap(([x, y], i) => part(i % 2 ? "dust-a" : "dust-b", rect(["w", "r", "k", "w", "r", "k"][i], x, y, 13, 9, -24 + i * 13))),
    ...part(
      "sweep",
      strip("k", [[108, 8], [76, 60]], 7),
      poly("r", [[62, 52], [86, 66], [82, 76], [55, 60]]),
      poly("y", [[56, 60], [83, 76], [72, 112], [30, 90]]),
      strip("k", [[60, 66], [40, 92]], 2.6),
      strip("k", [[67, 71], [51, 100]], 2.6),
      strip("k", [[75, 75], [62, 106]], 2.6),
    ),
    ...[88, 97, 106].map((y, i) => rect("w", 88, y, 12, 7, i - 1)),
    ...[88, 97, 106].map((y, i) => rect("w", 102, y, 12, 7, 1 - i)),
  ],
  // One cat, both ends of the scale.
  "contrast-keeper": () => [
    poly("k", [[60, 22], [44, 24], [22, 8], [18, 40], [14, 66], [28, 92], [60, 104]]),
    poly("w", [[60, 22], [76, 24], [98, 8], [102, 40], [106, 66], [92, 92], [60, 104]]),
    poly("r", [[28, 20], [40, 28], [26, 36]]),
    poly("r", [[92, 20], [80, 28], [94, 36]]),
    oval("y", 39, 54, 11, 8, 14),
    oval("k", 39, 54, 3, 7),
    ...part("wink", oval("g", 81, 54, 11, 8, -14), oval("k", 81, 54, 3, 7)),
    poly("r", [[52, 68], [68, 68], [60, 77]]),
    strip("w", [[60, 77], [52, 85], [44, 82]], 3),
    strip("k", [[60, 77], [68, 85], [76, 82]], 3),
    strip("w", [[34, 72], [8, 68]], 2.2, 1),
    strip("w", [[34, 78], [9, 82]], 2.2, 1),
    strip("k", [[86, 72], [112, 68]], 2.2, 1),
    strip("k", [[86, 78], [111, 82]], 2.2, 1),
  ],
  // A parrot, which repeats whatever the file says.
  "internal-comms": () => [
    strip("k", [[6, 88], [114, 84]], 7),
    poly("g", [[60, 74], [76, 78], [66, 116], [54, 114]]),
    poly("r", [[52, 76], [64, 78], [52, 112], [44, 106]]),
    poly("g", [[40, 26], [56, 12], [76, 14], [86, 30], [86, 54], [78, 76], [58, 82], [46, 66], [44, 46]]),
    poly("r", [[62, 40], [84, 42], [80, 66], [66, 80], [58, 62]]),
    poly("b", [[72, 58], [82, 56], [78, 72], [66, 82]]),
    oval("w", 56, 28, 9),
    oval("k", 55, 28, 4),
    poly("k", [[46, 24], [30, 30], [28, 44], [36, 48], [46, 40]]),
    poly("w", [[34, 33], [44, 29], [42, 35]]),
    poly("r", [[60, 12], [66, 2], [70, 13]]),
    poly("g", [[68, 13], [78, 4], [78, 17]]),
    strip("k", [[60, 80], [58, 90]], 4),
    strip("k", [[70, 78], [71, 88]], 4),
    ...part("squawk", rect("w", 6, 14, 18, 12, -5), poly("w", [[16, 24], [24, 24], [26, 32]]), strip("r", [[10, 20], [20, 19]], 3)),
  ],
  // One receipt that got away from us.
  "verification-before-completion": () => [
    poly("w", [[30, 8], [78, 6], [80, 74], [30, 76]]),
    poly("k", [[30, 74], [80, 72], [84, 84], [36, 86]]),
    poly("w", [[36, 84], [84, 82], [92, 98], [86, 104], [80, 98], [74, 105], [68, 99], [62, 106], [56, 100], [50, 107], [44, 101]]),
    strip("k", [[38, 20], [58, 19]], 5),
    ...[32, 41, 50].flatMap((y) => [strip("k", [[38, y], [56, y - 1]], 2.8), strip("k", [[64, y - 1], [72, y - 1]], 2.8)]),
    strip("r", [[38, 62], [54, 61]], 5),
    strip("r", [[62, 61], [73, 60]], 5),
    ...part("hop-a", oval("y", 96, 44, 14), oval("k", 96, 44, 9.5), oval("y", 96, 44, 7)),
    ...part("hop-b", oval("y", 100, 74, 11), oval("k", 100, 74, 7), oval("y", 100, 74, 5)),
    ...part("hop-c", oval("r", 14, 92, 10), oval("k", 14, 92, 6), oval("r", 14, 92, 4)),
  ],
  // A suitcase with its own weather.
  "packing-forecast": () => [
    oval("y", 84, 26, 17),
    ...[0, 45, 90, 270, 315].flatMap((a) => {
      const r = ((a - 10) * Math.PI) / 180;
      return part("rays", strip("y", [[84 + 21 * Math.cos(r), 26 + 21 * Math.sin(r)], [84 + 29 * Math.cos(r), 26 + 29 * Math.sin(r)]], 4, 2));
    }),
    oval("w", 36, 30, 16, 13),
    oval("w", 54, 26, 17, 15),
    oval("w", 68, 34, 13, 10),
    rect("w", 28, 30, 48, 14),
    ...part("rain", strip("k", [[34, 48], [31, 56]], 3.4), strip("k", [[48, 48], [45, 56]], 3.4), strip("k", [[62, 48], [59, 56]], 3.4)),
    poly("k", [[44, 72], [46, 60], [74, 60], [76, 72], [70, 72], [69, 66], [51, 66], [50, 72]]),
    rect("r", 16, 70, 88, 42),
    rect("k", 30, 70, 8, 42),
    rect("k", 82, 70, 8, 42),
    rect("y", 29, 86, 10, 8),
    rect("y", 81, 86, 10, 8),
    oval("w", 60, 91, 11),
    poly("b", [[54, 94], [60, 84], [66, 94]]),
  ],
  // Pick a chart, any chart.
  "chart-picker": () => [
    strip("k", curve([60, 84], [56, 66], [40, 58], [34, 40]), 4),
    strip("k", [[61, 84], [62, 40]], 4),
    strip("k", curve([62, 84], [70, 70], [84, 66], [90, 50]), 4),
    poly("g", [[58, 70], [44, 76], [36, 68], [48, 64]]),
    poly("g", [[64, 72], [78, 80], [86, 72], [74, 66]]),
    ...part("turn-a", oval("w", 30, 32, 19), slice("r", 30, 32, 19, -90, 40), slice("k", 30, 32, 19, 40, 130)),
    ...part("turn-b", oval("k", 63, 24, 17), slice("y", 63, 24, 17, -120, 100), oval("w", 63, 24, 6)),
    ...part("turn-c", oval("r", 94, 42, 17), slice("w", 94, 42, 17, 200, 290), slice("k", 94, 42, 17, 290, 340)),
    poly("k", [[42, 82], [80, 82], [74, 114], [48, 114]]),
    ...[[50, 100], [57, 94], [64, 98], [70, 90]].map(([x, y]) => rect("w", x, y, 5, 110 - y)),
  ],
  // Opening night for a text field.
  "webapp-testing": () => [
    rect("k", 8, 10, 104, 94),
    poly("y", [[60, 14], [96, 94], [24, 94]]),
    rect("w", 38, 50, 44, 13),
    strip("k", [[43, 54], [43, 60]], 2.4),
    rect("w", 38, 68, 44, 13),
    rect("r", 48, 86, 24, 9),
    ...part("curtain-l", poly("r", [[8, 10], [44, 10], [38, 40], [26, 66], [24, 100], [8, 102]]), strip("k", [[20, 14], [18, 98]], 2.4), strip("k", [[32, 14], [27, 54]], 2.4)),
    ...part("curtain-r", poly("r", [[112, 10], [76, 10], [82, 40], [94, 66], [96, 100], [112, 102]]), strip("k", [[100, 14], [102, 98]], 2.4), strip("k", [[88, 14], [93, 54]], 2.4)),
    ...[14, 30, 46, 62, 78, 94].map((x) => slice("w", x + 6, 10, 8, 0, 180)),
    rect("k", 2, 102, 116, 10),
    rect("w", 8, 105, 104, 3),
  ],
  // Nothing carved yet: the sheet a new skill gets.
  blank: () => [
    strip("k", curve([60, 30], [50, 6], [78, 0], [84, 14]), 3.4),
    poly("k", [[44, 20], [76, 20], [98, 44], [98, 112], [22, 112], [22, 44]]),
    poly("w", [[47, 27], [73, 27], [91, 47], [91, 105], [29, 105], [29, 47]]),
    oval("k", 60, 38, 6),
    strip("k", [[40, 62], [80, 61]], 6),
    strip("r", [[40, 77], [70, 76]], 6),
    strip("k", [[40, 91], [76, 90]], 6),
  ],
  // The four checks.
  "check-verified": () => [
    poly("y", Array.from({ length: 24 }, (_, i) => {
      const a = (i * 15 * Math.PI) / 180;
      const r = i % 2 ? 40 : 52;
      return [60 + r * Math.cos(a), 60 + r * Math.sin(a)];
    })),
    oval("k", 60, 60, 31),
    strip("w", [[45, 61], [56, 73], [77, 47]], 9),
  ],
  "check-scan": () => [
    strip("k", [[76, 78], [106, 110]], 13),
    oval("k", 52, 50, 42),
    oval("w", 52, 50, 32),
    oval("g", 52, 54, 11, 15),
    oval("k", 52, 38, 7),
    strip("k", [[52, 44], [52, 68]], 2.4),
    ...[-1, 1].flatMap((s) => [[46, 40], [55, 55], [64, 68]].map(([y, y2]) => strip("k", [[52 + s * 9, y + 2], [52 + s * 22, y2]], 3))),
  ],
  "check-signed": () => [
    rect("w", 18, 10, 72, 92, -3),
    strip("k", [[30, 28], [76, 26]], 4),
    strip("k", [[30, 40], [70, 38]], 4),
    strip("k", [[30, 52], [76, 50]], 4),
    strip("k", [...curve([30, 78], [38, 58], [44, 94], [52, 74]), ...curve([54, 74], [58, 66], [60, 88], [68, 76])], 3.4),
    poly("r", [[74, 84], [66, 114], [78, 108], [86, 116], [90, 88]]),
    oval("r", 84, 82, 20),
    oval("k", 84, 82, 12),
    oval("r", 84, 82, 8),
  ],
  "check-report": () => [
    rect("k", 24, 8, 8, 106),
    poly("r", [[32, 12], [66, 18], [102, 10], [92, 36], [104, 62], [68, 68], [32, 60]]),
    rect("w", 58, 22, 10, 24),
    oval("w", 63, 54, 5),
    rect("k", 12, 108, 34, 7),
  ],
};

/** Drawn for skills that aren't listed. Move one into `art` under the slug of a new skill to use it. */
export const spare = {
  // The flakiest thing there is, under a glass.
  "flaky-test-finder": () => [
    oval("k", 13, 70, 9, 13, 24),
    oval("k", 27, 46, 16, 21, 34),
    oval("k", 54, 34, 21, 25, 6),
    oval("k", 83, 42, 17, 22, -26),
    oval("k", 102, 65, 10, 15, -22),
    oval("r", 13, 70, 6, 10, 24),
    oval("r", 28, 47, 11.5, 17, 34),
    oval("r", 54, 34, 16.5, 21, 6),
    oval("r", 82, 43, 12.5, 18, -26),
    oval("r", 102, 65, 6.5, 11, -22),
    strip("w", curve([20, 42], [24, 36], [28, 35], [33, 35]), 3.4, 1.5),
    strip("w", curve([43, 24], [49, 18], [57, 18], [64, 22]), 4, 1.5),
    strip("w", curve([78, 31], [84, 31], [88, 35], [90, 40]), 3.4, 1.5),
    ...[[30, 92], [44, 84], [20, 104], [38, 108], [54, 100]].map(([x, y], i) => rect(i % 2 ? "w" : "r", x, y, 8, 5, 20 + i * 30)),
    strip("k", [[90, 98], [108, 115]], 9),
    oval("k", 76, 84, 21),
    oval("w", 76, 84, 15),
    poly("r", [[66, 82], [76, 74], [88, 82], [84, 90], [76, 86], [68, 91]]),
    strip("k", [[72, 80], [80, 87]], 2),
  ],
  // A clock on fire, still keeping time.
  "incident-scribe": () => [
    poly("r", [[60, 2], [70, 20], [84, 10], [88, 32], [106, 30], [102, 52], [114, 64], [104, 88], [84, 108], [58, 114], [32, 106], [14, 86], [8, 62], [18, 50], [14, 28], [32, 34], [38, 12], [50, 22]]),
    poly("y", [[60, 18], [70, 32], [82, 26], [88, 44], [100, 48], [98, 78], [80, 98], [56, 104], [32, 94], [20, 72], [24, 48], [38, 40], [46, 28]]),
    oval("k", 60, 68, 31),
    oval("w", 60, 68, 25),
    ...[0, 90, 180, 270].map((a) => {
      const r = (a * Math.PI) / 180;
      return oval("k", 60 + 19 * Math.cos(r), 68 + 19 * Math.sin(r), 2.4);
    }),
    strip("k", [[60, 68], [60, 52]], 4),
    strip("r", [[60, 68], [73, 76]], 4),
    oval("k", 60, 68, 3.6),
  ],
  // A doll in a doll in a doll.
  "dependency-diary": () => {
    const doll = (cx, base, s, coat, scarf) => [
      oval(scarf, cx, base - 46 * s, 14 * s, 15 * s),
      poly(coat, [[-15, -38], [-21, -20], [-19, -6], [-12, 0], [12, 0], [19, -6], [21, -20], [15, -38]].map(([x, y]) => [cx + x * s, base + y * s])),
      oval("w", cx, base - 45 * s, 8.5 * s, 9 * s),
      oval("k", cx - 3.4 * s, base - 46 * s, 1.5 * s),
      oval("k", cx + 3.4 * s, base - 46 * s, 1.5 * s),
      strip("r", [[cx - 2.6 * s, base - 41 * s], [cx, base - 40 * s], [cx + 2.6 * s, base - 41 * s]], 1.6 * s),
      ...[0, 72, 144, 216, 288].map((a) => oval(coat === "w" ? "r" : "w", cx + 6 * s * Math.cos((a * Math.PI) / 180), base - 17 * s + 6 * s * Math.sin((a * Math.PI) / 180), 3.4 * s)),
      oval(coat === "k" ? "r" : "k", cx, base - 17 * s, 3 * s),
    ];
    return [
      ...doll(34, 110, 1.62, "r", "k"),
      ...doll(74, 110, 1.12, "k", "r"),
      ...doll(101, 110, 0.72, "g", "k"),
    ];
  },
  // A ladder against a very tall letter.
  "reading-ladder": () => [
    poly("k", [[52, 8], [74, 8], [112, 112], [90, 112], [80, 84], [46, 84], [36, 112], [16, 112]]),
    poly("y", [[62, 32], [74, 66], [51, 66]]),
    strip("w", [[52, 26], [14, 114]], 5),
    strip("w", [[70, 26], [38, 114]], 5),
    ...[0.14, 0.32, 0.5, 0.68, 0.86].map((t) => strip("w", [[52 - 38 * t, 26 + 88 * t], [70 - 32 * t, 26 + 88 * t]], 4)),
    oval("p", 38, 19, 8),
    strip("p", [[37, 27], [31, 48]], 8, 9),
    strip("p", [[36, 31], [52, 35]], 4),
    strip("p", [[30, 47], [38, 57], [35, 67]], 4.4),
    strip("p", [[29, 47], [27, 62], [31, 73]], 4.4),
  ],
  // The wrecking ball, a second before.
  "plan-narrator": () => [
    rect("k", 12, 22, 9, 90),
    strip("k", [[12, 26], [84, 14]], 6),
    strip("k", [[18, 48], [48, 21]], 4),
    rect("k", 4, 106, 28, 8),
    strip("k", [[78, 16], [58, 58]], 2.8),
    oval("k", 55, 68, 14),
    oval("w", 50, 63, 4, 3, -30),
    rect("r", 76, 46, 34, 66),
    ...[52, 66, 80, 94].flatMap((y) => [82, 97].map((x) => rect(y === 66 && x === 82 ? "k" : "y", x, y, 8, 8))),
    poly("w", [[76, 60], [84, 66], [78, 72], [86, 80], [76, 84]]),
    rect("r", 64, 40, 7, 5, 30),
    rect("r", 68, 88, 6, 5, -20),
    rect("k", 62, 98, 7, 5, 14),
  ],
  // Two people, and what each of them said.
  "interview-sorter": () => [
    poly("k", [[8, 112], [10, 92], [24, 84], [20, 64], [24, 48], [40, 44], [50, 52], [50, 62], [56, 70], [50, 73], [50, 82], [40, 84], [40, 90], [54, 98], [56, 112]]),
    poly("r", [[112, 112], [110, 92], [96, 84], [100, 64], [96, 48], [80, 44], [70, 52], [70, 62], [64, 70], [70, 73], [70, 82], [80, 84], [80, 90], [66, 98], [64, 112]]),
    oval("w", 42, 62, 2.4),
    oval("w", 78, 62, 2.4),
    rect("g", 8, 10, 48, 22, -2),
    poly("g", [[34, 30], [46, 30], [44, 41]]),
    strip("w", [[15, 18], [48, 17]], 3),
    strip("w", [[15, 25], [36, 24]], 3),
    rect("y", 64, 12, 48, 20, 2),
    poly("y", [[74, 30], [86, 31], [76, 41]]),
    strip("k", [[71, 19], [104, 20]], 3),
    strip("k", [[71, 26], [92, 27]], 3),
  ],
};

/** The yard behind the drying lines, two hills and a fence on a 1440 x 480 sheet, and a moon on its own. */
function yard() {
  seed = 424242;
  const hill = (points) => cut([[-20, 500], ...points, [1460, 500]], 5);
  const moon = Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2;
    return [60 + 58 * Math.cos(a), 60 + 58 * Math.sin(a)];
  });
  const pickets = [];
  for (let x = -10; x < 1450; x += 46) {
    const top = 424 + jitter(5);
    pickets.push(cut([[x, 490], [x, top + 14], [x + 15, top], [x + 30, top + 14], [x + 30, 490]], 1.6));
  }
  return {
    moon: cut(moon, 0.6),
    far: hill([[-20, 330], [170, 268], [330, 300], [520, 246], [760, 318], [980, 290], [1200, 330], [1460, 262]]),
    near: hill([[-20, 404], [240, 352], [470, 392], [700, 372], [930, 410], [1190, 366], [1460, 398]]),
    fence: pickets.join("") + cut([[-10, 446], [1450, 442], [1450, 453], [-10, 457]], 1.6),
  };
}

/** Gouge marks: short, thin slivers left in the ground around the picture. */
function chatter(count = 26) {
  const paths = [];
  for (let i = 0; i < count; i++) {
    const side = i % 4;
    const along = random() * 120;
    const depth = random() * 13;
    const [x, y] = side === 0 ? [along, depth] : side === 1 ? [120 - depth, along] : side === 2 ? [along, 120 - depth] : [depth, along];
    const angle = Math.atan2(y - 60, x - 60) + Math.PI / 2 + jitter(0.35);
    const half = 2.4 + random() * 3.4;
    const w = 0.5 + random() * 0.5;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    paths.push(`M${f(x - dx * half)} ${f(y - dy * half)}L${f(x - dy * w)} ${f(y + dx * w)}L${f(x + dx * half)} ${f(y + dy * half)}L${f(x + dy * w)} ${f(y - dx * w)}Z`);
  }
  return paths.join("");
}

const prints = Object.fromEntries(
  Object.entries(art).map(([name, draw], i) => {
    seed = 7919 + i * 104729;
    const marks = chatter();
    // Join neighbours that share an ink, to keep the markup small.
    const pieces = [];
    for (const [ink, d, act] of draw()) {
      const last = pieces.at(-1);
      if (last?.[0] === ink && last[2] === act) last[1] += d;
      else pieces.push(act ? [ink, d, act] : [ink, d]);
    }
    return [name, { marks, pieces }];
  }),
);

writeFileSync(
  fileURLToPath(new URL("../src/art/prints.ts", import.meta.url)),
  `// Drawn by scripts/draw-prints.mjs. Change the shapes there and run it again.\n` +
    `export type Ink = ${Object.keys(INK).map((k) => `"${k}"`).join(" | ")};\n\n` +
    `export const INKS: Record<Ink, string> = ${JSON.stringify(INK, null, 2)};\n\n` +
    `export const PRINTS = ${JSON.stringify(prints)} as unknown as Record<\n  ${Object.keys(art).map((n) => `| "${n}"`).join("\n  ")},\n  { marks: string; pieces: [Ink, string, string?][] }\n>;\n\n` +
    `export const YARD = ${JSON.stringify(yard(), null, 2)};\n`,
);
console.log(`${Object.keys(prints).length} prints, ${Math.round(JSON.stringify(prints).length / 1024)} KB`);
