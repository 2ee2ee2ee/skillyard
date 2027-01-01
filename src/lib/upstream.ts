import type { Skill } from "@/lib/types";

/** One entry of upstream-status.json, which scripts/compare-upstream.mjs writes once a day. */
export interface Comparison {
  /** The commit we checked. An entry about another commit says nothing about this one. */
  pinned: string;
  head: string;
  comparedAt: string;
  state: "same" | "changed" | "gone";
  /** The day a difference was first seen. */
  noticed?: string;
  latest?: { commit: string; date: string };
  changes?: number;
  files?: { path: string; how: "added" | "changed" | "removed" }[];
}

export type UpstreamState = "loading" | "unknown" | "same" | "changed" | "gone";

/** It is compared every day. After this many days without a result the page says so. */
const LATE_AFTER_DAYS = 3;

const isComparison = (value: unknown): value is Comparison => {
  const entry = value as Comparison | null;
  return (
    typeof entry === "object" &&
    entry !== null &&
    ["same", "changed", "gone"].includes(entry.state) &&
    !Number.isNaN(Date.parse(entry.comparedAt)) &&
    (entry.state !== "changed" || /^[0-9a-f]{40}$/.test(entry.latest?.commit ?? ""))
  );
};

/** The comparison for the commit that is listed, or null when there is none. */
export function comparisonFor(skill: Skill, file: unknown): Comparison | null {
  const entry = (file as { skills?: Record<string, unknown> } | null)?.skills?.[skill.slug];
  return isComparison(entry) && entry.pinned === skill.upstream?.commit ? entry : null;
}

export const isLate = (entry: Comparison, now: Date) => now.getTime() - Date.parse(entry.comparedAt) > LATE_AFTER_DAYS * 86_400_000;

/** "2 files changed, 1 added" */
export function describeChanges(entry: Comparison) {
  const files = entry.files ?? [];
  // A few names may have been left out, and then only the total is certain.
  if (files.length !== entry.changes) return `${entry.changes} ${entry.changes === 1 ? "file differs" : "files differ"}`;
  const parts = (["changed", "added", "removed"] as const)
    .map((how) => ({ how, n: files.filter((file) => file.how === how).length }))
    .filter(({ n }) => n > 0);
  return parts.map(({ how, n }, i) => `${n}${i === 0 ? (n === 1 ? " file" : " files") : ""} ${how}`).join(", ");
}

let file: Promise<unknown> | null = null;

/** The same file serves every skill, so a visit asks for it once. A failure is not kept. */
export function loadComparisons(): Promise<unknown> {
  file ??= (async () => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/upstream-status.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`upstream-status.json: ${response.status}`);
    return response.json();
  })();
  file.catch(() => {
    file = null;
  });
  return file;
}
