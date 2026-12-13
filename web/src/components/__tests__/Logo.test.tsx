import { render, screen } from "@testing-library/react";
import Logo from "../Logo";

describe("Logo", () => {
  it("renders the original WISA mark with an accessible name", () => {
    render(<Logo size="large" />);
    const image = screen.getByRole("img", { name: "WISA Studio" });
    expect(image).toHaveAttribute("src", "/wisa-logo.png");
    expect(image).toHaveStyle({ objectFit: "contain" });
  });

  it("does not repeat the brand name when it is visible alongside the mark", () => {
    render(<Logo decorative />);
    expect(screen.getByAltText("")).toHaveAttribute("src", "/wisa-logo.png");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
