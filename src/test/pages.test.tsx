import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { ReportButton } from "@/components/report-button";
import { Directory } from "@/components/directory";
import { SiteHeader } from "@/components/site-header";
import { SkillDetail } from "@/components/skill-detail";
import { findSkill, skillMd, skills } from "@/data/skills";
import { downloadUrl, formatDate, installCommand } from "@/lib/skill";
import { push } from "./setup";

const cards = () => screen.queryAllByRole("article");
const openSkill = (slug: string) => render(<SkillDetail skill={findSkill(slug)!} skillMd={skillMd(slug)} />);

beforeEach(() => push.mockClear());

describe("homepage", () => {
  it("searches the directory and links every category", async () => {
    render(<HomePage />);
    await userEvent.type(screen.getByRole("searchbox"), "release notes{Enter}");
    expect(push).toHaveBeenCalledWith("/skills?q=release+notes");
    expect(screen.getByRole("link", { name: /^Design/ })).toHaveAttribute("href", "/skills?category=design");
    expect(cards()).toHaveLength(5);
  });

  it("drops prints from the line when access is crossed out", async () => {
    render(<HomePage />);
    const yard = within(screen.getByRole("region", { name: "All skills" }));
    expect(yard.getByRole("status")).toHaveTextContent("12 of 12 still hanging");
    await userEvent.click(yard.getByRole("button", { name: "No network" }));
    await userEvent.click(yard.getByRole("button", { name: "No commands" }));
    expect(yard.getByRole("status")).toHaveTextContent("2 of 12 still hanging");
    expect(yard.getAllByRole("link", { name: /^(?!Browse)/ })).toHaveLength(2);
    expect(yard.getByRole("link", { name: "Browse 2" })).toHaveAttribute("href", "/skills?avoid=network,shell");
    await userEvent.click(yard.getByRole("button", { name: "No network" }));
    await userEvent.click(yard.getByRole("button", { name: "No commands" }));
    expect(yard.getByRole("status")).toHaveTextContent("12 of 12 still hanging");
  });
});

