import Link from "next/link";
import { SITE_NAME } from "@/data/reference";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line text-soft">
      <div className="wrap flex flex-col gap-5 py-8 md:flex-row md:items-start md:justify-between">
        <p className="max-w-[58ch]">
          {SITE_NAME} is a demo. Nothing you type is sent anywhere, and nothing you submit is kept.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/skills" className="text-link py-1">Browse skills</Link>
          <Link href="/#checks" className="text-link py-1">How checks work</Link>
          <Link href="/submit" className="text-link py-1">Submit a skill</Link>
        </nav>
      </div>
    </footer>
  );
}
