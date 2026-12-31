"""Run the installed Packing Forecast script with the real weather service."""
import json
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

script = Path.home() / ".claude/skills/packing-forecast/scripts/forecast.py"
wrong = []


def ask(place, start, end, *more):
    first, last = (str(date.today() + timedelta(days=n)) for n in (start, end))
    run = subprocess.run([sys.executable, script, place, first, last, *more], capture_output=True, text=True)
    print(f"$ forecast.py {place} {first} {last}", *more, f"\n{run.stdout}{run.stderr}")
    try:
        return json.loads(run.stdout)
    except ValueError:
        wrong.append(f"no answer for {place}")
        return {}


def check(ok, what):
    if not ok:
        wrong.append(what)


trip = ask("Lisbon", 2, 4)
check("Portugal" in trip.get("place", ""), "Lisbon should be the one in Portugal")
check(len(trip.get("days", [])) == 3, "three days asked, three days back")
for day in trip.get("days", []):
    check(all(isinstance(v, (int, float)) for k, v in day.items() if k != "date"), f"a number is missing on {day['date']}")
    check(isinstance(day["high_c"], (int, float)) and -30 < day["low_c"] <= day["high_c"] < 50, f"odd temperatures on {day['date']}")

several = ask("Springfield", 2, 3)
check(len(several.get("choose", [])) > 1, "Springfield should ask which one")
check(len(ask("Springfield", 2, 3, "--pick", "2").get("days", [])) == 2, "--pick should give a forecast")

edge = ask("Lisbon", 12, 18)
check(edge.get("days") and edge.get("without_forecast"), "a trip past the reach should give the first days and say what is missing")
check(all(day["high_c"] is not None for day in edge.get("days", [])), "the last days in reach should have numbers")

check(ask("Lisbon", 60, 63).get("forecast", 0) is None, "a far trip should have no forecast")

if wrong:
    sys.exit("Failed: " + "; ".join(wrong))
