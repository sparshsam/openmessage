import type { DeliveryState } from "./types";

export function nextDeliveryState(state: DeliveryState): DeliveryState {
  switch (state) {
    case "pending":
      return "sent";
    case "sent":
      return "delivered";
    case "delivered":
      return "read";
    case "read":
      return "read";
    case "failed":
      return "failed";
  }
}

export function deliveryLabel(state: DeliveryState): string {
  switch (state) {
    case "pending":
      return "Sending";
    case "sent":
      return "Sent";
    case "delivered":
      return "Delivered";
    case "read":
      return "Read";
    case "failed":
      return "Not sent";
  }
}

export function canRetryDelivery(state: DeliveryState): boolean {
  return state === "failed";
}
