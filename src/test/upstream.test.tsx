import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { compareAll, merge } from "../../scripts/compare-upstream.mjs";
import { SkillDetail } from "@/components/skill-detail";
import { findSkill } from "@/data/skills";
import { comparisonFor, describeChanges, isLate } from "@/lib/upstream";

const NOW = new Date("2027-01-05T09:23:00Z");

/** A pretend author with a real git repository on this computer. */
function author() {
  const root = mkdtempSync(join(tmpdir(), "author-"));
  const repo = join(root, "harbor/skills");
  mkdirSync(join(repo, "skills/tide-table/scripts"), { recursive: true });
  const git = (...args: string[]) =>
    execFileSync("git", ["-C", repo, "-c", "user.name=a", "-c", "user.email=a@example.com", "-c", "commit.gpgsign=false", ...args], { encoding: "utf8" }).trim();
  const write = (path: string, text: string) => writeFileSync(join(repo, path), text);
  const commit = () => {
    git("add", "-A");
    git("commit", "--quiet", "-m", "x");
    return git("rev-parse", "HEAD");
  };
  write("LICENSE", "MIT");
  write("README.md", "Skills");
  write("skills/tide-table/SKILL.md", "one");
  write("skills/tide-table/scripts/tide.py", "print('high')");
  git("init", "--quiet");
  const pinned = commit();
  const blob = (path: string) => git("rev-parse", `${pinned}:${path}`);
  const upstream = {
    "tide-table": {
      repo: "harbor/skills",
      path: "skills/tide-table",
      commit: pinned,
      date: "2027-01-01",
      files: {
        "SKILL.md": { mode: "100644", blob: blob("skills/tide-table/SKILL.md") },
        "scripts/tide.py": { mode: "100644", blob: blob("skills/tide-table/scripts/tide.py") },
        LICENSE: { mode: "100644", blob: blob("LICENSE"), from: "LICENSE" },
      },
    },
  };
  const compare = (when = NOW) => compareAll(upstream, when, (name: string) => `file://${join(root, name)}`);
  return { repo, write, commit, pinned, upstream, compare, skill: () => compare().skills["tide-table"] };
}

describe("comparing with the author", () => {
  it("finds nothing when the author changed something else", () => {
    const a = author();
    expect(a.skill()).toMatchObject({ state: "same", pinned: a.pinned, head: a.pinned, files: [] });
    a.write("README.md", "More skills");
    const head = a.commit();
    expect(a.skill()).toMatchObject({ state: "same", pinned: a.pinned, head });
  });

  it("names changed, added and removed files, and the commit that did it", () => {
    const a = author();
    a.write("skills/tide-table/SKILL.md", "two");
    a.write("skills/tide-table/NOTES.md", "new");
    rmSync(join(a.repo, "skills/tide-table/scripts/tide.py"));
    const changed = a.commit();
    a.write("README.md", "Later");
    a.commit();
    const found = a.skill();
    expect(found.state).toBe("changed");
    expect(found.latest.commit).toBe(changed);
    expect(found.files).toEqual([
      { path: "SKILL.md", how: "changed" },
      { path: "scripts/tide.py", how: "removed" },
      { path: "NOTES.md", how: "added" },
    ]);
  });

  it("notices a license at the top of the repository and a file that became runnable", () => {
    const a = author();
    a.write("LICENSE", "All rights reserved");
    chmodSync(join(a.repo, "skills/tide-table/scripts/tide.py"), 0o755);
    a.commit();
    expect(a.skill().files).toEqual([
      { path: "scripts/tide.py", how: "changed" },
      { path: "LICENSE", how: "changed" },
    ]);
  });

  it("says when the skill is no longer there", () => {
    const a = author();
    renameSync(join(a.repo, "skills/tide-table"), join(a.repo, "skills/tides"));
    a.commit();
    expect(a.skill()).toMatchObject({ state: "gone", files: [] });
  });

  it("never turns a failure into good news", () => {
    const a = author();
    const before = merge(null, a.compare(new Date("2027-01-02T09:00:00Z")), a.upstream);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failed = compareAll(a.upstream, NOW, () => "file:///nowhere");
    expect(failed).toEqual({ skills: {}, failed: ["tide-table"] });
    expect(merge(before, failed, a.upstream)).toEqual(before);
    expect(merge(null, failed, a.upstream)).toEqual({ skills: {} });
  });

  it("keeps the day a change was first noticed, and starts again for a new pinned commit", () => {
    const a = author();
    a.write("skills/tide-table/SKILL.md", "two");
    const next = a.commit();
    const first = merge(null, a.compare(new Date("2027-01-03T09:00:00Z")), a.upstream);
    const second = merge(first, a.compare(NOW), a.upstream);
    expect(second.skills["tide-table"]).toMatchObject({ noticed: "2027-01-03", comparedAt: NOW.toISOString(), changes: 1 });
    const repinned = { "tide-table": { ...a.upstream["tide-table"], commit: next } };
    expect(merge(second, { skills: {}, failed: [] }, repinned)).toEqual({ skills: {} });
  });

  it("drops odd file names but still counts them, and refuses a result that doesn't fit", () => {
    const a = author();
    a.write("skills/tide-table/<img src=x>.md", "new");
    a.write("skills/tide-table/a\nresult={}", "new");
    a.commit();
    const entry = merge(null, a.compare(), a.upstream).skills["tide-table"];
    expect(entry).toMatchObject({ changes: 2, files: [] });
    const good = a.compare();
    for (const change of [{ pinned: "0".repeat(40) }, { state: "reviewed" }, { head: "main" }, { comparedAt: "soon" }]) {
      const bad = { skills: { "tide-table": { ...good.skills["tide-table"], ...change } }, failed: [] };
      expect(() => merge(null, bad, a.upstream)).toThrow("wrong");
    }
    expect(() => merge(null, { skills: { other: good.skills["tide-table"] }, failed: [] }, { ...a.upstream, other: a.upstream["tide-table"] })).not.toThrow();
  });

  it("leaves the skills, their packages and their reviews alone", () => {
    const workflow = readFileSync(".github/workflows/compare-upstream.yml", "utf8");
    expect(workflow).toContain("permissions: {}");
    expect(workflow.match(/^ +\w+: write$/gm)).toEqual(["      contents: write"]);
    expect(workflow.match(/git add .*/g)).toEqual(["git add upstream-status.json"]);
    expect(workflow).not.toMatch(/npm|pack-skills/);
  });
});

