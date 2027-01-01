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

export interface Asked {
  kind: "command" | "website" | "app" | "read" | "write" | "skill" | "install" | "wording";
  what: string;
  file: string;
  line: number;
  /** Whether the label names it. When it doesn't, `why` says what is open. */
  clear: boolean;
  why?: string;
}

/** Made by scripts/pack-skills.mjs from the files in skills/. */
export interface Package {
  file: string;
  bytes: number;
  sha256: string;
  checkedOn: string;
  files: { path: string; bytes: number }[];
  checks: { name: string; detail: string }[];
  /** What the text files ask an agent to do, from scripts/instructions.mjs. */
  instructions: { files: string[]; asked: Asked[] };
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
  /** The agents there is an install command for. It doesn't say that anybody tried the skill there: see `agents`. */
  installsIn: AgentId[];
  license: LicenseId;
  /** US dollars. 0 means free. */
  price: number;
  permissions: Permission[];
  version: string;
  updated: string;
  changes: string[];
  /** Where a copied skill comes from, and the commit we copied and checked. */
  upstream?: { repo: string; path: string; commit: string; date: string };
  /** What somebody really did with it, and with which version. It says nothing about a later one. */
  tried?: { version: string; on: string; text: string };
  /** What was really done inside an agent. Without an entry, the page only says what the agent's maker documents. */
  agents?: { id: AgentId; version: string; status: "tested" | "partly"; on: string; text: string }[];
  /**
   * Somebody who read every file of one exact package with safety in mind. It counts only while the fingerprint is
   * the same, so it lapses by itself when a file changes. Only the person who did it may fill this in.
   */
  reader?: { name: string; on: string; sha256: string };
  /** Null until the files have been checked and packed. */
  package: Package | null;
  featured?: boolean;
}
