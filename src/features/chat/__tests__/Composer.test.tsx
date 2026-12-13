import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppProvider } from "../../../core/settings/AppProvider";
import { Composer } from "../Composer";

function renderComposer(onSend = vi.fn()) {
  render(
    <AppProvider>
      <Composer
        conversationId="family"
        conversationName="The Family Table"
        replyTo={null}
        onCancelReply={vi.fn()}
        onSend={onSend}
        onSendAttachment={vi.fn()}
        realAttachments={false}
        offline={false}
      />
    </AppProvider>,
  );
  return onSend;
}

describe("Composer", () => {
  it("sends trimmed text and clears the field", async () => {
    const user = userEvent.setup();
    const onSend = renderComposer();
    const input = screen.getByLabelText("Write to The Family Table");

    await user.type(input, "  Reached home.  ");
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(onSend).toHaveBeenCalledWith("Reached home.");
    expect(input).toHaveValue("");
  });

  it("sends on Enter without Shift", async () => {
    const user = userEvent.setup();
    const onSend = renderComposer();
    const input = screen.getByLabelText("Write to The Family Table");

    await user.type(input, "A note{Enter}");
    expect(onSend).toHaveBeenCalledWith("A note");
  });

  it("shows the offline queue message", () => {
    render(
      <AppProvider>
        <Composer
          conversationId="family"
        conversationName="The Family Table"
          replyTo={null}
          onCancelReply={vi.fn()}
          onSend={vi.fn()}
          onSendAttachment={vi.fn()}
          realAttachments={false}
          offline
        />
      </AppProvider>,
    );

    expect(screen.getByText(/saved on this device/)).toBeVisible();
  });

  it("offers a voice note when the composer is empty", () => {
    renderComposer();
    expect(
      screen.getByRole("button", { name: /Record a voice note/ }),
    ).toBeVisible();
  });
});
