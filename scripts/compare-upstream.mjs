// Compares the copied skills with what their authors publish today.
//
//   node scripts/compare-upstream.mjs                  print the result
//   RESULT='{...}' node scripts/compare-upstream.mjs --record FILE    put a result into the file the site reads
//
// It reads names and hashes from git and nothing else. It never opens, runs or copies an author's new files, it never
// changes skills/, and it never touches the review of a skill. A newer version stays unreviewed until a person copies
// it and runs the checks. See docs/review-record.md.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const git = (folder, ...args) =>
  execFileSync("git", ["-C", folder, ...args], {
    encoding: "utf8",
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });

/** { "path": "mode blob" } for everything at `path`, which is a folder or a single file. */
function tree(repo, path) {
  const entries = git(repo, "ls-tree", "-r", "-z", "HEAD", "--", path).split("\0").filter(Boolean);
  return Object.fromEntries(
    entries.map((entry) => {
      const [, mode, hash, name] = entry.match(/^(\d+) \w+ ([0-9a-f]+)\t([\s\S]+)$/);
      return [name, `${mode} ${hash}`];
    }),
  );
}

/** What differs between the files we checked and the author's newest ones. */
function compareOne(repo, origin) {
  const head = git(repo, "rev-parse", "HEAD").trim();
  const folder = tree(repo, origin.path);
  if (Object.keys(folder).length === 0) return { head, state: "gone", files: [] };

  // A license can come from the top of the author's repository instead of the skill's own folder.
  const ours = Object.entries(origin.files).map(([path, { mode, blob, from }]) => [from ?? `${origin.path}/${path}`, path, `${mode} ${blob}`]);
  const now = { ...folder };
  for (const { from } of Object.values(origin.files)) if (from) Object.assign(now, tree(repo, from));

  const files = [];
  for (const [there, path, was] of ours) {
    if (!now[there]) files.push({ path, how: "removed" });
    else if (now[there] !== was) files.push({ path, how: "changed" });
  }
  const known = new Set(ours.map(([there]) => there));
  for (const there of Object.keys(now)) if (!known.has(there)) files.push({ path: there.slice(origin.path.length + 1), how: "added" });
  if (files.length === 0) return { head, state: "same", files };

  const [commit, date] = git(repo, "log", "-1", "--format=%H %cs", "HEAD", "--", ...new Set([origin.path, ...known])).trim().split(" ");
  return { head, state: "changed", files, latest: { commit, date } };
}

/**
 * `address` turns "owner/name" into something git can clone. Skills whose repository can't be reached go in `failed`.
 * @returns {{ skills: Record<string, any>, failed: string[] }}
 */
export function compareAll(upstream, now = new Date(), address = (repo) => `https://github.com/${repo}.git`) {
  const skills = {};
  const failed = [];
  for (const repo of new Set(Object.values(upstream).map((origin) => origin.repo))) {
    const folder = mkdtempSync(join(tmpdir(), "upstream-"));
    const here = Object.entries(upstream).filter(([, origin]) => origin.repo === repo);
    try {
      // History and names only. File contents stay where they are.
      git(folder, "clone", "--quiet", "--bare", "--filter=blob:none", address(repo), ".");
      for (const [slug, origin] of here) skills[slug] = { pinned: origin.commit, comparedAt: now.toISOString(), ...compareOne(folder, origin) };
    } catch (error) {
      console.error(`${repo}: ${String(error.stderr || error.message).trim()}`);
      for (const [slug] of here) {
        delete skills[slug];
        failed.push(slug);
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }
  return { skills, failed };
}

const SHA = /^[0-9a-f]{40}$/;
const DAY = /^\d{4}-\d\d-\d\d$/;
const need = (ok, what) => {
  if (!ok) throw new Error(`The result has a wrong ${what}.`);
};
const MOST_FILES = 40;

/** Rebuilds an entry from known fields. File names come from strangers, so an odd one is left out and only counted. */
function clean(slug, entry, upstream) {
  need(Object.hasOwn(upstream, slug), "skill");
  need(entry.pinned === upstream[slug].commit, "pinned commit");
  need(SHA.test(entry.head), "head");
  need(!Number.isNaN(Date.parse(entry.comparedAt)), "time");
  need(["same", "changed", "gone"].includes(entry.state), "state");
  need(Array.isArray(entry.files) && entry.files.every((file) => ["added", "changed", "removed"].includes(file.how)), "list of files");
  const result = { pinned: entry.pinned, head: entry.head, comparedAt: new Date(entry.comparedAt).toISOString(), state: entry.state };
  if (entry.state === "changed") {
    need(SHA.test(entry.latest?.commit) && DAY.test(entry.latest?.date), "latest commit");
    result.latest = { commit: entry.latest.commit, date: entry.latest.date };
    result.changes = entry.files.length;
    result.files = entry.files
      .filter((file) => /^[\w.@+ /-]{1,120}$/.test(file.path))
      .slice(0, MOST_FILES)
      .map(({ path, how }) => ({ path, how }));
  }
  return result;
}

/**
 * The new file for the site. A skill that couldn't be compared this time keeps its older entry with its older date,
 * and `noticed` keeps the day a change was first seen.
 * @returns {{ skills: Record<string, any> }}
 */
export function merge(before, result, upstream) {
  const skills = {};
  for (const slug of Object.keys(upstream)) {
    const old = before?.skills?.[slug];
    const fresh = result.skills[slug];
    if (!fresh) {
      if (old?.pinned === upstream[slug].commit) skills[slug] = old;
      continue;
    }
    const entry = clean(slug, fresh, upstream);
    if (entry.state !== "same") {
      const known = old?.pinned === entry.pinned && old.state !== "same" && DAY.test(old.noticed);
      entry.noticed = known ? old.noticed : entry.comparedAt.slice(0, 10);
    }
    skills[slug] = entry;
  }
  return { skills };
}

function main() {
  const upstream = JSON.parse(readFileSync(join(import.meta.dirname, "../skills/upstream.json"), "utf8"));
  const at = process.argv.indexOf("--record");
  if (at > 0) {
    const file = process.argv[at + 1];
    const before = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
    writeFileSync(file, `${JSON.stringify(merge(before, JSON.parse(process.env.RESULT), upstream), null, 2)}\n`);
    return;
  }
  const result = compareAll(upstream);
  for (const [slug, entry] of Object.entries(result.skills)) console.log(`${slug}: ${entry.state}${entry.files.length ? `, ${entry.files.length} files` : ""}`);
  for (const slug of result.failed) console.log(`${slug}: couldn't be compared`);
  // JSON without line breaks, so a file name can't add an output of its own.
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `result=${JSON.stringify(result)}\nfailed=${result.failed.join(" ")}\n`);
  else console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
