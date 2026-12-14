import { describe, expect, it } from "vitest";
import {
  canRetryDelivery,
  deliveryLabel,
  nextDeliveryState,
} from "../delivery";

describe("nextDeliveryState", () => {
  it("advances pending to sent to delivered to read", () => {
    expect(nextDeliveryState("pending")).toBe("sent");
    expect(nextDeliveryState("sent")).toBe("delivered");
    expect(nextDeliveryState("delivered")).toBe("read");
  });

  it("stays read once read", () => {
    expect(nextDeliveryState("read")).toBe("read");
  });

  it("stays failed until explicitly retried", () => {
    expect(nextDeliveryState("failed")).toBe("failed");
  });
});

describe("deliveryLabel", () => {
  it("uses plain language for non-final states", () => {
    expect(deliveryLabel("pending")).toBe("Sending");
    expect(deliveryLabel("sent")).toBe("Sent");
    expect(deliveryLabel("delivered")).toBe("Delivered");
    expect(deliveryLabel("read")).toBe("Read");
    expect(deliveryLabel("failed")).toBe("Not sent");
  });
});

describe("canRetryDelivery", () => {
  it("only retries failed messages", () => {
    expect(canRetryDelivery("failed")).toBe(true);
    expect(canRetryDelivery("pending")).toBe(false);
    expect(canRetryDelivery("read")).toBe(false);
  });
});
