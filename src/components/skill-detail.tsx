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
import { UpstreamCheck, UpstreamFlag } from "@/components/upstream-check";
import { AGENTS, AGENTS_READ_ON, REPO_URL, categoryInfo } from "@/data/reference";
import { skills } from "@/data/skills";
import { directoryLink } from "@/lib/search";
import { type AgentStatus, agentStatus, formatDate, formatPrice, formatSize, isTried, openQuestions, readerOf } from "@/lib/skill";
import type { Asked, Package, Skill } from "@/lib/types";

/** `skillMd` is the file the agent reads, word for word. */
export function SkillDetail({ skill, skillMd }: { skill: Skill; skillMd: string }) {
  const agents = AGENTS.filter((agent) => skill.installsIn.includes(agent.id));

  return (
    <>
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
            {skill.upstream && <UpstreamFlag skill={skill} />}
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
            <h2 id="works-with" className="font-display text-2xl">
              How well it is tested in each agent
            </h2>
            <p className="mt-2 mb-4 max-w-[62ch] text-soft">
              For version {skill.version}. Documented means that the agent&apos;s maker says it reads skills like this one. It doesn&apos;t
              mean that anybody has tried this one there.
            </p>
            <ul>
              {agents.map((agent) => (
                <AgentRow key={agent.id} skill={skill} agent={agent} />
              ))}
            </ul>
            <p className="mt-3 max-w-[62ch] text-soft">It runs on whichever model the agent uses. We haven&apos;t compared models.</p>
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

          <ReviewRecord skill={skill} />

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

      </div>

      {/* Outside the grid, because the label beside the README stays in view to the end of it and would cover the prints. */}
      <section aria-labelledby="related" className="wrap pt-10">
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
    </>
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

const AGENT_STATUS: Record<AgentStatus, { word: string; className: string }> = {
  tested: { word: "Tested", className: "text-ok" },
  partly: { word: "Partly tested", className: "text-label" },
  documented: { word: "Documented, not tested", className: "text-ink" },
  untested: { word: "Not tested", className: "text-soft" },
};

function AgentRow({ skill, agent }: { skill: Skill; agent: (typeof AGENTS)[number] }) {
  const { status, on, text } = agentStatus(skill, agent.id);
  const { word, className } = AGENT_STATUS[status];
  return (
    <li className="grid gap-x-6 border-t border-line py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <span className="font-semibold">{agent.label}</span>
      <div className="text-soft">
        <p className={`font-semibold ${className}`}>{word}</p>
        {text && on && (
          <p>
            {text} Checked {formatDate(on)}.
          </p>
        )}
        {agent.docs && (
          <p>
            <a href={agent.docs} className="text-link">
              Its documentation
            </a>{" "}
            names the folder <code>{agent.folder}</code>. Read {formatDate(AGENTS_READ_ON)}.
          </p>
        )}
        {agent.note && <p>{agent.note}</p>}
      </div>
    </li>
  );
}

/**
 * What was looked at, when, and by whom, for one exact version. Every line is a separate fact, so that none of them
 * stands in for another. docs/review-record.md says where each one comes from.
 */
function ReviewRecord({ skill }: { skill: Skill }) {
  const pack = skill.package;
  const origin = skill.upstream;
  const reader = readerOf(skill);
  const [source, ...checks] = pack?.checks ?? [];
  return (
    <section aria-labelledby="review">
      <h2 id="review" className="font-display text-2xl">
        Review record
      </h2>
      <p className="mt-2 mb-4 max-w-[62ch] text-soft">
        What was looked at, when and by whom. It is about version {skill.version} and no other. Passing one part says
        nothing about the others.
      </p>
      <div className="space-y-6 rounded-lg bg-panel p-5 sm:p-6">
        {source && (
          <Fact good title={skill.origin === "original" ? "Source: written for this site" : "Source: copied unchanged"} about={`Version ${skill.version}`}>
            <dl>
              <Row name="Where it's from">{source.detail}</Row>
              {origin ? (
                <>
                  <Row name="Commit we checked">
                    <a href={`https://github.com/${origin.repo}/tree/${origin.commit}/${origin.path}`} className="text-link">
                      <code>{origin.commit}</code>
                    </a>
                    <span className="mt-1 block">From {formatDate(origin.date)}. The link opens the same files at the author&apos;s.</span>
                  </Row>
                  <Row name="Since then" id="upstream">
                    <UpstreamCheck skill={skill} />
                  </Row>
                </>
              ) : (
                <Row name="Since then">This site is where it&apos;s published, so there is no other source to compare it with.</Row>
              )}
            </dl>
          </Fact>
        )}

        <Fact
          good={pack !== null}
          title={pack ? "Files: automatic checks passed" : "Not checked yet"}
          about={pack ? `Version ${skill.version}, checked ${formatDate(pack.checkedOn)}` : `Version ${skill.version}`}
        >
          {pack && (
            <dl>
              <Row name="What was read">
                {pack.files.length === 2 ? "Both files" : `All ${pack.files.length} files`} in the package, by{" "}
                <a href={`${REPO_URL}/blob/main/scripts/pack-skills.mjs`} className="text-link">
                  a script
                </a>{" "}
                that looks for the patterns below.
              </Row>
              {checks.map((check) => (
                <Row key={check.name} name={check.name}>
                  {check.detail}
                </Row>
              ))}
              <Row name="Fingerprint">
                <code>{pack.sha256}</code>
                <span className="mt-1 block">SHA-256 of {pack.file}, {formatSize(pack.bytes)}. The install command compares it for you.</span>
              </Row>
            </dl>
          )}
        </Fact>

        {pack && <InstructionsFact skill={skill} pack={pack} />}

        <Fact
          good={reader !== undefined}
          title={reader ? "Person: read by somebody" : "Person: nobody has read it yet"}
          about={reader ? `${reader.name}, ${formatDate(reader.on)}` : `Version ${skill.version}`}
        >
          <p>
            {reader
              ? "They read every file in this exact package with safety in mind."
              : "No person has gone through these files with safety in mind. Everything above was done by a script."}
          </p>
        </Fact>

        <Fact
          good={isTried(skill)}
          title={isTried(skill) ? "Use: tried by a Claude agent" : "Use: this version hasn't been tried"}
          about={skill.tried ? `Version ${skill.tried.version}, ${formatDate(skill.tried.on)}` : `Version ${skill.version}`}
        >
          {skill.tried && <p>{skill.tried.text}</p>}
        </Fact>
      </div>
      {pack && (
        <p className="mt-3 max-w-[68ch]">
          What you install doesn&apos;t change by itself. The command always gets this one package from this site and stops if the
          fingerprint is different. {origin && "When the author changes the skill, the new version isn't offered here until it has been checked too."}
        </p>
      )}
      <p className="mt-3 max-w-[68ch] text-soft">
        The automatic checks look for known patterns. They aren&apos;t antivirus or a security audit. The fingerprint shows that your download is
        the file we checked, not who wrote it or that it is harmless, and the package isn&apos;t signed by its publisher.
        An agent can still misread instructions, so watch what it does the first time.
      </p>
    </section>
  );
}

const KINDS: Record<Asked["kind"], string> = {
  command: "Command",
  website: "Website",
  app: "App or tool",
  read: "Reads",
  write: "Writes",
  skill: "Other skill",
  install: "Installs",
  wording: "Wording",
};

/** What the text asks an agent to do, next to what the label says. Open questions are shown, not settled. */
function InstructionsFact({ skill, pack }: { skill: Skill; pack: Package }) {
  const open = openQuestions(skill);
  const named = pack.instructions.asked.filter((item) => item.clear);
  const { files } = pack.instructions;
  const base = skill.upstream
    ? `https://github.com/${skill.upstream.repo}/blob/${skill.upstream.commit}/${skill.upstream.path}`
    : `${REPO_URL}/blob/main/skills/${skill.slug}`;
  const item = (asked: Asked) => (
    <li key={`${asked.kind} ${asked.what}`} className="border-t border-line py-2">
      <p>
        <span className="font-semibold text-ink">{KINDS[asked.kind]}:</span> <code className="[overflow-wrap:anywhere]">{asked.what}</code>
      </p>
      <p>
        {asked.why}{" "}
        <a href={`${base}/${asked.file}?plain=1#L${asked.line}`} className="text-link">
          {asked.file}, line {asked.line}
        </a>
      </p>
    </li>
  );
  return (
    <Fact
      good={open.length === 0}
      title={open.length === 0 ? "Instructions: nothing beyond the label found" : `Instructions: ${open.length} ${open.length === 1 ? "point" : "points"} for a person to look at`}
      about={`Version ${skill.version}, read by a script ${formatDate(pack.checkedOn)}`}
    >
      <p>
        An agent follows text as readily as code. The script went through {files.length === 1 ? files[0] : `${files.length} text files`} for
        commands, websites, files, connected apps and other skills, and compared them with the yellow label. It knows typical
        wording, so a request in other words can get past it. This isn&apos;t a security audit.
      </p>
      {open.length > 0 && (
        <ul aria-label="For a person to look at" className="mt-3">
          {open.map(item)}
        </ul>
      )}
      {named.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer py-1 font-semibold text-ink">
            {named.length} {named.length === 1 ? "request" : "requests"} that the label covers
          </summary>
          <ul className="mt-1">{named.map(item)}</ul>
        </details>
      ) : (
        open.length === 0 && <p className="mt-2">It found no such request in the text.</p>
      )}
    </Fact>
  );
}

function Row({ name, id, children }: { name: string; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className="grid scroll-mt-24 gap-x-6 border-t border-line py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <dt className="font-semibold text-ink">{name}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere]">{children}</dd>
    </div>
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
