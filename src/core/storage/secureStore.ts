import { openDB, type DBSchema, type IDBPDatabase } from "idb";

/**
 * Local-at-rest protection.
 *
 * A non-extractable AES-GCM key is generated per browser profile and stored in
 * IndexedDB. Session tokens, decrypted timelines and outbox bodies are encrypted
 * with it. This protects against casual storage inspection, not against code
 * running in the same origin (XSS) or a compromised browser profile. The Matrix
 * SDK's own Rust crypto store remains managed by the SDK.
 */

interface SecureSchema extends DBSchema {
  keys: { key: string; value: CryptoKey };
}

let dbPromise: Promise<IDBPDatabase<SecureSchema>> | null = null;

function db(): Promise<IDBPDatabase<SecureSchema>> {
  dbPromise ??= openDB<SecureSchema>("openmessage-secure", 1, {
    upgrade(database) {
      database.createObjectStore("keys");
    },
  });
  return dbPromise;
}

let keyPromise: Promise<CryptoKey> | null = null;

export function getDeviceKey(): Promise<CryptoKey> {
  keyPromise ??= (async () => {
    const database = await db();
    const existing = await database.get("keys", "device");
    if (existing) return existing;
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
    await database.put("keys", key, "device");
    return key;
  })();
  return keyPromise;
}

export async function encryptBytes(
  bytes: Uint8Array<ArrayBuffer>,
): Promise<{ iv: string; ciphertext: ArrayBuffer }> {
  const key = await getDeviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    bytes,
  );
  return { iv: btoa(String.fromCharCode(...iv)), ciphertext };
}

export async function decryptBytes(
  ivBase64: string,
  ciphertext: ArrayBuffer,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await getDeviceKey();
  const binary = atob(ivBase64);
  const iv = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext,
  );
  return new Uint8Array(plaintext);
}

export async function encryptJson(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const { iv, ciphertext } = await encryptBytes(bytes);
  return JSON.stringify({ iv, ciphertext: bytesToBase64(new Uint8Array(ciphertext)) });
}

export async function decryptJson<T>(payload: string): Promise<T> {
  const envelope = JSON.parse(payload) as { iv: string; ciphertext: string };
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const bytes = await decryptBytes(envelope.iv, ciphertext.buffer);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}
