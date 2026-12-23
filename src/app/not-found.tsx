import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-16 sm:py-24">
      <h1 className="text-3xl sm:text-4xl">There&apos;s no page here</h1>
      <p className="mt-3 max-w-[52ch] text-lg text-soft">
        The skill may have been renamed or taken down. Search the directory to find it or something close.
      </p>
      <Link href="/skills" className="btn btn-main mt-6">
        Browse skills
      </Link>
    </div>
  );
}
