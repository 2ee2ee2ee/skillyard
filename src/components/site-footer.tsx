import Link from "next/link";
import { YARD } from "@/art/prints";
import { REPO_URL, SITE_NAME, SUBMISSIONS_URL } from "@/data/reference";

export function SiteFooter() {
  return (
    <footer className="mt-24">
      <svg viewBox="0 416 1440 64" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="block h-14 w-full">
        <path d={YARD.fence} fill="#0b272c" />
      </svg>
      <div className="bg-[#0b272c] text-soft">
        <div className="wrap flex flex-col gap-5 pt-6 pb-10 md:flex-row md:items-start md:justify-between">
          <p className="max-w-[58ch]">
            Skills by other publishers are copied from their public repositories under the license on each page. Those
            publishers don&apos;t run or endorse {SITE_NAME}. It keeps no record of what you type or save. Saved skills stay in this browser. Submissions and reports go to GitHub, where they are public.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/skills" className="text-link py-1">Browse skills</Link>
            <Link href="/#checks" className="text-link py-1">How checks work</Link>
            <Link href="/submit" className="text-link py-1">Submit a skill</Link>
            <a href={SUBMISSIONS_URL} className="text-link py-1">Submissions</a>
            <a href={REPO_URL} className="text-link py-1">Source on GitHub</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
