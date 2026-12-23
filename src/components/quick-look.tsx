"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { PromptBlock } from "@/components/copy-block";
import { SkillPrint } from "@/components/print";
import { SaveButton } from "@/components/save-button";
import { SkillLabel } from "@/components/skill-label";
import { TrustStatus } from "@/components/trust-status";
import { currentVersion, examplePrompt, formatPrice, outputs } from "@/lib/skill";
import type { Skill } from "@/lib/types";

export function QuickLook({
  skills,
  slug,
  onChange,
}: {
  skills: Skill[];
  slug: string | null;
  onChange: (slug: string | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const index = skills.findIndex((skill) => skill.slug === slug);
  const skill = skills[index];
  const open = Boolean(skill);

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else if (dialog.current?.open) dialog.current.close();
  }, [open]);

  useEffect(() => {
    if (slug && dialog.current) dialog.current.scrollTop = 0;
  }, [slug]);

  const step = (by: number) => onChange(skills[(index + by + skills.length) % skills.length].slug);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="quick-look-title"
      onClose={() => onChange(null)}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      onKeyDown={(event) => {
        if (skills.length < 2) return;
        if (event.key === "ArrowRight") step(1);
        if (event.key === "ArrowLeft") step(-1);
      }}
      className="paper-sheet"
    >
      {skill && (
        <>
          <div className="sticky top-0 z-10 flex items-center gap-1 border-b border-label-line bg-paper px-3 py-2 sm:px-5">
            {skills.length > 1 && (
              <>
                <button type="button" aria-label="Previous skill" className="round" onClick={() => step(-1)}>
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next skill" className="round" onClick={() => step(1)}>
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
                <span className="text-paper-soft">
                  {index + 1} of {skills.length}
                </span>
              </>
            )}
            <button type="button" aria-label="Close" className="round ml-auto" onClick={() => dialog.current?.close()}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-x-8 gap-y-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4">
                <div className="aspect-square">
                  <SkillPrint skill={skill} />
                </div>
                <div>
                  <h2 id="quick-look-title" className="font-display text-2xl">
                    {skill.name}
                  </h2>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-paper-soft">
                    {skill.author.name}
                    <TrustStatus skill={skill} onPaper />
                  </p>
                  <p className="font-bold">{formatPrice(skill.price)}</p>
                </div>
              </div>
              <p className="mt-4">{skill.summary}</p>
              <h3 className="mt-5 mb-2 text-lg">Ask for it like this</h3>
              <PromptBlock prompt={examplePrompt(skill)} />
              <h3 className="mt-5 mb-2 text-lg">What you get</h3>
              <ul className="list-disc space-y-1.5 pl-5">
                {outputs(skill).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <SkillLabel
                title={<h3 className="text-lg">What it can touch</h3>}
                subtitle={`Version ${currentVersion(skill)}`}
                license={skill.license}
                permissions={skill.permissions}
              />
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={`/skills/${skill.slug}`} className="btn btn-ink">
                  Open skill page
                </Link>
                <SaveButton skill={skill} wide />
              </div>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
