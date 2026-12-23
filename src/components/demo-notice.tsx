/** Shown on every page, because the listings, badges and scan results look real. */
export function DemoNotice() {
  return (
    <p role="note" aria-label="Demo" className="bg-[#0b272c] text-soft">
      <span className="wrap block py-2 text-sm">
        This is a demo. All skills, ratings, downloads, scans and signatures are invented.
      </span>
    </p>
  );
}
