import Link from "next/link";
import { PromptBlock } from "@/components/copy-block";
import { DryingYard } from "@/components/drying-yard";
import { CutOut, Hung, SkillPrint } from "@/components/print";
import { SearchForm } from "@/components/search-form";
import { SkillShelf } from "@/components/skill-shelf";
import { CATEGORIES } from "@/data/reference";
import { skills } from "@/data/skills";
import { directoryLink } from "@/lib/search";
import { describeAccess } from "@/lib/skill";

const TASKS = [
  { label: "Write release notes", q: "release notes" },
  { label: "Clean up a spreadsheet", q: "spreadsheets" },
  { label: "Check references", q: "references" },
  { label: "Pack for a trip", q: "trip" },
];

const CHECKS = [
  {
    art: "check-verified",
    name: "Source",
    text: "Each page says whether the skill was written here or copied, and from which commit. Copied files have to match that commit byte for byte. A script looks every day for a newer version and marks it as not reviewed.",
  },
  {
    art: "check-scan",
    name: "File checks",
    text: "A script searches the code for access that wasn't declared, and all files for password lookups and hidden text. A skill that fails isn't listed. It also compares what the instructions ask for with the label, and shows what a person should look at.",
  },
  {
    art: "check-signed",
    name: "Fingerprint",
    text: "The install command compares the download with the SHA-256 on its page. If a single byte changed, it stops before it unpacks anything.",
  },
  {
    art: "check-report",
    name: "Reports",
    text: "Every skill page has a report button. It opens a public report on GitHub, which you send from your own account and which gets its answer there.",
  },
] as const;

export default function HomePage() {
  const [spotlight, ...featured] = skills.filter((skill) => skill.featured);
  // Two lines of six. A longer listing hangs its first twelve here and the rest under Browse.
  const hanging = skills.slice(0, 12);

  return (
    <>
      <section className="wrap grid gap-x-14 gap-y-5 pt-3 pb-4 sm:pt-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
        <h1 className="font-display text-[2rem] sm:text-5xl 2xl:text-[3.6rem]">
          Look a skill over before your agent runs it
        </h1>
        <div>
          <SearchForm />
          <p className="mt-3 flex flex-wrap gap-x-4">
            <span className="py-1.5 text-soft">Try</span>
            {TASKS.map((task, i) => (
              <Link key={task.q} href={directoryLink({ q: task.q })} className={`text-link py-1.5 ${i > 1 ? "max-sm:hidden" : ""}`}>
                {task.label}
              </Link>
            ))}
          </p>
        </div>
      </section>

      <DryingYard
        skills={hanging.map(({ slug, name, category, permissions }) => ({
          slug,
          name,
          category,
          access: permissions.map((permission) => permission.id),
        }))}
      />

      <section className="wrap pt-10" aria-labelledby="categories">
        <h2 id="categories" className="font-display text-2xl sm:text-3xl">
          Browse by category
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {CATEGORIES.map((category) => {
            const count = skills.filter((skill) => skill.category === category.id).length;
            return (
              <li key={category.id}>
                <Link
                  href={directoryLink({ categories: [category.id] })}
                  className="paper-slip h-full"
                  style={{ "--paper": category.paper } as React.CSSProperties}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-[clamp(1rem,5.2vw,1.125rem)] sm:text-xl">{category.label}</span>
                    <span>
                      {count}
                      <span className="sr-only"> {count === 1 ? "skill" : "skills"}</span>
                    </span>
                  </span>
                  <span className="mt-1 block leading-snug">{category.blurb}</span>
                </Link>
              </li>
            );
          })}
          {/* The eighth slip, so the rows come out even at every width. */}
          <li>
            <Link href="/skills" className="paper-slip h-full" style={{ "--paper": "var(--color-paper)" } as React.CSSProperties}>
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[clamp(1rem,5.2vw,1.125rem)] sm:text-xl">Everything</span>
                <span>
                  {skills.length}
                  <span className="sr-only"> skills</span>
                </span>
              </span>
              <span className="mt-1 block leading-snug">The whole yard, in one list</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="wrap pt-20" aria-labelledby="featured">
        <h2 id="featured" className="font-display text-2xl sm:text-3xl">
          Featured skills
        </h2>
        <article className="mt-9 grid items-center gap-x-14 gap-y-7 md:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Hung className="mx-auto w-full max-w-md -rotate-1 md:max-w-none">
            <div className="aspect-[5/4]">
              <SkillPrint skill={spotlight} />
            </div>
          </Hung>
          <div>
            <h3 className="font-display text-3xl sm:text-4xl">
              <Link href={`/skills/${spotlight.slug}`} className="hover:text-label">
                {spotlight.name}
              </Link>
            </h3>
            <p className="mt-3 text-lg">{spotlight.summary}</p>
            <p className="mt-1 text-soft">{describeAccess(spotlight.permissions)}.</p>
            <h4 className="mt-5 mb-2 font-bold">Ask for it like this</h4>
            <PromptBlock prompt={spotlight.prompt} />
            <h4 className="mt-5 mb-2 font-bold">What you get</h4>
            <ul className="list-disc space-y-1 pl-5 marker:text-label">
              {spotlight.outputs.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </article>
        <div className="mt-14">
          <SkillShelf skills={featured} className="shelf-even" />
        </div>
      </section>

      <section id="checks" className="wrap pt-24" aria-labelledby="checks-title">
        <h2 id="checks-title" className="font-display text-2xl sm:text-3xl">
          How checks work
        </h2>
        <p className="mt-3 max-w-[62ch] text-soft">
          Each result is for one version, and no badge stands for all of them. Every skill page has a
          review record: what was checked and when, whether a person has read the files, and where it was really tried.
          The checks look for patterns and aren&apos;t antivirus, so read what a skill can touch before you install it.
        </p>
        <dl className="mt-8 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {CHECKS.map(({ art, name, text }) => (
            <div key={name} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-5">
              <div className="row-span-2 aspect-square rounded-full bg-[#8fccb2] p-3.5">
                <CutOut name={art} className="h-full w-full" />
              </div>
              <dt className="text-xl font-bold">{name}</dt>
              <dd className="mt-1 max-w-[50ch] text-soft">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
