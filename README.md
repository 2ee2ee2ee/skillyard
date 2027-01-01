# Skillyard

A public directory of skills for AI agents. People can browse, search and install them, and every skill shows its
license, its source and exactly what it can touch before the install command appears.

Live site: https://2ee2ee2ee.github.io/skillyard/

The 12 skills are real and free. Anyone can submit one or report a problem, through GitHub. "Skillyard" is a placeholder name: change
`SITE_NAME` in `src/data/reference.ts`.

## The skills

| Skill | Where it comes from | License |
| --- | --- | --- |
| Changelog Weaver, Alt Text Bench, Decision Distiller, Citation Checker, CSV Janitor, Contrast Keeper, Packing Forecast, Chart Picker | Written for this site, in `skills/` | MIT |
| Webapp Testing, Internal Comms | [anthropics/skills](https://github.com/anthropics/skills), copied unchanged | Apache 2.0 |
| Systematic Debugging, Verification Before Completion | [obra/superpowers](https://github.com/obra/superpowers) by Jesse Vincent, copied unchanged | MIT |

Each one follows the open SKILL.md format. `skills/upstream.json` records the commit and the hash of every copied file,
and each package carries its license. The authors of the copied skills have nothing to do with this site.

The scripts of the original skills need Python 3.9 or newer and no other packages. `npm run test:skills` tests them.
Citation Checker asks Crossref and doi.org, and Packing Forecast asks Open-Meteo. Their tests use made-up replies in the
shape those services document, not the live services.

What has been tried with each skill is in `skills/listing.json`, with the version and the date: `tried` for what an agent
did with it, and `agents` for what really happened inside one agent. When a skill gets a new version, its page says that
this version hasn't been tried until you update those lines.

After each deploy, GitHub runs `.github/workflows/try-skills.yml` on Linux and on macOS. It opens every skill page on the
live site and installs the skill with the command it finds there. With one skill it also installs over an edited copy,
brings that back, and makes the download, the unpacking and the last step go wrong. It looks at the review records, with the real result
and with a made-up newer version. Then it runs Citation Checker against the real Crossref, Packing Forecast against the
real forecast, and the Webapp Testing example in a real browser. The scripts are in `tests/live/`.
On Windows it installs and removes every skill in both kinds of PowerShell, and runs the scripts' own tests.

## Run it

You need Node.js 20.11 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For the tests, run `npm test`. Two of them run the install command in an empty folder, so they need bash, unzip and
shasum, which macOS and most Linux systems have.

## Put it online

`npm run build` writes the whole site as plain files to `out/`. Any static host can serve that folder. To see it on
your computer first, run `npm start`.

If the site will live below a domain's root, as on GitHub Pages (`name.github.io/skillyard`), set the path when you
build:

```bash
SITE_BASE_PATH=/skillyard npm run build
```

In Windows PowerShell, run `$env:SITE_BASE_PATH="/skillyard"; npm run build` instead. For GitHub Pages, put the contents
of `out/` on a `gh-pages` branch along with an empty file named `.nojekyll`, and choose that branch under Settings, then
Pages. Keep the `upstream-status.json` that is already on that branch. Without it the pages say that the last comparison
isn't available, until the next daily run.

Install commands and downloads use the full address of the site. If yours lives elsewhere, set it when you build:
`NEXT_PUBLIC_SITE_URL=https://example.com npm run build`.

## Pages

| Address | What it does |
| --- | --- |
| `/` | Search, the drying yard, categories, featured skills, how the checks work |
| `/skills` | Search, filter by category, agent, price and checked files, cross out unwanted access, and sort. Filters stay in the address, so a filtered list can be shared. |
| `/skills?saved=1` | The skills saved in this browser |
| `/skills/[slug]` | What it does in plain words, how to start and how to remove it, README, the full SKILL.md, license, permissions, install command and download, review record, agents, changelog, report button |
| `/submit` | Four steps: details, license and ownership, permissions, review. The last one opens GitHub with the answers filled in. |

## Small things that help

- **Cross out access.** Press "Network" or "Secrets" and every skill that asks for it is left out. On the homepage its print falls off the line.
- **Quick look.** Opens a skill over the list with a prompt to copy, what you get back and what it can touch. The arrow keys move to the next one, and closing it leaves the list where it was.
- **Save.** Bookmarks stay in this browser's local storage. So does the last agent chosen, which the install step then starts with.
- **No dead ends.** When nothing matches, the page says which filter to drop and how many skills that brings back.
- **`/`** jumps to the search box.

"Fill in an example" on `/submit` fills the form so you can click through it quickly. Its link leads nowhere.

## Rules the site enforces

- **License and permissions come first.** The install command and the download link aren't on the page until the reader confirms they have read both.
- **No checks, no install.** A skill without a checked package can't be installed.
- **No badge stands for everything.** Where a skill comes from, whether its files passed the checks and whether somebody
  has used it are three separate facts, each with its version. None of them promises that a skill is good or can do no harm.
- **All access is specific.** Each permission names its files, hosts, commands or variables, with a reason.
- **Files are shown as plain text.** The SKILL.md on a page is never rendered, so it can't run code or call another server.
- **No invented numbers.** Nobody has counted downloads or collected ratings, so the site shows neither.
- **No calls to other servers from the pages.** Fonts are bundled, and there are no analytics. The one file a page loads by
  itself, `upstream-status.json`, comes from the site itself.

## How the checks work

`npm run pack-skills` reads every file in `skills/` and stops if it finds one of these:

- a network call, an address or a script in its code that the skill doesn't declare
- code that runs text as code, or looks for passwords, keys or environment variables
- invisible characters, hidden comments or packed data
- a missing license, or a SKILL.md that doesn't fit the format
- a copied file that differs from its source repository by even one byte

What passes is zipped into `public/packages/`, and the results go to `src/data/packages.json`, which the site shows.
The same files always give the same zip, so the SHA-256 only changes when a file does. `npm test` fails when the
packages are out of date.

An agent follows text as readily as code, so `scripts/instructions.mjs` also reads every text file in the package, apart
from the license. It looks for commands, websites, files, connected apps, other skills, installs and wording that keeps
something from the person, and compares each with what the skill declares. What it can't match is shown on the page with
its file and line, as a point for a person to look at. It doesn't fail the skill, because words leave room. It knows
typical wording only, so a request in other words can get past it.

These checks look for patterns. They are not antivirus or a security audit, and the packages aren't signed.

## The review record

Every skill page has one. It says which version was looked at, its commit and fingerprint, the date, what was read, what
each check found, whether a person has read the files, and how well it is tested in each agent.
[docs/review-record.md](docs/review-record.md) says where each line comes from and when it lapses.

**No person has read the files of any skill for safety yet.** The pages say so. Somebody who does can fill in `reader` in
`skills/listing.json`, and it counts only for the package with that fingerprint.

Once a day `.github/workflows/compare-upstream.yml` compares the four copied skills with their authors' latest files. When
they differ, the page says that there is a newer version nobody has reviewed. What people install stays the same. The
workflow writes `upstream-status.json` on the `gh-pages` branch and nothing else. It can't publish new files or renew a
review. To look for yourself, run `node scripts/compare-upstream.mjs`.

## How installing works

The page says what the command will do before it can be copied. There is one command for macOS and Linux and one for
PowerShell on Windows. Both do the same:

1. Make a folder of their own under `~/.skillyard`, download the zip into it and compare its SHA-256.
2. Unpack it there. If anything went wrong so far, they stop, and the installed skill is as it was.
3. Move a copy that is already installed to `~/.skillyard/<agent>/<skill>/<time>/old`, as a whole, with any change somebody
   made in it. That is outside the agents' folders, so no agent loads it as a second skill.
4. Move the new files into place. If that fails, the old copy goes back.

So a file that a newer version no longer has doesn't stay behind, and nothing is overwritten. Nothing from the package is
run. The page also has a command that brings the newest backup back, and one that removes the skill. Backups are never
deleted by themselves.

## How submitting works

The site has no server, so GitHub is the inbox.

1. The form on `/submit` opens a new issue here with the answers filled in. The person confirms two statements and sends
   it from their own GitHub account. It is public.
2. `.github/workflows/check-submission.yml` runs `scripts/check-submission.mjs`. That reads the folder behind the link
   through GitHub's API, runs the same checks as above and answers under the issue. The answer names the commit, so it
   says nothing about later changes.
3. The issue gets the label `checks passed` or `needs changes`. After a fix, the submitter edits the issue or comments
   `/check`, and it runs again. The owner of the repository can do the same.
4. A person decides. **Nothing is listed automatically.**

[All submissions](https://github.com/2ee2ee2ee/skillyard/issues?q=is%3Aissue%20label%3Asubmission) are on the issues page. To list one, copy
its files from the commit that was checked, as described under "To add a skill" below, and close the issue. To turn one
down, say why and close it.

To try the check without an issue, put the text of one in a file, like `tests/live/submission.md`, and run
`node scripts/check-submission.mjs --print FILE`.

Reports work the same way, with the label `report`. No script answers them. For private reports, turn on "Private
vulnerability reporting" in the repository's settings and set `PRIVATE_REPORTS` in `src/data/reference.ts`.

If you copy this repository, change `REPO_URL` in `src/data/reference.ts` and create the labels `submission` and
`report`. GitHub leaves out a form's label when it doesn't exist, and then nothing is checked.

## What isn't there

- Payment. The site can show a price, but every skill is free and there is no checkout.
- Accounts, a database or an API.

## The look

The site is a yard where prints hang out to dry. Each skill has its own linocut-style print, a small visual joke about
what it does, on paper in its category's color. Permissions are always yellow tags, and crossing out is always red pencil.

The yard moves like something hung outside. The mouse shakes the print it touches, the line sinks under it, the
neighbors sway, and quick strokes past the prints make wind. A breeze comes by every ten seconds or so. While the mouse
is on a print, its picture plays a small act: the owl looks around, the cat winks, the broom sweeps. On a phone the
prints swing when the line is slid. `src/lib/swing.ts` has the physics, `src/components/use-swing.ts` listens to the
mouse, and the acts are in `globals.css` under `.act`. All of it stays off for people who ask their system for less
motion.

The prints are drawn by `scripts/draw-prints.mjs`, which writes `src/art/prints.ts`. To add or change one, edit the
script and run `node scripts/draw-prints.mjs`. A skill without a print gets a blank sheet.

## Where things are

```
src/
  app/                 Pages
  components/          Interface parts
    skill-label.tsx    The yellow label: license and all six kinds of access
    access-strip.tsx   The access a skill asks for, on each card
    drying-yard.tsx    The homepage lines, and the prints that fall
    access-toggles.tsx The six stubs you can cross out
    quick-look.tsx     A skill opened over the list
    install-panel.tsx  The step that unlocks the install command
    plain-words.tsx    The same skill for people who don't write code
    upstream-check.tsx What the daily comparison with an author found
    submit/            The four-step form
  art/prints.ts        The drawings, written by scripts/draw-prints.mjs
  data/
    skills.ts          Puts the listing and the check results together
    packages.json      What the checks found, written by scripts/pack-skills.mjs
    reference.ts       Categories, agents and their folders, licenses, permissions, site name
  lib/                 Types, search and filters, wording
    intake.mjs         How a submission or report travels to GitHub and back
    upstream.ts        Reads what the daily comparison found
  test/                Tests
skills/                The skills themselves, plus listing.json and upstream.json
public/packages/       The zips people install, written by scripts/pack-skills.mjs
docs/                  Where each line of the review record comes from
tests/                 Tests for the skills' own scripts
```

To add a skill, put its folder in `skills/`, describe it in `skills/listing.json`, and run `npm run pack-skills`. For one
from another repository, read its license first and record its source in `skills/upstream.json`. Its page, card, counts
and filters follow.

## Third-party parts

Next.js, React and Tailwind CSS (MIT), Lucide icons (ISC), and the Archivo, Dela Gothic
One and JetBrains Mono fonts (SIL Open Font License 1.1).

Next.js collects anonymous usage data on the developer's machine, not from visitors. To turn it off, run
`npx next telemetry disable`.
