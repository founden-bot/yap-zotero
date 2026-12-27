import { sha256Hex } from "./account";
import { ORT_WASM, ORT_WASM_GPU, SPEECH_MODELS, type ModelTier } from "./types";
import { ORT_GPU_MJS_SOURCE, ORT_MJS_SOURCE, SPEECH_WORKER_SOURCE } from "yap-vendor/generated-worker";

export interface BinaryCacheAdapter {
  readCachedWasm: (filename: string) => Promise<ArrayBuffer | null>;
  writeCachedWasm: (filename: string, bytes: ArrayBuffer) => Promise<void>;
  downloadBinary: (url: string) => Promise<ArrayBuffer>;
}

export interface SpeechProgress {
  stage: "wasm" | "model" | "warming" | "ready" | "transcribing";
  loadedBytes?: number;
  totalMb?: number;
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
const SAMPLE_RATE = 16_000;
/** Whisper hears 30 seconds at a time: a piece ends at the quietest moment between these two. */
const PIECE_FROM_SECONDS = 16;
const PIECE_TO_SECONDS = 28;
const WINDOW = SAMPLE_RATE / 10;
/** Below this nobody is speaking (full scale is 1). Whisper invents words on silence, so such a piece is skipped. */
const SILENCE = 0.0025;

function loudness(audio: Float32Array, from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += audio[i] * audio[i];
  return Math.sqrt(sum / Math.max(1, to - from));
}

/** Where a long recording is cut, so that no word is split: the end sample of every piece. */
export function pieceEnds(audio: Float32Array, length: number): number[] {
  const ends: number[] = [];
  let start = 0;
  while (length - start > PIECE_TO_SECONDS * SAMPLE_RATE) {
    let best = start + PIECE_TO_SECONDS * SAMPLE_RATE;
    let quietest = Infinity;
    for (let at = start + PIECE_FROM_SECONDS * SAMPLE_RATE; at + WINDOW <= start + PIECE_TO_SECONDS * SAMPLE_RATE; at += WINDOW) {
      const level = loudness(audio, at, at + WINDOW);
      if (level <= quietest) {
        quietest = level;
        best = at + WINDOW / 2;
      }
    }
    ends.push(best);
    start = best;
  }
  ends.push(length);
  return ends;
}

/** True when no tenth of a second of it is loud enough to be speech. */
export function isSilent(audio: Float32Array): boolean {
  for (let at = 0; at < audio.length; at += WINDOW) {
    if (loudness(audio, at, Math.min(at + WINDOW, audio.length)) > SILENCE) return false;
  }
  return true;
}

/** Whether this device can run the most accurate model: a graphics chip that computes with half precision. */
export async function hasGraphicsChip(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<{ features: Set<string> } | null> } }).gpu;
    const adapter = await gpu?.requestAdapter();
    return Boolean(adapter?.features.has("shader-f16"));
  } catch {
    return false;
  }
}

export class LocalSpeechEngine {
  private worker: Worker | null = null;
  private workerBlobUrl: string | null = null;
  private workerOnGpu = false;
  private readonly runtimes = new Map<string, Promise<{ mjs: string; wasm: string }>>();
  private readonly blobUrls: string[] = [];
  private nextId = 0;
  private idleTimer: number | null = null;
  private pending = new Map<
    number,
    { resolve: (val: TranscribeResult) => void; reject: (err: Error) => void }
  >();
  private loadingMb = 0;
  private progressListener: ((p: SpeechProgress) => void) | null = null;

  /** `packaged`: where the worker and the runtime's loader are files, for an app that refuses them from memory (Zotero). */
  constructor(
    private readonly cache: BinaryCacheAdapter,
    private readonly packaged?: { worker: string; loader: string }
  ) {}

  private pickModel(language: string, tier: ModelTier) {
    const family = SPEECH_MODELS[tier] ?? SPEECH_MODELS.base;
    const gpu = tier === "best";
    // The most accurate model is one model for every language, English included.
    if (language === "en" && !gpu) {
      return { ...family.english, multilingual: false, gpu };
    }
    return { ...family.multilingual, multilingual: true, gpu };
  }

  private blobUrl(parts: BlobPart[], type: string): string {
    const url = URL.createObjectURL(new Blob(parts, { type }));
    this.blobUrls.push(url);
    return url;
  }

