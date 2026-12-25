import { sha256Hex } from "./account";
import { ORT_WASM, SPEECH_MODELS, type ModelTier } from "./types";
import { ORT_MJS_SOURCE, SPEECH_WORKER_SOURCE } from "yap-vendor/generated-worker";

export interface BinaryCacheAdapter {
  readCachedWasm: () => Promise<ArrayBuffer | null>;
  writeCachedWasm: (bytes: ArrayBuffer) => Promise<void>;
  downloadBinary: (url: string) => Promise<ArrayBuffer>;
}

export interface SpeechProgress {
  stage: "wasm" | "model" | "warming" | "ready" | "transcribing";
  loadedBytes?: number;
  chunkIndex?: number;
  chunkCount?: number;
}

export interface TranscribeResult {
  text: string;
  language: string;
}

interface WorkerResponse {
  type?: string;
  stage?: SpeechProgress["stage"];
  loadedBytes?: number;
  id?: number;
  error?: string;
  text?: string;
  language?: string;
}

const IDLE_DISPOSE_MS = 180_000;
const CHUNK_SECONDS = 28;
const SAMPLE_RATE = 16_000;

export class LocalSpeechEngine {
  private worker: Worker | null = null;
  private workerBlobUrl: string | null = null;
  private mjsBlobUrl: string | null = null;
  private wasmBlobUrl: string | null = null;
  private wasmReadyPromise: Promise<string> | null = null;
  private nextId = 0;
  private idleTimer: number | null = null;
  private pending = new Map<
    number,
    { resolve: (val: TranscribeResult) => void; reject: (err: Error) => void }
  >();
  private progressListener: ((p: SpeechProgress) => void) | null = null;

  constructor(private readonly cache: BinaryCacheAdapter) {}

  private pickModel(language: string, tier: ModelTier) {
    const family = SPEECH_MODELS[tier] ?? SPEECH_MODELS.base;
    if (language === "en") {
      return { ...family.english, multilingual: false };
    }
    return { ...family.multilingual, multilingual: true };
  }

  private async ensureWasmBlobUrl(onProgress?: (p: SpeechProgress) => void): Promise<string> {
    if (this.wasmBlobUrl) return this.wasmBlobUrl;
    if (!this.wasmReadyPromise) {
      this.wasmReadyPromise = (async () => {
        const cached = await this.cache.readCachedWasm();
        if (cached) {
          const hash = await sha256Hex(cached);
          if (hash === ORT_WASM.sha256) {
            this.wasmBlobUrl = URL.createObjectURL(new Blob([cached], { type: "application/wasm" }));
            return this.wasmBlobUrl;
          }
        }
        onProgress?.({ stage: "wasm" });
        let downloaded: ArrayBuffer | null = null;
        let lastError: unknown = null;
        for (const url of ORT_WASM.urls) {
          try {
            const bytes = await this.cache.downloadBinary(url);
            const hash = await sha256Hex(bytes);
            if (hash !== ORT_WASM.sha256) {
              throw new Error("Checksum mismatch on speech runtime binary.");
            }
            downloaded = bytes;
            break;
          } catch (err) {
            lastError = err;
          }
        }
        if (!downloaded) {
          throw lastError instanceof Error
            ? lastError
            : new Error("Could not download the local speech runtime. Check your connection and try again.");
        }
        await this.cache.writeCachedWasm(downloaded).catch(() => {});
        this.wasmBlobUrl = URL.createObjectURL(new Blob([downloaded], { type: "application/wasm" }));
        return this.wasmBlobUrl;
      })().catch((err) => {
        this.wasmReadyPromise = null;
        throw err;
      });
    }
    return this.wasmReadyPromise;
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    if (!this.workerBlobUrl) {
      this.workerBlobUrl = URL.createObjectURL(
        new Blob([SPEECH_WORKER_SOURCE], { type: "text/javascript" })
      );
    }
    if (!this.mjsBlobUrl) {
      this.mjsBlobUrl = URL.createObjectURL(
        new Blob([ORT_MJS_SOURCE], { type: "text/javascript" })
      );
    }
    const worker = new Worker(this.workerBlobUrl, { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data?.type === "status" && data.stage) {
        this.progressListener?.({
          stage: data.stage,
          loadedBytes: typeof data.loadedBytes === "number" ? data.loadedBytes : undefined,
        });
        return;
      }
      if (data?.type === "disposed") return;
      if (typeof data?.id !== "number") return;
      const item = this.pending.get(data.id);
      if (!item) return;
      this.pending.delete(data.id);
      if (data.error) {
        item.reject(new Error(data.error));
      } else {
        item.resolve({ text: data.text ?? "", language: data.language ?? "en" });
      }
      this.scheduleIdleDispose();
    };
    worker.onerror = () => {
      this.rejectAll(new Error("Local speech recognition stopped unexpectedly. Please try again."));
      this.terminateWorker();
    };
    this.worker = worker;
    return worker;
  }

