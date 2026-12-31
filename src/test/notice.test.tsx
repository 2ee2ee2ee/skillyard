import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { DemoNotice } from "@/components/demo-notice";

it("says what is real and what is still a demo", () => {
  render(<DemoNotice />);
  expect(screen.getByRole("note")).toHaveTextContent(/skills are real.*Submitting and reporting are still a demo/);
});
