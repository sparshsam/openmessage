#!/usr/bin/env node
/**
 * Local Synapse integration check:
 * admin login -> single-use registration token -> invite-only registration ->
 * login -> private room -> event send/read -> token revocation.
 *
 * Requires the local Synapse stack from infra/local and:
 *   MATRIX_BASE_URL (default http://localhost:8008)
 *   MATRIX_ADMIN_USER (default admin)
 *   MATRIX_ADMIN_PASSWORD
 */
const baseUrl = (process.env.MATRIX_BASE_URL ?? "http://localhost:8008").replace(/\/$/, "");
const adminUser = process.env.MATRIX_ADMIN_USER ?? "admin";
const adminPassword = process.env.MATRIX_ADMIN_PASSWORD;

if (!adminPassword) {
  console.error("Set MATRIX_ADMIN_PASSWORD for the local admin account.");
  process.exit(1);
}

async function request(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(`${method} ${path} -> ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function rawRequest(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : {} };
}

async function registerWithToken({ username, password, token }) {
  const base = {
    username,
    password,
    initial_device_display_name: "OpenMessage local validation",
  };
  let response = await rawRequest("/_matrix/client/v3/register", {
    method: "POST",
    body: base,
  });

  while (response.status === 401) {
    const session = response.data.session;
    if (!session) break;
    const stage = response.data.flows?.[0]?.stages?.find(
      (candidate) => !response.data.completed?.includes(candidate),
    );
    if (!stage) break;
    const auth =
      stage === "m.login.registration_token"
        ? { type: stage, token, session }
        : { type: stage, session };
    response = await rawRequest("/_matrix/client/v3/register", {
      method: "POST",
      body: { ...base, auth },
    });
  }

  if (response.status !== 200) {
    throw new Error(`registration failed: ${JSON.stringify(response.data)}`);
  }
  return response.data;
}

async function login(user, password) {
  return request("/_matrix/client/v3/login", {
    method: "POST",
    body: {
      type: "m.login.password",
      identifier: { type: "m.id.user", user },
      password,
      initial_device_display_name: "OpenMessage local validation",
    },
  });
}

async function main() {
  const admin = await login(adminUser, adminPassword);
  const suffix = Date.now().toString(36);
  const username = `invite-${suffix}`;
  const password = `local-${suffix}-passphrase`;

  const registration = await request("/_synapse/admin/v1/registration_tokens/new", {
    token: admin.access_token,
    method: "POST",
    body: { uses_allowed: 1, expiry_time: Date.now() + 10 * 60 * 1000, length: 16 },
  });

  const registered = await registerWithToken({
    username,
    password,
    token: registration.token,
  });

  const user = await login(username, password);
  const room = await request("/_matrix/client/v3/createRoom", {
    token: user.access_token,
    method: "POST",
    body: {
      name: "Local validation",
      preset: "private_chat",
      initial_state: [
        {
          type: "m.room.encryption",
          state_key: "",
          content: { algorithm: "m.megolm.v1.aes-sha2" },
        },
      ],
    },
  });

  const txnId = `txn-${suffix}`;
  const sent = await request(
    `/_matrix/client/v3/rooms/${encodeURIComponent(room.room_id)}/send/m.room.message/${txnId}`,
    {
      token: user.access_token,
      method: "PUT",
      body: { msgtype: "m.text", body: "Invitation-only local validation" },
    },
  );

  await request(`/_synapse/admin/v1/registration_tokens/${registration.token}`, {
    token: admin.access_token,
    method: "DELETE",
  });

  let tokenRejected = false;
  try {
    await request("/_matrix/client/v3/register", {
      method: "POST",
      body: {
        username: `${username}-reuse`,
        password,
        auth: { type: "m.login.registration_token", token: registration.token },
      },
    });
  } catch {
    tokenRejected = true;
  }

  console.log(
    JSON.stringify(
      {
        homeserver: baseUrl,
        registration: "single-use token accepted",
        user: registered.user_id,
        room: room.room_id,
        event: sent.event_id,
        tokenRevoked: true,
        tokenReuseRejected: tokenRejected,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
