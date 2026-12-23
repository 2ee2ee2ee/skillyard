import { CircleCheck, Clock, Download, KeyRound, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { InstallPanel } from "@/components/install-panel";
import { Readme } from "@/components/markdown";
import { Rating } from "@/components/rating";
import { ReportButton } from "@/components/report-button";
import { SkillLabel } from "@/components/skill-label";
import { VerifiedBadge } from "@/components/verified-badge";
import { PLATFORMS, categoryInfo } from "@/data/reference";
import { currentVersion, formatDate, formatPrice, isVerified, lastUpdated, scanChecks } from "@/lib/skill";
import type { Skill } from "@/lib/types";

const worksWith = (skill: Skill, kind: "agent" | "model") =>
  PLATFORMS.filter((p) => p.kind === kind && skill.worksWith.includes(p.id));

export function SkillDetail({ skill }: { skill: Skill }) {
  const agents = worksWith(skill, "agent");
  const models = worksWith(skill, "model");

  return (
    <div className="wrap grid items-start gap-x-14 gap-y-10 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[auto_1fr]">
      <header className="min-w-0">
        <p className="text-soft">
          <Link href={`/skills?category=${skill.category}`} className="text-link inline-block py-1">
            {categoryInfo(skill.category).label}
          </Link>
        </p>
        <h1 className="mt-1 text-[2rem] sm:text-5xl">{skill.name}</h1>
        <p className="mt-3 max-w-[56ch] text-lg">{skill.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>
            By{" "}
            <Link href={`/skills?q=${skill.author.handle}`} className="text-link">
              {skill.author.name}
            </Link>
          </span>
          {isVerified(skill) && <VerifiedBadge />}
          <Rating value={skill.rating} count={skill.ratingCount} />
          <span className="inline-flex items-center gap-1.5">
            <Download size={16} aria-hidden="true" />
            {skill.downloads.toLocaleString("en-CA")} downloads
          </span>
          <span className="font-semibold">{formatPrice(skill.price)}</span>
        </div>
      </header>

      {/* First in the page order, so phones show it before the README. */}
      <aside aria-label="License, permissions and install" className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <SkillLabel
          title={<h2 className="text-xl">What it can touch</h2>}
          subtitle={`Version ${currentVersion(skill)}, ${formatDate(lastUpdated(skill))}`}
          license={skill.license}
          permissions={skill.permissions}
          detailed
        >
          <InstallPanel key={skill.slug} skill={skill} />
        </SkillLabel>
        <div className="mt-4">
          <ReportButton skillName={skill.name} />
        </div>
      </aside>

      <div className="min-w-0 space-y-12 lg:col-start-1">
        <section aria-labelledby="readme">
          <h2 id="readme" className="mb-4 text-2xl">
            README
          </h2>
          <Readme>{skill.readme}</Readme>
        </section>

        <section aria-labelledby="works-with">
          <h2 id="works-with" className="mb-4 text-2xl">
            Works with
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-soft">Agents</dt>
              <dd>{agents.length ? agents.map((a) => a.label).join(", ") : "Not tied to one agent. It only needs a chat."}</dd>
            </div>
            <div>
              <dt className="text-soft">Models</dt>
              <dd>{models.map((m) => m.label).join(", ")}</dd>
            </div>
          </dl>
          <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-2">
            {skill.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/skills?q=${encodeURIComponent(tag)}`}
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
          <h2 id="changelog" className="mb-4 text-2xl">
            Changelog
          </h2>
          <ol className="space-y-6">
            {skill.changelog.map((release) => (
              <li key={release.version} className="grid gap-x-6 gap-y-1 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <div>
                  <h3 className="text-lg">{release.version}</h3>
                  <time dateTime={release.date} className="text-soft">
                    {formatDate(release.date)}
                  </time>
                </div>
                <ul className="list-disc space-y-1 pl-5 marker:text-edge">
                  {release.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

function SecuritySection({ skill }: { skill: Skill }) {
  const passed = skill.scan.status === "passed";
  return (
    <section aria-labelledby="security">
      <h2 id="security" className="mb-4 text-2xl">
        Security
      </h2>
      <div className="rounded-lg bg-panel p-5 sm:p-6">
        <h3 className={`flex items-center gap-2.5 text-lg ${passed ? "text-ok" : "text-label"}`}>
          {passed ? <CircleCheck size={22} aria-hidden="true" /> : <Clock size={22} aria-hidden="true" />}
          {passed ? "Malware scan passed" : "Malware scan pending"}
        </h3>
        <p className="mt-1 text-soft">
          Version {currentVersion(skill)}, {passed ? "scanned" : "queued"} {formatDate(skill.scan.date)}
        </p>
        {passed && (
          <dl className="mt-4">
            {scanChecks(skill).map((check) => (
              <div key={check.name} className="grid gap-x-6 border-t border-line py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-semibold">{check.name}</dt>
                <dd className="text-soft">{check.detail}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="space-y-2 border-t border-line pt-4">
          <TrustLine
            good={skill.signedBy !== null}
            text={skill.signedBy ? `Signed package, key ${skill.signedBy}` : "This package isn't signed"}
            signature
          />
          <TrustLine
            good={skill.author.verified}
            text={skill.author.verified ? "Publisher identity confirmed" : "Publisher identity not confirmed yet"}
          />
        </div>
      </div>
      <p className="mt-3 text-sm text-soft">Sample results. No real package has been scanned or signed.</p>
    </section>
  );
}

function TrustLine({ good, text, signature = false }: { good: boolean; text: string; signature?: boolean }) {
  const Icon = good ? (signature ? KeyRound : CircleCheck) : TriangleAlert;
  return (
    <p className="flex items-start gap-2.5">
      <Icon size={20} className={`mt-0.5 shrink-0 ${good ? "text-ok" : "text-label"}`} aria-hidden="true" />
      {text}
    </p>
  );
}