describe("directory", () => {
  it("shows every required field on a card", () => {
    render(<Directory skills={[findSkill("changelog-weaver")!]} />);
    const card = cards()[0];
    for (const text of ["Changelog Weaver", "Skillyard", "Files checked", "MIT", "git, release notes, changelog", findSkill("changelog-weaver")!.version, "Free"]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
    expect(card).toHaveTextContent("Claude Code, Codex, Gemini CLI, Cursor");
    expect(card).toHaveTextContent("Turns the commits since your last release into notes");
    // Nobody has counted downloads or rated anything, so neither is shown.
    expect(card).not.toHaveTextContent(/downloads|rating/i);
  });

  it("combines search and filters, keeps them in the address, and clears them", async () => {
    render(<Directory skills={skills} />);
    expect(cards()).toHaveLength(skills.length);
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Files checked" }));
    await userEvent.click(screen.getByRole("radio", { name: "Free" }));
    await userEvent.click(screen.getByRole("checkbox", { name: /^Codex/ }));
    expect(cards()).toHaveLength(skills.length);
    await userEvent.click(screen.getByRole("button", { name: "No browser control" }));
    expect(cards()).toHaveLength(skills.length - 1);
    await userEvent.type(screen.getByRole("searchbox"), "accessibility");
    expect(cards()).toHaveLength(2);
    expect(window.location.search).toBe("?q=accessibility&avoid=browser&works=codex-cli&price=free&verified=1");
    await userEvent.click(screen.getByRole("button", { name: /^Everyday/ }));
    expect(screen.getByText("No skills match all of that")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear search and filters" }));
    expect(cards()).toHaveLength(skills.length);
    expect(window.location.search).toBe("");
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("takes filters off one at a time, and offers a way back from an empty list", async () => {
    window.history.replaceState(null, "", "/skills?category=everyday&verified=1&avoid=network");
    render(<Directory skills={skills} />);
    expect(cards()).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Drop No network, see 1" }));
    expect(cards()).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: /^Files checked/ }));
    expect(window.location.search).toBe("?category=everyday");
  });

  it("jumps to the search box with /, but not while typing", async () => {
    render(<Directory skills={skills} />);
    await userEvent.keyboard("/");
    expect(screen.getByRole("searchbox")).toHaveFocus();
    await userEvent.keyboard("a/b");
    expect(screen.getByRole("searchbox")).toHaveValue("a/b");
  });

  it("saves skills in this browser and lists them", async () => {
    window.history.replaceState(null, "", "/skills?saved=1");
    const { rerender } = render(<Directory skills={skills} />);
    expect(screen.getByText("Nothing saved yet")).toBeInTheDocument();
    window.history.replaceState(null, "", "/skills");
    rerender(<Directory skills={[...skills]} />);
    await userEvent.click(screen.getByRole("button", { name: "Save CSV Janitor" }));
    expect(screen.getByRole("button", { name: "Save CSV Janitor" })).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("skillyard.saved")).toBe('["csv-janitor"]');
    window.history.replaceState(null, "", "/skills?saved=1");
    rerender(<Directory skills={[...skills]} />);
    expect(cards()).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Save CSV Janitor" }));
    expect(screen.getByText("Nothing saved yet")).toBeInTheDocument();
  });

  it("leafs through the list in a quick look", async () => {
    const user = userEvent.setup();
    render(<Directory skills={skills} />);
    await user.click(screen.getByRole("button", { name: "Quick look at Changelog Weaver" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByRole("heading", { level: 2 })).toHaveTextContent("Changelog Weaver");
    expect(dialog.getByText("git describe")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Copy prompt" }));
    expect(await navigator.clipboard.readText()).toBe("Write the changelog for the next release.");
    await user.keyboard("{ArrowRight}");
    expect(dialog.getByRole("heading", { level: 2 })).toHaveTextContent(skills[1].name);
    expect(dialog.getByRole("button", { name: "Copy prompt" })).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(dialog.getByRole("heading", { level: 2 })).toHaveTextContent("Chart Picker");
    expect(dialog.getByText("Files checked")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("follows a link that changes the address while the page is open", async () => {
    const { rerender } = render(<Directory skills={skills} />);
    await userEvent.type(screen.getByRole("searchbox"), "csv");
    expect(cards()).toHaveLength(2);
    expect(cards()[1]).toHaveTextContent("CSV Janitor");
    window.history.replaceState(null, "", "/skills");
    rerender(<Directory skills={[...skills]} />);
    expect(cards()).toHaveLength(skills.length);
    window.history.replaceState(null, "", "/skills?q=csv");
    rerender(<Directory skills={[...skills]} />);
    expect(screen.getByRole("searchbox")).toHaveValue("csv");
  });

  it("opens with the filters in a shared link", () => {
    window.history.replaceState(null, "", "/skills?category=design&sort=name");
    render(<Directory skills={skills} />);
    expect(cards().map((c) => within(c).getByRole("heading").textContent)).toEqual(["Alt Text Bench", "Contrast Keeper"]);
    expect(screen.getByRole("button", { name: /^Design/ })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("header", () => {
  it.each([
    ["/skills/", "Browse"],
    ["/skills/?saved=1", "Saved"],
    ["/submit/", "Submit a skill"],
  ])("marks where you are on %s", (address, name) => {
    window.history.replaceState(null, "", address);
    render(<SiteHeader />);
    const current = screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual([name]);
  });
});

describe("skill page", () => {
  it("says where a skill is from, that its files were checked and that it was tried, each on its own", () => {
    openSkill("changelog-weaver");
    for (const text of ["Original", "Files checked", "Tried", "Source: written for this site", "Files: automatic checks passed", "Person: nobody has read it yet", "Use: tried by a Claude agent"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    cleanup();
    // What was tried is one version. A newer one starts from nothing.
    render(<SkillDetail skill={{ ...findSkill("webapp-testing")!, version: "next" }} skillMd="" />);
    for (const text of ["Copied unchanged", "This version not tried", "Use: this version hasn't been tried", "Version 719bc4d, Dec 31, 2026"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    cleanup();
    render(<SkillDetail skill={{ ...skills[0], package: null }} skillMd="" />);
    expect(screen.queryByText("Files checked")).not.toBeInTheDocument();
    expect(screen.getAllByText("Not checked yet")[0]).toBeInTheDocument();
    expect(screen.getByText(/^Not ready to install/)).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("says for each agent what was really tried, and lets go of it when the version changes", () => {
    openSkill("csv-janitor");
    const row = (name: string) => within(screen.getByRole("region", { name: "How well it is tested in each agent" })).getByText(name).closest("li")!;
    expect(row("Claude Code")).toHaveTextContent(/Partly tested.*signed-in Claude Code yet\. Checked Jan 1, 2027/);
    for (const name of ["Codex", "Gemini CLI", "Cursor"]) {
      expect(row(name)).toHaveTextContent("Documented, not tested");
      expect(within(row(name)).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^https:/));
    }
    cleanup();
    render(<SkillDetail skill={{ ...findSkill("csv-janitor")!, version: "9.0.0" }} skillMd="" />);
    expect(row("Claude Code")).toHaveTextContent("Documented, not tested");
  });

  it("counts a person's reading only for the exact package they read", () => {
    const skill = findSkill("chart-picker")!;
    const reader = { name: "Robin Vale", on: "2027-01-02", sha256: skill.package!.sha256 };
    render(<SkillDetail skill={{ ...skill, reader }} skillMd="" />);
    expect(screen.getByText("Person: read by somebody")).toBeInTheDocument();
    expect(screen.getByText("Robin Vale, Jan 2, 2027")).toBeInTheDocument();
    cleanup();
    render(<SkillDetail skill={{ ...skill, reader: { ...reader, sha256: "0".repeat(64) } }} skillMd="" />);
    expect(screen.getByText("Person: nobody has read it yet")).toBeInTheDocument();
    expect(screen.queryByText(/Robin Vale/)).not.toBeInTheDocument();
  });

  it.each(skills.map((s) => s.slug))("%s has a complete record", (slug) => {
    const skill = findSkill(slug)!;
    openSkill(slug);
    const record = screen.getByRole("region", { name: "Review record" });
    expect(record).toHaveTextContent(`It is about version ${skill.version} and no other`);
    expect(record).toHaveTextContent(`checked ${formatDate(skill.package!.checkedOn)}`);
    expect(record).toHaveTextContent(skill.package!.sha256);
    for (const check of skill.package!.checks) expect(record).toHaveTextContent(check.detail);
    expect(record).toHaveTextContent("Person: nobody has read it yet");
    expect(skill.origin === "copied").toBe(skill.upstream !== undefined);
    if (skill.upstream) {
      const { repo, commit, path } = skill.upstream;
      expect(within(record).getByRole("link", { name: commit })).toHaveAttribute("href", `https://github.com/${repo}/tree/${commit}/${path}`);
    } else expect(record).toHaveTextContent("no other source to compare it with");
  });

  it.each(skills.map((s) => s.slug))("%s shows license and permissions before any install step", (slug) => {
    const skill = findSkill(slug)!;
    const { container } = openSkill(slug);
    const text = container.textContent!;
    const install = text.search(/Installfor/);
    expect(install).toBeGreaterThan(0);
    expect(text.indexOf(`License${skill.license}`)).toBeLessThan(install);
    for (const p of skill.permissions) {
      expect(text.indexOf(p.reason)).toBeGreaterThan(0);
      expect(text.indexOf(p.reason)).toBeLessThan(install);
    }
    expect(text).not.toContain("curl -fsSLO");
    expect(container.querySelector('a[href$=".zip"]')).toBeNull();
    expect(text).toContain(skill.package!.sha256);
    expect(screen.getByLabelText("SKILL.md").textContent).toBe(skillMd(slug));
  });

  it("reveals the command and the download only after confirming, and copies it", async () => {
    const user = userEvent.setup();
    const skill = findSkill("webapp-testing")!;
    openSkill(skill.slug);
    // The buttons are there from the start, gray, so it is clear where installing happens.
    expect(screen.getByRole("button", { name: "Copy install command" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Download the .zip" })).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /read the license and permissions/ }));
    await user.selectOptions(screen.getByLabelText("for"), "Cursor");
    const command = installCommand(skill.package!, skill.slug, "cursor");
    expect(document.querySelector(".command code")!.textContent).toBe(command);
    expect(screen.getByRole("link", { name: /^Download the \.zip/ })).toHaveAttribute("href", downloadUrl(skill.package!));
    await user.click(screen.getByRole("button", { name: "Copy install command" }));
    expect(await navigator.clipboard.readText()).toBe(command);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.getByLabelText("Remove command")).toHaveTextContent("rm -r ~/.cursor/skills/webapp-testing");
    await user.selectOptions(screen.getByLabelText("on"), "Windows");
    expect(document.querySelector(".command code")!.textContent).toBe(installCommand(skill.package!, skill.slug, "cursor", "windows"));
    expect(screen.getByLabelText("Remove command")).toHaveTextContent('Remove-Item -Recurse -Force "$HOME/.cursor/skills/webapp-testing"');
    await user.click(screen.getByRole("checkbox", { name: /read the license and permissions/ }));
    expect(document.querySelector(".command")).toBeNull();
    expect(screen.queryByRole("link", { name: /^Download the \.zip/ })).not.toBeInTheDocument();
  });

  it("says what installing does before it can be copied, for the chosen agent and system", async () => {
    const user = userEvent.setup();
    openSkill("csv-janitor");
    await user.selectOptions(screen.getByLabelText("for"), "Claude Code");
    await user.selectOptions(screen.getByLabelText("on"), "macOS or Linux");
    await user.click(screen.getByText("Adds 3 files and keeps your old copy"));
    const panel = screen.getByRole("complementary", { name: "License, permissions and install" });
    expect(panel).toHaveTextContent("Adds 3 files and keeps your old copy");
    const steps = screen.getByLabelText("What the command does");
    for (const text of ["from 2ee2ee2ee.github.io", "fingerprint", "LICENSE, SKILL.md, scripts/janitor.py", "runs none of them", "~/.claude/skills/csv-janitor", "~/.skillyard/claude-code/csv-janitor", "your old copy goes back"]) {
      expect(steps).toHaveTextContent(text);
    }
    expect(panel.textContent).not.toContain("curl -fsSLO");
    await user.selectOptions(screen.getByLabelText("for"), "Codex");
    await user.selectOptions(screen.getByLabelText("on"), "Windows");
    expect(panel).toHaveTextContent("$HOME/.agents/skills/csv-janitor");
    expect(steps).toHaveTextContent("$HOME/.skillyard/codex-cli/csv-janitor");
    expect(screen.getByLabelText("Restore command")).toHaveTextContent("$HOME/.skillyard/codex-cli/csv-janitor/*/old");
    await user.click(screen.getByRole("checkbox"));
    expect(steps.closest("details")).not.toHaveAttribute("open");
    expect(panel.querySelector(".command")).toBeInTheDocument();
  });

  it("shows what the instructions ask for, and leaves open what it can't match", () => {
    openSkill("webapp-testing");
    const record = screen.getByRole("region", { name: "Review record" });
    expect(within(record).getByText("Instructions: 1 point for a person to look at")).toBeInTheDocument();
    const open = within(within(record).getByRole("list", { name: "For a person to look at" }));
    expect(open.getByText("DO NOT read the source")).toBeInTheDocument();
    const commit = findSkill("webapp-testing")!.upstream!.commit;
    expect(open.getByRole("link")).toHaveAttribute("href", `https://github.com/anthropics/skills/blob/${commit}/skills/webapp-testing/SKILL.md?plain=1#L14`);
    expect(record).toHaveTextContent("This isn't a security audit");
    cleanup();
    openSkill("citation-checker");
    expect(screen.getByText("Instructions: nothing beyond the label found")).toBeInTheDocument();
  });

  it("never lists an agent as tested when only its file format is documented", async () => {
    openSkill("csv-janitor");
    expect(screen.getByRole("region", { name: "In plain words" })).toHaveTextContent("It has been partly tested in Claude Code, and not in the others.");
    cleanup();
    render(<Directory skills={skills} />);
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(document.body).not.toHaveTextContent(/Works with/i);
    expect(screen.getByRole("group", { name: "Installs in" })).toBeInTheDocument();
  });

  it("starts the install step with the agent chosen before", async () => {
    openSkill("csv-janitor");
    await userEvent.selectOptions(screen.getByLabelText("for"), "Gemini CLI");
    cleanup();
    openSkill("alt-text-bench");
    expect(screen.getByLabelText("for")).toHaveValue("gemini-cli");
  });

  it("answers in plain words what it reaches", () => {
    openSkill("packing-forecast");
    const plain = within(screen.getByRole("region", { name: "In plain words" }));
    expect(plain.getByText("Does it use the internet?").nextSibling).toHaveTextContent("Yes, it contacts: geocoding-api.open-meteo.com, api.open-meteo.com.");
    expect(plain.getByText("Does it want my passwords?").nextSibling).toHaveTextContent("No");
    cleanup();
    openSkill("chart-picker");
    expect(screen.getByText("Does it run programs?").nextSibling).toHaveTextContent("No.");
  });

  it("opens a report on GitHub, filled in", async () => {
    const opened = vi.fn();
    vi.stubGlobal("open", opened);
    openSkill("csv-janitor");
    await userEvent.click(screen.getByRole("button", { name: "Report this skill" }));
    await userEvent.click(screen.getByRole("button", { name: "Continue on GitHub" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose what's wrong.");
    await userEvent.click(screen.getByRole("radio", { name: "Something else" }));
    await userEvent.click(screen.getByRole("button", { name: "Continue on GitHub" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Say what happened");
    await userEvent.type(screen.getByLabelText(/^Details/), "The log is empty");
    expect(opened).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Continue on GitHub" }));
    const which = `CSV Janitor ${findSkill("csv-janitor")!.version}`;
    expect(Object.fromEntries(new URL(opened.mock.calls[0][0]).searchParams)).toEqual({
      template: "report-skill.yml",
      title: `Report: ${which}`,
      skill: which,
      reason: "Something else",
      details: "The log is empty",
    });
    expect(screen.getByText(/Nothing is sent until you press Create/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
  });

  it("sends only security reports the private way, once there is one", async () => {
    const opened = vi.fn();
    vi.stubGlobal("open", opened);
    render(<ReportButton skill={findSkill("csv-janitor")!} privateRoute />);
    await userEvent.click(screen.getByRole("button", { name: "Report this skill" }));
    await userEvent.click(screen.getByRole("radio", { name: /takes credentials/ }));
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(opened).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Open the private form" })).toHaveAttribute("href", expect.stringMatching(/\/security\/advisories\/new$/));
  });
});
