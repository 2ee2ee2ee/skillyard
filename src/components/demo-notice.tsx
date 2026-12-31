/** Shown on every page, because the parts that are still a demo look finished. */
export function DemoNotice() {
  return (
    <p role="note" aria-label="Demo" className="bg-[#0b272c] text-soft">
      <span className="wrap block py-2 text-sm">
        The skills are real and free. Submitting and reporting are still a demo.
      </span>
    </p>
  );
}
