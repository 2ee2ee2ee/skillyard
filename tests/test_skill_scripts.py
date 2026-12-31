"""Runs the scripts inside skills/ on small files. Needs only Python:

    python3 -m unittest discover tests

The two scripts that use the network get canned answers here, in the shape their services document.
"""
import csv
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest import mock
from urllib.error import HTTPError

SKILLS = Path(__file__).resolve().parent.parent / "skills"
sys.dont_write_bytecode = True


def load(path):
    spec = importlib.util.spec_from_file_location(path.stem, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def run(skill, script, *args, ok=True):
    done = subprocess.run([sys.executable, "-B", str(SKILLS / skill / "scripts" / script), *map(str, args)], capture_output=True, text=True)
    if ok:
        assert done.returncode == 0, done.stderr
        return json.loads(done.stdout)
    assert done.returncode != 0, done.stdout
    return done.stderr


class Folder(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.dir = Path(temporary.name)

    def write(self, name, text, encoding="utf-8"):
        path = self.dir / name
        path.write_bytes(text.encode(encoding))
        return path


class Changelog(Folder):
    def git(self, *args):
        subprocess.run(["git", "-C", self.dir, "-c", "user.name=T", "-c", "user.email=t@example.com", *args], check=True, capture_output=True)

    def commit(self, message):
        self.git("commit", "--allow-empty", "-q", "-m", message)

    def test_reads_what_came_after_the_last_tag(self):
        self.git("init", "-q")
        self.commit("feat: old")
        self.git("tag", "v1.2.3")
        self.commit("fix(export): keep “quotes” | and pipes")
        self.assertEqual(run("changelog-weaver", "commits.py", "--repo", self.dir)["suggested_version"], "v1.2.4")
        self.commit("feat: import from a file\n\nA longer note\nover two lines")
        found = run("changelog-weaver", "commits.py", "--repo", self.dir)
        self.assertEqual((found["since"], found["suggested_version"], found["count"]), ("v1.2.3", "v1.3.0", 2))
        self.assertEqual(found["commits"][0]["body"], "A longer note\nover two lines")
        self.assertEqual((found["commits"][1]["type"], found["commits"][1]["scope"]), ("fix", "export"))
        self.commit("feat!: drop the old format")
        self.assertEqual(run("changelog-weaver", "commits.py", "--repo", self.dir)["suggested_version"], "v2.0.0")

    def test_without_a_tag_or_a_repository(self):
        self.assertIn("Can't read the history", run("changelog-weaver", "commits.py", "--repo", self.dir, ok=False))
        self.git("init", "-q")
        self.commit("First")
        found = run("changelog-weaver", "commits.py", "--repo", self.dir)
        self.assertEqual((found["since"], found["suggested_version"], found["count"]), (None, None, 1))


class Csv(Folder):
    MESSY = "Name ;Joined;Code\n Zoë;03/04/2026;007\nBo;25/12/2025;12\n;;\nBo;25/12/2025;12\nExtra;1/2/2026;1;oops\nCy;Mar 5, 2026;3\n"

    def clean(self, path, *more):
        out, log = self.dir / "out.csv", self.dir / "log.csv"
        result = run("csv-janitor", "janitor.py", "clean", path, "--out", out, "--log", log, *more)
        with open(out, encoding="utf-8", newline="") as f:
            rows = list(csv.reader(f))
        with open(log, encoding="utf-8", newline="") as f:
            return result, rows, list(csv.DictReader(f))

    def test_inspects(self):
        found = run("csv-janitor", "janitor.py", "inspect", self.write("a.csv", self.MESSY, "cp1252"))
        self.assertEqual((found["encoding"], found["delimiter"], found["blank_rows"]), ("cp1252", ";", 1))
        self.assertEqual(found["duplicate_rows"], {"count": 1, "lines": [5]})
        self.assertEqual(found["wrong_width"], [{"line": 6, "cells": 4, "expected": 3}])
        # 25/12 can only be day first, which settles 03/04 as well.
        self.assertEqual(found["date_columns"], [{"column": "Joined", "state": "clear", "order": "dmy", "proved_by": {"line": 3, "value": "25/12/2025"}, "styles": ["03/04/2026", "Mar 5, 2026"], "unreadable": 0}])

    def test_cleans_and_logs_without_touching_the_original(self):
        path = self.write("a.csv", self.MESSY, "cp1252")
        before = path.read_bytes()
        result, rows, log = self.clean(path, "--drop-duplicates")
        self.assertEqual(path.read_bytes(), before)
        self.assertEqual(rows[0], ["Name", "Joined", "Code"])
        self.assertEqual(rows[1], ["Zoë", "2026-04-03", "007"])
        self.assertEqual(rows[3], ["Extra", "1/2/2026", "1", "oops"])
        self.assertEqual(rows[4], ["Cy", "2026-03-05", "3"])
        self.assertEqual((result["rows_in"], result["rows_out"]), (6, 4))
        self.assertEqual(result["changes"], {"trim": 2, "date": 4, "blank": 1, "duplicate": 1})
        self.assertEqual(len(log), 8)
        self.assertEqual(result["left_alone"]["wrong_width_lines"], [6])
        self.assertEqual(result["left_alone"]["dates_in_those_lines"], [{"line": 6, "value": "1/2/2026"}])

    def test_drops_only_the_repeats_that_inspect_showed(self):
        path = self.write("d.csv", "n,d\nx,03/04/2026\nx,2026-04-03\ny,25/12/2025\ny ,25/12/2025\n")
        self.assertEqual(run("csv-janitor", "janitor.py", "inspect", path)["duplicate_rows"], {"count": 1, "lines": [5]})
        self.assertEqual(self.clean(path, "--drop-duplicates")[0]["rows_out"], 3)

    def test_says_when_the_date_answer_was_not_used(self):
        path = self.write("e.csv", "d,x\n03/04/2026,1\n25/12/2025,2\n")
        result, rows, _ = self.clean(path, "--dates", "mdy")
        self.assertEqual(rows[1][0], "2026-04-03")
        self.assertIn("line 3 has 25/12/2025", result["warnings"][0])

    def test_leaves_dates_alone_when_they_could_mean_two_things(self):
        path = self.write("b.csv", "d,x\n03/04/2026,1\n05/06/2026,2\n")
        result, rows, _ = self.clean(path)
        self.assertEqual(rows[1][0], "03/04/2026")
        self.assertEqual(result["left_alone"]["date_columns_not_settled"], ["d"])
        for p in ("out.csv", "log.csv"):
            (self.dir / p).unlink()
        self.assertEqual(self.clean(path, "--dates", "mdy")[1][1][0], "2026-03-04")

    def test_leaves_a_column_alone_that_mixes_both_orders(self):
        path = self.write("c.csv", "d,x\n25/12/2025,1\n12/25/2025,2\n03/04/2026,3\n")
        self.assertEqual([r[0] for r in self.clean(path, "--dates", "dmy")[1]][3], "03/04/2026")

    def test_refuses_to_overwrite(self):
        path = self.write("a.csv", "a,b\n1,2\n")
        self.assertIn("three different files", run("csv-janitor", "janitor.py", "clean", path, "--out", path, "--log", self.dir / "l", ok=False))
        other = self.write("o.csv", "keep")
        self.assertIn("already exists", run("csv-janitor", "janitor.py", "clean", path, "--out", other, "--log", self.dir / "l", ok=False))
        self.assertEqual(other.read_text(), "keep")


class Contrast(Folder):
    tool = load(SKILLS / "contrast-keeper" / "scripts" / "contrast.py")

    def ratio(self, a, b):
        return self.tool.ratio(self.tool.parse(a), self.tool.parse(b))

    def test_known_ratios(self):
        self.assertAlmostEqual(self.ratio("#000", "white"), 21, places=6)
        self.assertAlmostEqual(self.ratio("#767676", "#fff"), 4.54, places=2)
        self.assertLess(self.ratio("#777", "#fff"), 4.5)
        self.assertAlmostEqual(self.ratio("hsl(0 0% 0%)", "rgb(255, 255, 255)"), 21, places=6)
        # Half black over white is the same as mid gray.
        self.assertAlmostEqual(self.ratio("rgb(0 0 0 / 50%)", "#fff"), self.tool.ratio((127.5, 127.5, 127.5, 1), (255, 255, 255, 1)), places=6)

    def test_suggests_the_nearest_color_that_passes(self):
        found = run("contrast-keeper", "contrast.py", "pair", "#ff6a45", "#ffffff")
        self.assertFalse(found["passes"])
        self.assertGreaterEqual(self.ratio(found["suggested_color"], "#ffffff"), 4.5)
        self.assertLess(self.ratio(found["suggested_color"], "#ffffff"), 4.7)

    def test_reads_css(self):
        css = self.write("s.css", ":root { --ink: #888; --page: #fff }\n/* .x { color: red; background: red } */\n\n.card,\n.note { color: var(--ink); background: var(--page) }\n@media print { .ok { background: #fff; color: var(--none, #000) } }\n.odd { color: oklch(50% 0 0); background: #fff }\n")
        found = run("contrast-keeper", "contrast.py", "css", css)
        self.assertEqual((found["checked"], found["failing"], len(found["pairs"])), (2, 1, 3))
        first = found["pairs"][0]
        self.assertEqual((first["selector"], first["line"], first["ratio"]), (".card, .note", 4, 3.54))
        self.assertIn("skipped", found["pairs"][1] if "skipped" in found["pairs"][1] else found["pairs"][2])


    def test_never_passes_what_it_cannot_see(self):
        css = self.write("s.css", ":root{--t:#777}.dark{--t:#fff}\n.a{color:#fff;background:linear-gradient(#000,#fff)}\n.b{color:#000;background:url(white.png) #fff}\n.c{color:var(--t);background:#777}\n.d{color:#fff;background:#f59e0b}\n")
        found = {p["selector"]: p for p in run("contrast-keeper", "contrast.py", "css", css)["pairs"]}
        self.assertIn("gradient", found[".a"]["skipped"])
        self.assertIn("picture", found[".b"]["skipped"])
        self.assertIn("--t has more than one value", found[".c"]["note"])
        self.assertGreaterEqual(self.ratio("#fff", found[".d"]["or_background"]), 4.5)


class AltText(Folder):
    def test_finds_the_ones_that_need_work(self):
        (self.dir / "img").mkdir()
        (self.dir / "img" / "a b.png").write_bytes(b"x")
        self.write("p.html", '<title>T</title><h2>Our <em>team</em></h2><p>We met in May.</p>\n<img src="img/a%20b.png">\n<img src="x.png" alt="">\n<img src="y.png" alt="IMG_2041.JPG">\n<a href="/"><img src="logo.svg" alt=""></a>\n<a href="/">Home <img src="logo.svg" alt=""></a>\n<img src="z.png" alt="Photo of a bridge"><img src="ok.png" alt="A red bridge at dusk">')
        self.write("n.md", "# Setup\n\nPress start.\n\n![](s.png)\n\n```\n![](in-code.png)\n```\n\n![The start screen](t.png)\n")
        found = run("alt-text-bench", "find_images.py", self.dir)
        self.assertEqual((found["files"], found["images"]), (2, 9))
        by_src = {(Path(i["file"]).name, i["line"]): i for i in found["list"]}
        self.assertEqual(sorted(by_src), [("n.md", 5), ("p.html", 2), ("p.html", 4), ("p.html", 5), ("p.html", 7)])
        first = by_src["p.html", 2]
        self.assertEqual((first["problem"], first["heading"], first["on_disk"]), ("no alt attribute", "Our team", True))
        self.assertIn("We met in May.", first["text_before"])
        self.assertIn("only content of a link", by_src["p.html", 5]["problem"])
        self.assertEqual(by_src["n.md", 5]["heading"], "Setup")
        self.assertEqual(len(run("alt-text-bench", "find_images.py", self.dir, "--all")["list"]), 9)

    def test_gives_the_link_the_caption_and_the_empty_words(self):
        page = self.write("p.html", '<a href="/cancel"><img src="bin.png"></a> Cancel here.\n<img src="c.png" alt="chart"><p>Bookings by quarter</p>')
        first, second = run("alt-text-bench", "find_images.py", page)["list"]
        self.assertEqual((first["alone_in_link"], first["link_to"]), (True, "/cancel"))
        self.assertIn("doesn't say what is in the picture", second["problem"])
        self.assertEqual(second["text_after"], "Bookings by quarter")
        note = self.write("n.md", "![](a.png)\n\n*The harbor at dawn*\n")
        self.assertEqual(run("alt-text-bench", "find_images.py", note)["list"][0]["text_after"], "*The harbor at dawn*")


class Citations(Folder):
    tool = load(SKILLS / "citation-checker" / "scripts" / "check_refs.py")
    WORK = {"title": ["Deep learning"], "author": [{"given": "Yann", "family": "LeCun"}], "issued": {"date-parts": [[2015, 5, 27]]}, "container-title": ["Nature"]}

    def check(self, path, answers):
        def get(url):
            result = answers[url.split("/works/")[-1].split("/handles/")[-1], "doi.org/api" in url]
            if isinstance(result, Exception):
                raise result
            return result

        with mock.patch.object(self.tool, "get", get):
            return [self.tool.check(e) for e in self.tool.entries(path)]

    def test_compares_bib_entries(self):
        path = self.write("r.bib", '@article{a,\n title = {{Deep} Learning},\n author={LeCun, Yann and Bengio, Yoshua}, year = 2015,\n doi={10.1038/Nature14539}\n}\n@book{b, title="Something else", author="Ann {\\"O}zil", year="1999", url = {https://doi.org/10.1038/nature14539}}\n@misc{c, title={No number}}\n')
        a, b, c = self.check(path, {("10.1038/nature14539", False): {"message": self.WORK}})
        self.assertEqual((a["status"], a["key"], a["line"]), ("match", "a", 1))
        self.assertEqual((b["status"], b["different"], b["line"]), ("differs", ["title", "year", "first author"], 6))
        self.assertEqual(c["status"], "no_doi")

    def test_reads_the_name_of_a_group_whole(self):
        path = self.write("g.bib", "@software{p, author={{The pandas development team}}, title={Pandas}, year={2020}}\n")
        self.assertEqual([e["author"] for e in self.tool.entries(path)], ["The pandas development team"])

    def test_a_longer_title_is_a_different_title(self):
        for title, year, status in [("Deep learning for things nobody studied", 2015, "differs"), ("Deep learning: a review", 2015, "match"), ("", 2015, "found")]:
            entry = {"line": 1, "key": "a", "doi": "10.1/x", "title": title or None, "year": year, "author": "LeCun"}
            with mock.patch.object(self.tool, "get", lambda url: {"message": self.WORK}):
                self.assertEqual(self.tool.check(entry)["status"], status)

    def test_reads_round_brackets_and_joined_strings(self):
        path = self.write("r.bib", '@article(a, title = "Deep " # "learning", doi={10.1038/nature14539})\n@article{b, title={X}, doi={10.1000/y}}\n')
        found = list(self.tool.entries(path))
        self.assertEqual([(e["key"], e["title"]) for e in found], [("a", "Deep learning"), ("b", "X")])
        self.assertEqual(found[0]["doi"], "10.1038/nature14539")

    def test_gives_up_early_when_nothing_answers(self):
        path = self.write("p.md", " ".join(f"10.1000/{i}" for i in range(9)))
        asked = []

        def get(url):
            asked.append(url)
            raise self.tool.URLError("blocked")

        with mock.patch.object(self.tool, "get", get), mock.patch.object(self.tool.time, "sleep"), mock.patch.object(sys, "argv", ["c", str(path)]), mock.patch("builtins.print") as printed:
            self.tool.main()
        self.assertEqual(len(asked), 2)
        self.assertEqual(json.loads(printed.call_args[0][0])["summary"], {"unreachable": 9})

    def test_finds_dois_in_text_and_tells_the_kinds_apart(self):
        path = self.write("p.md", "See (https://doi.org/10.1000/abc(1)x). Also 10.5281/zenodo.1, and 10.1234/fake.\nAgain 10.1234/fake; and 10.9999/down.\n")
        retracted = {**self.WORK, "updated-by": [{"type": "retraction", "label": "Retraction"}]}
        answers = {
            ("10.1000/abc%281%29x", False): {"message": retracted},
            ("10.5281/zenodo.1", False): None, ("10.5281/zenodo.1", True): {"responseCode": 1},
            ("10.1234/fake", False): None, ("10.1234/fake", True): None,
            ("10.9999/down", False): HTTPError("u", 503, "down", None, None),
        }
        found = self.check(path, answers)
        self.assertEqual([(f["status"], f["line"]) for f in found], [("found", 1), ("elsewhere", 1), ("not_found", 1), ("unreachable", 2)])
        self.assertEqual(found[0]["notices"], ["Retraction"])


class Forecast(unittest.TestCase):
    tool = load(SKILLS / "packing-forecast" / "scripts" / "forecast.py")

    def test_the_part_of_the_trip_with_a_forecast(self):
        day = lambda n: date(2026, 5, 1) + timedelta(days=n)
        self.assertEqual(self.tool.covered(day(2), day(5), day(0)), (day(2), day(5)))
        self.assertEqual(self.tool.covered(day(-1), day(20), day(0)), (day(0), day(15)))
        self.assertIsNone(self.tool.covered(day(16), day(20), day(0)))

    def test_asks_which_place_only_when_it_is_unclear(self):
        self.assertTrue(self.tool.clear_winner([{"population": 2_000_000}, {"population": 25_000}]))
        self.assertFalse(self.tool.clear_winner([{"population": 200_000}, {"population": 150_000}]))
        self.assertFalse(self.tool.clear_winner([{}, {}]))

    def test_prints_the_days(self):
        today = date.today()
        times = [(today + timedelta(days=i)).isoformat() for i in (1, 2)]
        asked = []

        def get(url, **query):
            asked.append((url, query))
            if "geocoding" in url:
                return {"results": [{"name": "Lisbon", "admin1": "Lisbon", "country": "Portugal", "latitude": 38.7, "longitude": -9.1}]}
            return {"daily": {"time": times, **{name: [i, i + 1] for i, name in enumerate(self.tool.DAILY.values())}}}

        with mock.patch.object(self.tool, "get", get), mock.patch.object(sys, "argv", ["f", "Lisbon", *times]), mock.patch("builtins.print") as printed:
            self.tool.main()
        result = json.loads(printed.call_args[0][0])
        self.assertEqual(result["place"], "Lisbon, Portugal")
        self.assertEqual(result["days"][1], {"date": times[1], "high_c": 1, "low_c": 2, "rain_mm": 3, "rain_chance": 4, "wind_kmh": 5})
        self.assertEqual((asked[1][1]["start_date"], asked[1][1]["end_date"]), tuple(times))


if __name__ == "__main__":
    unittest.main()
