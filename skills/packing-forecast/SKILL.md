---
name: packing-forecast
description: Builds a short packing list for a trip from the actual weather forecast for the place and dates. Use when someone asks what to pack or wear for a trip, or whether they need a coat or an umbrella.
license: MIT
compatibility: Needs Python 3.9 or newer, and access to geocoding-api.open-meteo.com and api.open-meteo.com.
metadata:
  version: "1.0.2"
---

# Packing Forecast

Pack for the weather that is coming, not for the season.

The script is in this skill's own folder, so call it by its full path from there.

## Steps

1. You need a place, the first day and the last day. Ask for whatever is missing. Ask too what they'll be doing, if it isn't clear: a wedding and a hike need different bags.
2. Run `python3 scripts/forecast.py "Lisbon" 2026-05-02 2026-05-06`. If several places share the name, it lists them. Ask which one, then add `--pick <number>`.
3. Forecasts reach 15 days ahead. For later dates the script says so. Then use what you know of the usual weather there, say plainly that it is typical weather and not a forecast, and suggest looking again closer to the day.
4. If the script can't reach the service, say that you have no forecast and why. Then give a list for typical weather, and call it that. Don't write down temperatures or wet days as if you had looked them up.
5. Turn the numbers into clothes. Round to whole degrees first:

| Forecast | Pack |
| --- | --- |
| High under 5 °C | Warm coat, hat, gloves, warm layer |
| High 5 to 14 °C | Coat, sweater, closed shoes |
| High 15 to 21 °C | Light jacket, layers |
| High 22 °C and up | Light clothes, sun hat, sunscreen |
| Day and night more than 12 °C apart | One extra layer for the evening |
| Chance of rain 40% and up, or 3 mm of rain or more, on any day | Rain jacket or umbrella |
| 10 mm of rain or more in a day | Waterproof shoes |
| Wind 40 km/h and up | A windproof layer, and no umbrella |

6. Count the clothes by days. Up to five days: one top a day, and one pair of trousers for every two days. Longer: pack for five and plan to do laundry.

## What to give them

- One line on the weather: the range of highs and lows, and which days look wet, by the same measure as in the table. Without a forecast, one line that says so
- The list, grouped as Wear, Weather and Don't forget, and no longer than 20 items
- Anything to decide, such as a second pair of shoes
- The line "Weather data by Open-Meteo.com", which its license asks for. Only when the script returned a forecast

Keep out what everyone packs anyway, unless they asked for a full checklist. Do name medicine, chargers and travel documents once under Don't forget.

## Limits

Beyond about a week a forecast shows a trend and little more. The free weather service is for non-commercial use.
