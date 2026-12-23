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
 * The label every skill carries: a luggage tag with the license first, then all six kinds of access,
 * including the ones it doesn't ask for.
 */
export function SkillLabel({ title, subtitle, license, permissions, detailed = false, children }: Props) {
  const terms = LICENSES[license];
  return (
    <div className="on-label tag">
      <div className="p-5 pt-12 sm:p-6 sm:pt-12">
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
              <div key={id} className="border-b border-label-line py-2.5 last:border-b-0 last:pb-0">
                <div className="flex items-start gap-2.5">
                  <dt className={`flex shrink-0 items-center gap-2.5 ${granted ? "font-bold" : "text-label-soft"}`}>
                    <PermissionIcon id={id} />
                    {label}
                  </dt>
                  <dd className={`ml-auto min-w-0 text-right ${granted ? "font-code text-sm leading-6 break-words" : "text-label-soft"}`}>
                    {granted
                      ? granted.scope.map((item) => (
                          <span key={item} className="block">
                            {item}
                          </span>
                        ))
                      : "No"}
                  </dd>
                </div>
                {detailed && granted && <dd className="mt-1 pl-7 text-[0.95rem]">{granted.reason}</dd>}
              </div>
            );
          })}
        </dl>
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
