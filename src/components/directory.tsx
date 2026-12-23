"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { SkillGrid } from "@/components/skill-card";
import { CATEGORIES, PLATFORMS } from "@/data/reference";
import {
  type Filters,
  NO_FILTERS,
  type PriceFilter,
  SORTS,
  type SortId,
  activeFilterCount,
  countOptions,
  filterSkills,
} from "@/lib/search";
import type { Skill } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const PRICES: { id: PriceFilter; label: string }[] = [
  { id: "any", label: "Free and paid" },
  { id: "free", label: "Free" },
  { id: "paid", label: "Paid" },
];

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

export function Directory({ skills }: { skills: Skill[] }) {
  const [filters, update] = useFilters();
  const [open, setOpen] = useState(false);
  const results = filterSkills(skills, filters);
  const active = activeFilterCount(filters);
  const clear = () => update({ ...NO_FILTERS, sort: filters.sort });

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <label htmlFor="skill-search" className="sr-only">
            Search skills
          </label>
          <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft" />
          <input
            id="skill-search"
            type="search"
            value={filters.q}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Search by name, tag or publisher"
            className="field pl-11"
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            className="btn btn-quiet shrink-0 lg:hidden"
            aria-expanded={open}
            aria-controls="filters"
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            Filters{active > 0 && ` (${active})`}
          </button>
          <label htmlFor="sort" className="sr-only">
            Sort by
          </label>
          <select
            id="sort"
            className="field min-w-0 flex-1 md:w-52 md:flex-none"
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value as SortId })}
          >
            {SORTS.map((sort) => (
              <option key={sort.id} value={sort.id}>
                {sort.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[14.5rem_minmax(0,1fr)]">
        <div id="filters" className={`${open ? "block" : "hidden"} rounded-lg border border-line p-5 lg:block lg:border-0 lg:p-0`}>
          <FilterControls skills={skills} filters={filters} update={update} />
          <button type="button" className="btn btn-main mt-5 w-full lg:hidden" onClick={() => setOpen(false)}>
            Show {results.length} {results.length === 1 ? "skill" : "skills"}
          </button>
        </div>

        <section aria-label="Results">
          <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p role="status">
              {results.length} {results.length === 1 ? "skill" : "skills"}
            </p>
            {(active > 0 || filters.q) && results.length > 0 && (
              <button type="button" className="text-link py-1" onClick={clear}>
                Clear search and filters
              </button>
            )}
          </div>
          {results.length > 0 ? (
            <SkillGrid skills={results} />
          ) : (
            <div className="rounded-lg border border-line p-6 sm:p-8">
              <h2 className="text-xl">No skills match all of that</h2>
              <p className="mt-2 max-w-[52ch] text-soft">
                {filters.q
                  ? "Try a shorter search, or remove a filter."
                  : "Remove a filter to widen the list."}
              </p>
              <button type="button" className="btn btn-main mt-5" onClick={clear}>
                Clear search and filters
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function FilterControls({
  skills,
  filters,
  update,
}: {
  skills: Skill[];
  filters: Filters;
  update: (change: Partial<Filters>) => void;
}) {
  const counts = countOptions(skills, filters);
  const platform = (kind: "agent" | "model") =>
    PLATFORMS.filter((p) => p.kind === kind).map((p) => (
      <Choice
        key={p.id}
        label={p.label}
        count={counts.worksWith[p.id]}
        checked={filters.worksWith.includes(p.id)}
        onChange={() => update({ worksWith: toggle(filters.worksWith, p.id) })}
      />
    ));

  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-1">
      <fieldset>
        <legend className="mb-1 font-bold">Trust</legend>
        <Choice
          label="Verified only"
          checked={filters.verifiedOnly}
          onChange={() => update({ verifiedOnly: !filters.verifiedOnly })}
        />
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-bold">Price</legend>
        {PRICES.map((price) => (
          <Choice
            key={price.id}
            type="radio"
            name="price"
            label={price.label}
            checked={filters.price === price.id}
            onChange={() => update({ price: price.id })}
          />
        ))}
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-bold">Agent</legend>
        {platform("agent")}
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-bold">Model</legend>
        {platform("model")}
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-bold">Category</legend>
        {CATEGORIES.map((category) => (
          <Choice
            key={category.id}
            label={category.label}
            count={counts.categories[category.id]}
            checked={filters.categories.includes(category.id)}
            onChange={() => update({ categories: toggle(filters.categories, category.id) })}
          />
        ))}
      </fieldset>
    </div>
  );
}

function Choice({
  label,
  count,
  type = "checkbox",
  ...input
}: {
  label: string;
  count?: number;
  type?: "checkbox" | "radio";
  name?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 lg:min-h-9">
      <input type={type} {...input} />
      {label}
      {count !== undefined && (
        <span className="ml-auto text-soft" aria-hidden="true">
          {count}
        </span>
      )}
    </label>
  );
}
