// Checks a skill that somebody submitted, and writes the result under their issue.
//
//   node scripts/check-submission.mjs                 what .github/workflows/check-submission.yml runs
//   node scripts/check-submission.mjs --print FILE    checks the issue text in FILE and only prints the result
//
// Everything here comes from strangers. The files are read through GitHub's API and searched as text. They are never
// written to disk, run, installed or handed to a shell. Passing lists nothing: a person decides that.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DECLARATIONS, SUBMISSION, parseSkillLink, readIssue, readPermissions } from "../src/lib/intake.mjs";
import { LICENSE_FILE, inspect, sha, zip } from "./pack-skills.mjs";

const LICENSES = ["MIT", "Apache-2.0", "BSD-3-Clause", "CC-BY-4.0"];
const MAX_FILES = 100;
const MAX_FILE = 1_000_000;
const MAX_TOTAL = 3_000_000;
const MAX_UNCLEAR = 15;
const MARK = "<!-- skillyard-check -->";

const INSTALLS = /\b(pip3?|uv|pipx|npm|pnpm|yarn|brew|apt|apt-get|cargo|gem|go) (install|add|i)\b|\b(npx|uvx) \S/;
const MANIFEST = /(^|\/)(requirements[^/]*\.txt|pyproject\.toml|package\.json|Pipfile|Gemfile|go\.mod|Cargo\.toml)$/;

/** Shows a stranger's text as code, so it can't become a link, a mention, a picture or formatting. */
export const quote = (text) => {
  const plain = String(text)
    .replace(/[\p{C}\p{Z}]+/gu, " ")
    .replaceAll("`", "'")
    .trim();
  return `\`${plain.length > 120 ? `${plain.slice(0, 119)}…` : plain || "(empty)"}\``;
};
const some = (list) => list.slice(0, 8).map(quote).join(", ") + (list.length > 8 ? ` and ${list.length - 8} more` : "");

/** A problem the submitter can fix. Anything else that goes wrong is a failed check, not a failed skill. */
class Unreadable extends Error {}

