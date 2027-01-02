# The review record

What a skill page says under "Review record" and "How well it is tested in each agent", where each line comes from, and when it stops
counting. The rule behind all of it: a line says only what really happened, for one exact version.

| On the page | Comes from | Stops counting when |
| --- | --- | --- |
| Version, commit, commit date | `skills/upstream.json`. Skills written here have no outside commit. | A new version is listed |
| Fingerprint, date checked, files read, result of each check | `npm run pack-skills`, in `src/data/packages.json` | Any byte of the package changes |
| Instructions | `scripts/instructions.mjs`, run by `npm run pack-skills`. Open points have their file and line. | The files, the declared access or the check itself change |
| Since then | The daily comparison, in `upstream-status.json` on the `gh-pages` branch | The entry is about another commit. After three days without a result the page says it is old. |
| Person | `reader` in `skills/listing.json`, with the fingerprint they read | The fingerprint changes |
| Use | `tried` in `skills/listing.json` | The version changes |
| Each agent | `agents` in `skills/listing.json`, and otherwise the maker's documentation in `src/data/reference.ts` | The version changes |

## Instructions

The check goes through every text file that isn't code or a license. It lists what it finds as covered by the label or as
a point for a person. A point isn't a fault, and no point isn't a promise. On January 1, 2027 this check, and
reading the texts beside it, showed that six skills declared too little, and their labels were corrected: Citation Checker
and Contrast Keeper may change a file when asked, and Citation Checker may open a page or search the web. Alt Text Bench
may edit pages after you say so, CSV Janitor may write a small extra script, Systematic Debugging shows commands for app
signing, and Webapp Testing saves pictures in `/tmp`. Four points stayed open for a person, in Systematic Debugging,
Webapp Testing and Chart Picker. On January 2, 2027 the one in Chart Picker was reworded in version 1.0.2: it uses the charting
tool the person names, and asks when they haven't named one. The script finds nothing there now. Three stay open.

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

6. **No tested agents that aren't.** Cards, filters, the plain text and the detail page say "installs in" where there is only
   an install command, and name what was tested.
7. **Instructions.** Commands, websites, files, apps and other skills in all text files are compared with the declared
   access, for the listing and for submissions, with the same script. What doesn't match is shown with its file and line.
   No line about the code claims anything about the instructions. Nothing is called a security audit.
8. **Before installing.** The page names the files, the folder for the chosen agent and system, the download, that nothing
   is run, what happens to an existing copy, and how to undo it, before the command appears.
9. **Replacing.** Installing over an older or edited copy gives exactly the shipped files and keeps the old copy whole
   outside the agent's folder. A failed download, fingerprint, unpacking or last move leaves the old copy in place.

Files: 6 in `src/data/reference.ts`, `src/lib/skill.ts` and the components, 7 in `scripts/instructions.mjs`,
`scripts/pack-skills.mjs` and `scripts/check-submission.mjs`, 8 in `src/components/install-panel.tsx`, 9 in
`src/lib/skill.ts`. Tests for 6 to 9 are in `src/test/data.test.ts`, `src/test/pages.test.tsx` and `src/test/intake.test.ts`,
and on real Linux, macOS and Windows in `tests/live/install.py`.

Tests for 1, 2 and 5 are in `src/test/pages.test.tsx`, and for 3 and 4 in `src/test/upstream.test.tsx`.

## Not done

Comparing each task with and without a skill. It would take a fixed set of tasks for each skill, one model and setup, several
runs each way and a way to score them that doesn't depend on who looks.
