# Skillyard

A prototype of a public directory for AI agent skills. People can browse, search and install skills, and every skill
shows its license and exactly what it can touch before the install command appears.

Live demo: https://2ee2ee2ee.github.io/skillyard/

Everything runs on mock data. "Skillyard" is a placeholder name: change `SITE_NAME` in `src/data/reference.ts`.

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For the tests, run `npm test`.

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
Pages.

Every page carries a notice that this is a demo with invented data. Keep it (`src/components/demo-notice.tsx`) for as
long as the data is mock.

## Pages

| Address | What it does |
| --- | --- |
| `/` | Search, the drying yard, categories, featured skills, how the checks work |
| `/skills` | Search, filter by category, agent, model, price and verified only, cross out unwanted access, and sort. Filters stay in the address, so a filtered list can be shared. |
| `/skills?saved=1` | The skills saved in this browser |
| `/skills/[slug]` | README, license, permissions, install command, scan result, signature, changelog, report button |
| `/submit` | Four steps: details, license and ownership, permissions, review |

## Small things that help

- **Cross out access.** Press "Network" or "Secrets" and every skill that asks for it is left out. On the homepage its print falls off the line.
- **Quick look.** Opens a skill over the list with a prompt to copy, what you get back and what it can touch. The arrow keys move to the next one, and closing it leaves the list where it was.
- **Save.** Bookmarks stay in this browser's local storage. So does the last agent chosen, which the install step then starts with.
- **No dead ends.** When nothing matches, the page says which filter to drop and how many skills that brings back.
- **`/`** jumps to the search box.

"Fill in an example" on `/submit` fills the form so you can click through it quickly. It leaves the two declarations
for you to tick.

## Rules the prototype enforces

- **License and permissions come first.** The install command isn't on the page until the reader confirms they have read both.
- **No scan, no install.** A skill whose scan is pending can't be installed.
- **The Verified badge needs three things:** a confirmed publisher, a passed scan and a signed package. See `isVerified` in `src/lib/skill.ts`.
- **All access is specific.** Each permission names its files, hosts, commands or variables, with a reason.
- **READMEs are treated as untrusted.** Raw HTML and images aren't rendered, so a README can't run code or call another server.
- **No calls to other servers from the pages.** Fonts are bundled, and there are no analytics.

## What is mocked

These look finished but have nothing real behind them:

- All 18 skills, their publishers, READMEs, ratings and download counts. They were invented for this prototype.
- Malware scans, signatures and publisher checks. No package has been scanned, signed or verified.
- The `skillyard` command. There is no installer yet. If you build one, register the package name first, so nobody else can publish under it.
- Submitting. The form keeps only the file's name and size, uploads nothing, and forgets everything when you leave.
- Reports. They are confirmed on screen and sent nowhere.
- Payment. Paid skills show a price, and there is no checkout.

There are no accounts, database or API.

## The look

The site is a yard where prints hang out to dry. Each skill has its own linocut-style print, a small visual joke about
what it does, on paper in its category's color. Permissions are always yellow tags, and crossing out is always red pencil.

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
    submit/            The four-step form and its checks
  art/prints.ts        The drawings, written by scripts/draw-prints.mjs
  data/
    skills.ts          The mock skills
    reference.ts       Categories, agents, models, licenses, permissions, site name
  lib/                 Types, search and filters, wording
  test/                Tests
```

To add a skill, add an entry to `src/data/skills.ts`. Its page, card, counts and filters follow from it.

To connect a real backend, replace the imports from `src/data/skills.ts` with your own queries. The two places that
pretend to send something are marked with `Mock:` comments, in `submit-flow.tsx` and `report-button.tsx`.

## Third-party parts

Next.js, React, Tailwind CSS and react-markdown (MIT), Lucide icons (ISC), and the Archivo, Dela Gothic
One and JetBrains Mono fonts (SIL Open Font License 1.1).

Next.js collects anonymous usage data on the developer's machine, not from visitors. To turn it off, run
`npx next telemetry disable`.
