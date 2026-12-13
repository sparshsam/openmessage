/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_MESSAGING_MODE?: "simulated" | "matrix";
  readonly VITE_MATRIX_HOMESERVER_URL?: string;
  readonly VITE_MATRIX_SERVER_NAME?: string;
  readonly VITE_NTFY_URL?: string;
  readonly VITE_PUSH_GATEWAY_URL?: string;
  readonly VITE_WEB_PUSH_PUBLIC_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
