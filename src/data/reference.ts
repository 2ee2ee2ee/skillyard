import type { AgentId, CategoryId, LicenseId, PermissionId } from "@/lib/types";

/** Placeholder brand. Change it here and it changes everywhere. */
export const SITE_NAME = "Skillyard";
export const REPO_URL = "https://github.com/2ee2ee2ee/skillyard";
export const SUBMISSIONS_URL = `${REPO_URL}/issues?q=${encodeURIComponent("is:issue label:submission")}`;
/**
 * Whether the repository takes private reports: Settings, Advanced Security, Private vulnerability reporting on GitHub.
 * Turn this on only after that, because the address below doesn't work without it.
 */
export const PRIVATE_REPORTS: boolean = false;
export const PRIVATE_REPORT_URL = `${REPO_URL}/security/advisories/new`;
/** Where the packages are downloaded from. Has to be the full address, because the install command uses it. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://2ee2ee2ee.github.io/skillyard").replace(/\/+$/, "");

export const PERMISSIONS: {
  id: PermissionId;
  label: string;
  /** For tight spots. */
  short: string;
  /** Names the filter that leaves out skills with this access. */
  without: string;
  /** Used in sentences: "Reads files and runs commands". */
  verb: string;
  scopeLabel: string;
  scopeHint: string;
}[] = [
  { id: "read", label: "Read files", short: "Read files", without: "No file reads", verb: "reads files", scopeLabel: "Which files", scopeHint: "docs/**/*.md" },
  { id: "write", label: "Write files", short: "Write files", without: "No file writes", verb: "writes files", scopeLabel: "Which files", scopeHint: "CHANGELOG.md" },
  { id: "network", label: "Use the network", short: "Network", without: "No network", verb: "uses the network", scopeLabel: "Which hosts", scopeHint: "api.example.com" },
  { id: "shell", label: "Run commands", short: "Commands", without: "No commands", verb: "runs commands", scopeLabel: "Which commands", scopeHint: "git log" },
  { id: "secrets", label: "Read secrets", short: "Secrets", without: "No secrets", verb: "reads secrets", scopeLabel: "Which variables", scopeHint: "TRACKER_TOKEN" },
  { id: "browser", label: "Control a browser", short: "Browser", without: "No browser control", verb: "controls a browser", scopeLabel: "Which sites", scopeHint: "localhost" },
];

export const CATEGORIES: { id: CategoryId; label: string; blurb: string; /** Paper color of its prints. */ paper: string }[] = [
  { id: "code", label: "Code", blurb: "Test it, debug it, prove it works", paper: "#f3b83a" },
  { id: "writing", label: "Writing", blurb: "Updates, notes and summaries", paper: "#ef6a47" },
  { id: "data", label: "Data", blurb: "Clean tables and chart them", paper: "#83c5de" },
  { id: "research", label: "Research", blurb: "Check sources before you cite", paper: "#f0dfb8" },
  { id: "design", label: "Design", blurb: "Accessible color and images", paper: "#f3a3b8" },
  { id: "operations", label: "Operations", blurb: "Releases and routine work", paper: "#8fccb2" },
  { id: "everyday", label: "Everyday", blurb: "Trips and small chores", paper: "#b3a0e2" },
];

/**
 * The folder each agent reads your own skills from, and the page of its maker that says so (read January 1, 2027).
 * That page is about the format. It doesn't show that any one skill works there.
 */
export const AGENTS_READ_ON = "2027-01-01";
export const AGENTS: {
  id: AgentId;
  label: string;
  folder: string;
  docs: string | null;
  /** Something a person choosing this agent should know. */
  note?: string;
}[] = [
  { id: "claude-code", label: "Claude Code", folder: "~/.claude/skills", docs: "https://code.claude.com/docs/en/skills" },
  { id: "codex-cli", label: "Codex", folder: "~/.agents/skills", docs: "https://developers.openai.com/codex/skills" },
  {
    id: "gemini-cli",
    label: "Gemini CLI",
    folder: "~/.gemini/skills",
    docs: "https://geminicli.com/docs/cli/skills/",
    note: "Google moved personal accounts to Antigravity CLI in June 2026. We haven't looked at that one.",
  },
  {
    id: "cursor",
    label: "Cursor",
    folder: "~/.cursor/skills",
    docs: "https://docs.grok.com/build/agents-window/skills",
    note: "Cursor has been called Grok Build since November 30, 2026. The folder kept its name.",
  },
];

export const LICENSES: Record<LicenseId, { name: string; summary: string; url: string | null }> = {
  MIT: {
    name: "MIT License",
    summary: "Use, change and share it, as long as you keep the copyright notice.",
    url: "https://spdx.org/licenses/MIT.html",
  },
  "Apache-2.0": {
    name: "Apache License 2.0",
    summary: "Use, change and share it. Keep the notices and say what you changed. Includes a patent grant.",
    url: "https://spdx.org/licenses/Apache-2.0.html",
  },
  "BSD-3-Clause": {
    name: "BSD 3-Clause License",
    summary: "Use, change and share it with the notice. Don't use the authors' names to endorse your version.",
    url: "https://spdx.org/licenses/BSD-3-Clause.html",
  },
  "CC-BY-4.0": {
    name: "Creative Commons Attribution 4.0",
    summary: "Share and adapt it for any purpose, with credit to the author.",
    url: "https://spdx.org/licenses/CC-BY-4.0.html",
  },
  Commercial: {
    name: "publisher's commercial license",
    summary: "One buyer can use it on their own machines. You can't resell or redistribute it.",
    url: null,
  },
};

const byId = <T extends { id: string }>(list: T[], id: string): T => {
  const found = list.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown id: ${id}`);
  return found;
};

export const permissionInfo = (id: PermissionId) => byId(PERMISSIONS, id);
export const categoryInfo = (id: CategoryId) => byId(CATEGORIES, id);
export const agentInfo = (id: AgentId) => byId(AGENTS, id);
