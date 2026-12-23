import { permissionInfo } from "@/data/reference";
import type { CategoryId, LicenseId, PermissionId, PlatformId, Skill } from "@/lib/types";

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
  worksWith: PlatformId[];
  paid: boolean;
  price: string;
  /** Only the name and size are kept. The file itself is never read. */
  file: { name: string; size: number } | null;
  license: LicenseId | "";
  holder: string;
  origin: "own" | "mixed" | "";
  sources: string;
  ownsRights: boolean;
  permissions: Record<PermissionId, DraftPermission>;
  permissionsComplete: boolean;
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
  paid: false,
  price: "",
  file: null,
  license: "",
  holder: "",
  origin: "",
  sources: "",
  ownsRights: false,
  permissions: { read: off(), write: off(), network: off(), shell: off(), secrets: off(), browser: off() },
  permissionsComplete: false,
});

/** Fills in every answer except the two declarations, which stay with the person. */
export const exampleDraft = (): Draft => ({
  ...emptyDraft(),
  name: "Glossary Gardener",
  publisher: "Fern Street Studio",
  summary: "Keeps a project glossary up to date as new terms appear in your docs.",
  category: "writing",
  version: "1.0.0",
  tags: "docs, terminology",
  worksWith: ["claude-code", "claude", "gpt"],
  file: { name: "glossary-gardener-1.0.0.zip", size: 18432 },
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

const MAX_FILE = 20 * 1024 * 1024;

/** Keys are the ids of the fields they belong to, so the first one can take focus. */
export function validate(step: number, d: Draft): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!/[a-z0-9]/i.test(d.name)) e.name = "Give your skill a name.";
    if (!/[a-z0-9]/i.test(d.publisher)) e.publisher = "Say who is publishing it.";
    if (!d.summary.trim()) e.summary = "Describe what it does in one sentence.";
    if (!d.category) e.category = "Choose a category.";
    if (!/^\d+\.\d+\.\d+$/.test(d.version.trim())) e.version = "Use three numbers, like 1.0.0.";
    if (d.worksWith.length === 0) e.worksWith = "Choose at least one agent or model.";
    if (d.paid && !(Number(d.price) >= 1 && Number(d.price) <= 999)) e.price = "Enter a price from 1 to 999.";
    if (!d.file) e.file = "Choose the .zip package.";
    else if (!/\.zip$/i.test(d.file.name)) e.file = "The package has to be a .zip file.";
    else if (d.file.size > MAX_FILE) e.file = "The package has to be 20 MB or smaller.";
  }
  if (step === 1) {
    if (!d.license) e.license = "Choose a license.";
    if (!d.holder.trim()) e.holder = "Name the person or company that owns the copyright.";
    if (!d.origin) e.origin = "Say where the content comes from.";
    if (d.origin === "mixed" && !d.sources.trim()) e.sources = "List each source and its license.";
    if (!d.ownsRights) e.ownsRights = "You need to confirm this before you can submit.";
  }
  if (step === 2) {
    for (const [id, p] of Object.entries(d.permissions) as [PermissionId, DraftPermission][]) {
      if (!p.on) continue;
      if (splitList(p.scope).length === 0) e[`${id}-scope`] = `${permissionInfo(id).scopeLabel}? List at least one.`;
      if (!p.reason.trim()) e[`${id}-reason`] = "Say why the skill needs this.";
    }
    if (!d.permissionsComplete) e.permissionsComplete = "You need to confirm this before you can submit.";
  }
  return e;
}

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The listing this draft would become: unscanned, unsigned and with no ratings. */
export function toSkill(d: Draft): Skill {
  const today = new Date().toLocaleDateString("en-CA");
  return {
    slug: slugify(d.name),
    name: d.name.trim(),
    author: { handle: slugify(d.publisher), name: d.publisher.trim(), verified: false },
    summary: d.summary.trim(),
    category: d.category as CategoryId,
    tags: splitList(d.tags),
    worksWith: d.worksWith,
    license: d.license as LicenseId,
    price: d.paid ? Number(d.price) : 0,
    downloads: 0,
    rating: 0,
    ratingCount: 0,
    permissions: (Object.entries(d.permissions) as [PermissionId, DraftPermission][])
      .filter(([, p]) => p.on)
      .map(([id, p]) => ({ id, scope: splitList(p.scope), reason: p.reason.trim() })),
    scan: { status: "pending", date: today },
    signedBy: null,
    readme: "",
    changelog: [{ version: d.version.trim(), date: today, notes: ["First release."] }],
  };
}
