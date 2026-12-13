import { describe, expect, it } from "vitest";
import { normalizeInviteToken, validateInviteToken } from "../invite";

describe("normalizeInviteToken", () => {
  it("trims surrounding whitespace", () => {
    expect(normalizeInviteToken("  OM-DEMO-2026  ")).toBe("OM-DEMO-2026");
  });
});

describe("validateInviteToken", () => {
  it("accepts a standard Synapse-style token", () => {
    expect(validateInviteToken("OM-DEMO-2026")).toEqual({
      valid: true,
      normalized: "OM-DEMO-2026",
    });
  });

  it("rejects an empty token", () => {
    expect(validateInviteToken("   ")).toEqual({
      valid: false,
      normalized: "",
      error: "Enter the invitation token from your family member.",
    });
  });

  it("rejects tokens shorter than eight characters", () => {
    expect(validateInviteToken("short")).toMatchObject({
      valid: false,
      error: "Invitation tokens are at least 8 characters.",
    });
  });

  it("rejects characters Synapse does not allow", () => {
    expect(validateInviteToken("OM DEMO 2026!")).toMatchObject({
      valid: false,
      error: "Use only letters, numbers, dots, underscores, tildes or dashes.",
    });
  });

  it("rejects tokens longer than 64 characters", () => {
    expect(validateInviteToken("a".repeat(65))).toMatchObject({
      valid: false,
      error: "Invitation tokens are at most 64 characters.",
    });
  });
});
