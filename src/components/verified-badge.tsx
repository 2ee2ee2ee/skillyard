import { BadgeCheck } from "lucide-react";

export function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-ok">
      <BadgeCheck size={17} aria-hidden="true" />
      Verified
    </span>
  );
}
