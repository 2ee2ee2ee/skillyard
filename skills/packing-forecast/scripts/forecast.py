#!/usr/bin/env python3
"""Daily forecast for a place and a range of dates, as JSON.

Contacts geocoding-api.open-meteo.com and api.open-meteo.com. Sends the place name, its coordinates and the dates.

    python3 forecast.py "Lisbon" 2026-05-02 2026-05-06 [--pick 2]
"""
import argparse
import json
import sys
from datetime import date, timedelta
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

REACH = 15  # Days ahead of today that the service covers.
DAILY = {
    "high_c": "temperature_2m_max",
    "low_c": "temperature_2m_min",
    "rain_mm": "precipitation_sum",
    "rain_chance": "precipitation_probability_max",
    "wind_kmh": "wind_speed_10m_max",
}


def get(url, **query):
    request = Request(f"{url}?{urlencode(query)}", headers={"User-Agent": "packing-forecast/1.0 (agent skill)"})
    try:
        with urlopen(request, timeout=20) as answer:
            return json.load(answer)
    except HTTPError as error:
        try:
            reason = json.load(error).get("reason")
        except ValueError:
            reason = None
        sys.exit(f"The weather service refused: {reason or error}")
    except (URLError, TimeoutError) as error:
        sys.exit(f"Can't reach the weather service: {error}")


def find(name):
    return get("https://geocoding-api.open-meteo.com/v1/search", name=name, count=5, language="en", format="json").get("results") or []


def label(place):
    return ", ".join(p for p in dict.fromkeys((place["name"], place.get("admin1"), place.get("country"))) if p)


def covered(first, last, today):
    """The part of the trip that has a forecast, or None."""
    start, end = max(first, today), min(last, today + timedelta(days=REACH))
    return (start, end) if start <= end else None


def days(answer):
    daily = answer["daily"]
    return [{"date": day, **{ours: daily[theirs][i] for ours, theirs in DAILY.items()}} for i, day in enumerate(daily["time"])]


def main():
    parser = argparse.ArgumentParser(description="Daily forecast for a trip.")
    parser.add_argument("place")
    parser.add_argument("first", type=date.fromisoformat, help="first day, as YYYY-MM-DD")
    parser.add_argument("last", type=date.fromisoformat, help="last day, as YYYY-MM-DD")
    parser.add_argument("--pick", type=int, help="which place, when several share the name")
    args = parser.parse_args()
    if args.last < args.first:
        parser.error("the last day is before the first")
    today = date.today()
    if args.last < today:
        parser.error("those dates are over")
    window = covered(args.first, args.last, today)
    if window is None:
        print(json.dumps({"forecast": None, "reason": f"Forecasts reach {today + timedelta(days=REACH)}. The trip starts after that."}, indent=2))
        return
    places = find(args.place)
    if not places:
        sys.exit(f"No place found with the name {args.place}. Try the nearest city.")
    if args.pick is None and len(places) > 1 and not clear_winner(places):
        print(json.dumps({"choose": [{"pick": i, "place": label(p), "population": p.get("population")} for i, p in enumerate(places, 1)]}, indent=2, ensure_ascii=False))
        return
    pick = args.pick or 1
    if not 1 <= pick <= len(places):
        parser.error(f"--pick has to be from 1 to {len(places)}")
    place = places[pick - 1]
    answer = get(
        "https://api.open-meteo.com/v1/forecast",
        latitude=place["latitude"],
        longitude=place["longitude"],
        daily=",".join(DAILY.values()),
        timezone="auto",
        start_date=window[0].isoformat(),
        end_date=window[1].isoformat(),
    )
    missing = (args.last - window[1]).days
    result = {"place": label(place), "days": days(answer), "source": "Weather data by Open-Meteo.com"}
    if missing > 0:
        result["without_forecast"] = f"The last {missing} day(s) of the trip are too far ahead."
    print(json.dumps(result, indent=2, ensure_ascii=False))


def clear_winner(places):
    """Paris means the one in France, unless another place of that name is anywhere near its size."""
    first, *rest = (p.get("population") or 0 for p in places)
    return first >= 100_000 and all(first >= 10 * other for other in rest)


if __name__ == "__main__":
    main()
