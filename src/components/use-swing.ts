"use client";

import { type RefObject, useEffect, useRef } from "react";
import { type Pendulum, advance, hang, isStill, push, sagAt, settle, tug } from "@/lib/swing";

interface Hanging extends Pendulum {
  li: HTMLElement;
  sheet: HTMLElement;
  up: boolean;
}

interface Line {
  rope: SVGPathElement;
  box: HTMLElement;
  prints: Hanging[];
}

const REACH = 200; // Pixels around the mouse where its wind is felt.
const POINTS = 40;

/**
 * Moves the prints in the yard: the mouse shakes the one it touches, its wind reaches the ones nearby, a breeze
 * comes by now and then, and on a phone they swing when the line is slid. Nothing moves for people who ask for
 * less motion, and nothing is calculated while the yard is still or out of sight.
 */
export function useSwing(yard: RefObject<HTMLElement | null>, changed: unknown) {
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    const root = yard.current;
    if (!root || !window.matchMedia || !("IntersectionObserver" in window)) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop = () => {};
    const restart = () => {
      stop();
      const started = calm.matches ? null : start(root);
      stop = started?.stop ?? (() => {});
      refresh.current = started?.refresh ?? (() => {});
    };
    restart();
    calm.addEventListener("change", restart);
    return () => {
      calm.removeEventListener("change", restart);
      stop();
    };
  }, [yard]);

  // A print that drops lets go of the line, and one that comes back pulls on it.
  useEffect(() => refresh.current(), [changed]);
}

