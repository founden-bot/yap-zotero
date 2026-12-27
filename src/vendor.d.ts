declare module "yap-vendor/transformers" {
  export interface PipelineProgressEvent {
    status?: string;
    file?: string;
    loaded?: number;
    progress?: number;
  }

  export interface AsrPipelineOptions {
    revision?: string;
    device?: string;
    dtype?: string | Record<string, string>;
    progress_callback?: (event: PipelineProgressEvent) => void;
  }

  export interface AsrTranscribeOptions {
    max_new_tokens?: number;
    chunk_length_s?: number;
    stride_length_s?: number;
    language?: string;
    task?: string;
  }

  export interface AsrOutput {
    text?: string;
  }

  export interface AsrPipeline {
    (audio: Float32Array, options?: AsrTranscribeOptions): Promise<AsrOutput>;
    dispose: () => Promise<void>;
  }

  export interface TransformersEnv {
    allowLocalModels: boolean;
    remotePathTemplate: string;
    useWasmCache: boolean;
    backends: {
      onnx: {
        wasm: {
          wasmPaths: { mjs: string; wasm: string } | string;
          numThreads: number;
        };
      };
    };
  }

  export const env: TransformersEnv;
  export const LogitsProcessorList: new () => unknown;
  export function pipeline(
    task: "automatic-speech-recognition",
    model: string,
    options?: AsrPipelineOptions
  ): Promise<AsrPipeline>;
}

declare module "yap-vendor/speech-language" {
  export function speechLanguage(language?: string, languages?: string[]): string;
  export function detectSpeechLanguage(
    model: unknown,
    audio: Float32Array,
    languages: string[] | undefined,
    LogitsProcessorList: unknown
  ): Promise<string>;
}

declare module "yap-vendor/generated-worker" {
  export const SPEECH_WORKER_SOURCE: string;
  export const ORT_MJS_SOURCE: string;
  export const ORT_GPU_MJS_SOURCE: string;
}
