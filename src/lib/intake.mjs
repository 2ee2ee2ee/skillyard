// How a submission or a report travels from this site to GitHub and back.
//
// The site has no server. A form opens a new issue on GitHub with its answers filled in, the person sends it
// from their own account, and scripts/check-submission.mjs reads the issue. All three use the names in this file.

/** The questions of .github/ISSUE_TEMPLATE/submit-skill.yml: the field's id, and the heading GitHub gives its answer. */
export const SUBMISSION = {
  link: "Link to the skill",
  name: "Skill name",
  publisher: "Publisher",
  summary: "What it does",
  category: "Category",
  version: "Version",
  works_with: "Works with",
  tags: "Tags",
  license: "License",
  holder: "Copyright holder",
  sources: "Other people's work in it",
  permissions: "What it can touch",
};

/** The same for .github/ISSUE_TEMPLATE/report-skill.yml. */
export const REPORT = {
  skill: "Skill",
  reason: "What's wrong",
  details: "Details",
};

/** What a submitter confirms on GitHub, word for word. */
export const DECLARATIONS = [
  "I own this skill or have permission to publish it under this license, and it contains no copied proprietary text or code.",
  "The list of what it can touch is complete. The skill makes no hidden network calls and doesn't collect credentials.",
];

export const PERMISSION_IDS = ["read", "write", "network", "shell", "secrets", "browser"];

/** GitHub refuses addresses that are much longer than this, and a sign-in on the way makes them longer. */
export const MAX_ADDRESS = 6000;

/** The address that opens a new issue with the answers filled in. */
export function issueAddress(repo, template, title, answers) {
  const params = new URLSearchParams({ template, title });
  for (const [id, value] of Object.entries(answers)) if (value) params.set(id, value);
  return `${repo}/issues/new?${params}`;
}

const NAME = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Reads "https://github.com/owner/repo/tree/main/skills/tide-table". `after` is everything behind "tree":
 * the branch and the folder, which only GitHub can tell apart. A link to SKILL.md counts as its folder.
 * Returns null for anything that isn't a repository on github.com.
 */
export function parseSkillLink(text) {
  let url;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !/^(www\.)?github\.com$/.test(url.hostname) || url.port || url.username || url.password) return null;
  let parts;
  try {
    parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
  const [owner, rawRepo, kind, ...after] = parts;
  const repo = rawRepo?.replace(/\.git$/, "");
  if (!owner || !repo || !NAME.test(owner) || !NAME.test(repo) || /^\.+$/.test(repo)) return null;
  if (after.some((part) => part === "." || part === ".." || /[\/\\]/.test(part))) return null;
  if (!kind) return { owner, repo, after: [] };
  if (after.length === 0) return null;
  if (kind === "tree") return { owner, repo, after };
  if (kind === "blob" && after.length > 1 && after.at(-1) === "SKILL.md") return { owner, repo, after: after.slice(0, -1) };
  return null;
}

/** One line for each kind of access: "network: api.example.com | Gets the tide times." */
export const writePermissions = (permissions) =>
  permissions.map(({ id, scope, reason }) => `${id}: ${scope.join(", ")} | ${reason}`).join("\n") || "nothing";

/** Reads those lines back. `wrong` lists the ones that don't fit. */
export function readPermissions(text) {
  const permissions = [];
  const wrong = [];
  for (const line of text.split("\n").map((part) => part.trim()).filter(Boolean)) {
    if (/^(nothing|none)\.?$/i.test(line)) continue;
    const colon = line.indexOf(":");
    const bar = line.indexOf("|");
    const id = line.slice(0, Math.max(colon, 0)).replace(/^[-*]\s*/, "").trim().toLowerCase();
    const scope = line.slice(colon + 1, bar < 0 ? undefined : bar).split(",").map((part) => part.trim()).filter(Boolean);
    const reason = bar < 0 ? "" : line.slice(bar + 1).trim();
    if (!PERMISSION_IDS.includes(id) || !scope.length || !reason || permissions.some((other) => other.id === id)) wrong.push(line);
    else permissions.push({ id, scope, reason });
  }
  return { permissions, wrong };
}

/**
 * Takes an issue made with one of the forms apart. GitHub writes each answer under a "### Heading".
 * What it returns is somebody else's text: data to check, never a command to run.
 */
export function readIssue(body, fields) {
  const lines = (body ?? "").replace(/\r\n?/g, "\n").split("\n");
  const headings = new Map(Object.entries(fields).map(([id, label]) => [`### ${label}`, id]));
  const answers = {};
  let current = null;
  for (const line of lines) {
    const id = headings.get(line.trim());
    if (id && !(id in answers)) {
      current = id;
      answers[id] = [];
    } else if (line.startsWith("### ") && !id) current = null;
    else if (current) answers[current].push(line);
  }
  return Object.fromEntries(
    Object.keys(fields).map((id) => {
      const text = (answers[id] ?? []).join("\n").trim();
      return [id, text === "_No response_" ? "" : text];
    }),
  );
}
