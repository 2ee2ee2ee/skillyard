/** Shown on every page, because the listings, badges and scan results look real. */
export function DemoNotice() {
  return (
    <p role="note" aria-label="Demo" className="bg-raised">
      <span className="wrap block py-2.5 text-[0.95rem]">
        This is a demo. All skills, ratings, downloads, scans and signatures are invented.
      </span>
    </p>
  );
}
