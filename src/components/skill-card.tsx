import { Download } from "lucide-react";
import Link from "next/link";
import { AccessStrip } from "@/components/access-strip";
import { Rating } from "@/components/rating";
import { VerifiedBadge } from "@/components/verified-badge";
import { platformInfo } from "@/data/reference";
import { currentVersion, formatCount, formatPrice, isVerified } from "@/lib/skill";
import type { Skill } from "@/lib/types";

/** `preview` shows the card without links, for a skill that isn't listed yet. */
export function SkillCard({ skill, preview = false }: { skill: Skill; preview?: boolean }) {
  return (
    <article className="relative flex h-full flex-col gap-4 rounded-lg bg-panel p-5 has-[h3_a:hover]:bg-raised">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl">
            {preview ? (
              skill.name
            ) : (
              // The link's ::after covers the card, so the whole card can be pressed.
              <Link href={`/skills/${skill.slug}`} className="after:absolute after:inset-0 after:rounded-lg">
                {skill.name}
              </Link>
            )}
          </h3>
          <span className="shrink-0 font-semibold">{formatPrice(skill.price)}</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-soft">
          {skill.author.name}
          {isVerified(skill) ? <VerifiedBadge /> : <span>{skill.scan.status === "pending" ? "Scan pending" : "Not verified"}</span>}
        </p>
      </div>

      <p>{skill.summary}</p>

      <AccessStrip permissions={skill.permissions} />

      <dl className="mt-auto space-y-1 text-sm text-soft">
        <div className="flex gap-2">
          <dt className="shrink-0">Works with</dt>
          <dd className="text-ink">{skill.worksWith.map((id) => platformInfo(id).label).join(", ")}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0">License</dt>
          <dd className="text-ink">{skill.license}</dd>
        </div>
      </dl>

      {skill.tags.length > 0 && (
        <ul aria-label="Tags" className="flex flex-wrap gap-1.5 text-sm">
          {skill.tags.map((tag) => (
            <li key={tag} className="rounded-[3px] border border-line px-2 py-0.5 text-soft">
              {tag}
            </li>
          ))}
        </ul>
      )}

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-sm">
        {preview ? (
          <span className="text-soft">No ratings yet</span>
        ) : (
          <>
            <Rating value={skill.rating} />
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Download size={15} aria-hidden="true" />
              {formatCount(skill.downloads)}
              <span className="sr-only"> downloads</span>
            </span>
          </>
        )}
        <span className="ml-auto whitespace-nowrap text-soft">Version {currentVersion(skill)}</span>
      </p>
    </article>
  );
}

export function SkillGrid({ skills }: { skills: Skill[] }) {
  return (
    <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr))]">
      {skills.map((skill) => (
        <li key={skill.slug} className="min-w-0">
          <SkillCard skill={skill} />
        </li>
      ))}
    </ul>
  );
}
