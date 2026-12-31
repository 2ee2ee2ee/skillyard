import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { DECLARATIONS } from "@/lib/intake.mjs";
import { SubmitFlow } from "@/components/submit/submit-flow";

const opened = vi.fn();
beforeEach(() => {
  opened.mockClear();
  vi.stubGlobal("open", opened);
});

const next = () => userEvent.click(screen.getByRole("button", { name: "Continue" }));
const step = (name: string) => expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(name);

it("goes from an empty form to a filled-in issue on GitHub, by hand", async () => {
  const user = userEvent.setup();
  render(<SubmitFlow />);

  await next();
  expect(screen.getByRole("alert")).toHaveTextContent("6 answers need attention.");
  expect(screen.getByLabelText(/^Link to the skill/)).toHaveFocus();
  step("Details");

  await user.type(screen.getByLabelText(/^Link to the skill/), "https://example.com/tide");
  await user.type(screen.getByLabelText("Skill name"), "Tide Table");
  await user.type(screen.getByLabelText(/^Publisher/), "Harbor Lane");
  await user.type(screen.getByLabelText(/^Description/), "Plans a beach walk around the tides.");
  await user.selectOptions(screen.getByLabelText("Category"), "Everyday");
  await user.type(screen.getByLabelText(/^Tags/), "tides, walks, tides");
  await user.click(screen.getByRole("checkbox", { name: "Claude Code" }));
  await next();
  expect(screen.getByText(/^Paste the address of a folder on github.com/)).toBeInTheDocument();
  await user.clear(screen.getByLabelText(/^Link to the skill/));
  await user.type(screen.getByLabelText(/^Link to the skill/), "https://github.com/harbor/skills/tree/main/tide-table");
  await next();

  step("License and ownership");
  await next();
  expect(screen.getByRole("alert")).toHaveTextContent("3 answers need attention.");
  await user.selectOptions(screen.getByLabelText(/^License/), "MIT License");
  await user.type(screen.getByLabelText("Copyright holder"), "Harbor Lane Ltd");
  await user.click(screen.getByRole("radio", { name: /other people's work/ }));
  await next();
  step("License and ownership");
  await user.type(screen.getByLabelText(/^Sources/), "Tide notes, CC-BY-4.0");
  await next();

  step("Permissions");
  await user.click(screen.getByRole("checkbox", { name: "Use the network" }));
  await next();
  expect(screen.getByRole("alert")).toHaveTextContent("2 answers need attention.");
  await user.type(screen.getByLabelText(/^Which hosts/), "tides.example.com");
  await user.type(screen.getByLabelText("Why it needs this"), "Gets the tide times.");
  await next();

  step("Review");
  const card = screen.getByRole("article");
  expect(card).toHaveTextContent("Tide Table");
  expect(card).toHaveTextContent("Not checked yet");
  expect(card).toHaveTextContent("Not listed yet");
  expect(screen.getByText("tides, walks")).toBeInTheDocument();
  expect(screen.getByText("tides.example.com")).toBeInTheDocument();
  expect(screen.getByText("Tide notes, CC-BY-4.0")).toBeInTheDocument();

  // It says what GitHub will ask for before anything opens.
  for (const text of DECLARATIONS) expect(screen.getByText(text)).toBeInTheDocument();
  expect(opened).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Continue on GitHub" }));
  expect(opened).toHaveBeenCalledTimes(1);
  const address = new URL(opened.mock.calls[0][0]);
  expect(address.origin + address.pathname).toBe("https://github.com/2ee2ee2ee/skillyard/issues/new");
  expect(Object.fromEntries(address.searchParams)).toEqual({
    template: "submit-skill.yml",
    title: "Submit: Tide Table",
    link: "https://github.com/harbor/skills/tree/main/tide-table",
    name: "Tide Table",
    publisher: "Harbor Lane",
    summary: "Plans a beach walk around the tides.",
    category: "Everyday",
    version: "1.0.0",
    works_with: "Claude Code",
    tags: "tides, walks",
    license: "MIT",
    holder: "Harbor Lane Ltd",
    sources: "Tide notes, CC-BY-4.0",
    permissions: "network: tides.example.com | Gets the tide times.",
  });

  // Nothing has been sent yet, and the page doesn't say that it has.
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Finish on GitHub");
  expect(screen.getByText(/Nothing is sent until you/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open GitHub again" })).toHaveAttribute("href", address.href);
  await user.click(screen.getByRole("button", { name: "Back to my answers" }));
  step("Review");
  await user.click(screen.getByRole("button", { name: "Continue on GitHub" }));
  await user.click(screen.getByRole("button", { name: "Submit another skill" }));
  expect(screen.getByLabelText("Skill name")).toHaveValue("");
});

it("stops an answer that is too long for GitHub's address", async () => {
  const user = userEvent.setup();
  render(<SubmitFlow />);
  await user.click(screen.getByRole("button", { name: "Fill in an example" }));
  await next();
  await user.click(screen.getByRole("radio", { name: /other people's work/ }));
  await user.click(screen.getByLabelText(/^Sources/));
  await user.paste("潮".repeat(600));
  await next();
  await next();
  await user.click(screen.getByRole("button", { name: "Continue on GitHub" }));
  expect(screen.getByText(/too long to hand over to GitHub/)).toBeInTheDocument();
  expect(opened).not.toHaveBeenCalled();
});
