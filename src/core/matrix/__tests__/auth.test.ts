import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeLocalpart, registerWithToken, validateLocalpart } from "../auth";

function response(status: number, body: unknown) {
  return {
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("localpart validation", () => {
  it("normalizes full Matrix IDs to a localpart", () => {
    expect(normalizeLocalpart("@Mira:localhost")).toBe("mira");
  });

  it("rejects characters Matrix does not allow", () => {
    expect(validateLocalpart("Mira Patel")).toMatch(/lowercase letters/);
    expect(validateLocalpart("")).toMatch(/Choose a username/);
    expect(validateLocalpart("mira")).toBeNull();
  });
});

describe("registerWithToken", () => {
  it("completes the token and dummy UIA stages", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        response(401, {
          session: "uia-session",
          flows: [{ stages: ["m.login.registration_token", "m.login.dummy"] }],
          completed: [],
        }),
      )
      .mockResolvedValueOnce(
        response(401, {
          session: "uia-session",
          flows: [{ stages: ["m.login.registration_token", "m.login.dummy"] }],
          completed: ["m.login.registration_token"],
        }),
      )
      .mockResolvedValueOnce(
        response(200, {
          access_token: "syt_test",
          user_id: "@mira:localhost",
          device_id: "DEVICE",
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const session = await registerWithToken({
      baseUrl: "http://localhost:8008/",
      token: "invite-token",
      username: "@Mira:localhost",
      password: "a-long-passphrase",
    });

    expect(session).toEqual({
      baseUrl: "http://localhost:8008",
      userId: "@mira:localhost",
      accessToken: "syt_test",
      deviceId: "DEVICE",
    });
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(secondBody.auth).toMatchObject({
      type: "m.login.registration_token",
      token: "invite-token",
      session: "uia-session",
    });
    const thirdBody = JSON.parse(fetchMock.mock.calls[2][1].body);
    expect(thirdBody.auth).toMatchObject({
      type: "m.login.dummy",
      session: "uia-session",
    });
  });

  it("surfaces registration errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response(403, { error: "Invalid registration token" }),
      ),
    );

    await expect(
      registerWithToken({
        baseUrl: "http://localhost:8008",
        token: "bad",
        username: "mira",
        password: "a-long-passphrase",
      }),
    ).rejects.toThrow("Invalid registration token");
  });
});