  private scheduleIdleDispose() {
    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    if (this.pending.size > 0) return;
    this.idleTimer = window.setTimeout(() => {
      if (this.pending.size === 0) this.terminateWorker();
    }, IDLE_DISPOSE_MS);
  }

  private rejectAll(err: Error) {
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }

  private terminateWorker() {
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.worker) {
      try {
        this.worker.postMessage({ dispose: true });
      } catch {
        // Ignore postMessage failure on shutdown.
      }
      const w = this.worker;
      this.worker = null;
      window.setTimeout(() => {
        try {
          w.terminate();
        } catch {
          // Ignore terminate error.
        }
      }, 400);
    }
  }

  async transcribe(
    audio: Float32Array,
    language: string,
    tier: ModelTier,
    onProgress?: (p: SpeechProgress) => void
  ): Promise<TranscribeResult> {
    if (!audio.length) return { text: "", language };
    this.progressListener = onProgress ?? null;
    const wasmUrl = await this.ensureWasmBlobUrl(onProgress);
    const worker = this.ensureWorker();
    const spec = this.pickModel(language, tier);
    const id = ++this.nextId;
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    const copy = audio.slice();
    return new Promise<TranscribeResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage(
        {
          id,
          model: spec.model,
          revision: spec.revision,
          multilingual: spec.multilingual,
          language,
          audio: copy,
          wasmUrl,
          mjsUrl: this.mjsBlobUrl,
        },
        [copy.buffer]
      );
    });
  }

  async transcribeInSegments(
    audio: Float32Array,
    language: string,
    tier: ModelTier,
    maxSeconds: number,
    onProgress?: (p: SpeechProgress) => void
  ): Promise<{ segments: Array<{ startSec: number; text: string }>; language: string; truncated: boolean }> {
    const maxSamples = Math.min(audio.length, Math.floor(maxSeconds * SAMPLE_RATE));
    const truncated = audio.length > maxSamples;
    const chunkSamples = CHUNK_SECONDS * SAMPLE_RATE;
    const totalChunks = Math.max(1, Math.ceil(maxSamples / chunkSamples));
    const segments: Array<{ startSec: number; text: string }> = [];
    let resolvedLanguage = language;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSamples;
      const end = Math.min(start + chunkSamples, maxSamples);
      const slice = audio.subarray(start, end);
      onProgress?.({ stage: "transcribing", chunkIndex: i + 1, chunkCount: totalChunks });
      const res = await this.transcribe(slice, resolvedLanguage, tier, onProgress);
      if (resolvedLanguage === "auto" && res.language && res.language !== "auto") {
        resolvedLanguage = res.language;
      }
      if (res.text.trim()) {
        segments.push({ startSec: start / SAMPLE_RATE, text: res.text.trim() });
      }
    }
    return { segments, language: resolvedLanguage, truncated };
  }

  dispose() {
    this.rejectAll(new Error("Plugin unloaded."));
    this.terminateWorker();
    if (this.workerBlobUrl) {
      URL.revokeObjectURL(this.workerBlobUrl);
      this.workerBlobUrl = null;
    }
    if (this.mjsBlobUrl) {
      URL.revokeObjectURL(this.mjsBlobUrl);
      this.mjsBlobUrl = null;
    }
    if (this.wasmBlobUrl) {
      URL.revokeObjectURL(this.wasmBlobUrl);
      this.wasmBlobUrl = null;
    }
    this.wasmReadyPromise = null;
  }
}
