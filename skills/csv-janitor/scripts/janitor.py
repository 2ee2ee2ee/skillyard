#!/usr/bin/env python3
"""Inspect or clean a CSV file. The original is never changed.

    python3 janitor.py inspect data.csv
    python3 janitor.py clean data.csv --out clean.csv --log changes.csv [--dates dmy|mdy] [--drop-duplicates]
"""
import argparse
import csv
import io
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

MONTHS = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}
NUMERIC = re.compile(r"^(\d{1,4})([/.\-])(\d{1,2})\2(\d{1,4})$")
NAMED = re.compile(r"^(?:(\d{1,2})[ \-]([A-Za-z]{3,9})\.?,?|([A-Za-z]{3,9})\.? (\d{1,2}),?)[ \-](\d{4})$")
SPACES = " \t\r\n\u00a0\u2007\u202f\u200b\ufeff"


def decode(raw):
    for bom, name in ((b"\xef\xbb\xbf", "utf-8-sig"), (b"\xff\xfe", "utf-16"), (b"\xfe\xff", "utf-16")):
        if raw.startswith(bom):
            return raw.decode(name), name
    try:
        return raw.decode("utf-8"), "utf-8"
    except UnicodeDecodeError:
        # Every byte means something in latin-1, so this can't fail. Windows files are the usual case.
        try:
            return raw.decode("cp1252"), "cp1252"
        except UnicodeDecodeError:
            return raw.decode("latin-1"), "latin-1"


def sniff(text):
    """The delimiter that splits the first rows into the same number of cells, and the most of them."""
    best = (0, 0, ",")
    for delimiter in ",;\t|":
        rows = [r for _, r in zip(range(50), csv.reader(io.StringIO(text), delimiter=delimiter)) if r]
        if not rows:
            continue
        width, hits = Counter(map(len, rows)).most_common(1)[0]
        if width > 1:
            best = max(best, (hits / len(rows), width, delimiter), key=lambda b: b[:2])
    return best[2]


def load(path):
    text, encoding = decode(Path(path).read_bytes())
    delimiter = sniff(text)
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delimiter)
    rows, start = [], 1
    for row in reader:
        rows.append((start, row))
        start = reader.line_num + 1
    if not rows:
        sys.exit("The file is empty.")
    return rows[0][1], rows[1:], encoding, delimiter


def make(year, month, day):
    try:
        return date(year, month, day).isoformat()
    except ValueError:
        return None


def readings(value):
    """Every date a value could mean: {"iso": ..}, {"dmy": .., "mdy": ..} or {} when it isn't one."""
    match = NUMERIC.match(value)
    if match:
        a, _, b, c = match.groups()
        if len(a) == 4 and len(c) <= 2:
            iso = make(int(a), int(b), int(c))
            return {"iso": iso} if iso else {}
        if len(c) != 4 or len(a) > 2:
            return {}
        both = {"dmy": make(int(c), int(b), int(a)), "mdy": make(int(c), int(a), int(b))}
        return {order: iso for order, iso in both.items() if iso}
    match = NAMED.match(value)
    if match:
        day, month, year = match[1] or match[4], (match[2] or match[3])[:3].lower(), match[5]
        iso = make(int(year), MONTHS.get(month, 0), int(day))
        return {"iso": iso} if iso else {}
    return {}


def date_columns(header, rows):
    """Columns that are dates, with the order their own values prove, if any, and the first value that proves it."""
    found = {}
    for i, name in enumerate(header):
        placed = [(line, row[i].strip(SPACES)) for line, row in rows if len(row) == len(header) and row[i].strip(SPACES)]
        values = [value for _, value in placed]
        read = [readings(v) for v in values]
        dates = [r for r in read if r]
        if not values or len(dates) < 0.9 * len(values):
            continue
        orders = {next(iter(r)) for r in dates if len(r) == 1 and "iso" not in r}
        same = all(len(set(r.values())) == 1 for r in dates)
        order = orders.pop() if len(orders) == 1 else None
        if orders:
            state = "mixed"  # Some values are only possible one way round, others only the other way.
        elif order or same:
            state = "clear"
        else:
            state = "ambiguous"
        proof = next(({"line": n, "value": v} for (n, v), r in zip(placed, read) if len(r) == 1 and "iso" not in r), None) if order else None
        # One example of each way the dates are written: 3/4/2026 and 03/04/2026 count as the same.
        styles = {re.sub(r"[A-Za-z]+", "a", re.sub(r"\d{1,2}(?!\d)|(?<!\d)\d{1,2}", "0", v)): v for v, r in reversed(list(zip(values, read))) if r}
        found[i] = {"column": name.strip(SPACES), "state": state, "order": order, "proved_by": proof, "styles": list(styles.values())[::-1], "unreadable": len(values) - len(dates)}
    return found


def convert(value, order):
    read = readings(value)
    if len(set(read.values())) == 1:
        return next(iter(read.values()))
    return read.get(order)