  /** The speech runtime for this model: checked against its fingerprint, downloaded once, then kept in the plugin's folder. */
  private runtime(gpu: boolean, onProgress?: (p: SpeechProgress) => void): Promise<{ mjs: string; wasm: string }> {
    const file = gpu ? ORT_WASM_GPU : ORT_WASM;
    const known = this.runtimes.get(file.filename);
    if (known) return known;
    const ready = (async () => {
      let bytes = await this.cache.readCachedWasm(file.filename);
      if (bytes && (await sha256Hex(bytes)) !== file.sha256) bytes = null;
      if (!bytes) {
        onProgress?.({ stage: "wasm" });
        let lastError: unknown = null;
        for (const url of file.urls) {
          try {
            const downloaded = await this.cache.downloadBinary(url);
            if ((await sha256Hex(downloaded)) !== file.sha256) {
              throw new Error("Checksum mismatch on speech runtime binary.");
            }
            bytes = downloaded;
            break;
          } catch (err) {
            lastError = err;
          }
        }
        if (!bytes) {
          throw lastError instanceof Error
            ? lastError
            : new Error("Could not download the local speech runtime. Check your connection and try again.");
        }
        await this.cache.writeCachedWasm(file.filename, bytes).catch(() => {});
      }
      return {
        mjs: this.packaged?.loader ?? this.blobUrl([gpu ? ORT_GPU_MJS_SOURCE : ORT_MJS_SOURCE], "text/javascript"),
        wasm: this.blobUrl([bytes], "application/wasm"),
      };
    })();
    this.runtimes.set(file.filename, ready);
    ready.catch(() => this.runtimes.delete(file.filename));
    return ready;
  }

  private ensureWorker(gpu: boolean): Worker {
    // One runtime per worker, chosen before its first model: the other kind needs a new one.
    if (this.worker && this.workerOnGpu !== gpu) this.terminateWorker();
    if (this.worker) return this.worker;
    this.workerOnGpu = gpu;
    if (!this.workerBlobUrl) this.workerBlobUrl = this.blobUrl([SPEECH_WORKER_SOURCE], "text/javascript");
    const worker = new Worker(this.packaged?.worker ?? this.workerBlobUrl, { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data?.type === "status" && data.stage) {
        this.progressListener?.({
          stage: data.stage,
          loadedBytes: typeof data.loadedBytes === "number" ? data.loadedBytes : undefined,
          totalMb: this.loadingMb,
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

  private async ask(
    audio: Float32Array | null,
    language: string,
    tier: ModelTier,
    onProgress?: (p: SpeechProgress) => void
  ): Promise<TranscribeResult> {
    this.progressListener = onProgress ?? null;
    const spec = this.pickModel(language, tier);
    this.loadingMb = spec.approxMb;
    const runtime = await this.runtime(spec.gpu, onProgress);
    const worker = this.ensureWorker(spec.gpu);
    const id = ++this.nextId;
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    const copy = audio?.slice();
    return new Promise<TranscribeResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage(
        {
          id,
          model: spec.model,
          revision: spec.revision,
          multilingual: spec.multilingual,
          gpu: spec.gpu,
          language,
          audio: copy,
          wasmUrl: runtime.wasm,
          mjsUrl: runtime.mjs,
        },
        copy ? [copy.buffer] : []
      );
    });
  }

  async prepare(language: string, tier: ModelTier, onProgress?: (p: SpeechProgress) => void): Promise<void> {
    await this.ask(null, language, tier, onProgress);
  }

  async transcribe(
    audio: Float32Array,
    language: string,
    tier: ModelTier,
    onProgress?: (p: SpeechProgress) => void
  ): Promise<TranscribeResult> {
    if (!audio.length || isSilent(audio)) return { text: "", language };
    return this.ask(audio, language, tier, onProgress);
  }

  /**
   * Transcribes a recording of any length in pieces that end in a pause, so files produce
   * timestamped segments with live progress updates and no word is cut in two.
   */
  async transcribeInSegments(
    audio: Float32Array,
    language: string,
    tier: ModelTier,
    maxSeconds: number,
    onProgress?: (p: SpeechProgress) => void
  ): Promise<{ segments: Array<{ startSec: number; text: string }>; language: string; truncated: boolean }> {
    const maxSamples = Math.min(audio.length, Math.floor(maxSeconds * SAMPLE_RATE));
    const truncated = audio.length > maxSamples;
    const ends = pieceEnds(audio, maxSamples);
    const segments: Array<{ startSec: number; text: string }> = [];
    let resolvedLanguage = language;

    for (let i = 0; i < ends.length; i++) {
      const start = i ? ends[i - 1] : 0;
      const slice = audio.subarray(start, ends[i]);
      onProgress?.({ stage: "transcribing", chunkIndex: i + 1, chunkCount: ends.length });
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
    for (const url of this.blobUrls.splice(0)) URL.revokeObjectURL(url);
    this.workerBlobUrl = null;
    this.runtimes.clear();
  }
}
