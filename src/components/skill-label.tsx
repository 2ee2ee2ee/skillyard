import { PermissionIcon } from "@/components/permission-icon";
import { LICENSES, PERMISSIONS } from "@/data/reference";
import { findPermission } from "@/lib/skill";
import type { LicenseId, Permission } from "@/lib/types";

interface Props {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  license: LicenseId;
  permissions: Permission[];
  /** Adds the reason for each permission and the license in plain words. */
  detailed?: boolean;
  /** Goes below the tear line. */
  children?: React.ReactNode;
}

/**
 * The label every skill carries: a luggage tag with the license first, then all six kinds of access.
 * What it asks for is spelled out. What it doesn't ask for is listed under that.
 */
export function SkillLabel({ title, subtitle, license, permissions, detailed = false, children }: Props) {
  const terms = LICENSES[license];
  return (
    <div className="on-label tag">
      <div className="tag-body p-5 pt-12 sm:p-6 sm:pt-12" tabIndex={detailed ? 0 : undefined}>
        {title}
        {subtitle && <p className="mt-1 text-label-soft">{subtitle}</p>}

        <dl className="mt-4 border-t-2 border-label-ink">
          <div className="border-b border-label-line py-3">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-bold">License</dt>
              <dd className="text-right font-bold">{license}</dd>
            </div>
            {detailed && (
              <dd className="mt-1 text-[0.95rem]">
                {terms.summary}{" "}
                {terms.url && (
                  <a href={terms.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    Read the {terms.name}
                  </a>
                )}
              </dd>
            )}
          </div>

          {PERMISSIONS.map(({ id, label }) => {
            const granted = findPermission(permissions, id);
            return (
              granted && (
                <div key={id} className="border-b border-label-line py-2.5">
                  <dt className="flex items-center gap-2.5 font-bold">
                    <PermissionIcon id={id} />
                    {label}
                  </dt>
                  {/* One full line each, from the left, so two paths never read as one that was cut off. */}
                  <dd className="mt-1.5 space-y-1 pl-7">
                    {granted.scope.map((item) => (
                      <code key={item} className="scope">
                        {item}
                      </code>
                    ))}
                  </dd>
                  {detailed && <dd className="mt-1.5 pl-7 text-[0.95rem]">{granted.reason}</dd>}
                </div>
              )
            );
          })}
        </dl>
        <Unasked permissions={permissions} />
      </div>
      {children && (
        <>
          <div className="tear" />
          <div className="p-5 pb-6 sm:p-6">{children}</div>
        </>
      )}
    </div>
  );
}

function Unasked({ permissions }: { permissions: Permission[] }) {
  const rest = PERMISSIONS.filter(({ id }) => !findPermission(permissions, id));
  if (rest.length === 0) return null;
  return (
    <div className="mt-3 text-label-soft">
      <h3 className="text-base">Doesn&apos;t ask to</h3>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[0.95rem]">
        {rest.map(({ id, label }) => (
          <li key={id} className="flex items-center gap-2 leading-tight">
            <PermissionIcon id={id} size={16} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
