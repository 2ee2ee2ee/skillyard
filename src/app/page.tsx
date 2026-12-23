import { BadgeCheck, Flag, KeyRound, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { SkillGrid } from "@/components/skill-card";
import { SkillLabel } from "@/components/skill-label";
import { CATEGORIES } from "@/data/reference";
import { findSkill, skills } from "@/data/skills";
import { currentVersion } from "@/lib/skill";

const CHECKS = [
  {
    icon: BadgeCheck,
    name: "Verified",
    text: "The badge needs three things: a publisher whose identity is confirmed, a scan that passed, and a signed package. Miss one and there is no badge.",
  },
  {
    icon: ShieldCheck,
    name: "Malware scan",
    text: "Each version is checked for malware, credential theft and network calls it didn't declare. Until the scan passes, the skill can't be installed.",
  },
  {
    icon: KeyRound,
    name: "Signed package",
    text: "The publisher signs the package with their own key, so you can tell if a file changed after it was published.",
  },
  {
    icon: Flag,
    name: "Reports",
    text: "Every skill page has a report button, for undeclared behavior, copied work or a misleading description.",
  },
];

export default function HomePage() {
  const featured = skills.filter((skill) => skill.featured);
  // One that asks for several kinds of access, and isn't repeated in the list below.
  const example = findSkill("dependency-diary") ?? featured[0];

  return (
    <>
      <section className="wrap grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <div>
          <h1 className="text-[2.1rem] sm:text-5xl lg:text-[3.4rem]">
            See what a skill can touch before your agent runs it
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg text-soft">
            A public directory of skills for AI agents. Each one carries a label with its license and every file, site
            and command it can reach.
          </p>
          <div className="mt-7">
            <SearchForm />
          </div>
        </div>

        <SkillLabel
          title={
            <h2 className="text-2xl">
              <Link href={`/skills/${example.slug}`} className="underline decoration-label-line underline-offset-4 hover:decoration-current">
                {example.name}
              </Link>
            </h2>
          }
          subtitle={`${example.author.name}, version ${currentVersion(example)}`}
          license={example.license}
          permissions={example.permissions}
        />
      </section>

      <section className="wrap py-10" aria-labelledby="categories">
        <h2 id="categories" className="text-2xl sm:text-3xl">
          Browse by category
        </h2>
        <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => {
            const count = skills.filter((skill) => skill.category === category.id).length;
            return (
              <li key={category.id} className="border-t border-line">
                <Link href={`/skills?category=${category.id}`} className="group block py-4">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-lg font-bold font-stretch-[116%] group-hover:underline group-hover:underline-offset-4">
                      {category.label}
                    </span>
                    <span className="text-soft">
                      {count}
                      <span className="sr-only"> {count === 1 ? "skill" : "skills"}</span>
                    </span>
                  </span>
                  <span className="mt-0.5 block text-soft">{category.blurb}</span>
                </Link>
              </li>
            );
          })}
          <li className="border-t border-line">
            <Link href="/skills" className="group block py-4">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-lg font-bold font-stretch-[116%] group-hover:underline group-hover:underline-offset-4">
                  All skills
                </span>
                <span className="text-soft">{skills.length}</span>
              </span>
              <span className="mt-0.5 block text-soft">Search and filter everything</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="wrap py-10" aria-labelledby="featured">
        <h2 id="featured" className="text-2xl sm:text-3xl">
          Featured skills
        </h2>
        <div className="mt-5">
          <SkillGrid skills={featured} />
        </div>
      </section>

      <section id="checks" className="wrap py-10" aria-labelledby="checks-title">
        <h2 id="checks-title" className="text-2xl sm:text-3xl">
          How checks work
        </h2>
        <p className="mt-2 max-w-[62ch] text-soft">
          This is how the checks are meant to work. In this prototype every result is a sample, and no real package has
          been scanned or signed.
        </p>
        <dl className="mt-6 grid gap-x-12 gap-y-7 md:grid-cols-2">
          {CHECKS.map(({ icon: Icon, name, text }) => (
            <div key={name} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3">
              <Icon size={24} className="text-ok" aria-hidden="true" />
              <dt className="text-lg font-bold">{name}</dt>
              <dd className="col-start-2 mt-1 max-w-[56ch] text-soft">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
