import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, extractCssVariables } from "../contrast";

const css = readFileSync(resolve(process.cwd(), "src/styles/tokens.css"), "utf8");

const dark = extractCssVariables(css, ":root");
const light = extractCssVariables(css, '[data-theme="light"]');

function expectAtLeast(
  foreground: string | undefined,
  background: string | undefined,
  ratio: number,
  label: string,
) {
  expect(foreground, `${label}: foreground token missing`).toBeTruthy();
  expect(background, `${label}: background token missing`).toBeTruthy();
  expect(
    contrastRatio(foreground as string, background as string),
    label,
  ).toBeGreaterThanOrEqual(ratio);
}

describe.each([
  ["dark", dark],
  ["light", light],
])("%s theme tokens", (_name, tokens) => {
  it("keeps primary button text readable in every interaction state", () => {
    expectAtLeast(tokens["accent-ink"], tokens["accent-fill"], 4.5, "primary");
    expectAtLeast(
      tokens["accent-ink"],
      tokens["accent-fill-hover"],
      4.5,
      "primary hover",
    );
    expectAtLeast(
      tokens["accent-ink"],
      tokens["accent-fill-active"],
      4.5,
      "primary active",
    );
  });

  it("keeps accent text and body text readable on the canvas", () => {
    expectAtLeast(tokens.accent, tokens.canvas, 4.5, "accent on canvas");
    expectAtLeast(tokens.ink, tokens.canvas, 7, "ink on canvas");
    expectAtLeast(
      tokens.secondary,
      tokens.surface,
      4.5,
      "secondary on surface",
    );
    expectAtLeast(tokens.muted, tokens.surface, 4.5, "muted on surface");
  });

  it("uses a focus ring with at least 3:1 contrast", () => {
    expectAtLeast(
      tokens["accent-focus"],
      tokens.canvas,
      3,
      "focus ring on canvas",
    );
  });
});
