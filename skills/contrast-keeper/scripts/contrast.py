#!/usr/bin/env python3
"""Measure WCAG contrast. Reads files and prints. Changes nothing.

    python3 contrast.py pair "#777" "#fff" [--min 4.5]
    python3 contrast.py css styles.css [more.css] [--min 4.5]
"""
import argparse
import colorsys
import json
import re
import sys
from pathlib import Path

NAMES = {"white": (255, 255, 255, 1.0), "black": (0, 0, 0, 1.0), "transparent": (0, 0, 0, 0.0)}


def number(text, whole):
    return float(text[:-1]) / 100 * whole if text.endswith("%") else float(text)


def parse(text):
    """(red, green, blue, alpha) or None when the notation isn't one of the supported ones."""
    text = text.strip().lower()
    if text in NAMES:
        return NAMES[text]
    match = re.fullmatch(r"#([0-9a-f]{3,8})", text)
    if match and len(match[1]) in (3, 4, 6, 8):
        digits = match[1] if len(match[1]) > 4 else "".join(c * 2 for c in match[1])
        parts = [int(digits[i : i + 2], 16) for i in range(0, len(digits), 2)]
        return (*parts[:3], parts[3] / 255 if len(parts) == 4 else 1.0)
    match = re.fullmatch(r"(rgb|hsl)a?\(([^()]*)\)", text)
    if not match:
        return None
    parts = [p for p in re.split(r"[\s,/]+", match[2].strip()) if p]
    if len(parts) not in (3, 4):
        return None
    try:
        alpha = min(1.0, max(0.0, number(parts[3], 1))) if len(parts) == 4 else 1.0
        if match[1] == "rgb":
            return (*(min(255.0, max(0.0, number(p, 255))) for p in parts[:3]), alpha)
        hue = float(parts[0].replace("deg", "")) % 360 / 360
        saturation, lightness = (min(1.0, max(0.0, float(p.rstrip("%")) / 100)) for p in parts[1:3])
        return (*(c * 255 for c in colorsys.hls_to_rgb(hue, lightness, saturation)), alpha)
    except ValueError:
        return None


def over(front, back):
    a = front[3]
    return (*(f * a + b * (1 - a) for f, b in zip(front[:3], back[:3])), 1.0)


def luminance(color):
    channels = [c / 255 for c in color[:3]]
    r, g, b = (c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(front, back):
    a, b = sorted((luminance(over(front, back)), luminance(back)), reverse=True)
    return (a + 0.05) / (b + 0.05)


def to_hex(color):
    return "#" + "".join(f"{round(c):02x}" for c in color[:3])


def nearest(front, back, minimum):
    """The same hue, moved in lightness by the least that reaches the minimum."""
    hue, lightness, saturation = colorsys.rgb_to_hls(*(c / 255 for c in over(front, back)[:3]))
    for step in range(1, 1001):
        for direction in (-1, 1):
            shade = lightness + direction * step / 1000
            if 0 <= shade <= 1:
                rgb = tuple(round(c * 255) for c in colorsys.hls_to_rgb(hue, shade, saturation))
                if ratio((*rgb, 1.0), back) >= minimum:
                    return to_hex(rgb)
    return None  # No shade of this hue is enough on this background: change the background.


def judge(front_text, back_text, minimum):
    front, back = parse(front_text), parse(back_text)
    if front is None or back is None:
        return {"color": front_text, "background": back_text, "skipped": "a notation this script doesn't read"}
    if back[3] < 1:
        return {"color": front_text, "background": back_text, "skipped": "the background is see-through, so what is behind it decides"}
    value = ratio(front, back)
    result = {"color": front_text, "background": back_text, "ratio": int(value * 100) / 100, "minimum": minimum, "passes": value >= minimum}
    if not result["passes"]:
        result["suggested_color"] = nearest(front, back, minimum)
        if front[3] == 1:
            result["or_background"] = nearest(back, front, minimum)
    return result


def resolve(value, tokens, depth=0):
    """Follows var(--name) and var(--name, fallback)."""
    match = re.search(r"var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)", value)
    if not match or depth > 10:
        return value.strip()
    new = tokens.get(match[1], match[2])
    if new is None:
        return value.strip()
    return resolve(value[: match.start()] + new + value[match.end() :], tokens, depth + 1)


def picture(value):
    """What makes a background impossible to judge from the stylesheet, or None."""
    if "gradient(" in value:
        return "a gradient: check the text by eye where the contrast is lowest"
    if "url(" in value:
        return "a picture: check the text by eye where the contrast is lowest"
    return None


def first_color(value):
    match = re.search(r"#[0-9a-fA-F]{3,8}\b|(?:rgb|hsl)a?\([^()]*\)|\b(?:white|black|transparent)\b", value)
    return match[0] if match else value


def check_css(paths, minimum):
    sources = [(p, re.sub(r"/\*.*?\*/", lambda m: "\n" * m[0].count("\n"), Path(p).read_text("utf-8"), flags=re.S)) for p in paths]
    tokens, several = {}, set()
    for _, css in sources:
        for name, value in re.findall(r"(--[\w-]+)\s*:\s*([^;{}]+)", css):
            # The first value wins: usually :root, before any dark theme.
            if tokens.setdefault(name, value.strip()) != value.strip():
                several.add(name)
    results = []
    for path, css in sources:
        for rule in re.finditer(r"([^{};]+)\{([^{}]*)\}", css):
            styles = dict(re.findall(r"(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)", rule[2]))
            back = styles.get("background-color") or styles.get("background")
            if "color" not in styles or not back:
                continue
            used = sorted(several & set(re.findall(r"--[\w-]+", styles["color"] + back)))
            front, back = (resolve(v.replace("!important", ""), tokens) for v in (styles["color"], back))
            start = rule.start(1) + len(rule[1]) - len(rule[1].lstrip())
            place = {"file": str(path), "line": css.count("\n", 0, start) + 1, "selector": " ".join(rule[1].split())}
            if picture(back):
                results.append({**place, "color": first_color(front), "background": back, "skipped": picture(back)})
                continue
            result = {**place, **judge(first_color(front), first_color(back), minimum)}
            if used:
                result["note"] = f"{', '.join(used)} has more than one value. This is the first. Check the other theme with pair."
            results.append(result)
    results.sort(key=lambda r: (r.get("passes", False), r.get("ratio", 99)))
    return {"checked": sum("ratio" in r for r in results), "failing": sum(r.get("passes") is False for r in results), "pairs": results}


def main():
    parser = argparse.ArgumentParser(description="Measure WCAG contrast.")
    commands = parser.add_subparsers(dest="command", required=True)
    pair = commands.add_parser("pair", help="check one text color on one background")
    pair.add_argument("color")
    pair.add_argument("background")
    css = commands.add_parser("css", help="check the rules that set both colors")
    css.add_argument("files", nargs="+")
    for command in (pair, css):
        command.add_argument("--min", type=float, default=4.5, dest="minimum")
    args = parser.parse_args()
    try:
        result = judge(args.color, args.background, args.minimum) if args.command == "pair" else check_css(args.files, args.minimum)
    except (OSError, UnicodeDecodeError) as error:
        sys.exit(f"Can't read that: {error}")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
