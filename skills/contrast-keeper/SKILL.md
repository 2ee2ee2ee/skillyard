---
name: contrast-keeper
description: Checks text and background colors against the WCAG 2.2 contrast minimums and finds the nearest shade that passes. Use when reviewing CSS, design tokens or a color palette for accessibility, or when text looks hard to read.
license: MIT
compatibility: Needs Python 3.9 or newer.
metadata:
  version: "1.0.0"
---

# Contrast Keeper

Measure contrast instead of judging it by eye, and suggest the smallest change that passes.

## Steps

1. Check the stylesheets: `python3 scripts/contrast.py css <file.css> [more.css]`. It pairs every `color` with the `background` set in the same rule, follows `var(--token)`, and prints the ratio of each pair.
2. Most text gets its background from a parent, so that list is never complete. Look at the components, note which text color sits on which background, and check each pair: `python3 scripts/contrast.py pair "#6b7280" "#f3f4f6"`.
3. Decide which minimum applies:

| What it is | Minimum |
| --- | --- |
| Text | 4.5 |
| Large text: 24 px and up, or 18.66 px and up in bold | 3 |
| Icons, input borders, focus rings and other parts needed to use the page | 3 |
| Disabled controls, decoration, logos | None |

4. For each pair that fails, use the suggested color. It keeps the hue and moves the lightness only as far as it has to.
5. When a failing color is a token, find everywhere else it is used before you suggest a new value. A fix on one background can break another, so check every pair the token is part of.

## What to report

A table with the place, the two colors, the ratio, the minimum and the suggested color. Failing pairs first. Then say which backgrounds you worked out by reading and which the script found.

Change files only when asked.

## Limits

- It reads hex, `rgb()`, `hsl()` and the CSS color names black, white and transparent. It lists other notations as skipped.
- See-through colors are blended with the background when both are known. Text over a photo or a gradient has to be checked by eye at its worst spot.
- Passing the minimum isn't the same as easy to read. Thin type often needs more.
