"use client";

import { Bookmark } from "lucide-react";
import { toggleSaved, useSaved } from "@/lib/remembered";
import type { Skill } from "@/lib/types";

export function SaveButton({ skill, wide = false }: { skill: Pick<Skill, "slug" | "name">; wide?: boolean }) {
  const saved = useSaved().includes(skill.slug);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={wide ? undefined : `Save ${skill.name}`}
      title={wide ? undefined : saved ? "Remove from saved" : "Save"}
      onClick={() => toggleSaved(skill.slug)}
      className={wide ? "btn btn-quiet" : "relative z-10 -m-2 shrink-0 rounded-md p-2 hover:bg-raised"}
    >
      <Bookmark size={wide ? 18 : 21} aria-hidden="true" className={saved ? "fill-label text-label" : ""} />
      {wide && (saved ? "Saved" : "Save")}
    </button>
  );
}