function start(root: HTMLElement) {
  const events = new AbortController();
  const listen = { signal: events.signal, passive: true };
  const timers = new Set<number>();
  const scroller = root.querySelector<HTMLElement>(".lines")!;

  const lines: Line[] = [...root.querySelectorAll<HTMLElement>(".line")].map((box, row) => ({
    box,
    rope: box.querySelector<SVGPathElement>(".rope path")!,
    prints: [...box.querySelectorAll<HTMLElement>("li")].map((li, i) => ({
      ...hang(0.5, row * 6 + i),
      li,
      sheet: li.querySelector<HTMLElement>(".hung")!,
      up: li.dataset.fallen !== "true",
    })),
  }));
  const all = lines.flatMap((line) => line.prints);
  const originalRope = lines.map((line) => line.rope.getAttribute("d")!);

  let frame = 0;
  let before = 0;
  let inView = false;
  let sag = 20;

  const later = (run: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      run();
    }, ms);
    timers.add(id);
  };

  /** Finds where each peg really is on its line, which depends on the window. */
  const measure = () => {
    for (const line of lines) {
      const left = line.box.getBoundingClientRect().left;
      const width = line.box.offsetWidth || 1;
      sag = line.rope.ownerSVGElement?.getBoundingClientRect().height || 20;
      for (const print of line.prints) {
        const box = print.li.getBoundingClientRect();
        print.at = Math.min(0.99, Math.max(0.01, (box.left + box.width / 2 - left) / width));
        print.li.style.setProperty("--drop", String(4 * print.at * (1 - print.at)));
      }
    }
    draw();
  };

  const draw = () => {
    for (const line of lines) {
      for (const print of line.prints) {
        print.sheet.style.rotate = `${print.angle.toFixed(3)}deg`;
        print.li.style.translate = `0 ${sagAt(line.prints, print.at).toFixed(2)}px`;
      }
      let d = "";
      for (let i = 0; i <= POINTS; i++) {
        const at = i / POINTS;
        d += `${i ? "L" : "M"}${at * 1000} ${(400 * at * (1 - at) + (sagAt(line.prints, at) / sag) * 100).toFixed(2)}`;
      }
      line.rope.setAttribute("d", d);
    }
  };

  const tick = (now: number) => {
    advance(all, before ? (now - before) / 1000 : 1 / 60);
    before = now;
    const still = all.every(isStill);
    if (still) all.forEach(settle);
    draw();
    frame = still ? 0 : requestAnimationFrame(tick);
    if (still) before = 0;
  };
  const wake = () => {
    if (!frame && inView) frame = requestAnimationFrame(tick);
  };

  /** Shakes one print and passes some of it down the line. */
  const shake = (print: Hanging, degrees: number, weight = 7) => {
    push(print, degrees);
    tug(print, weight);
    const line = lines.find((l) => l.prints.includes(print))!.prints;
    const i = line.indexOf(print);
    for (const [step, share] of [[1, 0.32], [2, 0.14]] as const) {
      for (const other of [line[i - step], line[i + step]]) {
        if (!other?.up) continue;
        later(() => {
          push(other, degrees * share);
          wake();
        }, step * 75);
      }
    }
    wake();
  };

  /** Lets the picture on a print play once. */
  const act = (print: Hanging | undefined) => {
    if (!print) return;
    print.li.dataset.acting = "true";
    later(() => delete print.li.dataset.acting, 2400);
  };

  // The mouse. A print that swings under a mouse at rest must not be shaken again, so only real movement counts.
  let touching: Hanging | null = null;
  let last: { x: number; y: number } | null = null;
  const release = () => {
    if (touching) touching.pull = 0;
    touching = null;
    wake();
  };
  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      const from = last;
      last = { x: event.clientX, y: event.clientY };
      const dx = from ? event.clientX - from.x : 0;
      if (from && !dx && event.clientY === from.y) return;

      const li = (event.target as Element).closest?.("li");
      const print = all.find((p) => p.li === li && p.up) ?? null;
      if (print !== touching) {
        release();
        touching = print;
        if (print) {
          const box = print.li.getBoundingClientRect();
          const side = dx || box.left + box.width / 2 - event.clientX || 1;
          print.pull = 4;
          // A slow touch already shakes it, and a fast one throws it.
          shake(print, -Math.sign(side) * Math.min(19, 14 + Math.abs(dx) * 0.2));
        }
      }
      if (Math.abs(dx) < 2) return;
      for (const other of all) {
        if (!other.up || other === print) continue;
        const box = other.li.getBoundingClientRect();
        const away = Math.hypot(box.left + box.width / 2 - event.clientX, box.top + box.height / 2 - event.clientY);
        if (away < REACH) push(other, -Math.max(-60, Math.min(60, dx)) * 0.05 * (1 - away / REACH));
      }
      wake();
    },
    listen,
  );
  root.addEventListener("pointerleave", () => {
    last = null;
    release();
  }, listen);
  const at = (target: EventTarget | null) => all.find((p) => p.up && target instanceof Node && p.li.contains(target));
  root.addEventListener("pointerdown", (event) => {
    const print = event.pointerType === "touch" ? at(event.target) : undefined;
    if (print) shake(print, 9);
  }, listen);
  root.addEventListener("focusin", (event) => {
    const print = at(event.target);
    if (print && print !== touching && (event.target as Element).matches(":focus-visible")) shake(print, 8);
  }, listen);

  // On a phone the line slides. The prints lag behind it.
  let slid = scroller.scrollLeft;
  scroller.addEventListener("scroll", () => {
    const by = scroller.scrollLeft - slid;
    slid = scroller.scrollLeft;
    for (const print of all) push(print, Math.max(-40, Math.min(40, by)) * 0.07);
    wake();
  }, listen);

  /** A gust from the left, over in a few seconds. One picture comes to life in it. */
  const breeze = (degrees: number) => {
    for (const line of lines) {
      for (const print of line.prints) {
        if (!print.up) continue;
        later(() => {
          push(print, -degrees * (0.7 + Math.random() * 0.6));
          wake();
        }, print.at * 700);
      }
    }
  };
  const visible = () => {
    const width = root.clientWidth;
    return all.filter((p) => {
      const box = p.li.getBoundingClientRect();
      return p.up && box.left > 0 && box.right < width;
    });
  };
  const wait = () =>
    later(() => {
      if (inView && !document.hidden && !touching) {
        breeze(3.5);
        const seen = visible();
        act(seen[Math.floor(Math.random() * seen.length)]);
      }
      wait();
    }, 8000 + Math.random() * 6000);

  let arrived = false;
  const watcher = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) return;
    if (!arrived) {
      // Somebody has just bumped the line.
      arrived = true;
      breeze(6);
    }
    wake();
  });
  watcher.observe(root);
  const sizes = new ResizeObserver(measure);
  sizes.observe(root);
  measure();
  wait();

  return {
    refresh() {
      for (const print of all) {
        const up = print.li.dataset.fallen !== "true";
        if (up === print.up) continue;
        print.up = up;
        if (!up && print === touching) release();
        tug(print, up ? 6 : -6);
        if (up) push(print, 7);
      }
      wake();
    },
    stop() {
      events.abort();
      watcher.disconnect();
      sizes.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
      cancelAnimationFrame(frame);
      lines.forEach((line, i) => line.rope.setAttribute("d", originalRope[i]));
      for (const print of all) {
        print.sheet.style.rotate = "";
        print.li.style.translate = "";
        delete print.li.dataset.acting;
      }
    },
  };
}
