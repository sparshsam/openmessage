import { describe, expect, it } from "vitest";
import {
  formatDayLabel,
  formatDuration,
  generateRecoveryKey,
  initials,
} from "../format";

describe("initials", () => {
  it("uses the first and last initials of a full name", () => {
    expect(initials("Mira Patel")).toBe("MP");
  });

  it("uses one letter for a single name", () => {
    expect(initials("Mira")).toBe("M");
  });
});

describe("formatDuration", () => {
  it("formats seconds as minutes and seconds", () => {
    expect(formatDuration(9)).toBe("0:09");
    expect(formatDuration(74)).toBe("1:14");
  });
});

describe("formatDayLabel", () => {
  it("labels today and yesterday relative to the supplied date", () => {
    const now = new Date("2026-12-13T18:00:00");
    expect(formatDayLabel("2026-12-13T09:00:00", now)).toBe("Today");
    expect(formatDayLabel("2026-12-12T09:00:00", now)).toBe("Yesterday");
  });
});

describe("generateRecoveryKey", () => {
  it("creates eight groups of four characters", () => {
    const key = generateRecoveryKey();
    expect(key.split(" ")).toHaveLength(8);
    expect(key.split(" ").every((group) => group.length === 4)).toBe(true);
  });
});
