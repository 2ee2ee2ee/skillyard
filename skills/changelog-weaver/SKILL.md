---
name: changelog-weaver
description: Writes the next section of CHANGELOG.md from the commits made since the last release tag, in words a customer can follow. Use when someone asks for a changelog, release notes, or "what changed since the last version" in a git repository.
license: MIT
compatibility: Needs git and Python 3.9 or newer.
metadata:
  version: "1.0.2"
---

# Changelog Weaver

Turn commits into release notes that a customer would read.

The script is in this skill's own folder, so call it by its full path from there.

## Steps

1. Run `python3 scripts/commits.py --repo <path to the repository>`. It only reads history. It prints JSON with the last tag, a suggested next version and every commit since that tag.
2. Open `CHANGELOG.md` if there is one. Match its headings, bullet style, date format and order. If there is none, use `# Changelog`, then `## 1.4.0 - 2026-03-09` for each release.
3. Sort the commits:
   - **Keep** what a user of the project would notice: new behavior, changed behavior, fixes, removals, security fixes.
   - **Leave out** refactors, tests, formatting, build changes and dependency bumps, unless one of them changes what a user sees.
   - **Ask** about any commit whose message doesn't say what changed, such as "fix stuff" or "wip". Read its diff with `git show <hash>` first. If the diff doesn't settle it either, ask. Never guess. Write the rest of the section meanwhile, and add the answer when it comes.
4. Group what you kept under Added, Changed, Fixed, Removed and Security. Skip empty groups.
5. Write one line per change. Say what the user can do now or what no longer goes wrong. Leave out file names, function names and ticket numbers, unless the existing changelog uses them.
6. Put the group with breaking changes at the top, and say what the reader has to do about each.
7. Add the new section above the older ones. Change nothing else in the file.

## The version number

Use the version the person names. Without one, use `suggested_version` from the script and say why it was suggested. It follows semantic versioning: a breaking change raises the first number, a feature the second, anything else the third. Before 1.0.0 a breaking change raises the second. When `suggested_version` is empty, because there is no tag or its name isn't a plain version, ask, and write `Unreleased` as the heading until you know.

Write the number the way the older headings do, with or without the "v". Use today's date, and say so.

## What to report back

- The new section, as written to the file
- The commits you left out, one short reason each
- Any question from step 3

## Examples

| Commit | Line in the changelog |
| --- | --- |
| `feat(export): add a CSV option` | You can now export a list as CSV. |
| `fix: login loop when the password has a space` | Signing in works again with a password that has a space in it. |
| `chore: bump eslint` | Left out: a tool for developers. |

## Limits

Commit messages can be wrong. When a message and its diff disagree, follow the diff and mention it.
