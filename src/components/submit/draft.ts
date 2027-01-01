import { REPO_URL, agentInfo, categoryInfo, permissionInfo } from "@/data/reference";
import { MAX_ADDRESS, issueAddress, parseSkillLink, writePermissions } from "@/lib/intake.mjs";
import type { AgentId, CategoryId, LicenseId, PermissionId, Skill } from "@/lib/types";

export interface DraftPermission {
  on: boolean;
  scope: string;
  reason: string;
}

export interface Draft {
  name: string;
  publisher: string;
  summary: string;
  category: CategoryId | "";
  version: string;
  tags: string;
  worksWith: AgentId[];
  /** The folder with SKILL.md in it, in a public GitHub repository. */
  link: string;
  license: LicenseId | "";
  holder: string;
  origin: "own" | "mixed" | "";
  sources: string;
  permissions: Record<PermissionId, DraftPermission>;
}

export type Errors = Record<string, string>;

const off = (): DraftPermission => ({ on: false, scope: "", reason: "" });

export const emptyDraft = (): Draft => ({
  name: "",
  publisher: "",
  summary: "",
  category: "",
  version: "1.0.0",
  tags: "",
  worksWith: [],
  link: "",
  license: "",
  holder: "",
  origin: "",
  sources: "",
  permissions: { read: off(), write: off(), network: off(), shell: off(), secrets: off(), browser: off() },
});

/** An example to click through. Its link leads nowhere, so sending it would only bring back a failed check. */
export const exampleDraft = (): Draft => ({
  ...emptyDraft(),
  name: "Glossary Gardener",
  publisher: "Fern Street Studio",
  summary: "Keeps a project glossary up to date as new terms appear in your docs.",
  category: "writing",
  version: "1.0.0",
  tags: "docs, terminology",
  worksWith: ["claude-code", "codex-cli"],
  link: "https://github.com/your-name/your-skills/tree/main/skills/glossary-gardener",
  license: "MIT",
  holder: "Fern Street Studio",
  origin: "own",
  permissions: {
    ...emptyDraft().permissions,
    read: { on: true, scope: "docs/**/*.md", reason: "Finds terms that are used but not defined." },
    write: { on: true, scope: "docs/glossary.md", reason: "Adds the new definitions." },
  },
});

export const splitList = (text: string) => [
  ...new Set(
    text
      .split(/[,\n]/)
      .map((part) => part.trim())
      .filter(Boolean),
  ),
];

/** Keys are the ids of the fields they belong to, so the first one can take focus. */
export function validate(step: number, d: Draft): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!parseSkillLink(d.link)) e.link = "Paste the address of a folder on github.com, like the example.";
    if (!/[a-z0-9]/i.test(d.name)) e.name = "Give your skill a name.";
    if (!/[a-z0-9]/i.test(d.publisher)) e.publisher = "Say who is publishing it.";
    if (!d.summary.trim()) e.summary = "Describe what it does in one sentence.";
    if (!d.category) e.category = "Choose a category.";
    if (!/^\d+\.\d+\.\d+$/.test(d.version.trim())) e.version = "Use three numbers, like 1.0.0.";
    if (d.worksWith.length === 0) e.worksWith = "Choose at least one agent.";
  }
  if (step === 1) {
    if (!d.license) e.license = "Choose a license.";
    if (!d.holder.trim()) e.holder = "Name the person or company that owns the copyright.";
    if (!d.origin) e.origin = "Say where the content comes from.";
    if (d.origin === "mixed" && !d.sources.trim()) e.sources = "List each source and its license.";
  }
  if (step === 2) {
    for (const [id, p] of Object.entries(d.permissions) as [PermissionId, DraftPermission][]) {
      if (!p.on) continue;
      if (splitList(p.scope).length === 0) e[`${id}-scope`] = `${permissionInfo(id).scopeLabel}? List at least one.`;
      if (!p.reason.trim()) e[`${id}-reason`] = "Say why the skill needs this.";
    }
  }
  if (step === 3 && submissionAddress(d).length > MAX_ADDRESS) {
    e.tooLong = "This is too long to hand over to GitHub. Shorten the reasons or the sources.";
  }
  return e;
}

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const declared = (d: Draft) =>
  (Object.entries(d.permissions) as [PermissionId, DraftPermission][])
    .filter(([, p]) => p.on)
    .map(([id, p]) => ({ id, scope: splitList(p.scope), reason: p.reason.trim().replaceAll("\n", " ") }));

/** Opens a new issue on GitHub with every answer filled in. The person sends it there, from their own account. */
export const submissionAddress = (d: Draft) =>
  issueAddress(REPO_URL, "submit-skill.yml", `Submit: ${d.name.trim()}`, {
    link: d.link.trim(),
    name: d.name.trim(),
    publisher: d.publisher.trim(),
    summary: d.summary.trim().replaceAll("\n", " "),
    category: d.category && categoryInfo(d.category).label,
    version: d.version.trim(),
    works_with: d.worksWith.map((id) => agentInfo(id).label).join(", "),
    tags: splitList(d.tags).join(", "),
    license: d.license,
    holder: d.holder.trim(),
    sources: d.origin === "mixed" ? d.sources.trim() : "",
    permissions: writePermissions(declared(d)),
  });

/** The listing this draft would become. It has no package, so it shows as not checked yet. */
export function toSkill(d: Draft): Skill {
  const today = new Date().toLocaleDateString("en-CA");
  return {
    slug: slugify(d.name),
    name: d.name.trim(),
    author: { handle: slugify(d.publisher), name: d.publisher.trim() },
    summary: d.summary.trim(),
    origin: "submitted",
    plain: "",
    about: "",
    prompt: "",
    outputs: [],
    limits: [],
    needs: null,
    category: d.category as CategoryId,
    tags: splitList(d.tags),
    installsIn: d.worksWith,
    license: d.license as LicenseId,
    price: 0,
    permissions: declared(d),
    version: d.version.trim(),
    updated: today,
    changes: ["First release."],
    package: null,
  };
}
