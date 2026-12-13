import assert from "node:assert/strict";
import test from "node:test";
import webpush from "web-push";

const keys = webpush.generateVAPIDKeys();
process.env.VAPID_PUBLIC_KEY = keys.publicKey;
process.env.VAPID_PRIVATE_KEY = keys.privateKey;

const { createPushServer } = await import("./server.mjs");

async function withServer(run) {
  const server = createPushServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("health endpoint responds", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  });
});

test("invalid endpoints are rejected by the notify handler", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/_matrix/push/v1/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notification: { event_id: "$e", room_id: "!r" },
        devices: [
          {
            pushkey: "bad",
            app_id: "org.kovina.openmessage",
            data: {
              endpoint: "https://example.com/not-a-push-service",
              keys: { p256dh: "x", auth: "y" },
            },
          },
        ],
      }),
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.rejected.length, 1);
    assert.equal(body.rejected[0].error, "Invalid endpoint");
  });
});

