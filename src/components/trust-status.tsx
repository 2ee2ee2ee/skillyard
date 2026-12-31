import { BadgeCheck } from "lucide-react";
import { filesChecked, isTried } from "@/lib/skill";
import type { Skill } from "@/lib/types";

/**
 * Says that the files passed the checks, or plainly that nobody has looked. `full` adds the two other things we
 * know: where the skill comes from, and whether somebody has used this version. Each is said on its own.
 */
export function TrustStatus({ skill, onPaper = false, full = false }: { skill: Skill; onPaper?: boolean; full?: boolean }) {
  if (!filesChecked(skill)) {
    return <span className={`font-semibold whitespace-nowrap ${onPaper ? "text-[#a8320f]" : "text-alert"}`}>Not checked yet</span>;
  }
  return (
    <>
      {full && <span className="whitespace-nowrap">{skill.origin === "original" ? "Original" : "Copied unchanged"}</span>}
      <span className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${onPaper ? "text-[#1c6b4b]" : "text-ok"}`}>
        <BadgeCheck size={17} aria-hidden="true" />
        Files checked
      </span>
      {full && <span className="whitespace-nowrap">{isTried(skill) ? "Tried" : "This version not tried"}</span>}
    </>
  );
}
