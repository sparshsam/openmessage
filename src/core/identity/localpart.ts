export function normalizeLocalpart(input: string): string {
  const trimmed = input.trim().toLowerCase();
  const withoutDomain = trimmed.startsWith("@")
    ? trimmed.slice(1).split(":")[0]
    : trimmed;
  return withoutDomain;
}

export function validateLocalpart(input: string): string | null {
  const localpart = normalizeLocalpart(input);
  if (!localpart) return "Choose a username.";
  if (localpart.length > 255) return "Usernames are at most 255 characters.";
  if (!/^[a-z0-9._=/-]+$/.test(localpart)) {
    return "Use lowercase letters, numbers, dots, underscores, equals, dashes or slashes.";
  }
  return null;
}
