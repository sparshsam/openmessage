import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppProvider } from "../../../core/settings/AppProvider";
import { Onboarding } from "../Onboarding";

function renderOnboarding() {
  render(
    <MemoryRouter initialEntries={["/onboarding"]}>
      <AppProvider>
        <Routes>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/chats" element={<div>Chats destination</div>} />
        </Routes>
      </AppProvider>
    </MemoryRouter>,
  );
}

async function reachProfileStep(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Begin" }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("button", { name: "Use the demo invitation" }));
  await user.click(screen.getByRole("button", { name: "Check invitation" }));
}

describe("Onboarding", () => {
  it("rejects an empty invitation token", async () => {
    const user = userEvent.setup();
    renderOnboarding();

    await user.click(screen.getByRole("button", { name: "Begin" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Check invitation" }));

    expect(
      screen.getByText("Enter the invitation token from your family member."),
    ).toBeVisible();
  });

  it("walks through invitation, profile and recovery to the table", async () => {
    const user = userEvent.setup();
    renderOnboarding();

    await reachProfileStep(user);
    expect(screen.getByText("What should we call you?")).toBeVisible();

    await user.type(screen.getByLabelText("Display name"), "Mira");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("One key to keep.")).toBeVisible();
    const continueButton = screen.getByRole("button", { name: "Continue" });
    expect(continueButton).toBeDisabled();

    await user.click(
      screen.getByRole("checkbox", {
        name: /I have saved this key somewhere safe/,
      }),
    );
    expect(continueButton).toBeEnabled();

    await user.click(continueButton);
    await user.click(screen.getByRole("button", { name: "Open the table" }));

    expect(screen.getByText("Chats destination")).toBeVisible();
  });
});
