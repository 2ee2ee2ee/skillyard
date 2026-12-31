---
name: csv-janitor
description: Cleans a messy CSV file without touching the original - encoding, delimiter, stray spaces, blank and duplicate rows, and mixed date formats - and logs every change. Use when a CSV or spreadsheet export won't import, has inconsistent dates, duplicate rows or garbled characters.
license: MIT
compatibility: Needs Python 3.9 or newer.
metadata:
  version: "1.0.0"
---

# CSV Janitor

Clean a CSV and leave a record of every change, so that nobody has to take the result on trust.

## Steps

1. Look first: `python3 scripts/janitor.py inspect <file.csv>`. It changes nothing. It reports the encoding, the delimiter, blank and duplicate rows, rows with the wrong number of cells, and the date formats in each column.
2. Tell the person what it found, in a few lines. Ask only what the file can't answer:
   - A column marked `ambiguous` holds dates like 03/04/2026 that read either way. Ask whether the day or the month comes first.
   - Exact duplicate rows can be real, as in two equal payments on one day. Ask before you drop them.
3. Clean: `python3 scripts/janitor.py clean <file.csv> --out <clean.csv> --log <changes.csv>`, and add what they answered:
   - `--dates dmy` or `--dates mdy` for ambiguous dates
   - `--drop-duplicates` to remove exact repeats
4. Read the summary it prints. Open a few lines of the log and check them against the original.
5. Report the number of rows in and out, the number of changes of each kind, and anything it left alone.

## What it changes

| Kind | Change |
| --- | --- |
| `trim` | Spaces around a value, non-breaking spaces included |
| `date` | Dates rewritten as `YYYY-MM-DD`, only in columns where nearly every value is a date |
| `blank` | Rows with nothing in them |
| `duplicate` | Exact repeats of an earlier row, only with `--drop-duplicates` |

The clean file is UTF-8 with commas. It never overwrites a file, the original least of all.

## What it leaves alone

- Rows with too many or too few cells. It lists their line numbers. Fix them with the person, because a shifted row can't be repaired by rule.
- Numbers, currencies, names and codes. `007` stays `007`.
- Dates it can't read, and ambiguous dates when nobody has said which order they use.

Don't edit the file by hand to finish the job. If something else needs changing, say so, and write a small script that logs its changes in the same way.
