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

/** What the script couldn't match to the label, and a person should read. */
export const openQuestions = (skill: Skill) => skill.package?.instructions.asked.filter((item) => !item.clear) ?? [];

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

/** Where an older copy goes: outside every agent's skills folder, so that no agent loads it as a second skill. */
export const BACKUPS = "~/.skillyard";
const backupsOf = (slug: string, agent: AgentId) => `${BACKUPS}/${agent}/${slug}`;

/**
 * It works in a folder of its own under BACKUPS and stops there if the download, the fingerprint or the unpacking goes
 * wrong. Only then it moves an older copy aside, as a whole, and puts the new one in its place. If that last move fails,
 * the older copy goes back. Nothing from the package is run. The brackets keep the person's own terminal in the folder
 * and with the settings it had.
 */
export const installCommand = (pack: Package, slug: string, agent: AgentId, system: System = "unix") => {
  const { folder } = agentInfo(agent);
  const backups = backupsOf(slug, agent);
  if (system === "windows") {
    return [
      "& {",
      `$ErrorActionPreference = "Stop"`,
      `$new = "${onWindows(folder)}/${slug}"`,
      `$box = "${onWindows(backups)}/" + (Get-Date -Format "yyyyMMdd-HHmmss-fff")`,
      `New-Item -ItemType Directory -Force "${onWindows(folder)}", $box | Out-Null`,
      "try {",
      `  Invoke-WebRequest -UseBasicParsing "${downloadUrl(pack)}" -OutFile "$box/${pack.file}"`,
      `  if ((Get-FileHash "$box/${pack.file}" -Algorithm SHA256).Hash -ne "${pack.sha256}") { throw "The fingerprint is wrong. Nothing was installed." }`,
      `  Expand-Archive "$box/${pack.file}" -DestinationPath "$box/new"`,
      `  if (Test-Path $new) { Move-Item $new "$box/old"; "Your old copy is now in $box/old" }`,
      `  try { Move-Item "$box/new/${slug}" $new } catch { if (Test-Path "$box/old") { Move-Item "$box/old" $new }; throw }`,
      `  "${pack.file}: OK"`,
      "} finally {",
      `  Remove-Item -Recurse -Force "$box/new", "$box/${pack.file}" -ErrorAction SilentlyContinue`,
      `  if (-not (Get-ChildItem $box)) { Remove-Item $box }`,
      "}",
      "}",
    ].join("\n");
  }
  return [
    `(new=${folder}/${slug} &&`,
    `mkdir -p ${folder} ${backups} &&`,
    `box=$(mktemp -d ${backups}/$(date +%Y%m%d-%H%M%S)-XXXXXX) &&`,
    `cd "$box" &&`,
    `trap 'rm -rf "$box/new" "$box/${pack.file}"; rmdir "$box" 2>/dev/null' EXIT &&`,
    `curl -fsSLO ${downloadUrl(pack)} &&`,
    `echo "${pack.sha256}  ${pack.file}" | shasum -a 256 -c &&`,
    `unzip -q ${pack.file} -d new &&`,
    `if [ -e "$new" ] || [ -L "$new" ]; then mv "$new" old && echo "Your old copy is now in $box/old"; fi &&`,
    `{ mv new/${slug} "$new" || { rm -rf "$new"; [ -e old ] && mv old "$new"; false; }; })`,
  ].join("\n");
};

/** Deletes the installed folder, with any change somebody made in it. Backups stay where they are. */
export const removeCommand = (slug: string, agent: AgentId, system: System = "unix") => {
  const { folder } = agentInfo(agent);
  return system === "windows" ? `Remove-Item -Recurse -Force "${onWindows(folder)}/${slug}"` : `rm -r ${folder}/${slug}`;
};

/** Puts the newest backup back. The copy that is installed now moves to the backup's place instead of being deleted. */
export const restoreCommand = (slug: string, agent: AgentId, system: System = "unix") => {
  const { folder } = agentInfo(agent);
  const backups = backupsOf(slug, agent);
  if (system === "windows") {
    return [
      "& {",
      `$ErrorActionPreference = "Stop"`,
      `$new = "${onWindows(folder)}/${slug}"`,
      `$old = Get-Item "${onWindows(backups)}/*/old" -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1`,
      `if (-not $old) { throw "There is no older copy of this skill." }`,
      `$box = Split-Path $old.FullName`,
      `if (Test-Path $new) { Move-Item $new "$box/replaced" }`,
      `Move-Item $old.FullName $new`,
      `"Your older copy is back."`,
      "}",
    ].join("\n");
  }
  return [
    `(new=${folder}/${slug} &&`,
    `old=$(ls -d ${backups}/*/old | tail -n 1) &&`,
    `[ -n "$old" ] &&`,
    `if [ -e "$new" ]; then mv "$new" "\${old%old}replaced"; fi &&`,
    `mv "$old" "$new" &&`,
    `echo "Your older copy is back.")`,
  ].join("\n");
};

/** Where things end up, as a person on that system would write it. */
export const placeOf = (slug: string, agent: AgentId) => `${agentInfo(agent).folder}/${slug}`;
export const backupPlaceOf = backupsOf;

export const formatPrice = (price: number) => (price === 0 ? "Free" : `$${price}`);

export const formatSize = (bytes: number) => (bytes < 1000 ? `${bytes} B` : `${Math.round(bytes / 1000)} KB`);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
