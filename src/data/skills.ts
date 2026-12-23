import type { Author, Skill } from "@/lib/types";

/*
 * Mock data. Every skill, publisher, README, rating, download count, scan result
 * and signing key below was invented for this prototype. None of the skills exist.
 */

const authors = {
  juniper: { handle: "juniper-oakes", name: "Juniper Oakes", verified: true },
  halden: { handle: "halden-works", name: "Halden Works", verified: true },
  mirela: { handle: "mirela-tan", name: "Mirela Tan", verified: true },
  brightwell: { handle: "brightwell-lab", name: "Brightwell Lab", verified: true },
  pell: { handle: "pell-and-finch", name: "Pell & Finch", verified: true },
  sunniva: { handle: "sunniva-d", name: "Sunniva D.", verified: false },
  tobias: { handle: "tobias-renn", name: "Tobias Renn", verified: false },
} satisfies Record<string, Author>;

export const skills: Skill[] = [
  {
    slug: "changelog-weaver",
    name: "Changelog Weaver",
    author: authors.juniper,
    summary: "Turns merged commits into release notes that a customer can read.",
    category: "code",
    tags: ["git", "release notes", "changelog"],
    worksWith: ["claude-code", "codex-cli", "claude", "gpt"],
    license: "MIT",
    price: 0,
    downloads: 48210,
    rating: 4.8,
    ratingCount: 612,
    featured: true,
    permissions: [
      { id: "read", scope: ["CHANGELOG.md", "package.json"], reason: "Finds the last released version and matches your existing style." },
      { id: "write", scope: ["CHANGELOG.md"], reason: "Adds the new section at the top. Nothing else is edited." },
      { id: "shell", scope: ["git log", "git tag --list"], reason: "Lists the commits made since the last tag." },
    ],
    scan: { status: "passed", date: "2026-12-09" },
    signedBy: "SY-7F3A-19C2",
    readme: `Reads the commits since your last tag, drops the ones customers don't care about, and groups the rest under Added, Changed and Fixed.

## When to use it

Ask for it when a release is ready and the changelog isn't. It works best on repositories where commit messages say what changed.

## Try it

\`\`\`
Write the changelog for the next release. Treat it as a minor version.
\`\`\`

## What you get

- A new section at the top of \`CHANGELOG.md\`, dated and versioned
- A short list of commits it left out, with the reason for each
- A question, not a guess, when a commit message is too vague to describe

## Limits

It reads commit messages, not diffs. If a message is wrong, the note will be wrong too.`,
    changelog: [
      { version: "2.4.1", date: "2026-12-08", notes: ["Keeps your existing heading style instead of switching to its own.", "Fixes dates in repositories with no tags."] },
      { version: "2.4.0", date: "2026-11-02", notes: ["Lists the commits it left out."] },
      { version: "2.0.0", date: "2026-08-19", notes: ["Now asks before describing a commit it doesn't understand.", "Drops the network permission. Pull request titles are no longer fetched."] },
    ],
  },
  {
    slug: "schema-sleuth",
    name: "Schema Sleuth",
    author: authors.brightwell,
    summary: "Explains an unfamiliar database from its migration files, without connecting to it.",
    category: "data",
    tags: ["sql", "migrations", "onboarding"],
    worksWith: ["claude-code", "cursor", "gemini-cli", "claude", "gemini"],
    license: "Apache-2.0",
    price: 0,
    downloads: 31870,
    rating: 4.7,
    ratingCount: 388,
    featured: true,
    permissions: [
      { id: "read", scope: ["migrations/**", "db/**/*.sql"], reason: "Rebuilds the current schema by replaying migrations in order." },
    ],
    scan: { status: "passed", date: "2026-12-14" },
    signedBy: "SY-22D8-B041",
    readme: `Replays your migration files in its head and answers questions about the result. It never opens a database connection, so it is safe to use next to production credentials.

## When to use it

You joined a project last week and need to know which table holds invoices, or which columns nobody has touched since 2023.

## Try it

\`\`\`
Which tables would I need to join to list unpaid orders by region?
\`\`\`

## What you get

- The tables and columns involved, with the migration that created each one
- Relationships that are enforced by the database, listed apart from those only implied by a name
- A warning when two migrations conflict

## Limits

Changes made by hand on the server don't appear in migration files, so it can't see them.`,
    changelog: [
      { version: "1.9.0", date: "2026-12-12", notes: ["Reads down-migrations to detect columns that were dropped and restored."] },
      { version: "1.8.2", date: "2026-10-30", notes: ["Separates enforced foreign keys from guessed ones."] },
    ],
  },
  {
    slug: "alt-text-bench",
    name: "Alt Text Bench",
    author: authors.mirela,
    summary: "Drafts alt text for every image in a folder and flags the ones that need a person.",
    category: "design",
    tags: ["accessibility", "images", "alt text"],
    worksWith: ["claude-code", "gemini-cli", "claude", "gpt", "gemini"],
    license: "MIT",
    price: 0,
    downloads: 22640,
    rating: 4.9,
    ratingCount: 271,
    featured: true,
    permissions: [
      { id: "read", scope: ["public/images/**", "src/**/*.html"], reason: "Looks at each image and at the text around it on the page." },
      { id: "write", scope: ["alt-text-review.csv"], reason: "Saves its drafts to one review file. Your pages are not changed." },
    ],
    scan: { status: "passed", date: "2026-12-02" },
    signedBy: "SY-90AE-5D17",
    readme: `Good alt text depends on why an image is on the page. This skill reads the paragraph around each image before it writes anything.

## When to use it

Before an accessibility review, or when you inherit a site with hundreds of empty \`alt\` attributes.

## Try it

\`\`\`
Draft alt text for the product photos. Keep each one under 120 characters.
\`\`\`

## What you get

- One CSV with the file name, the draft and how sure it is
- Decorative images marked for an empty \`alt\`
- Charts and diagrams set aside for a person to describe

## Limits

It won't name people in photos. It describes what they are doing and leaves the name to you.`,
    changelog: [
      { version: "1.6.0", date: "2026-11-29", notes: ["Sets charts aside instead of guessing at their data.", "Reads captions as well as body text."] },
      { version: "1.5.1", date: "2026-10-04", notes: ["Fixes file names that contain spaces."] },
    ],
  },
  {
    slug: "decision-distiller",
    name: "Decision Distiller",
    author: authors.pell,
    summary: "Pulls decisions, owners and open questions out of a long meeting transcript.",
    category: "writing",
    tags: ["meetings", "notes", "summaries"],
    worksWith: ["claude-code", "claude", "gpt", "gemini", "llama"],
    license: "CC-BY-4.0",
    price: 0,
    downloads: 40155,
    rating: 4.6,
    ratingCount: 530,
    featured: true,
    permissions: [
      { id: "read", scope: ["transcripts/*.txt", "transcripts/*.vtt"], reason: "Reads the transcript you point it at." },
      { id: "write", scope: ["notes/*.md"], reason: "Saves one note per meeting." },
    ],
    scan: { status: "passed", date: "2026-12-11" },
    signedBy: "SY-41B6-E3F0",
    readme: `Most meeting summaries tell you what was discussed. This one tells you what was decided, who took it on, and what is still open.

## When to use it

After a call where people agreed to things and nobody wrote them down.

## Try it

\`\`\`
What did we decide in Tuesday's planning call, and who owns each item?
\`\`\`

## What you get

- Decisions, each with the line from the transcript that supports it
- Owners, only where someone clearly accepted the work
- Open questions, with the last thing said about each

## Limits

If a transcript has no speaker names, owners are left blank instead of guessed.`,
    changelog: [
      { version: "3.1.0", date: "2026-12-10", notes: ["Quotes the supporting line for every decision."] },
      { version: "3.0.2", date: "2026-11-15", notes: ["Reads WebVTT files with overlapping speakers."] },
      { version: "3.0.0", date: "2026-09-21", notes: ["Leaves the owner blank when nobody accepted the work."] },
    ],
  },
  {
    slug: "flaky-test-finder",
    name: "Flaky Test Finder",
    author: authors.halden,
    summary: "Reruns your test suite, isolates the tests that change their mind, and explains why.",
    category: "code",
    tags: ["testing", "ci", "debugging"],
    worksWith: ["claude-code", "codex-cli", "cursor", "claude", "gpt"],
    license: "Commercial",
    price: 12,
    downloads: 9430,
    rating: 4.7,
    ratingCount: 204,
    featured: true,
    permissions: [
      { id: "read", scope: ["src/**", "tests/**"], reason: "Reads a failing test and the code it covers." },
      { id: "write", scope: ["flaky-report.md"], reason: "Saves the report. Your tests are not edited." },
      { id: "shell", scope: ["npm test", "pytest"], reason: "Runs your existing test command up to 20 times." },
    ],
    scan: { status: "passed", date: "2026-12-17" },
    signedBy: "SY-C5D2-0A88",
    readme: `A test that fails one run in twelve costs more than one that always fails. This skill finds those tests and tells you which kind of flake each one is.

## When to use it

When people on your team have started pressing "re-run" without reading the failure.

## Try it

\`\`\`
Run the checkout tests 15 times and tell me which ones are unreliable.
\`\`\`

## What you get

- Each unreliable test with its failure rate
- The likely cause: shared state, timing, test order or an outside service
- A suggested fix, described and not applied

## Limits

It runs your real test command. If your tests write to a shared database, point them at a disposable one first.`,
    changelog: [
      { version: "1.3.0", date: "2026-12-16", notes: ["Detects failures caused by test order.", "Stops early once the pattern is clear."] },
      { version: "1.2.4", date: "2026-11-07", notes: ["Adds support for pytest."] },
    ],
  },
  {
    slug: "citation-checker",
    name: "Citation Checker",
    author: authors.brightwell,
    summary: "Confirms that every reference in a paper exists and says what you claim it says.",
    category: "research",
    tags: ["references", "doi", "papers"],
    worksWith: ["claude-code", "gemini-cli", "claude", "gpt"],
    license: "Apache-2.0",
    price: 0,
    downloads: 27390,
    rating: 4.8,
    ratingCount: 341,
    featured: true,
    permissions: [
      { id: "read", scope: ["*.md", "*.tex", "*.bib"], reason: "Finds citations and the sentence each one supports." },
      { id: "network", scope: ["doi.org", "api.crossref.org"], reason: "Looks up each DOI to confirm the title, authors and year." },
    ],
    scan: { status: "passed", date: "2026-12-15" },
    signedBy: "SY-22D8-B041",
    readme: `Looks up every DOI in your reference list and compares the record with what you wrote.

## When to use it

Before you submit, or when you receive a draft whose references look a little too tidy.

## Try it

\`\`\`
Check the references in chapter 2 and list any that don't resolve.
\`\`\`

## What you get

- References that don't resolve
- Titles, authors or years that differ from the published record
- Claims that the abstract doesn't support, quoted next to yours

## Limits

It reads abstracts, not full papers. Treat "not supported by the abstract" as a reason to look, not a verdict.`,
    changelog: [
      { version: "2.2.0", date: "2026-12-13", notes: ["Compares each claim with the abstract."] },
      { version: "2.1.3", date: "2026-11-20", notes: ["Slows down when the lookup service asks it to."] },
    ],
  },
  {
    slug: "csv-janitor",
    name: "CSV Janitor",
    author: authors.mirela,
    summary: "Fixes dates, encodings and duplicate rows, and leaves a log of every change.",
    category: "data",
    tags: ["csv", "cleaning", "spreadsheets"],
    worksWith: ["claude-code", "codex-cli", "gemini-cli", "claude", "gpt", "llama"],
    license: "MIT",
    price: 0,
    downloads: 36720,
    rating: 4.5,
    ratingCount: 467,
    permissions: [
      { id: "read", scope: ["data/*.csv"], reason: "Reads the file you name." },
      { id: "write", scope: ["data/clean/*.csv", "data/clean/changes.md"], reason: "Saves a cleaned copy and the log. The original stays as it was." },
    ],
    scan: { status: "passed", date: "2026-11-28" },
    signedBy: "SY-90AE-5D17",
    readme: `Cleans a table and shows its work. Every edit goes in a log with the row, the old value and the new one.

## When to use it

When an export has three date formats, a stray byte-order mark and the same customer twice.

## Try it

\`\`\`
Clean contacts.csv. Dates should be day first. Ask before you merge duplicates.
\`\`\`

## What you get

- A cleaned copy beside the original
- A log of every change
- Rows it wasn't sure about, left alone and listed

## Limits

Files over about 50,000 rows should be split first.`,
    changelog: [
      { version: "1.12.0", date: "2026-11-26", notes: ["Asks before merging near-duplicates."] },
      { version: "1.11.0", date: "2026-10-11", notes: ["Detects Windows-1252 files saved as UTF-8."] },
    ],
  },
  {
    slug: "contrast-keeper",
    name: "Contrast Keeper",
    author: authors.pell,
    summary: "Checks your color tokens against WCAG contrast rules and suggests the nearest fix.",
    category: "design",
    tags: ["accessibility", "color", "design tokens"],
    worksWith: ["claude-code", "cursor", "claude", "gpt"],
    license: "BSD-3-Clause",
    price: 0,
    downloads: 14980,
    rating: 4.6,
    ratingCount: 158,
    permissions: [
      { id: "read", scope: ["**/*.css", "tokens.json"], reason: "Reads color values and where they are used together." },
    ],
    scan: { status: "passed", date: "2026-12-05" },
    signedBy: "SY-41B6-E3F0",
    readme: `Finds the text and background pairs your styles really use, measures each one, and proposes the smallest change that passes.

## When to use it

When you're about to ship a new palette or a dark theme.

## Try it

\`\`\`
Check the dark theme at AA. Keep suggestions within the same hue.
\`\`\`

## What you get

- Failing pairs, with the ratio and the ratio they need
- The nearest passing color for each
- Pairs it couldn't resolve because a color is set at runtime

## Limits

Text over photos or gradients has to be checked by eye.`,
    changelog: [
      { version: "0.9.2", date: "2026-12-03", notes: ["Understands color-mix() and relative colors."] },
      { version: "0.9.0", date: "2026-10-22", notes: ["Suggests fixes within the same hue."] },
    ],
  },
  {
    slug: "incident-scribe",
    name: "Incident Scribe",
    author: authors.halden,
    summary: "Builds a minute-by-minute incident timeline from your logs and your tracker.",
    category: "operations",
    tags: ["incidents", "logs", "postmortem"],
    worksWith: ["claude-code", "codex-cli", "claude"],
    license: "Commercial",
    price: 19,
    downloads: 6120,
    rating: 4.8,
    ratingCount: 97,
    permissions: [
      { id: "read", scope: ["logs/**/*.log"], reason: "Finds the first error and everything that followed." },
      { id: "write", scope: ["incidents/*.md"], reason: "Saves the timeline as a draft." },
      { id: "network", scope: ["tracker.example.com"], reason: "Reads the comments on the incident ticket you name." },
      { id: "secrets", scope: ["TRACKER_READ_TOKEN"], reason: "Signs in to your tracker, read only. The token is never printed or saved." },
    ],
    scan: { status: "passed", date: "2026-12-18" },
    signedBy: "SY-C5D2-0A88",
    readme: `The hour after an outage is a poor time to write its history. This skill drafts the timeline while people are still fixing things.

## When to use it

During an incident, or the morning after.

## Try it

\`\`\`
Build the timeline for ticket OPS-418, starting ten minutes before the first alert.
\`\`\`

## What you get

- One line per event, with the time and the source
- Gaps marked where the logs go quiet
- A draft that describes events and doesn't assign blame

## Limits

Times are only as good as your clocks. It warns you when two machines disagree by more than a second.`,
    changelog: [
      { version: "1.1.0", date: "2026-12-17", notes: ["Warns about clock drift between machines."] },
      { version: "1.0.0", date: "2026-10-27", notes: ["First release."] },
    ],
  },
  {
    slug: "dependency-diary",
    name: "Dependency Diary",
    author: authors.juniper,
    summary: "Explains what a lockfile change really brings in, one package at a time.",
    category: "code",
    tags: ["npm", "lockfile", "supply chain"],
    worksWith: ["claude-code", "codex-cli", "cursor", "claude", "gpt"],
    license: "MIT",
    price: 0,
    downloads: 18450,
    rating: 4.7,
    ratingCount: 219,
    permissions: [
      { id: "read", scope: ["package.json", "package-lock.json"], reason: "Compares the lockfile before and after the change." },
      { id: "network", scope: ["registry.npmjs.org"], reason: "Looks up publish dates and maintainers for new packages." },
      { id: "shell", scope: ["git diff"], reason: "Gets the previous version of the lockfile." },
    ],
    scan: { status: "passed", date: "2026-12-07" },
    signedBy: "SY-7F3A-19C2",
    readme: `A one-line update can add forty packages. This skill lists them and tells you which ones deserve a look.

## When to use it

When you review a pull request that changes \`package-lock.json\` and nothing else.

## Try it

\`\`\`
What does this lockfile change add, and should any of it worry me?
\`\`\`

## What you get

- New packages, grouped by the dependency that pulled them in
- A flag on anything published in the last two weeks or with a new maintainer
- Install scripts, listed by package

## Limits

It reports facts about packages. It doesn't audit their source code.`,
    changelog: [
      { version: "1.5.0", date: "2026-12-05", notes: ["Lists packages that run install scripts."] },
      { version: "1.4.1", date: "2026-11-12", notes: ["Handles workspaces."] },
    ],
  },
  {
    slug: "reading-ladder",
    name: "Reading Ladder",
    author: authors.pell,
    summary: "Rewrites one text at three reading levels and shows what each version gave up.",
    category: "writing",
    tags: ["plain language", "education", "editing"],
    worksWith: ["claude", "gpt", "gemini", "llama"],
    license: "CC-BY-4.0",
    price: 0,
    downloads: 11260,
    rating: 4.4,
    ratingCount: 143,
    permissions: [],
    scan: { status: "passed", date: "2026-11-30" },
    signedBy: "SY-41B6-E3F0",
    readme: `Paste a text and get it back three ways: for a specialist, for an interested adult, and for a twelve-year-old.

## When to use it

For patient leaflets, council notices, museum labels, and anything else that has to reach more than one reader.

## Try it

\`\`\`
Give me the three versions of this paragraph. Keep the dosage exact in all of them.
\`\`\`

## What you get

- Three versions, side by side
- A list of facts that the simpler versions leave out
- Terms worth keeping, with a short definition for each

## Limits

It is an editor, not a subject expert. Have someone who knows the topic read the simplest version.`,
    changelog: [
      { version: "2.0.0", date: "2026-11-24", notes: ["Lists what each version leaves out."] },
      { version: "1.3.0", date: "2026-09-09", notes: ["Keeps numbers and units exactly as written."] },
    ],
  },
  {
    slug: "plan-narrator",
    name: "Plan Narrator",
    author: authors.halden,
    summary: "Reads an infrastructure plan and says in plain words what will be destroyed.",
    category: "operations",
    tags: ["infrastructure", "review", "deployments"],
    worksWith: ["claude-code", "codex-cli", "gemini-cli", "claude", "gemini"],
    license: "Apache-2.0",
    price: 0,
    downloads: 13870,
    rating: 4.9,
    ratingCount: 176,
    permissions: [
      { id: "read", scope: ["plan.json"], reason: "Reads a plan you have already exported. It can't create or apply one." },
    ],
    scan: { status: "passed", date: "2026-12-10" },
    signedBy: "SY-C5D2-0A88",
    readme: `Deletions first, replacements second, everything else after. That is the order a reviewer needs, and it isn't the order a plan file gives you.

## When to use it

Before you approve an infrastructure change that you didn't write.

## Try it

\`\`\`
Read plan.json. What gets deleted, and does any of it hold data?
\`\`\`

## What you get

- Resources that will be destroyed or replaced, with the setting that causes it
- Anything that holds data, marked separately
- A one-paragraph summary to paste into the review

## Limits

It has no access to your cloud account, so it can't tell you whether a bucket is empty.`,
    changelog: [
      { version: "1.2.1", date: "2026-12-08", notes: ["Names the setting that forces a replacement."] },
      { version: "1.2.0", date: "2026-11-03", notes: ["Marks resources that hold data."] },
    ],
  },
  {
    slug: "interview-sorter",
    name: "Interview Sorter",
    author: authors.brightwell,
    summary: "Groups quotes from user interviews into themes and keeps every quote traceable.",
    category: "research",
    tags: ["user research", "interviews", "themes"],
    worksWith: ["claude-code", "claude", "gpt", "gemini"],
    license: "Commercial",
    price: 8,
    downloads: 7340,
    rating: 4.6,
    ratingCount: 121,
    permissions: [
      { id: "read", scope: ["interviews/*.txt"], reason: "Reads the transcripts in one folder." },
      { id: "write", scope: ["themes.md"], reason: "Saves the grouped quotes." },
    ],
    scan: { status: "passed", date: "2026-12-04" },
    signedBy: "SY-22D8-B041",
    readme: `Sorts what people said into themes, and refuses to state a theme that only one person supports.

## When to use it

When you have more than five interviews and the sticky notes have stopped helping.

## Try it

\`\`\`
Group these interviews by what stopped people from finishing setup.
\`\`\`

## What you get

- Themes, each with a count of people and not of mentions
- The original quotes, with the file and line they came from
- Views that go against the theme, listed under it

## Limits

It works from the words on the page. Tone, pauses and laughter are lost in a transcript.`,
    changelog: [
      { version: "1.4.0", date: "2026-12-02", notes: ["Lists quotes that contradict a theme."] },
      { version: "1.3.0", date: "2026-10-18", notes: ["Counts people instead of mentions."] },
    ],
  },
  {
    slug: "locale-lint",
    name: "Locale Lint",
    author: authors.tobias,
    summary: "Finds missing, stale and broken strings across your translation files.",
    category: "code",
    tags: ["translation", "i18n", "json"],
    worksWith: ["claude-code", "cursor", "claude", "gpt", "llama"],
    license: "MIT",
    price: 0,
    downloads: 2890,
    rating: 4.3,
    ratingCount: 41,
    permissions: [
      { id: "read", scope: ["locales/**/*.json"], reason: "Compares every language file with the source language." },
    ],
    scan: { status: "passed", date: "2026-12-16" },
    signedBy: "SY-3E77-F1B5",
    readme: `Compares each language file with your source language and reports what doesn't line up.

## When to use it

Before a release, or after somebody renames a lot of keys.

## Try it

\`\`\`
Which French strings are missing or older than the English ones?
\`\`\`

## What you get

- Missing and unused keys, by language
- Placeholders that differ, such as \`{name}\` against \`{nom}\`
- Strings that are identical to the source and were probably never translated

## Limits

It checks structure. It doesn't judge whether a translation is good.`,
    changelog: [
      { version: "0.6.0", date: "2026-12-15", notes: ["Detects placeholders that were translated by mistake."] },
      { version: "0.5.0", date: "2026-11-01", notes: ["First public release."] },
    ],
  },
  {
    slug: "receipt-sorter",
    name: "Receipt Sorter",
    author: authors.sunniva,
    summary: "Renames photographed receipts by date and shop, and totals them by month.",
    category: "everyday",
    tags: ["receipts", "budgeting", "files"],
    worksWith: ["claude-code", "gemini-cli", "claude", "gemini"],
    license: "MIT",
    price: 0,
    downloads: 4210,
    rating: 4.2,
    ratingCount: 68,
    permissions: [
      { id: "read", scope: ["receipts/inbox/*"], reason: "Reads the date, shop and total from each photo." },
      { id: "write", scope: ["receipts/sorted/**", "receipts/totals.csv"], reason: "Copies each receipt to a dated folder. Originals are kept." },
    ],
    scan: { status: "passed", date: "2026-12-01" },
    signedBy: null,
    readme: `Point it at a folder of receipt photos. It files each one by month and keeps a running total.

## When to use it

At the end of the month, or once a year in a panic.

## Try it

\`\`\`
Sort this month's receipts and tell me what I spent on groceries.
\`\`\`

## What you get

- Files named like \`2026-12-04 Corner Bakery 18.40.jpg\`
- One CSV of totals
- A list of receipts it couldn't read

## Limits

It is not tax advice, and faded thermal paper defeats it.`,
    changelog: [
      { version: "0.4.1", date: "2026-11-30", notes: ["Copies files instead of moving them."] },
      { version: "0.4.0", date: "2026-11-10", notes: ["Adds monthly totals."] },
    ],
  },
  {
    slug: "packing-forecast",
    name: "Packing Forecast",
    author: authors.mirela,
    summary: "Writes a packing list from the weather forecast and the bag you're taking.",
    category: "everyday",
    tags: ["travel", "weather", "lists"],
    worksWith: ["claude-code", "claude", "gpt", "gemini"],
    license: "MIT",
    price: 0,
    downloads: 8960,
    rating: 4.5,
    ratingCount: 112,
    permissions: [
      { id: "network", scope: ["api.open-meteo.com"], reason: "Gets the forecast for the city and dates you give." },
    ],
    scan: { status: "passed", date: "2026-12-13" },
    signedBy: "SY-90AE-5D17",
    readme: `Give it a city, your dates and the size of your bag. It checks the forecast and writes a list that fits.

## When to use it

The night before.

## Try it

\`\`\`
Four days in Halifax from the 9th, carry-on only, one dinner out.
\`\`\`

## What you get

- A list sized to the bag
- The forecast it was based on, by day
- The first three things to leave behind if the bag won't close

## Limits

Forecasts more than ten days out are averages, and it says so when it uses one.`,
    changelog: [
      { version: "1.0.3", date: "2026-12-11", notes: ["Says when it is using averages instead of a forecast."] },
      { version: "1.0.0", date: "2026-10-01", notes: ["First release."] },
    ],
  },
  {
    slug: "chart-picker",
    name: "Chart Picker",
    author: authors.sunniva,
    summary: "Suggests the right chart for your question and argues against the wrong one.",
    category: "data",
    tags: ["charts", "visualization", "reporting"],
    worksWith: ["claude", "gpt", "gemini", "llama"],
    license: "CC-BY-4.0",
    price: 0,
    downloads: 1340,
    rating: 4.1,
    ratingCount: 19,
    permissions: [],
    scan: { status: "pending", date: "2026-12-22" },
    signedBy: "SY-B80C-6624",
    readme: `Tell it the question you want the chart to answer. It suggests one form, explains the choice, and says what a reader might misread.

## When to use it

When you have reached for a pie chart and something feels off.

## Try it

\`\`\`
I want to show that support tickets fell after the redesign. Which chart?
\`\`\`

## What you get

- One recommendation, with a reason
- The runner-up, and when it would win
- Axis and label advice for the one you choose

## Limits

It gives advice in words. It doesn't draw the chart.`,
    changelog: [{ version: "0.2.0", date: "2026-12-22", notes: ["Adds the runner-up."] }, { version: "0.1.0", date: "2026-12-06", notes: ["First public release."] }],
  },
  {
    slug: "form-rehearsal",
    name: "Form Rehearsal",
    author: authors.tobias,
    summary: "Fills in your own web form the way real people do, mistakes included.",
    category: "code",
    tags: ["testing", "forms", "accessibility"],
    worksWith: ["claude-code", "cursor", "claude"],
    license: "Apache-2.0",
    price: 5,
    downloads: 620,
    rating: 4.0,
    ratingCount: 11,
    permissions: [
      { id: "write", scope: ["form-report.md"], reason: "Saves the findings." },
      { id: "network", scope: ["localhost"], reason: "Loads your form from your own machine." },
      { id: "browser", scope: ["localhost"], reason: "Types into the form and presses its buttons." },
    ],
    scan: { status: "pending", date: "2026-12-21" },
    signedBy: null,
    readme: `Fills in a form running on your machine as five different people: one in a hurry, one on a keyboard, one who pastes everything, one with a long name and one who changes their mind.

## When to use it

After the form works for you, and before it has to work for everyone.

## Try it

\`\`\`
Rehearse the signup form at localhost:3000/signup.
\`\`\`

## What you get

- What each person ran into, step by step
- Error messages that appeared too late or said too little
- Fields that lost what was typed

## Limits

It only opens \`localhost\`. That is deliberate.`,
    changelog: [{ version: "0.1.0", date: "2026-12-20", notes: ["First public release."] }],
  },
];

export const findSkill = (slug: string) => skills.find((skill) => skill.slug === slug);
