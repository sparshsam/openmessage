import { describe, expect, it } from "vitest";
import { nextThemePreference, resolveTheme } from "../types";

describe("resolveTheme", () => {
  it("uses the system theme when preference is system", () => {
    expect(resolveTheme("system", "light")).toBe("light");
    expect(resolveTheme("system", "dark")).toBe("dark");
  });

  it("uses an explicit preference over the system", () => {
    expect(resolveTheme("dark", "light")).toBe("dark");
    expect(resolveTheme("light", "dark")).toBe("light");
  });
});

describe("nextThemePreference", () => {
  it("cycles system to dark to light and back", () => {
    expect(nextThemePreference("system")).toBe("dark");
    expect(nextThemePreference("dark")).toBe("light");
    expect(nextThemePreference("light")).toBe("system");
  });
});
