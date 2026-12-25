export const TARGET_SAMPLE_RATE = 16_000;

/** Downmixes an AudioBuffer to mono and resamples to 16 kHz Float32Array for Whisper. */
export function audioBufferToMono16k(buffer: AudioBuffer): Float32Array {
  const numChannels = buffer.numberOfChannels;
  const srcLen = buffer.length;
  const mono = new Float32Array(srcLen);
  if (numChannels === 1) {
    mono.set(buffer.getChannelData(0));
  } else {
    for (let ch = 0; ch < numChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < srcLen; i++) mono[i] += data[i] / numChannels;
    }
  }
  if (buffer.sampleRate === TARGET_SAMPLE_RATE) return mono;
  const ratio = buffer.sampleRate / TARGET_SAMPLE_RATE;
  const outLen = Math.max(1, Math.round(srcLen / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = mono[idx] ?? 0;
    const b = mono[Math.min(idx + 1, srcLen - 1)] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

/** Decodes any browser-supported audio container (wav, mp3, m4a, ogg, webm, flac) to 16 kHz mono PCM. */
export async function decodeAudioToMono16k(arrayBuffer: ArrayBuffer): Promise<Float32Array> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) throw new Error("Audio decoding is not available in this environment.");
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    return audioBufferToMono16k(decoded);
  } finally {
    await ctx.close().catch(() => {});
  }
}

export interface MicRecordingSession {
  stop: () => Promise<Float32Array>;
  cancel: () => void;
  startedAt: number;
}

/** Starts microphone recording via MediaRecorder and returns PCM samples on stop(). */
export async function startMicRecording(): Promise<MicRecordingSession> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microphone access is not available on this device.");
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const mimeCandidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  const mimeType =
    typeof MediaRecorder !== "undefined"
      ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ""
      : "";

  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: Blob[] = [];
  const startedAt = Date.now();
  let cancelled = false;
  let stopped = false;

  recorder.ondataavailable = (event: BlobEvent) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  const releaseTracks = () => {
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore already-stopped track errors.
      }
    }
  };

  recorder.start(250);

  return {
    startedAt,
    cancel() {
      cancelled = true;
      if (!stopped) {
        stopped = true;
        try {
          if (recorder.state !== "inactive") recorder.stop();
        } catch {
          // Ignore stop errors during cancel.
        }
        releaseTracks();
      }
    },
    stop(): Promise<Float32Array> {
      return new Promise((resolve, reject) => {
        if (stopped) {
          resolve(new Float32Array(0));
          return;
        }
        stopped = true;
        recorder.onstop = async () => {
          releaseTracks();
          if (cancelled || !chunks.length) {
            resolve(new Float32Array(0));
            return;
          }
          try {
            const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
            const buffer = await blob.arrayBuffer();
            const pcm = await decodeAudioToMono16k(buffer);
            resolve(pcm);
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        };
        recorder.onerror = () => {
          releaseTracks();
          reject(new Error("Microphone recording failed."));
        };
        try {
          if (recorder.state !== "inactive") recorder.stop();
          else {
            releaseTracks();
            resolve(new Float32Array(0));
          }
        } catch (err) {
          releaseTracks();
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      });
    },
  };
}
