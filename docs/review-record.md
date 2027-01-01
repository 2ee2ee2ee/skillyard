# The review record

What a skill page says under "Review record" and "Which agents it works in", where each line comes from, and when it stops
counting. The rule behind all of it: a line says only what really happened, for one exact version.

| On the page | Comes from | Stops counting when |
| --- | --- | --- |
| Version, commit, commit date | `skills/upstream.json`. Skills written here have no outside commit. | A new version is listed |
| Fingerprint, date checked, files read, result of each check | `npm run pack-skills`, in `src/data/packages.json` | Any byte of the package changes |
| Since then | The daily comparison, in `upstream-status.json` on the `gh-pages` branch | The entry is about another commit. After three days without a result the page says it is old. |
| Person | `reader` in `skills/listing.json`, with the fingerprint they read | The fingerprint changes |
| Use | `tried` in `skills/listing.json` | The version changes |
| Each agent | `agents` in `skills/listing.json`, and otherwise the maker's documentation in `src/data/reference.ts` | The version changes |

## Agents

| Status | What it takes |
| --- | --- |
| Tested | Somebody asked for it inside that agent, signed in, and the skill did its job |
| Partly tested | Something real was done in that agent, but not all of that. The page says what. |
| Documented, not tested | The agent's maker says it reads skills in this format from this folder |
| Not tested | Neither |

On January 1, 2027 a new Claude Code 2.1.358 listed all 12 skills after installing. It wasn't signed in, so it couldn't
answer. Nobody has tried them in Codex, Gemini CLI or Cursor.

## When an author changes a copied skill

The page says that a newer version hasn't been reviewed, names the files that differ and links to the author's changes. The
install command keeps getting the version that was checked. To move to the new version:

1. Read what changed, and its license.
2. Copy the files into `skills/`, and update the commit and hashes in `skills/upstream.json` and the version in
   `skills/listing.json`.
3. Run `npm run pack-skills`. It stops if a check fails.
4. Try it, and update `tried` and `agents`. Until then the page says that this version hasn't been tried.

## What had to be true when this was built

1. **Record.** Every skill page shows version, commit or fingerprint, date, what was read, the result of each check and
   whether a person read it. Nothing is filled in that didn't happen.
2. **Bound to one version.** A changed file, version or commit takes the matching lines off by itself.
3. **Author's changes.** A changed, added, removed or runnable file, a changed license and a skill that has moved are all
   noticed within a day. A failed comparison keeps the older result with its older date and is never shown as "no change".
4. **Least access.** The job that reads the authors' repositories has no access here. The job that writes can change one
   file on the published branch by what it does, though GitHub offers no permission narrower than `contents: write`.
5. **Agents.** Each of the four has a status with its evidence. The file format alone never counts as tested.

Tests for 1, 2 and 5 are in `src/test/pages.test.tsx`, and for 3 and 4 in `src/test/upstream.test.tsx`.

## Not done

Comparing each task with and without a skill. It would take a fixed set of tasks for each skill, one model and setup, several
runs each way and a way to score them that doesn't depend on who looks.
