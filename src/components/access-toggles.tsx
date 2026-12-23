import { PermissionIcon } from "@/components/permission-icon";
import { Scribble } from "@/components/scribble";
import { PERMISSIONS } from "@/data/reference";
import type { PermissionId } from "@/lib/types";

/** Six kinds of access. Press one to cross it out, and skills that ask for it are left out. */
export function AccessToggles({
  avoid,
  onChange,
  labelledBy,
}: {
  avoid: PermissionId[];
  onChange: (avoid: PermissionId[]) => void;
  labelledBy: string;
}) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {PERMISSIONS.map(({ id, short, without }) => {
        const crossed = avoid.includes(id);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={crossed}
            aria-label={without}
            onClick={() =>
              onChange(crossed ? avoid.filter((other) => other !== id) : PERMISSIONS.map((p) => p.id).filter((p) => p === id || avoid.includes(p)))
            }
            className="stub"
          >
            <PermissionIcon id={id} size={18} />
            <span>{short}</span>
            {crossed && <Scribble />}
          </button>
        );
      })}
    </div>
  );
}
