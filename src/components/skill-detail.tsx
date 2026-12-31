import { CircleCheck, Clock, ExternalLink } from "lucide-react";
import Link from "next/link";
import { PromptBlock } from "@/components/copy-block";
import { InstallPanel } from "@/components/install-panel";
import { PlainWords } from "@/components/plain-words";
import { Hung, SkillPrint } from "@/components/print";
import { ReportButton } from "@/components/report-button";
import { SaveButton } from "@/components/save-button";
import { SkillLabel } from "@/components/skill-label";
import { TrustStatus } from "@/components/trust-status";
import { AGENTS, categoryInfo } from "@/data/reference";
import { skills } from "@/data/skills";
import { directoryLink } from "@/lib/search";
import { formatDate, formatPrice, formatSize, isTried } from "@/lib/skill";
import type { Skill } from "@/lib/types";

/** `skillMd` is the file the agent reads, word for word. */
export function SkillDetail({ skill, skillMd }: { skill: Skill; skillMd: string }) {
  const agents = AGENTS.filter((agent) => skill.worksWith.includes(agent.id));

  return (
    <div className="wrap grid items-start gap-x-14 gap-y-10 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-x-20 lg:grid-rows-[auto_1fr]">
      <header className="min-w-0">
        <div className="grid grid-cols-[6.75rem_minmax(0,1fr)] items-center gap-x-5 max-[22.4rem]:grid-cols-[5.25rem_minmax(0,1fr)] max-[22.4rem]:gap-x-4 gap-y-4 pt-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-8">
          <Hung className="-rotate-2 sm:row-span-2">
            <div className="aspect-square">
              <SkillPrint skill={skill} />
            </div>
          </Hung>
          <div className="sm:self-end">
            <Link href={directoryLink({ categories: [skill.category] })} className="text-link inline-block py-1 text-soft">
              {categoryInfo(skill.category).label}
            </Link>
            <h1 className="font-display mt-1 text-[clamp(1.25rem,7vw,1.75rem)] sm:text-5xl">{skill.name}</h1>
          </div>
          <p className="col-span-2 max-w-[56ch] text-lg sm:col-span-1 sm:self-start">{skill.summary}</p>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>
            By{" "}
            <Link href={directoryLink({ q: skill.author.handle })} className="text-link">
              {skill.author.name}
            </Link>
          </span>
          <TrustStatus skill={skill} full />
          <span className="font-semibold">{formatPrice(skill.price)}</span>
          {skill.author.url && (
            <a href={skill.author.url} className="text-link inline-flex items-center gap-1.5 py-1">
              Source
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      {/* First in the page order, so phones show it before the README. */}
      <aside aria-label="License, permissions and install" className="rail min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <SkillLabel
          title={<h2 className="text-xl">What it can touch</h2>}
          subtitle={`Version ${skill.version}, ${formatDate(skill.updated)}`}
          license={skill.license}
          permissions={skill.permissions}
          detailed
        >
          {skill.package ? (
            <InstallPanel key={skill.slug} skill={skill} pack={skill.package} />
          ) : (
            <p>Not ready to install. Its files haven&apos;t been checked yet.</p>
          )}
        </SkillLabel>
        <div className="mt-3 flex flex-wrap gap-3">
          <SaveButton skill={skill} wide />
          <ReportButton skill={skill} />
        </div>
      </aside>

      <div className="min-w-0 space-y-12 lg:col-start-1">
        <PlainWords skill={skill} />

        <section aria-labelledby="readme" className="prose">
          <h2 id="readme" className="font-display mb-4 text-2xl">
            README
          </h2>
          <p>{skill.about}</p>
          <h3>Try asking</h3>
          <PromptBlock prompt={skill.prompt} />
          <h3>What you get</h3>
          <ul>
            {skill.outputs.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>Good to know</h3>
          <ul>
            {skill.needs && <li>Needs {skill.needs}.</li>}
            {skill.limits.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        {skill.package && (
          <section aria-labelledby="inside">
            <h2 id="inside" className="font-display text-2xl">
              What your agent will read
            </h2>
            <p className="mt-2 max-w-[62ch] text-soft">This is SKILL.md, word for word. The agent follows it once the skill is installed.</p>
            <pre tabIndex={0} aria-label="SKILL.md" className="source mt-4">
              <code>{skillMd}</code>
            </pre>
            <h3 className="mt-6 text-lg">Files in the package</h3>
            <ul className="mt-2">
              {skill.package.files.map((file) => (
                <li key={file.path} className="flex justify-between gap-6 border-t border-line py-2">
                  <code className="min-w-0 [overflow-wrap:anywhere]">{file.path}</code>
                  <span className="shrink-0 text-soft">{formatSize(file.bytes)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="works-with">
          <h2 id="works-with" className="font-display mb-4 text-2xl">
            Works with
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-soft">Agents</dt>
              <dd>{agents.map((agent) => agent.label).join(", ")}</dd>
            </div>
            <div>
              <dt className="text-soft">Models</dt>
              <dd>Whichever model the agent runs. We haven&apos;t compared models.</dd>
            </div>
          </dl>
          <p className="mt-3 max-w-[62ch] text-soft">
            Codex, Gemini CLI and Cursor document support for this file format, and nobody has tried it there yet.
          </p>
          <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-2">
            {skill.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={directoryLink({ q: tag })}
                  className="block rounded-[3px] border border-line px-3 py-2 text-soft hover:bg-raised hover:text-ink"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <SecuritySection skill={skill} />

        <section aria-labelledby="changelog">
          <h2 id="changelog" className="font-display mb-4 text-2xl">
            Changelog
          </h2>
          <div className="grid gap-x-6 gap-y-1 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <div>
              <h3 className="text-lg">{skill.version}</h3>
              <time dateTime={skill.updated} className="text-soft">
                {formatDate(skill.updated)}
              </time>
            </div>
            <ul className="list-disc space-y-1 pl-5 marker:text-edge">
              {skill.changes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section aria-labelledby="related" className="lg:col-span-2">
        <h2 id="related" className="font-display text-2xl">
          Hanging nearby
        </h2>
        <ul className="mt-7 grid grid-cols-3 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-6">
          {nearby(skill).map((other) => (
            <li key={other.slug}>
              <Link href={`/skills/${other.slug}`} className="group block">
                <Hung>
                  <div className="aspect-square">
                    <SkillPrint skill={other} />
                  </div>
                </Hung>
                <span className="mt-3 block font-semibold group-hover:underline">{other.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Six more skills: the same category first, then whatever hangs next to it. */
function nearby(skill: Skill) {
  const at = skills.indexOf(skill);
  const others = [...skills.slice(at + 1), ...skills.slice(0, at)];
  return [
    ...others.filter((other) => other.category === skill.category),
    ...others.filter((other) => other.category !== skill.category),
  ].slice(0, 6);
}

/** Three separate facts, each with the version it is about, so that none of them stands in for another. */
function SecuritySection({ skill }: { skill: Skill }) {
  const pack = skill.package;
  const [source, ...checks] = pack?.checks ?? [];
  return (
    <section aria-labelledby="security">
      <h2 id="security" className="font-display text-2xl">
        What we know about it
      </h2>
      <p className="mt-2 mb-4 max-w-[62ch] text-soft">Three separate things. Passing one says nothing about the others.</p>
      <div className="space-y-6 rounded-lg bg-panel p-5 sm:p-6">
        {source && (
          <Fact good title={skill.origin === "original" ? "Source: written for this site" : "Source: copied unchanged"} about={`Version ${skill.version}`}>
            <p className="[overflow-wrap:anywhere]">{source.detail}</p>
          </Fact>
        )}

        <Fact
          good={pack !== null}
          title={pack ? "Files: checks passed" : "Not checked yet"}
          about={pack ? `Version ${skill.version}, checked ${formatDate(pack.checkedOn)}` : `Version ${skill.version}`}
        >
          {pack && (
            <dl>
              {checks.map((check) => (
                <div key={check.name} className="grid gap-x-6 border-t border-line py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt className="font-semibold text-ink">{check.name}</dt>
                  <dd className="[overflow-wrap:anywhere]">{check.detail}</dd>
                </div>
              ))}
              <div className="grid gap-x-6 border-t border-line py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-semibold text-ink">Fingerprint</dt>
                <dd>
                  <code className="[overflow-wrap:anywhere]">{pack.sha256}</code>
                  <span className="mt-1 block">SHA-256 of {pack.file}, {formatSize(pack.bytes)}. The install command compares it for you.</span>
                </dd>
              </div>
            </dl>
          )}
        </Fact>

        <Fact
          good={isTried(skill)}
          title={isTried(skill) ? "Use: tried in Claude Code" : "Use: this version hasn't been tried"}
          about={skill.tried ? `Version ${skill.tried.version}` : `Version ${skill.version}`}
        >
          {skill.tried && <p>{skill.tried.text}</p>}
        </Fact>
      </div>
      <p className="mt-3 max-w-[68ch] text-soft">
        The file checks look for known patterns. They aren&apos;t antivirus. The fingerprint shows that your download is
        the file we checked, not who wrote it or that it is harmless, and the package isn&apos;t signed by its publisher.
        An agent can still misread instructions, so watch what it does the first time.
      </p>
    </section>
  );
}

function Fact({ good, title, about, children }: { good: boolean; title: string; about: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className={`flex items-center gap-2.5 text-lg ${good ? "text-ok" : "text-label"}`}>
        {good ? <CircleCheck size={22} aria-hidden="true" /> : <Clock size={22} aria-hidden="true" />}
        {title}
      </h3>
      <p className="mt-1 mb-2">{about}</p>
      <div className="text-soft">{children}</div>
    </div>
  );
}
