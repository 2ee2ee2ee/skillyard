"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { YARD } from "@/art/prints";
import { AccessToggles } from "@/components/access-toggles";
import { Hung, SkillPrint } from "@/components/print";
import { useSwing } from "@/components/use-swing";
import { directoryLink } from "@/lib/search";
import type { PermissionId, Skill } from "@/lib/types";

type Pinned = Pick<Skill, "slug" | "name" | "category"> & { access: PermissionId[] };

const PER_LINE = 6;
// Uneven on purpose: nobody hangs prints with a ruler.
const TILT = [-3, 2, -1, 4, -2, 1, 3, -4, 1, -2, 3, -1, 2, -3, 4, 1, -2, 3];

/** Every skill's print on a drying line. Crossing out a kind of access drops the prints that need it. */
export function DryingYard({ skills }: { skills: Pinned[] }) {
  const [avoid, setAvoid] = useState<PermissionId[]>([]);
  const yard = useRef<HTMLDivElement>(null);
  useSwing(yard, avoid);
  const stays = (skill: Pinned) => !skill.access.some((id) => avoid.includes(id));
  const left = skills.filter(stays).length;
  const lines = Array.from({ length: Math.ceil(skills.length / PER_LINE) }, (_, i) =>
    skills.slice(i * PER_LINE, (i + 1) * PER_LINE),
  );

  return (
    <section aria-label="All skills">
      <div className="wrap grid gap-x-10 gap-y-4 pb-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="max-w-3xl">
          <p id="cross-out" className="mb-2.5 text-lg">
            Cross out what a skill must not do.
          </p>
          <AccessToggles avoid={avoid} onChange={setAvoid} labelledBy="cross-out" />
        </div>
        <div className="flex items-center justify-between gap-x-5">
          <p role="status" className="font-display text-base sm:text-xl">
            {left} of {skills.length} still hanging
          </p>
          <Link href={directoryLink({ avoid })} className="btn btn-main">
            {avoid.length ? `Browse ${left}` : "Browse all"}
          </Link>
        </div>
      </div>

      <div ref={yard} className="yard">
        <svg viewBox="0 0 120 120" aria-hidden="true" className="yard-moon">
          <path d={YARD.moon} fill="#3b7f86" />
        </svg>
        <svg
          viewBox="0 0 1440 480"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
          className="yard-scene"
        >
          <path d={YARD.far} fill="#1d5660" />
          <path d={YARD.near} fill="#174751" />
          <path d={YARD.fence} fill="#0b272c" />
        </svg>
        {/* Two lines on a wide screen. On a phone they join into one that slides sideways. */}
        <div className="lines">
          {lines.map((line, row) => (
            <div key={row} className="line">
              <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" className="rope">
                <path d="M0 0Q500 200 1000 0" />
              </svg>
              <ul>
                {line.map((skill, i) => {
                  const t = (i + 0.5) / PER_LINE;
                  const n = row * PER_LINE + i;
                  const up = stays(skill);
                  return (
                    <li
                      key={skill.slug}
                      data-fallen={!up}
                      style={
                        {
                          "--drop": 4 * t * (1 - t),
                          "--tilt": `${TILT[n % TILT.length]}deg`,
                        } as React.CSSProperties
                      }
                    >
                      <Link href={`/skills/${skill.slug}`} aria-hidden={!up} tabIndex={up ? undefined : -1}>
                        <Hung>
                          <div className="aspect-square">
                            <SkillPrint skill={skill} />
                          </div>
                          <span className="caption">{skill.name}</span>
                        </Hung>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
