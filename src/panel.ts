import {
  getPlansUrl,
  hasActivePro,
  isFreeTrial,
  refreshAccount,
  sendSignInCode,
  verifySignInCode,
} from "../../siyuan/src/account";
import { decodeAudioToMono16k, startMicRecording, type MicRecordingSession } from "../../obsidian/src/audio";
import { LocalSpeechEngine, type BinaryCacheAdapter, type SpeechProgress } from "../../obsidian/src/speech-engine";
import {
  extractWorkspaceWords,
  formatTimestamp,
  normalizeTexts,
  normalizeWords,
  parseCustomWordsLines,
  parseTemplatesLines,
  polish,
  serializeCustomWordsLines,
  serializeTemplatesLines,
  writeMine,
} from "../../siyuan/src/text-processing";
import { COMMON_LANGUAGES, type CustomWord, type SavedText, type YapAccount } from "../../siyuan/src/types";
import { FREE_LIMITS, PRO_LIMITS, SPEECH_MODELS, type ModelTier } from "../../obsidian/src/types";

interface ZoteroBridge {
  mode?: "dictate" | "audio";
  version?: string;
  itemTitle?: string;
  vocabulary?: string[];
  saveNote?: (htmlBody: string) => Promise<number | string>;
  openExternal?: (url: string) => void;
  /** Zotero's own preferences: a plugin window has no localStorage. */
  loadState?: () => string;
  saveState?: (json: string) => void;
  /** Zotero for Mac carries no microphone text, without which macOS lets no app record: recordings only there. */
  canRecord?: boolean;
}

interface StoredState {
  language: string;
  modelTier: ModelTier;
  includeTimestamps: boolean;
  customWords: CustomWord[];
  savedTexts: SavedText[];
  account: YapAccount | null;
}

const RUNTIME_DB = "yap-zotero-runtime";
const RUNTIME_STORE = "files";
const PACKAGE = "chrome://yap-zotero/content/";
const ZOTERO_URL = "https://yapapp.cc/zotero?utm_source=zotero&utm_medium=plugin&utm_campaign=zotero-plugin&from=plugin#pro";

const MAC_APP_URL = "https://yapapp.cc/mac?utm_source=zotero&utm_medium=plugin&utm_campaign=zotero-plugin";

function getBridge(): ZoteroBridge {
  const args = (window as unknown as { arguments?: unknown[] }).arguments;
  if (Array.isArray(args) && args[0] && typeof args[0] === "object") {
    return args[0] as ZoteroBridge;
  }
  const injected = (window as unknown as { __YAP_ZOTERO_BRIDGE__?: ZoteroBridge }).__YAP_ZOTERO_BRIDGE__;
  return injected ?? {};
}

