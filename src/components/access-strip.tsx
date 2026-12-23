import { PermissionIcon } from "@/components/permission-icon";
import { PERMISSIONS } from "@/data/reference";
import { describeAccess, findPermission } from "@/lib/skill";
import type { Permission } from "@/lib/types";

/** The access a skill asks for, as yellow stubs and in words. */
export function AccessStrip({ permissions }: { permissions: Permission[] }) {
  const asked = PERMISSIONS.filter(({ id }) => findPermission(permissions, id));
  return (
    <p className="flex gap-x-2.5">
      {asked.length > 0 && (
        <span className="flex shrink-0 gap-1" aria-hidden="true">
          {asked.map(({ id }) => (
            <span key={id} className="flex h-6 w-7 items-center justify-center rounded-[3px] bg-label text-label-ink">
              <PermissionIcon id={id} size={15} />
            </span>
          ))}
        </span>
      )}
      <span>{describeAccess(permissions)}</span>
    </p>
  );
}
