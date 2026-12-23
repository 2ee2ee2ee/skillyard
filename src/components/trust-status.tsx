import { BadgeCheck } from "lucide-react";
import { isVerified } from "@/lib/skill";
import type { Skill } from "@/lib/types";

/** Verified, or plainly not. Shown wherever a skill is introduced. */
export function TrustStatus({ skill, onPaper = false }: { skill: Skill; onPaper?: boolean }) {
  if (isVerified(skill)) {
    return (
      <span className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${onPaper ? "text-[#1c6b4b]" : "text-ok"}`}>
        <BadgeCheck size={17} aria-hidden="true" />
        Verified
      </span>
    );
  }
  return (
    <span className={`font-semibold whitespace-nowrap ${onPaper ? "text-[#a8320f]" : "text-alert"}`}>
      {skill.scan.status === "pending" ? "Scan pending" : "Not verified"}
    </span>
  );
}
