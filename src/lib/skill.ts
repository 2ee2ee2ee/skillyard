import { PERMISSIONS, SITE_URL, agentInfo } from "@/data/reference";
import type { System } from "@/lib/remembered";
import type { AgentId, Package, Permission, PermissionId, Skill } from "@/lib/types";

/**
 * A package exists only for files that passed every check, and it always carries a fingerprint. See
 * scripts/pack-skills.mjs. This says nothing about where a skill comes from or whether anybody has used it.
 */
export const filesChecked = (skill: Skill) => skill.package !== null;

export const findPermission = (list: Permission[], id: PermissionId) =>
  list.find((permission) => permission.id === id);

/** Whether somebody has used exactly the version that is listed. */
export const isTried = (skill: Skill) => skill.tried?.version === skill.version;

/** The person who read these exact files, or undefined. Somebody who read an older package doesn't count. */
export const readerOf = (skill: Skill) => (skill.package && skill.reader?.sha256 === skill.package.sha256 ? skill.reader : undefined);

export type AgentStatus = "tested" | "partly" | "documented" | "untested";

/** How well we know that the listed version works in one agent. */
export function agentStatus(skill: Skill, id: AgentId): { status: AgentStatus; on?: string; text?: string } {
  const entry = skill.agents?.find((agent) => agent.id === id && agent.version === skill.version);
  if (entry) return entry;
  return { status: agentInfo(id).docs ? "documented" : "untested" };
}

/** "Reads files, writes files and runs commands" */
export function describeAccess(list: Permission[]) {
  const verbs = PERMISSIONS.filter((p) => findPermission(list, p.id)).map((p) => p.verb);
  if (verbs.length === 0) return "Needs no access";
  const last = verbs.pop();
  const text = verbs.length ? `${verbs.join(", ")} and ${last}` : `${last}`;
  return text[0].toUpperCase() + text.slice(1);
}

export const downloadUrl = (pack: Package) => `${SITE_URL}/packages/${pack.file}`;

/** PowerShell finds the user's own folder as $HOME, and takes forward slashes. */
const onWindows = (folder: string) => folder.replace(/^~/, "$HOME");

/**
 * It downloads into a temporary folder, stops if the fingerprint is wrong, and only then unpacks, over an older
 * version if there is one. The brackets keep the person's own terminal in the folder and with the settings it had.
 */
export const installCommand = (pack: Package, agent: AgentId, system: System = "unix") => {
  const { folder } = agentInfo(agent);
  if (system === "windows") {
    return [
      "& {",
      `$ErrorActionPreference = "Stop"`,
      `$zip = Join-Path ([IO.Path]::GetTempPath()) "${pack.file}"`,
      `Invoke-WebRequest -UseBasicParsing "${downloadUrl(pack)}" -OutFile $zip`,
      `if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne "${pack.sha256}") { throw "The fingerprint is wrong. Nothing was installed." }`,
      `Expand-Archive $zip -DestinationPath "${onWindows(folder)}" -Force`,
      `Remove-Item $zip`,
      `"${pack.file}: OK"`,
      "}",
    ].join("\n");
  }
  return [
    `(cd "$(mktemp -d)" &&`,
    `curl -fsSLO ${downloadUrl(pack)} &&`,
    `echo "${pack.sha256}  ${pack.file}" | shasum -a 256 -c &&`,
    `mkdir -p ${folder} &&`,
    `unzip -o ${pack.file} -d ${folder})`,
  ].join("\n");
};

/** Installing only adds one folder, so this undoes all of it. */
export const removeCommand = (slug: string, agent: AgentId, system: System = "unix") => {
  const { folder } = agentInfo(agent);
  return system === "windows" ? `Remove-Item -Recurse -Force "${onWindows(folder)}/${slug}"` : `rm -r ${folder}/${slug}`;
};

export const formatPrice = (price: number) => (price === 0 ? "Free" : `$${price}`);

export const formatSize = (bytes: number) => (bytes < 1000 ? `${bytes} B` : `${Math.round(bytes / 1000)} KB`);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
