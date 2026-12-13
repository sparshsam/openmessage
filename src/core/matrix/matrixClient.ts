export interface MatrixConnectionConfig {
  baseUrl: string;
  userId: string;
  accessToken: string;
  deviceId?: string;
}

/**
 * Matrix transport entry point. Kept behind a dynamic import so the simulated
 * scaffold does not load the SDK or its WASM crypto on first paint.
 *
 * This is intentionally not wired into the app until a homeserver is available
 * for real-device validation.
 */
export async function createMatrixClient(config: MatrixConnectionConfig) {
  const sdk = await import("matrix-js-sdk");

  const store = new sdk.IndexedDBStore({
    indexedDB: window.indexedDB,
    localStorage: window.localStorage,
  } as never);

  const client = sdk.createClient({
    baseUrl: config.baseUrl,
    userId: config.userId,
    accessToken: config.accessToken,
    deviceId: config.deviceId,
    store,
  });

  await client.initRustCrypto();
  return client;
}