describe("what the page says about it", () => {
  const skill = findSkill("webapp-testing")!;
  const entry = { pinned: skill.upstream!.commit, head: "a".repeat(40), comparedAt: new Date().toISOString(), state: "same" };
  const changed = {
    ...entry,
    state: "changed",
    noticed: "2027-01-03",
    latest: { commit: "b".repeat(40), date: "2027-01-02" },
    changes: 2,
    files: [{ path: "SKILL.md", how: "changed" }, { path: "scripts/new.py", how: "added" }],
  };

  // The file is asked for once per visit, so each test starts with a fresh copy of the code.
  beforeEach(() => vi.resetModules());
  const open = async (answer: unknown, status = 200) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(answer), { status })));
    const { SkillDetail: Fresh } = await import("@/components/skill-detail");
    render(<Fresh skill={skill} skillMd="" />);
  };

  it("says that nothing changed, and when that was looked at", async () => {
    await open({ skills: { "webapp-testing": entry } });
    expect(await screen.findByText(/hasn't changed it since the version we checked/)).toBeInTheDocument();
    expect(screen.getByText(/^Compared .*A script does this every day\.$/)).toBeInTheDocument();
    expect(screen.queryByText("Newer version not reviewed")).not.toBeInTheDocument();
  });

  it("marks a newer version as not reviewed, without taking back the checks of ours", async () => {
    await open({ skills: { "webapp-testing": changed } });
    expect(await screen.findByRole("link", { name: "Newer version not reviewed" })).toHaveAttribute("href", "#upstream");
    expect(screen.getByText("The author has a newer version, and it hasn't been reviewed.")).toBeInTheDocument();
    expect(screen.getByText(/1 file changed, 1 added, last on Jan 2, 2027/)).toHaveTextContent("still gets the version we checked");
    expect(screen.getByRole("link", { name: "See the author's changes" })).toHaveAttribute(
      "href",
      `https://github.com/anthropics/skills/commits/${"b".repeat(40)}/skills/webapp-testing`,
    );
    expect(screen.getByText(/first noticed Jan 3, 2027/)).toBeInTheDocument();
    expect(screen.getByText("Files checked")).toBeInTheDocument();
    expect(screen.getByText("Files: automatic checks passed")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/unsafe|dangerous/i);
  });

  it("says when the skill is gone from its source", async () => {
    await open({ skills: { "webapp-testing": { ...entry, state: "gone", noticed: "2027-01-03" } } });
    expect(await screen.findByText("No longer at its source")).toBeInTheDocument();
  });

  it.each([
    ["the file is missing", {}, 404],
    ["the skill isn't in it", { skills: {} }, 200],
    ["it is about another commit", { skills: { "webapp-testing": { ...entry, pinned: "c".repeat(40) } } }, 200],
    ["the entry is broken", { skills: { "webapp-testing": { ...changed, latest: null } } }, 200],
    ["the file is nonsense", "no", 200],
  ])("doesn't claim to be up to date when %s", async (_, answer, status) => {
    await open(answer, status);
    expect(await screen.findByText(/The last result isn't available/)).toBeInTheDocument();
    expect(screen.queryByText(/hasn't changed it/)).not.toBeInTheDocument();
  });

  it("says so when the daily comparison has stopped", async () => {
    await open({ skills: { "webapp-testing": { ...entry, comparedAt: new Date(Date.now() - 4 * 86_400_000).toISOString() } } });
    expect(await screen.findByText(/this result is old and there may be a newer version/)).toBeInTheDocument();
  });

  it("asks for nothing on the page of a skill that was written here", () => {
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    render(<SkillDetail skill={findSkill("csv-janitor")!} skillMd="" />);
    expect(fetched).not.toHaveBeenCalled();
  });

  it("counts in words", () => {
    const found = comparisonFor(skill, { skills: { "webapp-testing": changed } })!;
    expect(describeChanges(found)).toBe("1 file changed, 1 added");
    expect(describeChanges({ ...found, changes: 5 })).toBe("5 files differ");
    expect(isLate({ ...found, comparedAt: "2027-01-01T09:00:00Z" }, new Date("2027-01-04T08:00:00Z"))).toBe(false);
  });
});