function escapeHtml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function noteTextToZoteroHtml(text: string, itemTitle?: string): string {
  const paragraphs = String(text ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const lines: string[] = ['<div data-schema-version="9">'];
  if (itemTitle) {
    lines.push(`<h2>Voice note: ${escapeHtml(itemTitle)}</h2>`);
  }
  for (const para of paragraphs) {
    lines.push(`<p>${escapeHtml(para).replace(/\n/g, "<br/>")}</p>`);
  }
  lines.push("</div>");
  return lines.join("\n");
}

function runtimeFiles<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(RUNTIME_DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(RUNTIME_STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const req = use(open.result.transaction(RUNTIME_STORE, mode).objectStore(RUNTIME_STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    };
  });
}

function createCacheAdapter(): BinaryCacheAdapter {
  return {
    async readCachedWasm(filename: string): Promise<ArrayBuffer | null> {
      const kept = await runtimeFiles<ArrayBuffer | undefined>("readonly", (s) => s.get(filename)).catch(() => undefined);
      return kept ?? null;
    },
    async writeCachedWasm(filename: string, bytes: ArrayBuffer): Promise<void> {
      await runtimeFiles("readwrite", (s) => s.put(bytes, filename));
    },
    async downloadBinary(url: string): Promise<ArrayBuffer> {
      const res = await fetch(url, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP ${res.status} downloading speech runtime.`);
      return await res.arrayBuffer();
    },
  };
}

function loadState(): StoredState {
  const fallback: StoredState = {
    language: "en",
    modelTier: "base",
    includeTimestamps: true,
    customWords: [],
    savedTexts: [],
    account: null,
  };
  try {
    const raw = getBridge().loadState?.();
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      language: typeof parsed.language === "string" ? parsed.language : "en",
      modelTier: parsed.modelTier === "tiny" ? "tiny" : "base",
      includeTimestamps: parsed.includeTimestamps !== false,
      customWords: normalizeWords(parsed.customWords),
      savedTexts: normalizeTexts(parsed.savedTexts),
      account: parsed.account ?? null,
    };
  } catch {
    return fallback;
  }
}

function saveState(state: StoredState): void {
  try {
    getBridge().saveState?.(JSON.stringify(state));
  } catch {
    // The panel keeps working with what it holds in memory.
  }
}

function bootPanel(): void {
  const bridge = getBridge();
  const state = loadState();
  const engine = new LocalSpeechEngine(createCacheAdapter(), { worker: `${PACKAGE}worker.js`, loader: `${PACKAGE}runtime.js` });
  const paperWords = extractWorkspaceWords(bridge.vocabulary ?? [], 60);

  let recording: MicRecordingSession | null = null;
  let busy = false;

  const targetPaper = document.getElementById("target-paper") as HTMLElement;
  const tierBadge = document.getElementById("tier-badge") as HTMLElement;
  const langSelect = document.getElementById("lang-select") as HTMLSelectElement;
  const modelSelect = document.getElementById("model-select") as HTMLSelectElement;
  const timestampsCheck = document.getElementById("timestamps-check") as HTMLInputElement;
  const micBtn = document.getElementById("mic-btn") as HTMLButtonElement;
  const cancelBtn = document.getElementById("cancel-btn") as HTMLButtonElement;
  const audioInput = document.getElementById("audio-input") as HTMLInputElement;
  const statusLine = document.getElementById("status-line") as HTMLElement;
  const noteText = document.getElementById("note-text") as HTMLTextAreaElement;
  const saveNoteBtn = document.getElementById("save-note-btn") as HTMLButtonElement;
  const copyBtn = document.getElementById("copy-btn") as HTMLButtonElement;
  const clearBtn = document.getElementById("clear-btn") as HTMLButtonElement;
  const wordsInput = document.getElementById("words-input") as HTMLTextAreaElement;
  const templatesInput = document.getElementById("templates-input") as HTMLTextAreaElement;
  const saveVocabBtn = document.getElementById("save-vocab-btn") as HTMLButtonElement;
  const accountStatus = document.getElementById("account-status") as HTMLElement;
  const signinRow = document.getElementById("signin-row") as HTMLElement;
  const emailInput = document.getElementById("email-input") as HTMLInputElement;
  const codeInput = document.getElementById("code-input") as HTMLInputElement;
  const sendCodeBtn = document.getElementById("send-code-btn") as HTMLButtonElement;
  const verifyCodeBtn = document.getElementById("verify-code-btn") as HTMLButtonElement;
  const upgradeBtn = document.getElementById("upgrade-btn") as HTMLButtonElement;
  const refreshBtn = document.getElementById("refresh-btn") as HTMLButtonElement;
  const signoutBtn = document.getElementById("signout-btn") as HTMLButtonElement;

  const isPro = () => hasActivePro(state.account);
  const limits = () => (isPro() ? PRO_LIMITS : FREE_LIMITS);

  const setStatus = (msg: string) => {
    statusLine.textContent = msg;
  };

  if (bridge.itemTitle) {
    targetPaper.textContent = `Target item: ${bridge.itemTitle} (${paperWords.length} paper terms loaded locally)`;
  }

  for (const lang of COMMON_LANGUAGES) {
    const opt = document.createElement("option");
    opt.value = lang.code;
    opt.textContent = lang.label;
    if (lang.code === state.language) opt.selected = true;
    langSelect.appendChild(opt);
  }
  modelSelect.value = state.modelTier;
  timestampsCheck.checked = state.includeTimestamps;
  wordsInput.value = serializeCustomWordsLines(state.customWords);
  templatesInput.value = serializeTemplatesLines(state.savedTexts);

  const syncAccountUi = () => {
    if (state.account) {
      const proActive = isPro();
      const freeTrial = isFreeTrial(state.account);
      tierBadge.textContent = freeTrial
        ? "Free trial · On-device"
        : proActive
          ? "Yap Pro active"
          : "Free · On-device";
      accountStatus.textContent = freeTrial
        ? `Signed in as ${state.account.email} (7-day free trial active: 240-min audio and 1,000 custom words unlocked)`
        : `Signed in as ${state.account.email} (${proActive ? "Pro active" : "Free plan"})`;
      upgradeBtn.classList.toggle("primary", !proActive || freeTrial);
      signinRow.hidden = true;
      refreshBtn.hidden = false;
      signoutBtn.hidden = false;
    } else {
      tierBadge.textContent = "Free · On-device";
      accountStatus.textContent = "Not signed in (no account required for local dictation).";
      upgradeBtn.classList.add("primary");
      signinRow.hidden = false;
      refreshBtn.hidden = true;
      signoutBtn.hidden = true;
    }
  };
  syncAccountUi();

  if (bridge.canRecord === false) {
    micBtn.hidden = true;
    (document.getElementById("audio-label") as HTMLElement).classList.add("primary");
    (document.getElementById("mac-note") as HTMLElement).hidden = false;
    (document.getElementById("mac-app-btn") as HTMLElement).onclick = () => bridge.openExternal?.(MAC_APP_URL);
    setStatus("Ready. The first recording downloads the speech model once.");
  }

  const applyPipeline = (raw: string, language: string): string => {
    const cleaned = polish(raw, { language, removeFillers: true, autoPunctuate: true });
    if (!cleaned) return "";
    const lim = limits();
    const words = normalizeWords([...state.customWords.slice(0, lim.words), ...paperWords]);
    const texts = state.savedTexts.slice(0, lim.savedTexts);
    return writeMine(cleaned, { words, texts });
  };

  const handleProgress = (p: SpeechProgress) => {
    const tierSpec = SPEECH_MODELS[state.modelTier] ?? SPEECH_MODELS.base;
    const approxMb = state.language === "en" ? tierSpec.english.approxMb : tierSpec.multilingual.approxMb;
    if (p.stage === "wasm") setStatus("Downloading the speech runtime (14 MB, once)...");
    else if (p.stage === "model" && !p.loadedBytes) setStatus(`Loading the speech model (a ${approxMb} MB download the first time)...`);
    else if (p.stage === "warming") setStatus("Preparing the speech model...");
    else if (p.stage === "transcribing" && p.chunkCount && p.chunkCount > 1) {
      setStatus(`Writing down part ${p.chunkIndex ?? 1} of ${p.chunkCount}...`);
    }
  };

  const appendNoteText = (text: string) => {
    const existing = noteText.value.trim();
    noteText.value = existing ? `${existing}\n\n${text}` : text;
  };

  langSelect.onchange = () => {
    state.language = langSelect.value;
    saveState(state);
  };
  modelSelect.onchange = () => {
    state.modelTier = modelSelect.value === "tiny" ? "tiny" : "base";
    saveState(state);
  };
  timestampsCheck.onchange = () => {
    state.includeTimestamps = timestampsCheck.checked;
    saveState(state);
  };

  micBtn.onclick = async () => {
    if (recording) {
      const session = recording;
      recording = null;
      busy = true;
      micBtn.classList.remove("recording");
      micBtn.textContent = "Transcribing...";
      micBtn.disabled = true;
      cancelBtn.hidden = true;
      try {
        const recorded = await session.stop();
        if (!recorded?.pcm.length) {
          setStatus("No speech heard.");
        } else {
          setStatus("Transcribing locally...");
          const res = await engine.transcribe(recorded.pcm, state.language, state.modelTier, handleProgress);
          const text = applyPipeline(res.text, res.language || state.language);
          if (text) {
            appendNoteText(text);
            setStatus("Dictated text added. Click Save as Zotero note when ready.");
          } else {
            setStatus("No speech heard.");
          }
        }
      } catch (err) {
        setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        busy = false;
        micBtn.disabled = false;
        micBtn.textContent = "Start live dictation";
      }
      return;
    }
    if (busy) return;
    try {
      recording = await startMicRecording();
      micBtn.classList.add("recording");
      micBtn.textContent = "Stop and transcribe";
      cancelBtn.hidden = false;
      setStatus("Listening locally... speak now, then click Stop and transcribe.");
    } catch (err) {
      setStatus(`Microphone error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  cancelBtn.onclick = () => {
    if (!recording) return;
    recording.cancel();
    recording = null;
    micBtn.classList.remove("recording");
    micBtn.textContent = "Start live dictation";
    cancelBtn.hidden = true;
    setStatus("Dictation cancelled.");
  };

  const transcribeFile = async (file: File) => {
    if (busy || recording) return;
    busy = true;
    micBtn.disabled = true;
    try {
      setStatus(`Reading ${file.name} locally...`);
      const bytes = await file.arrayBuffer();
      const pcm = await decodeAudioToMono16k(bytes);
      const lim = limits();
      const { segments, language, truncated } = await engine.transcribeInSegments(
        pcm,
        state.language,
        state.modelTier,
        lim.audioMinutes * 60,
        handleProgress
      );
      const lines: string[] = [];
      for (const seg of segments) {
        const cleaned = applyPipeline(seg.text, language || state.language);
        if (!cleaned) continue;
        lines.push(state.includeTimestamps ? `[${formatTimestamp(seg.startSec)}] ${cleaned}` : cleaned);
      }
      if (truncated) {
        lines.push(
          `(Stopped at ${lim.audioMinutes} min free limit. Upgrade at ${ZOTERO_URL} and sign in under Yap Pro below for up to ${PRO_LIMITS.audioMinutes} min locally.)`
        );
      }
      if (!lines.length) {
        setStatus(`No speech detected in ${file.name}.`);
      } else {
        appendNoteText(`Transcript (${file.name}):\n` + lines.join("\n"));
        setStatus(
          truncated
            ? `Transcribed first ${lim.audioMinutes} min of ${file.name} (free limit). Click Get Yap Pro below for up to ${PRO_LIMITS.audioMinutes} min.`
            : `Finished transcribing ${file.name} locally.`
        );
      }
    } catch (err) {
      setStatus(`Audio error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      busy = false;
      micBtn.disabled = false;
      audioInput.value = "";
    }
  };

  audioInput.onchange = () => {
    const file = audioInput.files?.[0];
    if (file) void transcribeFile(file);
  };

  // Expose helper for automated E2E verification.
  (window as unknown as { __yapZoteroTranscribeFile?: (f: File) => Promise<void> }).__yapZoteroTranscribeFile =
    transcribeFile;

  saveNoteBtn.onclick = async () => {
    const raw = noteText.value.trim();
    if (!raw) {
      setStatus("Nothing to save yet. Dictate or transcribe audio first.");
      return;
    }
    const html = noteTextToZoteroHtml(raw, bridge.itemTitle);
    if (typeof bridge.saveNote === "function") {
      saveNoteBtn.disabled = true;
      try {
        const id = await bridge.saveNote(html);
        setStatus(`Saved Zotero note (ID ${id}).`);
      } catch (err) {
        setStatus(`Could not save note: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        saveNoteBtn.disabled = false;
      }
    } else {
      await navigator.clipboard?.writeText(raw).catch(() => {});
      setStatus("Copied note text to clipboard (open inside Zotero to save directly).");
    }
  };

  copyBtn.onclick = async () => {
    const raw = noteText.value.trim();
    if (!raw) return;
    await navigator.clipboard?.writeText(raw).catch(() => {});
    setStatus("Copied to clipboard.");
  };

  clearBtn.onclick = () => {
    noteText.value = "";
    setStatus("Cleared.");
  };

  saveVocabBtn.onclick = () => {
    state.customWords = parseCustomWordsLines(wordsInput.value);
    state.savedTexts = parseTemplatesLines(templatesInput.value);
    saveState(state);
    setStatus(`Saved ${state.customWords.length} custom words and ${state.savedTexts.length} voice templates.`);
  };

  sendCodeBtn.onclick = async () => {
    const email = emailInput.value.trim();
    if (!email) return;
    sendCodeBtn.disabled = true;
    try {
      await sendSignInCode(email);
      setStatus(`Sign-in code sent to ${email}.`);
    } catch (err) {
      setStatus(`Sign-in error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      sendCodeBtn.disabled = false;
    }
  };

  verifyCodeBtn.onclick = async () => {
    const email = emailInput.value.trim();
    const code = codeInput.value.trim();
    if (!email || !code) return;
    verifyCodeBtn.disabled = true;
    try {
      const { account } = await verifySignInCode(email, code);
      state.account = account;
      saveState(state);
      syncAccountUi();
      setStatus(`Signed in as ${account.email}.`);
    } catch (err) {
      setStatus(`Verification error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      verifyCodeBtn.disabled = false;
    }
  };

  upgradeBtn.onclick = async () => {
    const url = await getPlansUrl(state.account, ZOTERO_URL, undefined, "zotero");
    if (typeof bridge.openExternal === "function") bridge.openExternal(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  };

  refreshBtn.onclick = async () => {
    if (!state.account) return;
    refreshBtn.disabled = true;
    try {
      const next = await refreshAccount(state.account);
      state.account = next;
      saveState(state);
      syncAccountUi();
      setStatus(
        next && isPro()
          ? `Licence refreshed: ${isFreeTrial(next) ? "7-day free trial active" : "Yap Pro active"}.`
          : "Licence refreshed: no active Yap Pro plan yet."
      );
    } catch (err) {
      setStatus(`Refresh error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      refreshBtn.disabled = false;
    }
  };

  signoutBtn.onclick = () => {
    state.account = null;
    saveState(state);
    syncAccountUi();
    setStatus("Signed out.");
  };

  if (state.account && Date.now() >= state.account.checkAgainAt) {
    void refreshAccount(state.account).then((next) => {
      if (next !== state.account) {
        state.account = next;
        saveState(state);
        syncAccountUi();
      }
    });
  }

  window.addEventListener("beforeunload", () => {
    if (recording) recording.cancel();
    engine.dispose();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootPanel);
  } else {
    bootPanel();
  }
}