def survey(header, rows):
    width = len(header)
    full = [(n, r) for n, r in rows if any(c.strip(SPACES) for c in r)]
    seen, repeats = set(), []
    for n, row in full:
        key = tuple(c.strip(SPACES) for c in row)
        if key in seen:
            repeats.append(n)
        seen.add(key)
    return {
        "rows": len(rows),
        "columns": header,
        "blank_rows": len(rows) - len(full),
        "duplicate_rows": {"count": len(repeats), "lines": repeats[:20]},
        "wrong_width": [{"line": n, "cells": len(r), "expected": width} for n, r in full if len(r) != width][:50],
        "cells_to_trim": sum(c != c.strip(SPACES) for _, r in full for c in r),
        "date_columns": list(date_columns(header, full).values()),
    }


def clean(args):
    source, out, log = Path(args.file), Path(args.out), Path(args.log)
    if len({p.resolve() for p in (source, out, log)}) < 3:
        sys.exit("The original, the clean file and the log have to be three different files.")
    for target in (out, log):
        if target.exists():
            sys.exit(f"{target} already exists. Choose another name, so nothing is overwritten.")
    header, rows, encoding, delimiter = load(source)
    dates = date_columns(header, [(n, r) for n, r in rows if any(c.strip(SPACES) for c in r)])
    changes, kept, seen, odd, stray = [], [], set(), [], []

    def note(line, column, before, after, kind):
        changes.append((line, column, before, after, kind))

    new_header = [c.strip(SPACES) for c in header]
    for before, after in zip(header, new_header):
        if before != after:
            note(1, after, before, after, "trim")
    for line, row in rows:
        if not any(c.strip(SPACES) for c in row):
            note(line, "", "", "", "blank")
            continue
        fixed = []
        for i, cell in enumerate(row):
            name = new_header[i] if i < len(new_header) else f"cell {i + 1}"
            value = cell.strip(SPACES)
            if value != cell:
                note(line, name, cell, value, "trim")
            if len(row) == len(header) and i in dates and value:
                # A column that proves both orders is mixed. Guessing there would corrupt it.
                order = None if dates[i]["state"] == "mixed" else dates[i]["order"] or args.dates
                iso = convert(value, order)
                if iso and iso != value:
                    note(line, name, value, iso, "date")
                    value = iso
            fixed.append(value)
        if len(row) != len(header):
            odd.append(line)
            stray.extend({"line": line, "value": c} for c in fixed if readings(c) and "iso" not in readings(c) or NAMED.match(c))
        # The same comparison as in inspect, so nothing is dropped that the person wasn't shown.
        key = tuple(c.strip(SPACES) for c in row)
        if key in seen and args.drop_duplicates:
            note(line, "", " | ".join(fixed), "", "duplicate")
            continue
        seen.add(key)
        kept.append(fixed)
    with open(out, "x", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows([new_header, *kept])
    with open(log, "x", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows([("line", "column", "before", "after", "kind"), *changes])
    left = [d["column"] for d in dates.values() if d["state"] == "mixed" or (d["state"] == "ambiguous" and not args.dates)]
    unused = [d for d in dates.values() if args.dates and d["order"] and d["order"] != args.dates]
    result = {
        "read": {"encoding": encoding, "delimiter": delimiter},
        "rows_in": len(rows),
        "rows_out": len(kept),
        "changes": dict(Counter(c[4] for c in changes)),
        "left_alone": {"wrong_width_lines": odd, "dates_in_those_lines": stray, "date_columns_not_settled": left},
        "clean_file": str(out),
        "log": str(log),
    }
    if unused:
        result["warnings"] = [f"--dates {args.dates} was not used for {d['column']}: line {d['proved_by']['line']} has {d['proved_by']['value']}, which only works as {d['order']}." for d in unused]
    return result


def main():
    parser = argparse.ArgumentParser(description="Inspect or clean a CSV file. The original is never changed.")
    commands = parser.add_subparsers(dest="command", required=True)
    look = commands.add_parser("inspect", help="report what is wrong and change nothing")
    look.add_argument("file")
    tidy = commands.add_parser("clean", help="write a clean copy and a log")
    tidy.add_argument("file")
    tidy.add_argument("--out", required=True)
    tidy.add_argument("--log", required=True)
    tidy.add_argument("--dates", choices=["dmy", "mdy"], help="order of ambiguous dates")
    tidy.add_argument("--drop-duplicates", action="store_true")
    args = parser.parse_args()
    csv.field_size_limit(2**31 - 1)
    try:
        if args.command == "clean":
            result = clean(args)
        else:
            header, rows, encoding, delimiter = load(args.file)
            result = {"encoding": encoding, "delimiter": delimiter, **survey(header, rows)}
    except (OSError, csv.Error) as error:
        sys.exit(f"Can't do that: {error}")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
