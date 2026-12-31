"use client";

import { useState } from "react";
import { QuickLook } from "@/components/quick-look";
import { SkillCard } from "@/components/skill-card";
import type { Skill } from "@/lib/types";

/** Skills hung in rows, with a quick look that can leaf through all of them. */
export function SkillShelf({ skills, className = "" }: { skills: Skill[]; className?: string }) {
  const [looking, setLooking] = useState<string | null>(null);
  return (
    <>
      <ul className={`shelf ${className}`}>
        {skills.map((skill) => (
          <li key={skill.slug}>
            <SkillCard skill={skill} onQuickLook={() => setLooking(skill.slug)} />
          </li>
        ))}
      </ul>
      <QuickLook skills={skills} slug={looking} onChange={setLooking} />
    </>
  );
}
