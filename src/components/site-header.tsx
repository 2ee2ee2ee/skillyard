"use client";

import { Bookmark } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { SITE_NAME } from "@/data/reference";
import { directoryLink } from "@/lib/search";
import { useSaved } from "@/lib/remembered";

export function SiteHeader() {
  const path = usePathname()?.replace(/\/$/, "") ?? "";

  return (
    <header>
      <div className="wrap flex min-h-18 items-center gap-1 sm:gap-2">
        <Link href="/" className="font-display mr-auto flex items-center gap-2 py-2 text-lg sm:text-2xl">
          <TagMark />
          {SITE_NAME}
        </Link>
        <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-2">
          <Link href="/#checks" className="nav-link hidden md:block">
            How checks work
          </Link>
          {/* Browse and Saved are one page, told apart by the address, which only the browser knows. */}
          <Suspense fallback={<SkillLinks />}>
            <CurrentSkillLinks path={path} />
          </Suspense>
          <Link href="/submit" aria-current={path === "/submit" ? "page" : undefined} className="btn btn-main ml-1 max-sm:px-3.5">
            <span>
              Submit<span className="hidden sm:inline"> a skill</span>
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

function CurrentSkillLinks({ path }: { path: string }) {
  const onSaved = useSearchParams().has("saved");
  return <SkillLinks current={path !== "/skills" ? undefined : onSaved ? "saved" : "browse"} />;
}

function SkillLinks({ current }: { current?: "browse" | "saved" }) {
  const saved = useSaved().length;
  return (
    <>
      <Link href="/skills" aria-current={current === "browse" ? "page" : undefined} className="nav-link">
        Browse
      </Link>
      <Link
        href={directoryLink({ savedOnly: true })}
        aria-current={current === "saved" ? "page" : undefined}
        className="nav-link relative flex items-center gap-1.5"
      >
        <Bookmark size={19} aria-hidden="true" className={saved ? "fill-label text-label" : ""} />
        <span className="sr-only sm:not-sr-only">Saved</span>
        {saved > 0 && <span className="saved-count">{saved}</span>}
      </Link>
    </>
  );
}

/** A luggage tag: what's inside is written on the outside. */
function TagMark() {
  return (
    <svg viewBox="0 0 30 36" aria-hidden="true" className="tag-mark h-8 w-7 -rotate-6 max-[22.4rem]:hidden sm:h-9 sm:w-8">
      <path d="M15 9C12 4 17 .6 20.4 3.4" fill="none" stroke="var(--color-ink)" strokeWidth="1.8" />
      <path fill="var(--color-label)" fillRule="evenodd" d="M9.2 5.4 21 5 28 13.2 27.2 34.4 2.6 35 2 13.6ZM15 8.6 12.3 10.4 12.6 13.4 15.2 14.6 17.8 13 17.6 9.8Z" />
      <path fill="var(--color-label-ink)" d="M7 18.8 23 18.2 23 21.4 7 21.8ZM7 25.2 18.6 24.8 18.6 28 7 28.4Z" />
    </svg>
  );
}
