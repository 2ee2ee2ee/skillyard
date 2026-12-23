"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { type Filters, parseFilters, toQuery } from "@/lib/search";

/**
 * Filters live in the address, so a filtered list can be shared or reloaded.
 * replaceState keeps the Back button for pages, not for every tick and keystroke.
 */
export function useFilters() {
  const params = useSearchParams();
  const query = params.toString();
  const [filters, setFilters] = useState<Filters>(() => parseFilters(params));

  // Follow address changes that didn't come from this page's own controls.
  useEffect(() => {
    // While someone types, an older address can arrive late. Applying it would undo their last keys.
    if (query !== new URLSearchParams(window.location.search).toString()) return;
    const incoming = parseFilters(new URLSearchParams(query));
    setFilters((current) => (toQuery(current) === toQuery(incoming) ? current : incoming));
  }, [query]);

  const update = (change: Partial<Filters>) => {
    const next = { ...filters, ...change };
    const nextQuery = toQuery(next);
    setFilters(next);
    window.history.replaceState(null, "", nextQuery ? `?${nextQuery}` : window.location.pathname);
  };

  return [filters, update] as const;
}
