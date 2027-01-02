---
name: chart-picker
description: Chooses the right chart for a question and a set of columns, and says which common choice would mislead. Use when someone asks how to show or visualize data, which chart to use, or why their chart is hard to read.
license: MIT
metadata:
  version: "1.0.2"
---

# Chart Picker

Choose the chart from the question, not from the data.

## Steps

1. Get the question in one sentence: "Which region grew fastest?", not "show the sales data". If there isn't one, answer for the likeliest question, name it, and add in a line each which chart one or two other questions would need.
2. Find the kind of question in the table and take the first chart that fits.
3. Check the limits next to it. If the data breaks one, take the fallback.
4. Answer with the chart, the column on each axis, the order, one line on why, and one line on the tempting choice that would mislead.
5. If they want it made, use the charting tool they name. If they haven't named one, ask which before drawing anything.

## The table

| The question is about | Use | Limits | Otherwise |
| --- | --- | --- | --- |
| Which is bigger | Horizontal bars, sorted | Up to about 20 bars, axis from zero | The top 10 and one bar for the rest |
| Change over time | Line | Up to 5 lines, evenly spaced times | Small multiples, one line each |
| Change between two moments | Slope chart | Up to 12 items | Bars of the difference |
| Parts of a whole, once | One stacked bar | Up to 5 parts | Sorted bars of the shares |
| Parts of a whole, over time | Stacked area, or lines of the shares | Up to 4 parts | Small multiples |
| How values are spread | Histogram | 30 values or more | A dot for each value |
| Spread across groups | Box plot, or dots if there are few | 5 groups or more for boxes | Histograms, one under the other |
| Whether two things move together | Scatter plot | Up to a few thousand dots | A heatmap of the counts |
| Where | Map | Only if place explains the pattern | Sorted bars by region |
| One number against a target | The number, large, with the target beside it | | |
| Exact values to look up | A table | | |

## What misleads

- **Pie charts** past three slices. People compare angles badly.
- **Bars that don't start at zero.** The length is the message, so cutting it off lies. Lines may start elsewhere if the axis says so.
- **Two y-axes.** Where the lines cross depends on the scales you picked. Use two charts, one above the other.
- **One scale for very different sizes.** In small multiples it flattens the small ones. Set each to 100 at the start, and say so.
- **3D** anything. The back is drawn smaller than it is.
- **Maps of totals.** They show where people live. Divide by population first.
- **Averages alone.** Show the spread, or at least the number of values behind each one.
- **A rainbow for ordered values.** Use one color from light to dark.

## Before it is done

- The title states the finding: "Returns doubled after March", not "Returns by month".
- Lines are labeled at their ends, so nobody has to match colors to a legend.
- Units and the source are on it.
- It still works in black and white, and for people who can't tell red from green.
- Missing data shows as a gap, never as zero.

## Example

**Asked:** "I have monthly sign-ups for 9 countries over two years. Pie chart?"

**Answer:** Small multiples: nine small line charts on the same scale, months across and sign-ups up, sorted by the latest month. You want to see who is growing, and a line shows a trend that a pie can't. One chart with nine lines would tangle, and a pie would add two years together and hide the change.
