#!/usr/bin/env node
/**
 * Issue, list or revoke native Synapse registration tokens.
 * This is an operator CLI, not a service. It never stores tokens.
 *
 * Required environment:
 *   MATRIX_BASE_URL      e.g. https://message.kovina.org
 *   MATRIX_ADMIN_TOKEN   admin access token (keep secret)
 * Optional:
 *   OPENMESSAGE_JOIN_URL e.g. https://message.kovina.org
 *
 * Usage:
 *   node scripts/invite.mjs [--uses 1] [--expiry-days 7]
 *   node scripts/invite.mjs --list
 *   node scripts/invite.mjs --revoke <token>
 */

const baseUrl = (process.env.MATRIX_BASE_URL ?? "").replace(/\/$/, "");
const adminToken = process.env.MATRIX_ADMIN_TOKEN ?? "";
const joinUrl = (process.env.OPENMESSAGE_JOIN_URL ?? "").replace(/\/$/, "");

function usage() {
  console.log(`Usage:
  node scripts/invite.mjs [--uses N] [--expiry-days N]
  node scripts/invite.mjs --list
  node scripts/invite.mjs --revoke <token>

Environment: MATRIX_BASE_URL, MATRIX_ADMIN_TOKEN, optional OPENMESSAGE_JOIN_URL`);
}

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

async function api(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${JSON.stringify(body)}`);
  }
  return body;
}

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    usage();
    return;
  }
  if (!baseUrl || !adminToken) {
    console.error("MATRIX_BASE_URL and MATRIX_ADMIN_TOKEN are required.");
    process.exit(1);
  }

  if (process.argv.includes("--list")) {
    const result = await api("/_synapse/admin/v1/registration_tokens");
    for (const token of result.registration_tokens ?? []) {
      console.log(
        `${token.token}\tuses ${token.completed}/${token.uses_allowed ?? "∞"}\texpires ${token.expiry_time ?? "never"}`,
      );
    }
    return;
  }

  const revokeIndex = process.argv.indexOf("--revoke");
  if (revokeIndex !== -1) {
    const token = process.argv[revokeIndex + 1];
    if (!token) {
      console.error("--revoke requires a token.");
      process.exit(1);
    }
    await api(`/_synapse/admin/v1/registration_tokens/${encodeURIComponent(token)}`, {
      method: "DELETE",
    });
    console.log(`Revoked ${token}`);
    return;
  }

  const uses = Number(arg("--uses", "1"));
  const expiryDays = Number(arg("--expiry-days", "7"));
  if (!Number.isInteger(uses) || uses < 1) {
    console.error("--uses must be a positive integer.");
    process.exit(1);
  }
  if (!Number.isFinite(expiryDays) || expiryDays <= 0) {
    console.error("--expiry-days must be positive.");
    process.exit(1);
  }

  const result = await api("/_synapse/admin/v1/registration_tokens/new", {
    method: "POST",
    body: JSON.stringify({
      uses_allowed: uses,
      expiry_time: Date.now() + expiryDays * 24 * 60 * 60 * 1000,
      length: 16,
    }),
  });

  console.log(`Token: ${result.token}`);
  console.log(`Uses: ${uses} · expires in ${expiryDays} day(s)`);
  if (joinUrl) {
    console.log(`Invite: ${joinUrl}/join/${result.token}`);
  } else {
    console.log("Set OPENMESSAGE_JOIN_URL to print a full invitation link.");
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
