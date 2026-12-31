import { PermissionIcon } from "@/components/permission-icon";
import { PERMISSIONS } from "@/data/reference";
import { findPermission } from "@/lib/skill";
import type { Permission } from "@/lib/types";

/** The access a skill asks for, on the same yellow tags that cross it out. */
export function AccessStrip({ permissions }: { permissions: Permission[] }) {
  const asked = PERMISSIONS.filter(({ id }) => findPermission(permissions, id));
  if (asked.length === 0) return <p className="font-semibold text-ok">Needs no access</p>;
  return (
    <ul aria-label="Access it asks for" className="flex flex-wrap gap-1.5">
      {asked.map(({ id, short }) => (
        <li key={id} className="mini-stub">
          <PermissionIcon id={id} size={15} />
          {short}
        </li>
      ))}
    </ul>
  );
}
