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

export type PlatformId =
  | "claude-code"
  | "codex-cli"
  | "gemini-cli"
  | "cursor"
  | "claude"
  | "gpt"
  | "gemini"
  | "llama";

export type LicenseId = "MIT" | "Apache-2.0" | "BSD-3-Clause" | "CC-BY-4.0" | "Commercial";

export interface Author {
  handle: string;
  name: string;
  /** The publisher's identity has been confirmed. */
  verified: boolean;
}

export interface Release {
  version: string;
  date: string;
  notes: string[];
}

export interface Skill {
  slug: string;
  name: string;
  author: Author;
  summary: string;
  category: CategoryId;
  tags: string[];
  /** Agent apps and models the skill has been written for. */
  worksWith: PlatformId[];
  license: LicenseId;
  /** US dollars. 0 means free. */
  price: number;
  downloads: number;
  rating: number;
  ratingCount: number;
  permissions: Permission[];
  scan: { status: "passed" | "pending"; date: string };
  /** Id of the key that signed the package, or null if it is unsigned. */
  signedBy: string | null;
  featured?: boolean;
  readme: string;
  /** Newest first. The first entry is the current version. */
  changelog: Release[];
}
