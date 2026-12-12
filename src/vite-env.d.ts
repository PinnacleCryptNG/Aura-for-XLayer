/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AOMI_BASE_URL?: string;
  readonly VITE_AOMI_AGENT?: string;
  readonly VITE_AOMI_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
