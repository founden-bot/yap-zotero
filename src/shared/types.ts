export interface CustomWord {
  word: string;
  heard: string[];
}

export interface SavedText {
  name: string;
  text: string;
}

export interface AccountLease {
  kind: "lease";
  allowed: boolean;
  expiresAt: number;
  issuedAt?: number;
  until?: number;
  offlineUntil?: number;
  email?: string;
  state?: string;
  plan?: string;
}

export interface YapAccount {
  token: string;
  email: string;
  lease: AccountLease;
  checkAgainAt: number;
}

export type ModelTier = "base" | "tiny";

export interface YapSiYuanSettings {
  language: string;
  modelTier: ModelTier;
  spokenPunctuation: boolean;
  removeFillers: boolean;
  autoPunctuate: boolean;
  useWorkspaceWords: boolean;
  includeTimestamps: boolean;
  customWords: CustomWord[];
  savedTexts: SavedText[];
  account: YapAccount | null;
}

export const FREE_LIMITS = {
  words: 5,
  workspaceWords: 10,
  savedTexts: 3,
  audioMinutes: 10,
} as const;

export const PRO_LIMITS = {
  words: 1000,
  workspaceWords: 1000,
  savedTexts: 500,
  audioMinutes: 240,
} as const;

export const DEFAULT_SETTINGS: YapSiYuanSettings = {
  language: "auto",
  modelTier: "base",
  spokenPunctuation: false,
  removeFillers: true,
  autoPunctuate: true,
  useWorkspaceWords: true,
  includeTimestamps: true,
  customWords: [],
  savedTexts: [],
  account: null,
};

export const AUDIO_ACCEPT = ".m4a,.mp3,.wav,.ogg,.webm,.flac,.aac,.mp4,audio/*";

export const SPEECH_MODELS = {
  base: {
    english: {
      model: "onnx-community/whisper-base.en",
      revision: "51eefc0af78b103839eda9e7e4f4186acc6517fe",
      approxMb: 77,
    },
    multilingual: {
      model: "onnx-community/whisper-base",
      revision: "1846881b6b3a3024392c1eea3ad983695bc23925",
      approxMb: 77,
    },
  },
  tiny: {
    english: {
      model: "onnx-community/whisper-tiny.en",
      revision: "794207fec2761281fe63a23a94b7e9f53a4efbc1",
      approxMb: 41,
    },
    multilingual: {
      model: "onnx-community/whisper-tiny",
      revision: "ff4177021cc41f7db950912b73ea4fdf7d01d8e7",
      approxMb: 41,
    },
  },
} as const;

export const ORT_WASM = {
  filename: "ort-wasm-simd-threaded.wasm",
  sha256: "06ba057753da3847e4c24f02d91ab133455b0817c69a44993a9a53a2146df9e3",
  urls: [
    "https://yapapp.cc/dictation/vendor/ort/ort-wasm-simd-threaded.wasm",
    "https://github.com/founden-bot/yap-logseq/releases/download/v1.0.0/ort-wasm-simd-threaded.wasm",
  ],
} as const;

export const YAP_LINKS = {
  siyuanPage: "https://yapapp.cc/siyuan?utm_source=siyuan&utm_medium=plugin&utm_campaign=siyuan-plugin",
  pricingPage: "https://yapapp.cc/pricing?utm_source=siyuan&utm_medium=plugin&utm_campaign=siyuan-plugin",
  downloadPage: "https://yapapp.cc/download?utm_source=siyuan&utm_medium=plugin&utm_campaign=siyuan-plugin",
  supportPage: "https://yapapp.cc/support",
} as const;

export const COMMON_LANGUAGES: ReadonlyArray<{ code: string; label: string }> = [
  { code: "auto", label: "Auto-detect (99 languages)" },
  { code: "en", label: "English (fastest English model)" },
  { code: "zh", label: "Chinese / 中文" },
  { code: "ja", label: "Japanese / 日本語" },
  { code: "ko", label: "Korean / 한국어" },
  { code: "de", label: "German / Deutsch" },
  { code: "es", label: "Spanish / Español" },
  { code: "fr", label: "French / Français" },
  { code: "nl", label: "Dutch / Nederlands" },
  { code: "it", label: "Italian / Italiano" },
  { code: "pt", label: "Portuguese / Português" },
  { code: "pl", label: "Polish / Polski" },
  { code: "uk", label: "Ukrainian / Українська" },
  { code: "ru", label: "Russian / Русский" },
  { code: "sv", label: "Swedish / Svenska" },
  { code: "da", label: "Danish / Dansk" },
  { code: "no", label: "Norwegian / Norsk" },
  { code: "fi", label: "Finnish / Suomi" },
  { code: "cs", label: "Czech / Čeština" },
  { code: "hu", label: "Hungarian / Magyar" },
  { code: "ro", label: "Romanian / Română" },
  { code: "tr", label: "Turkish / Türkçe" },
  { code: "ar", label: "Arabic / العربية" },
  { code: "he", label: "Hebrew / עברית" },
  { code: "hi", label: "Hindi / हिन्दी" },
];
