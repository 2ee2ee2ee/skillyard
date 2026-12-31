export type PermissionId = "read" | "write" | "network" | "shell" | "secrets" | "browser";

export interface Permission {
  id: PermissionId;
  /** Exactly what the skill can reach: paths, hosts, commands or variable names. */
  scope: string[];
  reason: string;
}

export type CategoryId =
  | "writing"
  | "code"
  | "data"
  | "research"
  | "design"
  | "operations"
  | "everyday";

export type AgentId = "claude-code" | "codex-cli" | "gemini-cli" | "cursor";

export type LicenseId = "MIT" | "Apache-2.0" | "BSD-3-Clause" | "CC-BY-4.0" | "Commercial";

export interface Author {
  handle: string;
  name: string;
  /** Where the publisher keeps the skill. Absent for one that was only submitted. */
  url?: string;
}

/** Made by scripts/pack-skills.mjs from the files in skills/. */
export interface Package {
  file: string;
  bytes: number;
  sha256: string;
  checkedOn: string;
  files: { path: string; bytes: number }[];
  checks: { name: string; detail: string }[];
}

export interface Skill {
  slug: string;
  name: string;
  author: Author;
  /** Written for this site, or copied unchanged from its publisher's repository. */
  origin: "original" | "copied" | "submitted";
  summary: string;
  /** The same for somebody who has never written code. */
  plain: string;
  about: string;
  /** A request to try. */
  prompt: string;
  outputs: string[];
  limits: string[];
  /** What has to be installed first, or null. */
  needs: string | null;
  category: CategoryId;
  tags: string[];
  worksWith: AgentId[];
  license: LicenseId;
  /** US dollars. 0 means free. */
  price: number;
  permissions: Permission[];
  version: string;
  updated: string;
  changes: string[];
  /** What somebody really did with it, and with which version. It says nothing about a later one. */
  tried?: { version: string; text: string };
  /** Null until the files have been checked and packed. */
  package: Package | null;
  featured?: boolean;
}
