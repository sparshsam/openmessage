export interface InviteValidation {
  valid: boolean;
  normalized: string;
  error?: string;
}

const TOKEN_PATTERN = /^[A-Za-z0-9._~-]+$/;

export function normalizeInviteToken(input: string): string {
  return input.trim();
}

export function validateInviteToken(input: string): InviteValidation {
  const normalized = normalizeInviteToken(input);

  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: "Enter the invitation token from your family member.",
    };
  }

  if (normalized.length < 8) {
    return {
      valid: false,
      normalized,
      error: "Invitation tokens are at least 8 characters.",
    };
  }

  if (normalized.length > 64) {
    return {
      valid: false,
      normalized,
      error: "Invitation tokens are at most 64 characters.",
    };
  }

  if (!TOKEN_PATTERN.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Use only letters, numbers, dots, underscores, tildes or dashes.",
    };
  }

  return { valid: true, normalized };
}
