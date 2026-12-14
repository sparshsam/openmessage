function channel(value: string): number | null {
  const trimmed = value.trim();
  if (!/^[0-9a-fA-F]{2}$/.test(trimmed)) return null;
  const channelValue = Number.parseInt(trimmed.slice(0, 2), 16) / 255;
  return channelValue <= 0.04045
    ? channelValue / 12.92
    : ((channelValue + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const red = channel(value.slice(0, 2));
  const green = channel(value.slice(2, 4));
  const blue = channel(value.slice(4, 6));
  if (red === null || green === null || blue === null) {
    throw new Error(`Expected a six-digit hex colour, received ${hex}`);
  }
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

export function extractCssVariables(
  css: string,
  selector: string,
): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`));
  if (!match) return {};

  return Object.fromEntries(
    [...match[1].matchAll(/--([A-Za-z0-9-]+)\s*:\s*([^;]+);/g)].map(
      ([, name, value]) => [name, value.trim()],
    ),
  );
}
