import { PermissionIcon } from "@/components/permission-icon";
import { PERMISSIONS } from "@/data/reference";
import { describeAccess, findPermission } from "@/lib/skill";
import type { Permission } from "@/lib/types";

/**
 * Six fixed slots, always in the same order, so two skills can be compared at a
 * glance. A filled slot is access the skill asks for. The sentence says it in words.
 */
export function AccessStrip({ permissions }: { permissions: Permission[] }) {
  return (
    <div>
      <div className="grid max-w-60 grid-cols-6 gap-1" aria-hidden="true">
        {PERMISSIONS.map(({ id }) => (
          <span
            key={id}
            className={`flex h-8 items-center justify-center rounded-[3px] ${
              findPermission(permissions, id) ? "bg-label text-label-ink" : "border border-line text-line"
            }`}
          >
            <PermissionIcon id={id} size={16} />
          </span>
        ))}
      </div>
      <p className="mt-2 text-sm">{describeAccess(permissions)}</p>
    </div>
  );
}
