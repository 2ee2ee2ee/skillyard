"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AccessToggles } from "@/components/access-toggles";
import { CutOut } from "@/components/print";
import { SkillShelf } from "@/components/skill-shelf";
import { CATEGORIES, PLATFORMS } from "@/data/reference";
import { rememberAgent, useSaved } from "@/lib/remembered";
import {
  type Filters,
  NO_FILTERS,
  type PriceFilter,
  SORTS,
  type SortId,
  activeFilters,
  countOptions,
  filterSkills,
  waysBack,
} from "@/lib/search";
import type { CategoryId, PlatformId, Skill } from "@/lib/types";
import { useFilters } from "@/lib/use-filters";

const PRICES: { id: PriceFilter; label: string }[] = [
  { id: "any", label: "Free and paid" },
  { id: "free", label: "Free" },
  { id: "paid", label: "Paid" },
];

const amount = (n: number) => `${n} ${n === 1 ? "skill" : "skills"}`;

export function Directory({ skills }: { skills: Skill[] }) {
  const [filters, update] = useFilters();
  const saved = useSaved();
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const results = filterSkills(skills, filters, saved);
  const counts = countOptions(skills, filters, saved);
  const active = activeFilters(filters);
  const clear = () => update({ ...NO_FILTERS, savedOnly: filters.savedOnly, sort: filters.sort });

  // "/" jumps to the search box, unless something is being typed or a dialog is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest?.("input, textarea, select, dialog")) return;
      event.preventDefault();
      search.current?.focus();
      search.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <h1 className="font-display text-3xl sm:text-5xl">{filters.savedOnly ? "Saved skills" : "Browse skills"}</h1>

      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <label htmlFor="skill-search" className="sr-only">
            Search skills
          </label>
          <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft" />
          <input
            ref={search}
            id="skill-search"
            type="search"
            value={filters.q}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Search by task, name or publisher"
            className="field pr-12 pl-11"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-line px-2 text-soft md:block">
            /
          </kbd>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            className="btn btn-quiet shrink-0"
            aria-expanded={open}
            aria-controls="filters"
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            Filters{active.length > 0 && ` (${active.length})`}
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

      <Categories
        chosen={filters.categories}
        counts={counts.categories}
        all={counts.allCategories}
        onChange={(categories) => update({ categories })}
      />

      {/* On a phone the cross-out row waits behind Filters, so results stay on the first screen. */}
      <div id="filters" className={`mt-5 ${open ? "block" : "hidden md:block"}`}>
        <p id="avoid" className="mb-2 text-soft">
          Cross out what a skill must not do
        </p>
        <div className="max-w-3xl">
          <AccessToggles avoid={filters.avoid} onChange={(avoid) => update({ avoid })} labelledBy="avoid" />
        </div>
        {open && (
          <div className="mt-6 grid gap-x-8 gap-y-6 rounded-lg bg-panel p-5 sm:grid-cols-2 lg:grid-cols-4">
            <PlatformChoices kind="agent" legend="Agent" filters={filters} counts={counts.worksWith} update={update} />
            <PlatformChoices kind="model" legend="Model" filters={filters} counts={counts.worksWith} update={update} />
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
              <legend className="mb-1 font-bold">Trust</legend>
              <Choice
                label="Verified only"
                checked={filters.verifiedOnly}
                onChange={() => update({ verifiedOnly: !filters.verifiedOnly })}
              />
            </fieldset>
            <button type="button" className="btn btn-main sm:col-span-2 lg:col-span-4 lg:justify-self-start" onClick={() => setOpen(false)}>
              Show {amount(results.length)}
            </button>
          </div>
        )}
      </div>

      <section aria-label="Results" className="mt-7">
        <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
          <p role="status" className="font-display mr-2 text-xl">
            {amount(results.length)}
          </p>
          {active.map((filter) => (
            <button key={filter.key} type="button" className="chip" onClick={() => update(filter.without)}>
              {filter.label}
              <X size={16} aria-hidden="true" />
              <span className="sr-only">, remove</span>
            </button>
          ))}
          {(active.length > 1 || filters.q) && results.length > 0 && (
            <button type="button" className="text-link py-2" onClick={clear}>
              Clear all
            </button>
          )}
        </div>
        {results.length > 0 ? (
          <div className="mt-7">
            <SkillShelf skills={results} />
          </div>
        ) : filters.savedOnly && saved.length === 0 ? (
          <Empty title="Nothing saved yet">
            <p className="mt-2 max-w-[48ch] text-soft">
              Press the bookmark on any skill and it will wait for you here, in this browser.
            </p>
            <Link href="/skills" className="btn btn-main mt-5">
              Browse skills
            </Link>
          </Empty>
        ) : (
          <NoMatch options={waysBack(skills, filters, saved)} update={update} clear={clear} />
        )}
      </section>
    </>
  );
}

function Categories({
  chosen,
  counts,
  all,
  onChange,
}: {
  chosen: CategoryId[];
  counts: Record<CategoryId, number>;
  all: number;
  onChange: (categories: CategoryId[]) => void;
}) {
  const tabs = [{ id: null, label: "All", paper: "var(--color-ink)", count: all }, ...CATEGORIES.map((c) => ({ ...c, count: counts[c.id] }))];
  return (
    <div role="group" aria-label="Category" className="mt-5 grid grid-cols-4 gap-2 md:flex md:flex-wrap">
      {tabs.map((tab) => {
        const pressed = tab.id === null ? chosen.length === 0 : chosen.includes(tab.id);
        return (
          <button
            key={tab.label}
            type="button"
            aria-pressed={pressed}
            className="tab"
            style={{ "--paper": tab.paper } as React.CSSProperties}
            onClick={() => onChange(tab.id === null || pressed ? [] : [tab.id])}
          >
            {tab.label}
            <span className="tab-count">{tab.count}</span>
          </button>
        );
      })}
    </div>
  );
}

function PlatformChoices({
  kind,
  legend,
  filters,
  counts,
  update,
}: {
  kind: "agent" | "model";
  legend: string;
  filters: Filters;
  counts: Record<PlatformId, number>;
  update: (change: Partial<Filters>) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-bold">{legend}</legend>
      {PLATFORMS.filter((p) => p.kind === kind).map((p) => {
        const checked = filters.worksWith.includes(p.id);
        return (
          <Choice
            key={p.id}
            label={p.label}
            count={counts[p.id]}
            checked={checked}
            onChange={() => {
              // The install step then starts with this agent.
              if (kind === "agent" && !checked) rememberAgent(p.id);
              update({ worksWith: checked ? filters.worksWith.filter((id) => id !== p.id) : [...filters.worksWith, p.id] });
            }}
          />
        );
      })}
    </fieldset>
  );
}

function Empty({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 grid items-center gap-x-8 gap-y-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <CutOut name="blank" className="h-36 w-36 rotate-[24deg] sm:h-44 sm:w-44" />
      <div>
        <h2 className="font-display text-2xl">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function NoMatch({
  options,
  update,
  clear,
}: {
  options: ReturnType<typeof waysBack>;
  update: (change: Partial<Filters>) => void;
  clear: () => void;
}) {
  return (
    <Empty title="No skills match all of that">
      {options.length > 0 && (
        <>
          <p className="mt-2 text-soft">Give up one thing and some come back:</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {options.map((option) => (
              <li key={option.key}>
                <button type="button" className="chip" onClick={() => update(option.without)}>
                  Drop {option.label}, see {option.count}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="btn btn-main mt-5" onClick={clear}>
        Clear search and filters
      </button>
    </Empty>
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
