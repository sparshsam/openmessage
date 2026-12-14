/**
 * Matrix encrypted-file v2 primitives.
 *
 * Spec: AES-256-CTR, random 64-bit IV in the high half of the counter block,
 * SHA-256 of the ciphertext, key encoded as a JWK. This module uses only
 * WebCrypto; it does not invent a protocol.
 */

export interface EncryptedFileRef {
  url: string;
  key: {
    kty: "oct";
    alg: "A256CTR";
    key_ops: ["encrypt", "decrypt"];
    ext: true;
    k: string;
  };
  iv: string;
  hashes: { sha256: string };
  v: "v2";
}

export interface EncryptedPayload {
  ciphertext: Uint8Array<ArrayBuffer>;
  file: Omit<EncryptedFileRef, "url">;
  mimetype: string;
  size: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  const output = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    output[index] = binary.charCodeAt(index);
  }
  return output;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(new ArrayBuffer(length)));
}

async function importAesKey(raw: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", raw, "AES-CTR", false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function sha256Base64Url(data: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toBase64Url(new Uint8Array(digest));
}

export async function encryptFile(file: Blob): Promise<EncryptedPayload> {
  const plaintext = new Uint8Array(await file.arrayBuffer());
  const keyBytes = randomBytes(32);
  const counter = new Uint8Array(new ArrayBuffer(16));
  counter.set(randomBytes(8), 0);
  const key = await importAesKey(keyBytes);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-CTR", counter, length: 64 },
      key,
      plaintext,
    ),
  );

  return {
    ciphertext,
    mimetype: file.type || "application/octet-stream",
    size: plaintext.byteLength,
    file: {
      key: {
        kty: "oct",
        alg: "A256CTR",
        key_ops: ["encrypt", "decrypt"],
        ext: true,
        k: toBase64Url(keyBytes),
      },
      iv: toBase64Url(counter),
      hashes: { sha256: await sha256Base64Url(ciphertext) },
      v: "v2",
    },
  };
}

export async function decryptFile(
  file: Omit<EncryptedFileRef, "url">,
  ciphertext: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  if (file.v !== "v2") {
    throw new Error("Unsupported encrypted file version.");
  }
  const expected = file.hashes.sha256;
  const actual = await sha256Base64Url(ciphertext);
  if (expected !== actual) {
    throw new Error("Encrypted file hash does not match.");
  }
  const keyBytes = fromBase64Url(file.key.k);
  const counter = fromBase64Url(file.iv);
  if (counter.length !== 16) {
    throw new Error("Encrypted file IV must be 16 bytes.");
  }
  const key = await importAesKey(keyBytes);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-CTR", counter, length: 64 },
    key,
    ciphertext,
  );
  return new Uint8Array(plaintext);
}
