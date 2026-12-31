import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import { Directory } from "@/components/directory";
import { SiteHeader } from "@/components/site-header";
import { SkillDetail } from "@/components/skill-detail";
import { Readme } from "@/components/markdown";
import { findSkill, skills } from "@/data/skills";
import { push } from "./setup";

const cards = () => screen.queryAllByRole("article");
const openSkill = (slug: string) => render(<SkillDetail skill={findSkill(slug)!} />);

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
    expect(yard.getByRole("status")).toHaveTextContent("7 of 12 still hanging");
    expect(yard.getAllByRole("link", { name: /^(?!Browse)/ })).toHaveLength(7);
    expect(yard.getByRole("link", { name: "Browse 7" })).toHaveAttribute("href", "/skills?avoid=network,shell");
    await userEvent.click(yard.getByRole("button", { name: "No network" }));
    await userEvent.click(yard.getByRole("button", { name: "No commands" }));
    expect(yard.getByRole("status")).toHaveTextContent("12 of 12 still hanging");
  });
});

describe("directory", () => {
  it("shows every required field on a card", () => {
    render(<Directory skills={[findSkill("changelog-weaver")!]} />);
    const card = cards()[0];
    for (const text of ["Changelog Weaver", "Juniper Oakes", "Verified", "MIT", "git, release notes, changelog", "2.4.1", "Free"]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
    expect(card).toHaveTextContent("Claude Code, Codex CLI, Claude, GPT");
    expect(card).toHaveTextContent("4.8");
    expect(card).toHaveTextContent("48k");
    expect(card).toHaveTextContent("Turns merged commits into release notes");
  });

  it("combines search and filters, keeps them in the address, and clears them", async () => {
    render(<Directory skills={skills} />);
    expect(cards()).toHaveLength(skills.length);
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Verified only" }));
    await userEvent.click(screen.getByRole("radio", { name: "Paid" }));
    expect(cards()).toHaveLength(3);
    await userEvent.click(screen.getByRole("checkbox", { name: "Codex CLI" }));
    expect(cards()).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "No secrets" }));
    await userEvent.type(screen.getByRole("searchbox"), "test");
    expect(cards()).toHaveLength(1);
    expect(window.location.search).toBe("?q=test&avoid=secrets&works=codex-cli&price=paid&verified=1");
    await userEvent.click(screen.getByRole("button", { name: /^Everyday/ }));
    expect(screen.getByText("No skills match all of that")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear search and filters" }));
    expect(cards()).toHaveLength(skills.length);
    expect(window.location.search).toBe("");
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("takes filters off one at a time, and offers a way back from an empty list", async () => {
    window.history.replaceState(null, "", "/skills?category=operations&price=paid&avoid=secrets");
    render(<Directory skills={skills} />);
    expect(cards()).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Drop No secrets, see 1" }));
    expect(cards()).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: /^Paid/ }));
    expect(cards()).toHaveLength(2);
    expect(window.location.search).toBe("?category=operations");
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
    expect(dialog.getByText("git tag --list")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Copy prompt" }));
    expect(await navigator.clipboard.readText()).toBe("Write the changelog for the next release. Treat it as a minor version.");
    await user.keyboard("{ArrowRight}");
    expect(dialog.getByRole("heading", { level: 2 })).toHaveTextContent("Decision Distiller");
    expect(dialog.getByRole("button", { name: "Copy prompt" })).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(dialog.getByRole("heading", { level: 2 })).toHaveTextContent("Form Rehearsal");
    expect(dialog.getByText("Scan pending")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("follows a link that changes the address while the page is open", async () => {
    const { rerender } = render(<Directory skills={skills} />);
    await userEvent.type(screen.getByRole("searchbox"), "csv");
    expect(cards()).toHaveLength(3);
    expect(cards()[0]).toHaveTextContent("CSV Janitor");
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
  it.each([
    ["changelog-weaver", "Verified"],
    ["locale-lint", "Not verified"],
    ["chart-picker", "Scan pending"],
  ])("says at the top whether %s is verified", (slug, status) => {
    openSkill(slug);
    expect(screen.getAllByText(status)[0]).toBeInTheDocument();
  });

  it.each(skills.map((s) => s.slug))("%s shows license and permissions before any install step", (slug) => {
    const skill = findSkill(slug)!;
    const { container } = openSkill(slug);
    const text = container.textContent!;
    const install = text.search(/Installfor|InstallI've read|Not ready to install/);
    expect(install).toBeGreaterThan(0);
    expect(text.indexOf(`License${skill.license}`)).toBeLessThan(install);
    for (const p of skill.permissions) {
      expect(text.indexOf(p.reason)).toBeGreaterThan(0);
      expect(text.indexOf(p.reason)).toBeLessThan(install);
    }
    expect(text).not.toContain("skillyard install");
  });

  it("reveals the command only after confirming, and copies it", async () => {
    const user = userEvent.setup();
    openSkill("flaky-test-finder");
    // The button is there from the start, gray, so it is clear where installing happens.
    expect(screen.getByRole("button", { name: "Copy install command" })).toBeDisabled();
    expect(document.querySelector("code.select-all")).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: /read the license and permissions/ }));
    await user.selectOptions(screen.getByLabelText("for"), "Cursor");
    const command = "skillyard install halden-works/flaky-test-finder@1.3.0 --agent cursor";
    expect(document.querySelector("code.select-all")).toHaveTextContent(command);
    expect(screen.getByText(/This skill costs \$12/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy install command" }));
    expect(await navigator.clipboard.readText()).toBe(command);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /read the license and permissions/ }));
    expect(document.querySelector("code.select-all")).toBeNull();
  });

  it("starts the install step with the agent chosen before", async () => {
    window.localStorage.setItem("skillyard.agent", '"cursor"');
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    openSkill("schema-sleuth");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.selectOptions(screen.getByLabelText("for"), "Gemini CLI");
    screen.getByText("--agent");
    cleanup();
    openSkill("alt-text-bench");
    await userEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByLabelText("for")).toHaveValue("gemini-cli");
  });

  it("won't install a skill whose scan is pending", () => {
    openSkill("form-rehearsal");
    expect(screen.getByText("Not ready to install")).toBeInTheDocument();
    expect(screen.getByText("Malware scan pending")).toBeInTheDocument();
    expect(screen.queryByText("Verified")).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("takes a report without sending it", async () => {
    openSkill("csv-janitor");
    await userEvent.click(screen.getByRole("button", { name: "Report this skill" }));
    await userEvent.click(screen.getByRole("button", { name: "Send report" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose what's wrong.");
    await userEvent.click(screen.getByRole("radio", { name: "Something else" }));
    await userEvent.click(screen.getByRole("button", { name: "Send report" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Say what happened");
    await userEvent.type(screen.getByLabelText("Details"), "The log is empty");
    await userEvent.click(screen.getByRole("button", { name: "Send report" }));
    expect(screen.getByText("Report recorded")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
  });
});

it("never renders HTML or images from a README", () => {
  const { container } = render(
    <Readme>{'Hi <img src="https://x.test/a.png"> ![b](https://x.test/b.png) <script>1</script> [c](javascript:alert(1))'}</Readme>,
  );
  expect(container.querySelector("img, script")).toBeNull();
  expect(container.innerHTML).not.toContain("javascript:");
});
