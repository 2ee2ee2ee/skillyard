#!/usr/bin/env python3
"""Look up every DOI in a file and compare the record with the entry.

Contacts api.crossref.org, and doi.org for DOIs that Crossref doesn't know. Sends only the DOI.

    python3 check_refs.py refs.bib
"""
import argparse
import json
import re
import sys
import time
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

DOI = re.compile(r"\b10\.\d{4,9}/[^\s\"<>{}|\\^`]+", re.I)
AGENT = "citation-checker/1.0 (agent skill)"


def tidy_doi(text):
    doi = text.rstrip(".,;:'*_")
    # A closing bracket belongs to the sentence unless the DOI opened one itself.
    for opening, closing in ("()", "[]"):
        while doi.endswith(closing) and doi.count(closing) > doi.count(opening):
            doi = doi[:-1].rstrip(".,;:")
    return doi.lower()


def plain(text):
    """Letters and digits only, so accents, TeX and punctuation don't count as differences."""
    text = re.sub(r"<[^>]+>", "", text or "")
    text = re.sub(r"\\[a-zA-Z]+\s*|\\.|[{}$]", "", text)
    text = unicodedata.normalize("NFKD", text)
    return " ".join(re.findall(r"[^\W_]+", "".join(c for c in text if not unicodedata.combining(c)).lower()))


def bib_entries(text):
    """Entries of a .bib file, read by matching braces."""
    for start in re.finditer(r"@(\w+)\s*[{(]\s*([^,\s})]+)\s*,", text):
        if start[1].lower() in ("comment", "string", "preamble"):
            continue
        depth, end = 1, start.end()
        # An entry may also stand in round brackets. Those only count outside braces.
        rounded = "(" in start[0]
        while end < len(text) and depth:
            if rounded and depth == 1 and text[end] == ")":
                depth = 0
            else:
                depth += {"{": 1, "}": -1}.get(text[end], 0)
            end += 1
        body, fields, at = text[start.end() : end - 1], {}, 0
        while True:
            field = re.compile(r"\s*,?\s*(\w[\w-]*)\s*=\s*").match(body, at)
            if not field:
                break
            at = field.end()
            if body[at : at + 1] == "{":
                level, stop = 1, at + 1
                while stop < len(body) and level:
                    level += {"{": 1, "}": -1}.get(body[stop], 0)
                    stop += 1
                value = body[at + 1 : stop - 1]
            elif body[at : at + 1] == '"':
                # A quote inside braces, as in {\"O}, doesn't end the value.
                level, stop = 0, at + 1
                while stop < len(body) and (body[stop] != '"' or level):
                    level += {"{": 1, "}": -1}.get(body[stop], 0)
                    stop += 1
                value, stop = body[at + 1 : stop], stop + 1
            else:
                stop = re.compile(r"[^,\n]*").match(body, at).end()
                value = body[at:stop].strip()
            name = field[1].lower()
            # Parts joined with # belong together.
            while more := re.compile(r'\s*#\s*(?:"([^"]*)"|\{([^{}]*)\}|(\w+))').match(body, stop):
                value, stop = value + (more[1] or more[2] or more[3] or ""), more.end()
            fields[name], at = " ".join(value.split()), stop
        yield text.count("\n", 0, start.start()) + 1, start[2], fields


def entries(path):
    text = path.read_text("utf-8", errors="replace")
    if path.suffix.lower() == ".bib":
        for line, key, fields in bib_entries(text):
            doi = DOI.search(fields.get("doi", "") or fields.get("url", ""))
            year = re.search(r"\d{4}", fields.get("year", "") or fields.get("date", ""))
            author = re.split(r"\s+and\s+", fields.get("author", ""))[0]
            if author.startswith("{") and author.endswith("}"):
                family = author[1:-1]  # A group, such as {The pandas development team}, has no family name.
            else:
                family = author.split(",")[0] if "," in author else (author.split() or [""])[-1]
            yield {"line": line, "key": key, "doi": tidy_doi(doi[0]) if doi else None, "title": fields.get("title"), "year": int(year[0]) if year else None, "author": family or None}
        return
    seen = set()
    for number, line in enumerate(text.splitlines(), 1):
        for match in DOI.finditer(line):
            doi = tidy_doi(match[0])
            if doi not in seen:
                seen.add(doi)
                yield {"line": number, "key": None, "doi": doi, "title": None, "year": None, "author": None}


