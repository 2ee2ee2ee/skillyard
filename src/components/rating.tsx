import { Star } from "lucide-react";

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <Star size={15} className="fill-label text-label" aria-hidden="true" />
      <span className="sr-only">Rated </span>
      {value.toFixed(1)}
      <span className="sr-only"> out of 5</span>
      {count !== undefined && <span className="text-soft">({count.toLocaleString("en-CA")})</span>}
    </span>
  );
}
