import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, buttonStyles } from "../Button";

describe("Button", () => {
  it("uses white text and every interaction token for the primary variant", () => {
    render(<Button>Continue</Button>);
    const button = screen.getByRole("button", { name: "Continue" });

    expect(button.className).toContain("text-white");
    expect(button.className).toContain("bg-accent-fill");
    expect(button.className).toContain("hover:bg-accent-fill-hover");
    expect(button.className).toContain("focus-visible:bg-accent-fill-hover");
    expect(button.className).toContain("active:bg-accent-fill-active");
    expect(button.className).toContain("ring-accent-focus");
  });

  it("exports the same treatment for links", () => {
    expect(buttonStyles("primary", "lg")).toContain("text-white");
    expect(buttonStyles("primary", "lg")).toContain(
      "hover:bg-accent-fill-hover",
    );
  });
});
