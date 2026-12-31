import { PERMISSIONS, SITE_URL, agentInfo } from "@/data/reference";
import type { AgentId, Package, Permission, PermissionId, Skill } from "@/lib/types";

/**
 * A package exists only for a skill whose source is known and whose files passed every check,
 * and it always carries a fingerprint. See scripts/pack-skills.mjs.
 */
export const isVerified = (skill: Skill) => skill.package !== null;

export const findPermission = (list: Permission[], id: PermissionId) =>
  list.find((permission) => permission.id === id);

/** "Reads files, writes files and runs commands" */
export function describeAccess(list: Permission[]) {
  const verbs = PERMISSIONS.filter((p) => findPermission(list, p.id)).map((p) => p.verb);
  if (verbs.length === 0) return "Needs no access";
  const last = verbs.pop();
  const text = verbs.length ? `${verbs.join(", ")} and ${last}` : `${last}`;
  return text[0].toUpperCase() + text.slice(1);
}

export const downloadUrl = (pack: Package) => `${SITE_URL}/packages/${pack.file}`;

/**
 * For macOS and Linux. It downloads into a temporary folder, stops if the fingerprint is wrong, and only then
 * unpacks, over an older version if there is one. The brackets keep the person's own terminal in the folder it was in.
 */
export const installCommand = (pack: Package, agent: AgentId) => {
  const { folder } = agentInfo(agent);
  return [
    `(cd "$(mktemp -d)" &&`,
    `curl -fsSLO ${downloadUrl(pack)} &&`,
    `echo "${pack.sha256}  ${pack.file}" | shasum -a 256 -c &&`,
    `mkdir -p ${folder} &&`,
    `unzip -o ${pack.file} -d ${folder})`,
  ].join("\n");
};

export const formatPrice = (price: number) => (price === 0 ? "Free" : `$${price}`);

export const formatSize = (bytes: number) => (bytes < 1000 ? `${bytes} B` : `${Math.round(bytes / 1000)} KB`);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
