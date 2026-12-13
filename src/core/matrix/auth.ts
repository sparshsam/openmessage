import type { MatrixSession } from "./session";

export interface RegisterInput {
  baseUrl: string;
  token: string;
  username: string;
  password: string;
  displayName?: string;
}

export interface LoginInput {
  baseUrl: string;
  username: string;
  password: string;
}

interface AuthResponse {
  access_token: string;
  user_id: string;
  device_id: string;
}

interface UiaResponse {
  session?: string;
  flows?: Array<{ stages: string[] }>;
  completed?: string[];
  error?: string;
  errcode?: string;
}

function cleanBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/$/, "");
}

export function normalizeLocalpart(input: string): string {
  const trimmed = input.trim().toLowerCase();
  const withoutDomain = trimmed.startsWith("@") ? trimmed.slice(1).split(":")[0] : trimmed;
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

async function rawJson(
  baseUrl: string,
  path: string,
  body: unknown,
): Promise<{ status: number; data: AuthResponse & UiaResponse }> {
  const response = await fetch(`${cleanBaseUrl(baseUrl)}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    data: (text ? JSON.parse(text) : {}) as AuthResponse & UiaResponse,
  };
}

function toSession(baseUrl: string, data: AuthResponse): MatrixSession {
  return {
    baseUrl: cleanBaseUrl(baseUrl),
    userId: data.user_id,
    accessToken: data.access_token,
    deviceId: data.device_id,
  };
}

export async function registerWithToken(
  input: RegisterInput,
): Promise<MatrixSession> {
  const localpart = normalizeLocalpart(input.username);
  const base = {
    username: localpart,
    password: input.password,
    initial_device_display_name: "OpenMessage PWA",
  };

  let response = await rawJson(input.baseUrl, "/_matrix/client/v3/register", base);

  while (response.status === 401) {
    const { data } = response;
    const stage = data.flows?.[0]?.stages?.find(
      (candidate) => !data.completed?.includes(candidate),
    );
    if (!stage || !data.session) {
      throw new Error(
        "This homeserver requires a registration step OpenMessage does not support yet.",
      );
    }

    const auth =
      stage === "m.login.registration_token"
        ? { type: stage, token: input.token, session: data.session }
        : { type: stage, session: data.session };

    response = await rawJson(input.baseUrl, "/_matrix/client/v3/register", {
      ...base,
      auth,
    });
  }

  if (response.status !== 200) {
    throw new Error(
      response.data.error
        ? `Registration failed: ${response.data.error}`
        : "Registration failed. The invitation may be expired or already used.",
    );
  }

  if (input.displayName) {
    await setDisplayName(
      input.baseUrl,
      response.data.access_token,
      response.data.user_id,
      input.displayName,
    );
  }

  return toSession(input.baseUrl, response.data);
}

export async function loginWithPassword(
  input: LoginInput,
): Promise<MatrixSession> {
  const response = await rawJson(input.baseUrl, "/_matrix/client/v3/login", {
    type: "m.login.password",
    identifier: { type: "m.id.user", user: normalizeLocalpart(input.username) },
    password: input.password,
    initial_device_display_name: "OpenMessage PWA",
  });

  if (response.status !== 200) {
    throw new Error(response.data.error ? `Sign-in failed: ${response.data.error}` : "Sign-in failed.");
  }

  return toSession(input.baseUrl, response.data);
}

export async function setDisplayName(
  baseUrl: string,
  accessToken: string,
  userId: string,
  displayName: string,
): Promise<void> {
  const response = await fetch(
    `${cleanBaseUrl(baseUrl)}/_matrix/client/v3/profile/${encodeURIComponent(userId)}/displayname`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ displayname: displayName }),
    },
  );
  if (!response.ok) {
    throw new Error("Could not save your display name.");
  }
}
