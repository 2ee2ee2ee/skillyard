"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/skill";
import type { Skill } from "@/lib/types";
import { type Comparison, type UpstreamState, comparisonFor, describeChanges, isLate, loadComparisons } from "@/lib/upstream";

function useUpstream(skill: Skill): { state: UpstreamState; entry: Comparison | null } {
  const [found, setFound] = useState<{ state: UpstreamState; entry: Comparison | null }>({ state: "loading", entry: null });
  useEffect(() => {
    let current = true;
    const show = (file: unknown) => {
      if (!current) return;
      const entry = comparisonFor(skill, file);
      setFound({ state: entry?.state ?? "unknown", entry });
    };
    loadComparisons().then(show, () => show(null));
    return () => {
      current = false;
    };
  }, [skill]);
  return found;
}

/** Next to the name, and only when there is something newer that nobody has looked at. */
export function UpstreamFlag({ skill }: { skill: Skill }) {
  const { state } = useUpstream(skill);
  if (state !== "changed" && state !== "gone") return null;
  return (
    <a href="#upstream" className="text-link whitespace-nowrap text-label">
      {state === "changed" ? "Newer version not reviewed" : "No longer at its source"}
    </a>
  );
}

const day = (iso: string) => formatDate(iso.slice(0, 10));

/** What the daily comparison with the author's own files found. It never changes what the checks say about our copy. */
export function UpstreamCheck({ skill }: { skill: Skill }) {
  const { state, entry } = useUpstream(skill);
  const origin = skill.upstream!;
  const latest = (
    <a href={`https://github.com/${origin.repo}/tree/HEAD/${origin.path}`} className="text-link">
      the author&apos;s latest files
    </a>
  );

  if (state === "loading") return <p>Looking up the last comparison.</p>;
  if (!entry) return <p>The last result isn&apos;t available, so there may be a newer version. You can look at {latest} yourself.</p>;

  return (
    <div className="space-y-2">
      {state === "same" && <p>The author hasn&apos;t changed it since the version we checked.</p>}
      {state === "changed" && (
        <>
          <p className="font-semibold text-label">The author has a newer version, and it hasn&apos;t been reviewed.</p>
          <p>
            {describeChanges(entry)}, last on {day(entry.latest!.date)}.{" "}
            <a href={`https://github.com/${origin.repo}/commits/${entry.latest!.commit}/${origin.path}`} className="text-link">
              See the author&apos;s changes
            </a>
            . The install command still gets the version we checked, and that result still stands for it.
          </p>
          {entry.files && entry.files.length > 0 && (
            <ul aria-label="Files that differ">
              {entry.files.map((file) => (
                <li key={file.path}>
                  <code className="[overflow-wrap:anywhere]">{file.path}</code> {file.how}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {state === "gone" && (
        <>
          <p className="font-semibold text-label">The author no longer has this skill in the same place.</p>
          <p>We don&apos;t know why. The install command still gets the version we checked.</p>
        </>
      )}
      <p>
        Compared {day(entry.comparedAt)}
        {entry.noticed && `, first noticed ${day(entry.noticed)}`}.{" "}
        {isLate(entry, new Date()) ? "It should be compared every day, so this result is old and there may be a newer version." : "A script does this every day."}
      </p>
    </div>
  );
}
