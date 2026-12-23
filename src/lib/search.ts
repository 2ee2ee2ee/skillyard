import { CATEGORIES, PERMISSIONS, PLATFORMS, categoryInfo, permissionInfo, platformInfo } from "@/data/reference";
import type { CategoryId, PermissionId, PlatformId, Skill } from "@/lib/types";
import { examplePrompt, isVerified, lastUpdated, outputs } from "@/lib/skill";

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
  /** Access the reader has crossed out. Skills that ask for any of it are left out. */
  avoid: PermissionId[];
  savedOnly: boolean;
  sort: SortId;
}

export const NO_FILTERS: Filters = {
  q: "",
  worksWith: [],
  categories: [],
  price: "any",
  verifiedOnly: false,
  avoid: [],
  savedOnly: false,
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
    skill.license,
    examplePrompt(skill),
    ...outputs(skill),
    ...skill.tags,
    ...skill.worksWith.map((id) => platformInfo(id).label),
  ]
    .join(" ")
    .toLowerCase();

const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);

const ofKind = (ids: PlatformId[], kind: "agent" | "model") => ids.filter((id) => platformInfo(id).kind === kind);

/**
 * Options within one group widen the results; separate groups narrow them. Agents and
 * models are separate groups: Codex CLI plus GPT means a skill that works with both.
 */
export function matches(skill: Skill, f: Filters, saved: readonly string[] = []) {
  const text = haystack(skill);
  const fits = (ids: PlatformId[]) => ids.length === 0 || ids.some((id) => skill.worksWith.includes(id));
  return (
    words(f.q).every((word) => text.includes(word)) &&
    fits(ofKind(f.worksWith, "agent")) &&
    fits(ofKind(f.worksWith, "model")) &&
    (f.categories.length === 0 || f.categories.includes(skill.category)) &&
    (f.price === "any" || (f.price === "free") === (skill.price === 0)) &&
    (!f.verifiedOnly || isVerified(skill)) &&
    !skill.permissions.some((permission) => f.avoid.includes(permission.id)) &&
    (!f.savedOnly || saved.includes(skill.slug))
  );
}

const compare: Record<SortId, (a: Skill, b: Skill) => number> = {
  popular: (a, b) => b.downloads - a.downloads,
  rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  updated: (a, b) => lastUpdated(b).localeCompare(lastUpdated(a)),
  name: (a, b) => a.name.localeCompare(b.name),
};

export const filterSkills = (skills: Skill[], f: Filters, saved?: readonly string[]) =>
  skills.filter((skill) => matches(skill, f, saved)).sort(compare[f.sort]);

/** How many results each option would give, with the other groups left as they are. */
export function countOptions(skills: Skill[], f: Filters, saved?: readonly string[]) {
  const count = (change: Partial<Filters>) => skills.filter((s) => matches(s, { ...f, ...change }, saved)).length;
  return {
    worksWith: Object.fromEntries(
      PLATFORMS.map((p) => [
        p.id,
        count({ worksWith: [...ofKind(f.worksWith, p.kind === "agent" ? "model" : "agent"), p.id] }),
      ]),
    ) as Record<PlatformId, number>,
    categories: Object.fromEntries(CATEGORIES.map((c) => [c.id, count({ categories: [c.id] })])) as Record<
      CategoryId,
      number
    >,
    allCategories: count({ categories: [] }),
  };
}

export interface ActiveFilter {
  key: string;
  label: string;
  /** Applying this takes the filter off. */
  without: Partial<Filters>;
}

const drop = <T,>(list: T[], item: T) => list.filter((other) => other !== item);

/** Everything that narrows the list, apart from the category, which has its own row. */
export const activeFilters = (f: Filters): ActiveFilter[] => [
  ...f.avoid.map((id) => ({ key: id, label: permissionInfo(id).without, without: { avoid: drop(f.avoid, id) } })),
  ...f.worksWith.map((id) => ({
    key: id,
    label: platformInfo(id).label,
    without: { worksWith: drop(f.worksWith, id) },
  })),
  ...(f.price === "any" ? [] : [{ key: "price", label: f.price === "free" ? "Free" : "Paid", without: { price: "any" as const } }]),
  ...(f.verifiedOnly ? [{ key: "verified", label: "Verified only", without: { verifiedOnly: false } }] : []),
];

/** For an empty list: the single things to give up that would bring results back, best first. */
export function waysBack(skills: Skill[], f: Filters, saved?: readonly string[]) {
  const options: ActiveFilter[] = [
    ...activeFilters(f),
    ...f.categories.map((id) => ({ key: id, label: categoryInfo(id).label, without: { categories: [] } })),
    ...(f.q.trim() ? [{ key: "q", label: `“${f.q.trim()}”`, without: { q: "" } }] : []),
  ];
  return options
    .map((option) => ({ ...option, count: filterSkills(skills, { ...f, ...option.without }, saved).length }))
    .filter((option) => option.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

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
    avoid: pick(params.get("avoid"), PERMISSIONS),
    savedOnly: params.get("saved") === "1",
    sort: pick(params.get("sort"), SORTS)[0] ?? "popular",
  };
}

export function toQuery(f: Filters) {
  const params = new URLSearchParams();
  if (f.savedOnly) params.set("saved", "1");
  if (f.q.trim()) params.set("q", f.q);
  if (f.categories.length) params.set("category", f.categories.join(","));
  if (f.avoid.length) params.set("avoid", f.avoid.join(","));
  if (f.worksWith.length) params.set("works", f.worksWith.join(","));
  if (f.price !== "any") params.set("price", f.price);
  if (f.verifiedOnly) params.set("verified", "1");
  if (f.sort !== "popular") params.set("sort", f.sort);
  return params.toString().replaceAll("%2C", ",");
}

export const directoryLink = (change: Partial<Filters>) => {
  const query = toQuery({ ...NO_FILTERS, ...change });
  return query ? `/skills?${query}` : "/skills";
};
