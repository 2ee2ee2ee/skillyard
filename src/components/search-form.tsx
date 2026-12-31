"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NO_FILTERS, toQuery } from "@/lib/search";

export function SearchForm() {
  const router = useRouter();
  const [q, setQ] = useState("");

  return (
    <form
      role="search"
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const query = toQuery({ ...NO_FILTERS, q });
        router.push(query ? `/skills?${query}` : "/skills");
      }}
    >
      <label htmlFor="home-search" className="sr-only">
        Search skills
      </label>
      <div className="relative min-w-0 flex-1">
        <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft" />
        <input
          id="home-search"
          name="q"
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="What should it do?"
          className="field min-h-13 pl-11"
        />
      </div>
      <button type="submit" className="btn btn-main min-h-13">
        <span>
          Search<span className="max-sm:sr-only"> skills</span>
        </span>
      </button>
    </form>
  );
}
