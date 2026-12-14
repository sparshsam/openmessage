import { describe, expect, it } from "vitest";
import { decryptJson, encryptJson } from "../secureStore";

describe("secureStore", () => {
  it("round-trips JSON without storing plaintext", async () => {
    const value = { body: "private family message", token: "syt_secret" };
    const encrypted = await encryptJson(value);

    expect(encrypted).not.toContain("private family message");
    expect(encrypted).not.toContain("syt_secret");
    await expect(decryptJson(encrypted)).resolves.toEqual(value);
  });

  it("uses a fresh IV for each payload", async () => {
    const first = JSON.parse(await encryptJson({ a: 1 })) as { iv: string };
    const second = JSON.parse(await encryptJson({ a: 1 })) as { iv: string };
    expect(first.iv).not.toBe(second.iv);
  });

  it("rejects tampered ciphertext", async () => {
    const envelope = JSON.parse(await encryptJson({ a: 1 })) as {
      iv: string;
      ciphertext: string;
    };
    const bytes = atob(envelope.ciphertext).split("");
    bytes[0] = String.fromCharCode(bytes[0].charCodeAt(0) ^ 1);
    envelope.ciphertext = btoa(bytes.join(""));

    await expect(decryptJson(JSON.stringify(envelope))).rejects.toThrow();
  });
});
