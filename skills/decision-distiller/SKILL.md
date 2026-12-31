---
name: decision-distiller
description: Pulls the decisions, owners, deadlines and open questions out of a meeting transcript or a long chat thread, with a quote behind every one. Use when someone shares a transcript, meeting notes or a thread and asks what was decided or who does what.
license: MIT
metadata:
  version: "1.0.1"
---

# Decision Distiller

A summary says what people talked about. This says what changed because they did.

## What counts

**A decision** is something the group settled. Someone proposed it, and whoever had the say agreed, or nobody objected when it was put as settled ("OK, so we go with Thursday").

These are not decisions:

- An idea that got a warm reaction and no conclusion
- A preference: "I'd rather use the blue one"
- A plan that depends on something open: "if the budget comes through"
- Something settled before the meeting and only mentioned. List it under Background if it matters

**A task** has an owner and an action. "Someone should look at that" has no owner, so it is an open question.

**An open question** was raised and not settled, or was settled twice in different ways.

## Steps

1. Read all of it before you write. People change their minds, and the last word on a point is the one that counts.
2. For each point, note who said it and where: the timestamp if there is one, otherwise a few words of the line.
3. When a decision was reversed later, list only the final one and add "changed from ...".
4. Check each owner. "I'll do it" belongs to the speaker. "Can you take that?" counts only if that person agreed.
5. Write dates out. Work "Friday" out from the date of the meeting. "Next Friday" can mean this week's or the one after: write the later one and mention the other. If you don't know that date, keep the words as spoken and say so.
6. Go through the transcript once more for anything with "will", "agreed", "let's", "by" or a weekday in it.

## Format

```
# <Meeting>, <date>

## Decided
- <Decision, one sentence>. <Who had the say>. "<short quote>" (12:40)

## To do
- [ ] <Owner>: <action>, by <date or "no date set">. "<short quote>" (18:05)

## Still open
- <Question>. <Who it waits on, or "nobody took it">. "<short quote>" (22:31)

## Background
- <Settled before the meeting, and it matters here>. (03:15)
```

Leave out a section with nothing in it, but say so when nothing was decided. That is worth knowing.

Save it as a file only when asked. Then use `notes/<date>-<meeting>.md`.

## Rules

- No quote, no entry. If you can't point to a line, leave it out.
- Keep quotes under 20 words and word for word. Mark a gap with "...".
- If the transcript mixes up speakers or a name is unclear, say "speaker unclear" instead of choosing one.
- Leave out private remarks, health, and talk about people who weren't there, unless they are the subject of a decision.
- Stay neutral. Who argued badly is not a finding.
