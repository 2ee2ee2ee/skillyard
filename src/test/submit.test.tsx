import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { SubmitFlow } from "@/components/submit/submit-flow";

const next = () => userEvent.click(screen.getByRole("button", { name: "Continue" }));
const step = (name: string) => expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(name);

it("goes from an empty form to a submitted skill, by hand", async () => {
  const user = userEvent.setup();
  render(<SubmitFlow />);

  await next();
  expect(screen.getByRole("alert")).toHaveTextContent("6 answers need attention.");
  expect(screen.getByLabelText("Skill name")).toHaveFocus();
  step("Details");

  await user.type(screen.getByLabelText("Skill name"), "Tide Table");
  await user.type(screen.getByLabelText(/^Publisher/), "Harbor Lane");
  await user.type(screen.getByLabelText(/^Description/), "Plans a beach walk around the tides.");
  await user.selectOptions(screen.getByLabelText("Category"), "Everyday");
  await user.type(screen.getByLabelText(/^Tags/), "tides, walks, tides");
  await user.click(screen.getByRole("checkbox", { name: "Claude Code" }));
  await user.click(screen.getByRole("radio", { name: "Paid" }));
  await user.upload(screen.getByLabelText(/^Package/), new File(["x"], "tide.zip", { type: "application/zip" }));
  await next();
  expect(screen.getByText("Enter a price from 1 to 999.")).toBeInTheDocument();
  await user.type(screen.getByLabelText("Price in US dollars"), "4");
  await next();

  step("License and ownership");
  await next();
  expect(screen.getByRole("alert")).toHaveTextContent("4 answers need attention.");
  await user.selectOptions(screen.getByLabelText("License"), "MIT License");
  await user.type(screen.getByLabelText("Copyright holder"), "Harbor Lane Ltd");
  await user.click(screen.getByRole("radio", { name: /other people's work/ }));
  await user.click(screen.getByRole("checkbox", { name: /I own this skill/ }));
  await next();
  step("License and ownership");
  await user.type(screen.getByLabelText(/^Sources/), "Tide notes, CC-BY-4.0");
  await next();

  step("Permissions");
  await user.click(screen.getByRole("checkbox", { name: "Use the network" }));
  await next();
  expect(screen.getByRole("alert")).toHaveTextContent("3 answers need attention.");
  await user.type(screen.getByLabelText(/^Which hosts/), "tides.example.com");
  await user.type(screen.getByLabelText("Why it needs this"), "Gets the tide times.");
  await user.click(screen.getByRole("checkbox", { name: /This list is complete/ }));
  await next();

  step("Review");
  const card = screen.getByRole("article");
  expect(card).toHaveTextContent("Tide Table");
  expect(card).toHaveTextContent("$4");
  expect(card).toHaveTextContent("Scan pending");
  expect(card).toHaveTextContent("No ratings yet");
  expect(screen.getAllByText("walks")).toHaveLength(1);
  expect(screen.getAllByText("tides")).toHaveLength(1);
  expect(screen.getByText("tides.example.com")).toBeInTheDocument();
  expect(screen.getByText("Tide notes, CC-BY-4.0")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Submit skill" }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tide Table is ready for its checks");
  await user.click(screen.getByRole("button", { name: "Submit another skill" }));
  expect(screen.getByLabelText("Skill name")).toHaveValue("");
});

it("asks again for the permissions declaration when the list changes", async () => {
  const user = userEvent.setup();
  render(<SubmitFlow />);
  await user.click(screen.getByRole("button", { name: "Fill in an example" }));
  await next();
  // The example never ticks a declaration for you.
  expect(screen.getByRole("checkbox", { name: /I own this skill/ })).not.toBeChecked();
  await user.click(screen.getByRole("checkbox", { name: /I own this skill/ }));
  await next();
  const complete = screen.getByRole("checkbox", { name: /This list is complete/ });
  expect(complete).not.toBeChecked();
  await user.click(complete);
  await user.click(screen.getByRole("checkbox", { name: "Run commands" }));
  expect(complete).not.toBeChecked();
});

it("refuses a file that isn't a zip", async () => {
  const user = userEvent.setup({ applyAccept: false });
  render(<SubmitFlow />);
  await user.click(screen.getByRole("button", { name: "Fill in an example" }));
  await user.upload(screen.getByLabelText(/^Package/), new File(["x"], "skill.exe"));
  await next();
  expect(screen.getByText("The package has to be a .zip file.")).toBeInTheDocument();
});