export function github(token, fetcher = fetch) {
  return async (path, init = {}) => {
    const response = await fetcher(`https://api.github.com${path}`, {
      ...init,
      headers: {
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "skillyard-check",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) throw Object.assign(new Error(`GitHub answered ${response.status} to ${init.method ?? "GET"} ${path}`), { status: response.status });
    return response.status === 204 ? null : response.json();
  };
}

const missing = (error) => {
  // 409 is an empty repository, and 422 a name that can't be a commit.
  if ([404, 409, 422].includes(error.status)) return null;
  throw error;
};

/** Finds the commit and the folder behind a link, and reads the folder. */
async function readFolder(link, api) {
  const base = `/repos/${link.owner}/${link.repo}`;
  const repo = await api(base).catch(missing);
  if (!repo || repo.private) throw new Unreadable("The repository doesn't exist or isn't public.");
  // A moved repository answers under its new name. Reading goes on there, and the result names it.
  const [owner, name] = repo.full_name.split("/");

  // "tree/feature/new/skills/x" doesn't say where the branch ends. Try the shortest name first, as most have no slash.
  let commit = null;
  let folder = [];
  if (link.after.length === 0) commit = await api(`${base}/commits/${encodeURIComponent(repo.default_branch)}`).catch(missing);
  for (let end = 1; !commit && end <= Math.min(link.after.length, 4); end++) {
    commit = await api(`${base}/commits/${encodeURIComponent(link.after.slice(0, end).join("/"))}`).catch(missing);
    folder = link.after.slice(end);
  }
  if (!commit) throw new Unreadable("That branch, tag or commit doesn't exist, or the repository is empty.");

  const top = await api(`${base}/git/trees/${commit.sha}`);
  let tree = top;
  for (const part of folder) {
    const next = tree.tree.find((entry) => entry.path === part && entry.type === "tree");
    if (!next) throw new Unreadable(`There is no folder ${quote(folder.join("/"))} at that commit.`);
    tree = await api(`${base}/git/trees/${next.sha}`);
  }
  if (!tree.tree.some((entry) => entry.path === "SKILL.md" && entry.type === "blob")) {
    throw new Unreadable("There is no SKILL.md in that folder. Link to the folder that holds it.");
  }
  const whole = await api(`${base}/git/trees/${tree.sha}?recursive=1`);
  const entries = whole.tree.filter((entry) => entry.type !== "tree");
  if (whole.truncated || entries.length > MAX_FILES) throw new Unreadable(`The folder holds more than ${MAX_FILES} files. A skill should only hold what an agent needs.`);
  const modules = entries.filter((entry) => entry.type === "commit").map((entry) => entry.path);
  if (modules.length) throw new Unreadable(`${some(modules)} is a link to another repository. Put the files themselves in the folder.`);
  const strange = entries.filter((entry) => !/^[\w .()+@,=-]+(\/[\w .()+@,=-]+)*$/.test(entry.path)).map((entry) => entry.path);
  if (strange.length) throw new Unreadable(`${some(strange)} has a name that doesn't unpack safely everywhere. Use plain letters, digits, dots, dashes and spaces.`);

  // Many repositories keep one license at the top for everything in them. Then it goes into the package.
  const license = entries.some((entry) => LICENSE_FILE.test(entry.path)) ? null : top.tree.find((entry) => LICENSE_FILE.test(entry.path) && entry.type === "blob");
  if (license) entries.push(license);
  if (entries.some((entry) => entry.size > MAX_FILE) || entries.reduce((sum, entry) => sum + (entry.size ?? 0), 0) > MAX_TOTAL) {
    throw new Unreadable("The folder is too big. No file may be over 1 MB, or all of them together over 3 MB.");
  }

  const files = [];
  for (const entry of entries.sort((a, b) => (a.path < b.path ? -1 : 1))) {
    const link = entry.mode === "120000";
    const blob = link ? null : await api(`${base}/git/blobs/${entry.sha}`);
    files.push({ path: entry.path, link, runnable: entry.mode === "100755", data: blob && Buffer.from(blob.content, "base64") });
  }
  return {
    repo: `${owner}/${name}`,
    owner,
    folder: folder.join("/"),
    commit: commit.sha,
    files,
    borrowedLicense: Boolean(license),
    origin: { repo: `${owner}/${name}`, commit: commit.sha, files: Object.fromEntries(entries.map((entry) => [entry.path, { blob: entry.sha, mode: entry.mode }])) },
  };
}

/** Checks one issue. Returns what to say and whether it passed. `listed` holds the slugs already on the site. */
export async function checkSubmission({ body, author }, { api, listed }) {
  const answers = readIssue(body, SUBMISSION);
  const { permissions, wrong } = readPermissions(answers.permissions);
  const fix = [];
  const look = [];

  const license = LICENSES.find((id) => id.toLowerCase() === answers.license.toLowerCase());
  if (!license) fix.push(`The license has to be one of ${LICENSES.join(", ")}.`);
  if (wrong.length) fix.push(`Under "${SUBMISSION.permissions}", ${wrong.length === 1 ? "this line doesn't" : "these lines don't"} fit \`kind: what exactly | why\`: ${some(wrong)}`);
  if (!answers.permissions) fix.push(`"${SUBMISSION.permissions}" is empty. Write \`nothing\` if the skill needs no access.`);
  for (const id of ["name", "publisher", "summary", "holder"]) if (!answers[id]) fix.push(`"${SUBMISSION[id]}" is empty.`);
  const confirmed = DECLARATIONS.filter((text) => (body ?? "").toLowerCase().includes(`- [x] ${text.toLowerCase()}`));
  if (confirmed.length < DECLARATIONS.length) fix.push("Both boxes under \"Please confirm\" have to be ticked by you.");

  const link = parseSkillLink(answers.link);
  if (!link) fix.push("The link has to lead to a folder in a public repository on github.com.");
  let found = null;
  try {
    if (link) found = await readFolder(link, api);
  } catch (error) {
    if (!(error instanceof Unreadable)) throw error;
    fix.push(error.message);
  }

  let checks = null;
  let pack = null;
  if (found) {
    const main = found.files.find((file) => file.path === "SKILL.md")?.data?.toString("utf8") ?? "";
    const named = main.match(/^name: *["']?([a-z0-9-]+)["']?\s*$/m)?.[1] ?? "";
    // At the top of a repository there is no folder to compare the name with.
    const slug = found.folder ? found.folder.split("/").at(-1) : named;
    const result = inspect({ slug, license: license ?? "", permissions }, found.files, found.origin, quote);
    fix.push(...result.problems.map((text) => text.slice(slug.length + 2)).filter((text) => license || !text.includes("license is missing")).map((text) => `${/^[a-z]/.test(text) ? text[0].toUpperCase() + text.slice(1) : text}.`));
    const asked = result.instructions.asked;
    const covered = asked.filter((item) => item.clear).length;
    checks = [
      ...result.checks,
      {
        name: "Instructions",
        detail: asked.length
          ? `Found ${asked.length} ${asked.length === 1 ? "request" : "requests"} for a command, website, file, app or other skill. The list covers ${covered === asked.length ? "all of them" : `${covered} of them, and the rest are for a person, below`}.`
          : "Found no request for a command, website, file, app or other skill, in the wording this check knows.",
      },
    ];
    if (!result.problems.length) {
      const data = zip(found.files.map((file) => ({ name: `${slug}/${file.path}`, data: file.data, runnable: file.runnable })));
      pack = { sha256: sha("sha256", data), files: found.files.length };
    }

    // Not wrong in themselves, but a person should look before deciding.
    const texts = found.files.filter((file) => file.data).map((file) => ({ path: file.path, text: file.data.toString("utf8") }));
    const installs = texts.filter((file) => INSTALLS.test(file.text)).map((file) => file.path);
    if (installs.length) look.push(`${some(installs)} may install other software, which these checks don't read.`);
    const manifests = texts.filter((file) => MANIFEST.test(file.path)).map((file) => file.path);
    if (manifests.length) look.push(`${some(manifests)} lists other packages. Nobody has checked those.`);
    const unclear = result.instructions.asked.filter((item) => !item.clear && item.kind !== "install");
    for (const item of unclear.slice(0, MAX_UNCLEAR)) look.push(`${quote(item.file)}, line ${item.line}: ${quote(item.what)}. ${item.why}`);
    if (unclear.length > MAX_UNCLEAR) look.push(`There are ${unclear.length - MAX_UNCLEAR} more requests in its instructions that the list doesn't name.`);
    if (permissions.some((permission) => permission.id === "secrets")) look.push("It asks for secrets. Read every line that uses them.");
    if (found.borrowedLicense) look.push("The license comes from the top of the repository. Check that it covers this folder.");
    if (author && author.toLowerCase() !== found.owner.toLowerCase()) look.push(`${quote(author)} submitted it, and the repository belongs to ${quote(found.owner)}.`);
    if (answers.sources) look.push("It says that it includes other people's work. Compare the sources it names.");
    if (listed.includes(slug)) look.push(`A skill called ${quote(slug)} is already listed. This is a new version or a clash of names.`);
  }

  const passed = fix.length === 0;
  const place = found && `https://github.com/${found.repo}/tree/${found.commit}${found.folder ? `/${found.folder.split("/").map(encodeURIComponent).join("/")}` : ""}`;
  const lines = [
    MARK,
    passed ? "### The file checks passed" : `### ${fix.length === 1 ? "One thing needs" : `${fix.length} things need`} fixing`,
    "",
    found
      ? `Checked [the files as they were at commit \`${found.commit.slice(0, 7)}\`](${place}) of ${quote(found.repo)}. This result is for that commit only.`
      : "The files couldn't be read, so nothing in them was checked.",
    "",
    ...(fix.length ? [...fix.map((text) => `- ${text}`), ""] : []),
    ...(passed && checks ? ["| Check | Result |", "| --- | --- |", ...checks.map((check) => `| ${check.name} | ${check.detail} |`), `| Fingerprint | \`${pack.sha256}\`, the SHA-256 of the package that these ${pack.files} files make |`, ""] : []),
    ...(look.length ? ["**For the person who decides**", "", ...look.map((text) => `- ${text}`), ""] : []),
    passed
      ? "Next, a person reads the files and decides. Nothing is listed automatically. These checks look for known patterns and ran nothing. They aren't a security audit, and passing them doesn't mean that a skill is safe."
      : "Fix it, then edit this issue or comment `/check`, and the check runs again.",
    ...(passed ? ["", "If you change the files, comment `/check` to have them read again."] : []),
  ];
  return { passed, text: lines.join("\n") };
}

async function main() {
  const listed = JSON.parse(readFileSync(new URL("../skills/listing.json", import.meta.url), "utf8")).map((skill) => skill.slug);
  const api = github(process.env.GITHUB_TOKEN);

  const [flag, file] = process.argv.slice(2);
  if (flag === "--print") {
    const { passed, text } = await checkSubmission({ body: readFileSync(file, "utf8"), author: null }, { api, listed });
    console.log(text);
    process.exitCode = passed ? 0 : 1;
    return;
  }

  const { issue, repository } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const here = `/repos/${repository.full_name}/issues/${issue.number}`;
  const say = (body) => api(`${here}/comments`, { method: "POST", body: JSON.stringify({ body }) });
  try {
    // The event can be older than the issue, so read it as it is now.
    const now = await api(here);
    const { passed, text } = await checkSubmission({ body: now.body, author: now.user.login }, { api, listed });
    await say(text);
    const [add, remove] = passed ? ["checks passed", "needs changes"] : ["needs changes", "checks passed"];
    await api(`${here}/labels`, { method: "POST", body: JSON.stringify({ labels: [add] }) });
    await api(`${here}/labels/${encodeURIComponent(remove)}`, { method: "DELETE" }).catch(missing);
    console.log(add);
  } catch (error) {
    await say(`${MARK}\n### The check didn't finish\n\nThat is a fault here, not in the skill. Comment \`/check\` to try again.`);
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
