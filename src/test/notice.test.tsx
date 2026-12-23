import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { DemoNotice } from "@/components/demo-notice";

it("says that the listings and checks are invented", () => {
  render(<DemoNotice />);
  expect(screen.getByRole("note")).toHaveTextContent(/demo.*ratings, downloads, scans and signatures are all invented/);
});
