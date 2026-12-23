import Link from "next/link";
import { SITE_NAME } from "@/data/reference";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="wrap flex min-h-16 items-center gap-1 sm:gap-3">
        <Link href="/" className="mr-auto flex items-center gap-2.5 py-2 text-lg font-bold font-stretch-[116%]">
          <TagMark />
          {SITE_NAME}
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
          <Link href="/#checks" className="hidden rounded-md px-3 whitespace-nowrap py-2.5 hover:bg-raised md:block">
            How checks work
          </Link>
          <Link href="/skills" className="rounded-md px-3 py-2.5 hover:bg-raised">
            Browse
          </Link>
          <Link href="/submit" className="btn btn-quiet">
            <span>
              Submit<span className="hidden sm:inline"> a skill</span>
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

/** A luggage tag: the mark for "what's inside is written on the outside". */
function TagMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path fill="var(--color-label)" fillRule="evenodd" d="M7 1h8l5 5v13a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6l5-5Zm4 3.2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" />
      <path stroke="var(--color-label-ink)" strokeWidth="1.8" d="M6 12.5h10M6 16.5h6" />
    </svg>
  );
}
