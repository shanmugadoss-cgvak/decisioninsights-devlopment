/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_ENV?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AGENCY_TIME_ZONE?: string;
  readonly VITE_API_MODE?: string;
  readonly VITE_API_MOCK_RESOURCES?: string;
  readonly VITE_MOCK_SCENARIO?: string;
  readonly VITE_MOCK_LATENCY_MS?: string;
  readonly VITE_MOCK_REFLECTION_REPLY_MS?: string;
  readonly VITE_FEATURE_PREVIOUS_WEEK_VIEW?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
