import { CATEGORIES, PLATFORMS, categoryInfo, platformInfo } from "@/data/reference";
import type { CategoryId, PlatformId, Skill } from "@/lib/types";
import { isVerified, lastUpdated } from "@/lib/skill";

export const SORTS = [
  { id: "popular", label: "Most downloaded" },
  { id: "rating", label: "Highest rated" },
  { id: "updated", label: "Recently updated" },
  { id: "name", label: "Name, A to Z" },
] as const;

export type SortId = (typeof SORTS)[number]["id"];
export type PriceFilter = "any" | "free" | "paid";

export interface Filters {
  q: string;
  worksWith: PlatformId[];
  categories: CategoryId[];
  price: PriceFilter;
  verifiedOnly: boolean;
  sort: SortId;
}

export const NO_FILTERS: Filters = {
  q: "",
  worksWith: [],
  categories: [],
  price: "any",
  verifiedOnly: false,
  sort: "popular",
};

const haystack = (skill: Skill) =>
  [
    skill.name,
    skill.slug,
    skill.summary,
    skill.author.name,
    skill.author.handle,
    categoryInfo(skill.category).label,
    ...skill.tags,
    ...skill.worksWith.map((id) => platformInfo(id).label),
  ]
    .join(" ")
    .toLowerCase();

const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);

/** Options within one group widen the results; separate groups narrow them. */
export function matches(skill: Skill, f: Filters) {
  const text = haystack(skill);
  return (
    words(f.q).every((word) => text.includes(word)) &&
    (f.worksWith.length === 0 || f.worksWith.some((id) => skill.worksWith.includes(id))) &&
    (f.categories.length === 0 || f.categories.includes(skill.category)) &&
    (f.price === "any" || (f.price === "free") === (skill.price === 0)) &&
    (!f.verifiedOnly || isVerified(skill))
  );
}

const compare: Record<SortId, (a: Skill, b: Skill) => number> = {
  popular: (a, b) => b.downloads - a.downloads,
  rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  updated: (a, b) => lastUpdated(b).localeCompare(lastUpdated(a)),
  name: (a, b) => a.name.localeCompare(b.name),
};

export const filterSkills = (skills: Skill[], f: Filters) =>
  skills.filter((skill) => matches(skill, f)).sort(compare[f.sort]);

/** How many results each option would give, with the other groups left as they are. */
export function countOptions(skills: Skill[], f: Filters) {
  const forWorks = skills.filter((s) => matches(s, { ...f, worksWith: [] }));
  const forCategory = skills.filter((s) => matches(s, { ...f, categories: [] }));
  return {
    worksWith: Object.fromEntries(
      PLATFORMS.map((p) => [p.id, forWorks.filter((s) => s.worksWith.includes(p.id)).length]),
    ) as Record<PlatformId, number>,
    categories: Object.fromEntries(
      CATEGORIES.map((c) => [c.id, forCategory.filter((s) => s.category === c.id).length]),
    ) as Record<CategoryId, number>,
  };
}

export const activeFilterCount = (f: Filters) =>
  f.worksWith.length + f.categories.length + (f.price === "any" ? 0 : 1) + (f.verifiedOnly ? 1 : 0);

const pick = <T extends string>(raw: string | null, allowed: readonly { id: T }[]): T[] => {
  const wanted = (raw ?? "").split(",");
  return allowed.map((option) => option.id).filter((id) => wanted.includes(id));
};

/** Unknown values in the address are ignored, so an old or mistyped link still opens. */
export function parseFilters(params: URLSearchParams): Filters {
  const price = params.get("price");
  return {
    q: params.get("q") ?? "",
    worksWith: pick(params.get("works"), PLATFORMS),
    categories: pick(params.get("category"), CATEGORIES),
    price: price === "free" || price === "paid" ? price : "any",
    verifiedOnly: params.get("verified") === "1",
    sort: pick(params.get("sort"), SORTS)[0] ?? "popular",
  };
}

export function toQuery(f: Filters) {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q);
  if (f.worksWith.length) params.set("works", f.worksWith.join(","));
  if (f.categories.length) params.set("category", f.categories.join(","));
  if (f.price !== "any") params.set("price", f.price);
  if (f.verifiedOnly) params.set("verified", "1");
  if (f.sort !== "popular") params.set("sort", f.sort);
  return params.toString().replaceAll("%2C", ",");
}
