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
| `/` | Search, categories, featured skills, how the checks work |
| `/skills` | Search, filter by agent, model, category, price and verified only, and sort. Filters stay in the address, so a filtered list can be shared. |
| `/skills/[slug]` | README, license, permissions, install command, scan result, signature, changelog, report button |
| `/submit` | Four steps: details, license and ownership, permissions, review |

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

## Where things are

```
src/
  app/                 Pages
  components/          Interface parts
    skill-label.tsx    The yellow label: license and all six kinds of access
    access-strip.tsx   The six-slot summary on each card
    install-panel.tsx  The step that unlocks the install command
    submit/            The four-step form and its checks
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

Next.js, React, Tailwind CSS and react-markdown (MIT), Lucide icons (ISC), and the Archivo and JetBrains Mono fonts
(SIL Open Font License 1.1).

Next.js collects anonymous usage data on the developer's machine, not from visitors. To turn it off, run
`npx next telemetry disable`.
