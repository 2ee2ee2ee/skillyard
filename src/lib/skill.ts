import { CLI_NAME, LICENSES, PERMISSIONS } from "@/data/reference";
import type { Permission, PermissionId, PlatformId, Skill } from "@/lib/types";

/** The badge needs all three: a confirmed publisher, a passed scan and a signed package. */
export const isVerified = (skill: Skill) =>
  skill.author.verified && skill.scan.status === "passed" && skill.signedBy !== null;

export const currentVersion = (skill: Skill) => skill.changelog[0].version;
export const lastUpdated = (skill: Skill) => skill.changelog[0].date;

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

export const installCommand = (skill: Skill, agent?: PlatformId) =>
  `${CLI_NAME} install ${skill.author.handle}/${skill.slug}@${currentVersion(skill)}` +
  (agent ? ` --agent ${agent}` : "");

export const formatPrice = (price: number) => (price === 0 ? "Free" : `$${price}`);

export const formatCount = (count: number) =>
  count < 1000 ? String(count) : `${(count / 1000).toFixed(count < 10000 ? 1 : 0).replace(/\.0$/, "")}k`;

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export interface ScanCheck {
  name: string;
  detail: string;
}

/** What the scan looks for, worded for this skill's own declaration. Sample results only. */
export function scanChecks(skill: Skill): ScanCheck[] {
  const network = findPermission(skill.permissions, "network");
  const secrets = findPermission(skill.permissions, "secrets");
  return [
    { name: "Known malware", detail: "No file matches a known malware signature." },
    {
      name: "Hidden network calls",
      detail: network
        ? `Only contacts ${network.scope.join(" and ")}, as declared.`
        : "Makes no network calls, and declares none.",
    },
    {
      name: "Credential access",
      detail: secrets
        ? `Only reads ${secrets.scope.join(" and ")}, as declared.`
        : "Doesn't look for passwords, keys or tokens.",
    },
    { name: "Hidden instructions", detail: "No concealed text or encoded prompts in the skill's files." },
    { name: "License file", detail: `Includes the full text of the ${LICENSES[skill.license].name}.` },
  ];
}

const section = (readme: string, title: string) =>
  readme.split(/^## /m).find((part) => part.startsWith(title))?.slice(title.length).trim() ?? "";

/** The prompt under "Try it" in the README. */
export const examplePrompt = (skill: Skill) => section(skill.readme, "Try it").replace(/^```\n?|\n?```$/g, "");

/** The bullet points under "What you get" in the README. */
export const outputs = (skill: Skill) =>
  section(skill.readme, "What you get")
    .split("\n")
    .map((line) => line.replace(/^- /, "").replaceAll("`", ""))
    .filter(Boolean);
