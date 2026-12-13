import { describe, expect, it } from "vitest";
import { decryptFile, encryptFile } from "../encryptedMedia";

describe("Matrix encrypted-file v2", () => {
  it("round-trips a file and records a ciphertext hash", async () => {
    const source = new Blob(["the family photos"], { type: "text/plain" });
    const payload = await encryptFile(source);

    expect(payload.file.v).toBe("v2");
    expect(payload.file.key.alg).toBe("A256CTR");
    expect(payload.file.hashes.sha256).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(payload.ciphertext).not.toEqual(
      new Uint8Array(await source.arrayBuffer()),
    );

    const plaintext = await decryptFile(payload.file, payload.ciphertext);
    expect(new TextDecoder().decode(plaintext)).toBe("the family photos");
  });

  it("rejects tampered ciphertext", async () => {
    const payload = await encryptFile(new Blob(["private"]));
    const tampered = new Uint8Array(payload.ciphertext);
    tampered[0] ^= 1;

    await expect(decryptFile(payload.file, tampered)).rejects.toThrow(
      /hash does not match/,
    );
  });

  it("uses a 16-byte counter block with a random 64-bit IV", async () => {
    const first = await encryptFile(new Blob(["a"]));
    const second = await encryptFile(new Blob(["a"]));

    expect(atob(first.file.iv.replace(/-/g, "+").replace(/_/g, "/"))).toHaveLength(16);
    expect(first.file.iv).not.toBe(second.file.iv);
    expect(first.file.key.k).not.toBe(second.file.key.k);
  });
});
