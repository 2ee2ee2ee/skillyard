"""Run the installed Citation Checker on a small bibliography with the real Crossref and doi.org."""
import json
import subprocess
import sys
from pathlib import Path

script = Path.home() / ".claude/skills/citation-checker/scripts/check_refs.py"
run = subprocess.run([sys.executable, script, Path(__file__).with_name("refs.bib")], capture_output=True, text=True)
print(run.stdout, run.stderr)
answer = json.loads(run.stdout)
got = {r["key"]: r for r in answer["results"]}

expected = {
    "watson1953": "match",
    "wakefield1998": "match",
    "lecun2015": "differs",  # The entry has the wrong year on purpose.
    "made2024": "not_found",  # This DOI was made up for the test.
    "knuth1997": "no_doi",
    "pandas": "elsewhere",  # Registered with DataCite, not Crossref.
}
wrong = [f"{key} is {got[key]['status']}, not {status}" for key, status in expected.items() if got[key]["status"] != status]
if got["lecun2015"].get("different") != ["year"]:
    wrong.append("lecun2015 should differ in the year only")
if not any("retract" in n.lower() for n in got["wakefield1998"].get("notices", [])):
    wrong.append("the retraction of wakefield1998 is missing")
if wrong:
    sys.exit("Failed: " + "; ".join(wrong))
