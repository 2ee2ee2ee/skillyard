import Link from "next/link";
import { CutOut } from "@/components/print";

export default function NotFound() {
  return (
    <div className="wrap grid items-center gap-x-10 gap-y-4 py-14 sm:grid-cols-[14rem_minmax(0,1fr)] sm:py-24">
      <CutOut name="blank" className="h-44 w-44 rotate-[28deg] sm:h-56 sm:w-56" />
      <div>
        <h1 className="font-display text-3xl sm:text-5xl">This one fell off the line</h1>
        <p className="mt-3 max-w-[48ch] text-lg text-soft">
          There&apos;s no page at this address. The skill may have been renamed or taken down.
        </p>
        <Link href="/skills" className="btn btn-main mt-6">
          Browse skills
        </Link>
      </div>
    </div>
  );
}
