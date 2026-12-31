import { Download } from "lucide-react";
import Link from "next/link";
import { AccessStrip } from "@/components/access-strip";
import { Hung, SkillPrint } from "@/components/print";
import { Rating } from "@/components/rating";
import { SaveButton } from "@/components/save-button";
import { TrustStatus } from "@/components/trust-status";
import { platformInfo } from "@/data/reference";
import { currentVersion, formatCount, formatPrice } from "@/lib/skill";
import type { Skill } from "@/lib/types";

/** `preview` shows the card without links, for a skill that isn't listed yet. */
export function SkillCard({
  skill,
  preview = false,
  onQuickLook,
}: {
  skill: Skill;
  preview?: boolean;
  onQuickLook?: () => void;
}) {
  return (
    <article className="card">
      <Hung>
        <div className="aspect-square sm:aspect-[4/3]">
          <SkillPrint skill={skill} />
        </div>
      </Hung>

      <div className="card-intro">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg sm:text-xl">
              {preview ? (
                skill.name
              ) : (
                // The link's ::after covers the card, so the whole card can be pressed.
                <Link href={`/skills/${skill.slug}`} className="after:absolute after:inset-0">
                  {skill.name}
                </Link>
              )}
            </h3>
            {!preview && <SaveButton skill={skill} />}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-soft">
            {skill.author.name}
            <TrustStatus skill={skill} />
          </p>
        </div>

        <p>{skill.summary}</p>
      </div>

      <div className="card-facts">
        <AccessStrip permissions={skill.permissions} />
        <dl className="facts">
          <div>
            <dt>Works with</dt>
            <dd>{skill.worksWith.map((id) => platformInfo(id).label).join(", ")}</dd>
          </div>
          <div>
            <dt>License</dt>
            <dd>{skill.license}</dd>
          </div>
          <div>
            <dt>Version</dt>
            <dd>{currentVersion(skill)}</dd>
          </div>
          {skill.tags.length > 0 && (
            <div>
              <dt>Tags</dt>
              <dd>{skill.tags.join(", ")}</dd>
            </div>
          )}
        </dl>
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-bold">{formatPrice(skill.price)}</span>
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
          {onQuickLook && (
            <button
              type="button"
              onClick={onQuickLook}
              aria-label={`Quick look at ${skill.name}`}
              className="text-link relative z-10 -my-1 ml-auto py-2.5 font-semibold"
            >
              Quick look
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