def get(url, tries=2):
    """The parsed answer, or None when the service says the thing doesn't exist."""
    for attempt in range(tries):
        try:
            with urlopen(Request(url, headers={"User-Agent": AGENT, "Accept": "application/json"}), timeout=20) as answer:
                return json.load(answer)
        except HTTPError as error:
            if error.code == 404:
                return None
            if error.code not in (429, 500, 502, 503, 504) or attempt == tries - 1:
                raise
        except (URLError, TimeoutError):
            if attempt == tries - 1:
                raise
        time.sleep(2 * (attempt + 1))


def same_title(ours, work):
    """The whole title, or the title without its subtitle. Being part of a longer title isn't enough."""
    main, sub = (work.get("title") or [""])[0], (work.get("subtitle") or [""])[0]
    head = lambda text: re.split(r":|\?|\s[-\u2013\u2014]\s", text or "")[0]
    mine = {plain(ours), plain(head(ours))} - {""}
    theirs = {plain(main), plain(f"{main} {sub}"), plain(head(main))} - {""}
    return bool(mine & theirs) or any(SequenceMatcher(None, plain(ours), other).ratio() >= 0.9 for other in theirs)


def compare(entry, work):
    title = " ".join((work.get("title") or [""])[:1] + (work.get("subtitle") or [])[:1])
    years = {part["date-parts"][0][0] for name in ("issued", "published-print", "published-online") if (part := work.get(name)) and part.get("date-parts", [[None]])[0][0]}
    people = work.get("author") or work.get("editor") or []
    family = people[0].get("family") or people[0].get("name") if people else None
    record = {"title": title.strip(), "year": min(years) if years else None, "author": family, "in": (work.get("container-title") or [None])[0]}
    different = []
    if entry["title"] and not same_title(entry["title"], work):
        different.append("title")
    if entry["year"] and years and entry["year"] not in years:
        different.append("year")
    if entry["author"] and family and not (set(plain(entry["author"]).split()) & set(plain(family).split())):
        different.append("first author")
    return record, different


def notices(work):
    return sorted({(u.get("label") or u.get("type") or "update") for u in work.get("updated-by") or []})


def check(entry):
    if not entry["doi"]:
        return {**entry, "status": "no_doi"}
    path = quote(entry["doi"], safe="/")
    try:
        found = get(f"https://api.crossref.org/works/{path}")
        if found is None:
            handle = get(f"https://doi.org/api/handles/{path}")
            return {**entry, "status": "elsewhere" if handle and handle.get("responseCode") == 1 else "not_found"}
    except (HTTPError, URLError, TimeoutError, ValueError) as error:
        return {**entry, "status": "unreachable", "reason": str(error)}
    work = found["message"]
    record, different = compare(entry, work)
    status = "differs" if different else "match" if entry["title"] else "found"
    result = {**entry, "status": status, "record": record}
    if different:
        result["different"] = different
    if notices(work):
        result["notices"] = notices(work)
    return result


def main():
    parser = argparse.ArgumentParser(description="Look up every DOI in a file.")
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        listed = list(entries(args.file))
    except OSError as error:
        sys.exit(f"Can't read that: {error}")
    results, silent = [], 0
    for entry in listed:
        if silent == 2 and entry["doi"]:
            # Two in a row: the service or the way to it is down, and waiting for every other DOI helps nobody.
            results.append({**entry, "status": "unreachable", "reason": "Not tried, because the service didn't answer twice in a row."})
            continue
        results.append(check(entry))
        if entry["doi"]:
            silent = silent + 1 if results[-1]["status"] == "unreachable" else 0
            time.sleep(0.2)  # Go easy on a free public service.
    summary = {}
    for result in results:
        summary[result["status"]] = summary.get(result["status"], 0) + 1
    print(json.dumps({"entries": len(results), "summary": summary, "with_notices": [r["key"] or r["doi"] for r in results if r.get("notices")], "results": results}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
