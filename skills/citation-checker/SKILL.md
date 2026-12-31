---
name: citation-checker
description: Checks that the references in a paper exist and match what they claim to be, by looking up every DOI in the public Crossref records. Use before submitting a paper, thesis or report, or when a reference list may contain made-up or mistyped entries.
license: MIT
compatibility: Needs Python 3.9 or newer, and access to api.crossref.org and doi.org.
metadata:
  version: "1.0.2"
---

# Citation Checker

Find the references that don't exist, point to the wrong work, or have been retracted.

The script is in this skill's own folder, so call it by its full path from there.

## Steps

1. Run `python3 scripts/check_refs.py <refs.bib or paper.md or paper.tex>`. It sends each DOI to Crossref, and to doi.org if Crossref doesn't know it. It sends nothing else: no titles, no text, no name.
2. Read the `status` of each entry:

| Status | Meaning | What to do |
| --- | --- | --- |
| `match` | The record agrees with the entry | Nothing, unless it has `notices` |
| `differs` | The DOI exists, but the title, the year or the first author is different | Show both side by side. Usually a typo, sometimes the wrong paper |
| `found` | The DOI exists. The file gave no title to compare | Check that the title is the one the text means |
| `not_found` | Nobody has registered this DOI | Tell the person. Don't put another reference in its place |
| `elsewhere` | Registered, but not with Crossref, as with many data sets | Open the DOI to check it |
| `no_doi` | A `.bib` entry without a DOI | Look for the work by title. Say that it wasn't checked |
| `unreachable` | The service didn't answer | Read `reason`. If access is refused or blocked, say that this computer needs access to api.crossref.org and doi.org. Otherwise try again later. Either way it says nothing about the reference, so report it as not checked |

3. An entry listed in `with_notices` has a correction, a retraction or another update attached, even when its status is `match`. Put retractions at the top of your report.
4. If you have the text and not only the list, look at how it uses each reference. If you can read the source, say whether it supports the sentence that cites it. If you can't, say so. An abstract isn't enough to confirm a detail.

## What to report

Retracted, not found and differing references first, each with its line in the file. Then the ones nobody could check. Then the number that matched.

## Rules

- Never invent a DOI, a title or a page number, and never "correct" a reference from memory.
- A DOI that exists proves only that the work exists. It doesn't prove that the work says what the text claims.
- Change the file only when asked.
