import http from "node:http";
import { pathToFileURL } from "node:url";
import webpush from "web-push";

const PORT = Number(process.env.PORT ?? 2586);
const PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY ?? "";
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY ?? "";
const SUBJECT = process.env.VAPID_SUBJECT ?? "mailto:openmessage@kovina.org";
const MAX_BODY_BYTES = 64 * 1024;
const MAX_DEVICES = 20;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 60;
const ALLOWED_IPS = (process.env.PUSH_ALLOWED_IPS ?? "")
  .split(",")
  .map((entry) => entry.trim())
  .filter(Boolean);
const rateBuckets = new Map();

if (!PUBLIC_KEY || !PRIVATE_KEY) {
  console.error("VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are required.");
  process.exit(1);
}
webpush.setVapidDetails(SUBJECT, PUBLIC_KEY, PRIVATE_KEY);

const ALLOWED_ENDPOINTS = [
  /^https:\/\/fcm\.googleapis\.com\//,
  /^https:\/\/[a-z0-9.-]*\.push\.services\.mozilla\.com\//,
  /^https:\/\/updates\.push\.services\.mozilla\.com\//,
  /^https:\/\/web\.push\.apple\.com\//,
  /^https:\/\/[a-z0-9.-]*\.notify\.windows\.com\//,
];

function allowedEndpoint(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (url.port === "" || url.port === "443") &&
      ALLOWED_ENDPOINTS.some((pattern) => pattern.test(url.href))
    );
  } catch {
    return false;
  }
}

function rateLimited(address) {
  const now = Date.now();
  const bucket = (rateBuckets.get(address) ?? []).filter(
    (timestamp) => now - timestamp < RATE_WINDOW_MS,
  );
  if (bucket.length >= RATE_LIMIT) {
    rateBuckets.set(address, bucket);
    return true;
  }
  bucket.push(now);
  rateBuckets.set(address, bucket);
  return false;
}

function json(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

async function readBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) throw new Error("Body too large");
  }
  return body ? JSON.parse(body) : {};
}

async function notify(request, response) {
  const body = await readBody(request);
  const notification = body.notification ?? {};
  const devices = (Array.isArray(body.devices) ? body.devices : []).slice(
    0,
    MAX_DEVICES,
  );
  const rejected = [];

  await Promise.all(
    devices.map(async (device) => {
      const data = device.data ?? {};
      const endpoint = data.endpoint;
      const keys = data.keys;
      if (!endpoint || !keys?.p256dh || !keys?.auth || !allowedEndpoint(endpoint)) {
        rejected.push({ pushkey: device.pushkey, error: "Invalid endpoint" });
        return;
      }

      try {
        await webpush.sendNotification(
          { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
          JSON.stringify({
            title: "OpenMessage",
            body: "New message",
            roomId: notification.room_id,
            eventId: notification.event_id,
          }),
          { TTL: 86_400, urgency: "normal" },
        );
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          rejected.push({ pushkey: device.pushkey, error: "Gone" });
        } else {
          console.error("push delivery failed", error?.statusCode ?? "unknown");
          rejected.push({ pushkey: device.pushkey, error: "Delivery failed" });
        }
      }
    }),
  );

  json(response, 200, { rejected });
}

export function createPushServer() {
  rateBuckets.clear();
  return http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host}`);

    try {
      if (request.method === "GET" && url.pathname === "/health") {
        json(response, 200, { status: "ok" });
        return;
      }
      if (request.method === "GET" && url.pathname === "/v1/vapid-public-key") {
        json(response, 200, { publicKey: PUBLIC_KEY });
        return;
      }
      if (
        request.method === "POST" &&
        url.pathname === "/_matrix/push/v1/notify"
      ) {
        const address = request.socket.remoteAddress ?? "unknown";
        if (ALLOWED_IPS.length > 0 && !ALLOWED_IPS.includes(address)) {
          json(response, 403, { error: "forbidden" });
          return;
        }
        if (rateLimited(address)) {
          json(response, 429, { error: "rate limited" });
          return;
        }
        await notify(request, response);
        return;
      }
      json(response, 404, { error: "not found" });
    } catch (error) {
      console.error(
        "push gateway error",
        error instanceof Error ? error.message : error,
      );
      json(response, 400, { error: "bad request" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createPushServer().listen(PORT, "127.0.0.1", () => {
    console.log(`OpenMessage push gateway on http://127.0.0.1:${PORT}`);
  });
}
