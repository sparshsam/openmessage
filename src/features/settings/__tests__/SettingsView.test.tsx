import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppProvider } from "../../../core/settings/AppProvider";
import { SettingsView } from "../SettingsView";

function renderSettings() {
  render(
    <MemoryRouter>
      <AppProvider>
        <SettingsView />
      </AppProvider>
    </MemoryRouter>,
  );
}

describe("SettingsView", () => {
  it("toggles read receipts", async () => {
    const user = userEvent.setup();
    renderSettings();
    const toggle = screen.getByRole("switch", { name: "Read receipts" });

    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("switches appearance to light", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("radio", { name: "Light" }));
    expect(screen.getByRole("radio", { name: "Light" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("simulates offline mode", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("switch", { name: "Simulate offline" }));
    expect(screen.getByRole("switch", { name: "Simulate offline" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
