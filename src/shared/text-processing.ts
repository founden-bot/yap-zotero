import type { CustomWord, SavedText } from "./types";

// Shared text polishing, custom vocabulary, saved voice templates, and workspace title spelling.
// Matches Yap Desktop, Yap Browser Extension, and Yap for Obsidian behavior, plus CJK punctuation safety.

const SPOKEN_COMMANDS: Record<string, string> = {
  "new paragraph": "\n\n",
  "new line": "\n",
  "next line": "\n",
  "question mark": "?",
  "exclamation point": "!",
  "exclamation mark": "!",
  "full stop": ".",
  period: ".",
  semicolon: ";",
  colon: ":",
  comma: ",",
  ellipsis: "…",
  "open quote": "“",
  "open quotes": "“",
  "close quote": "”",
  "close quotes": "”",
  "open paren": "(",
  "open parenthesis": "(",
  "close paren": ")",
  "close parenthesis": ")",
};

const COMMAND_PATTERN = new RegExp(
  `\\b(?:${Object.keys(SPOKEN_COMMANDS)
    .sort((a, b) => b.length - a.length)
    .join("|")})\\b`,
  "gi"
);

const NON_SPEECH =
  /\[(?:blank_audio|silence|music|noise|inaudible|no speech|applause|laughter)[^\]]*\]|\((?:silence|music|noise|inaudible|blank audio)\)/gi;

const CJK_PATTERN = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/;
const TERMINAL_PUNCT = /[.!?…:;)”\u3002\uff01\uff1f\uff1b\uff1a\u300d\u300f\uff09\u300b]$/;

export function stripNonSpeech(raw: string): string {
  return String(raw ?? "").replace(NON_SPEECH, " ");
}

export interface PolishOptions {
  language?: string;
  applyCommands?: boolean;
  removeFillers?: boolean;
  autoPunctuate?: boolean;
}

export function polish(input: string, options: PolishOptions = {}): string {
  const cleanedRaw = stripNonSpeech(input);
  if (!cleanedRaw.trim()) return "";
  let text = cleanedRaw;
  const english = !options.language || options.language === "en";
  if (english && options.applyCommands === true) {
    text = text.replace(COMMAND_PATTERN, (cmd) => SPOKEN_COMMANDS[cmd.toLowerCase()]);
  }
  if (english && options.removeFillers !== false) {
    text = text.replace(/\b(?:um+|uh+|erm+)\b[,;]?/gi, "");
  }
  text = text
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]+([,.;:!?…)”])/g, "$1")
    .replace(/([“(])[ \t]+/g, "$1")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return text
    .split("\n")
    .map((line) => {
      if (!line) return "";
      let clean = (english ? line.replace(/\bi\b/g, "I") : line).replace(
        /(^[“(]?|[.!?][ \t]+)([a-z]+)(?=$|[\s,!?;)]|\.(?:\s|$))/g,
        (_match, prefix: string, word: string) => prefix + word[0].toUpperCase() + word.slice(1)
      );
      if (
        options.autoPunctuate !== false &&
        /[\p{L}\p{N}]/u.test(clean) &&
        !TERMINAL_PUNCT.test(clean)
      ) {
        const isCjk = CJK_PATTERN.test(clean) && options.language !== "en";
        clean = clean.replace(/[,\s\uff0c]+$/, "") + (isCjk ? "。" : ".");
      }
      return clean;
    })
    .join("\n");
}

const WORDS_LIMIT = 1000;
const FORMS_LIMIT = 12;
const WORD_LENGTH = 64;
const TEXTS_LIMIT = 500;
const NAME_LENGTH = 64;
const TEXT_LENGTH = 5000;
const TOKEN = /[\p{L}\p{M}\p{N}]+/gu;
const JOIN = /^(?:[ \u00a0]{1,2}|[-.]|[ \u00a0]?[-\u2013][ \u00a0]?)$/;
const FOLD: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  þ: "th",
  ð: "d",
  ı: "i",
};
const FOLDABLE = /[ßæœøłđþðı]/g;

export function plainKey(text: string): string {
  return String(text)
    .toLowerCase()
    .replace(FOLDABLE, (c) => FOLD[c])
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function stripControlChars(value: string, preserveNewlinesAndTabs: boolean): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 0x7f || code < 0x20) {
      if (preserveNewlinesAndTabs && (code === 0x09 || code === 0x0a)) {
        out += value[i];
      } else if (!preserveNewlinesAndTabs) {
        out += " ";
      }
    } else {
      out += value[i];
    }
  }
  return out;
}

function cleanWord(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = stripControlChars(value.normalize("NFC"), false).replace(/\s+/g, " ").trim();
  return text.length <= WORD_LENGTH ? text : "";
}

export function normalizeWords(list: unknown): CustomWord[] {
  if (!Array.isArray(list)) return [];
  const words: CustomWord[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const rawWord = typeof item === "string" ? item : (item as { word?: unknown })?.word;
    const word = cleanWord(rawWord);
    const key = word && plainKey(word);
    if (!key || seen.has(word.toLowerCase())) continue;
    seen.add(word.toLowerCase());
    const heard: string[] = [];
    const heardSeen = new Set<string>([word.toLowerCase()]);
    const rawHeard =
      typeof item === "object" && item !== null ? (item as { heard?: unknown }).heard : [];
    for (const form of Array.isArray(rawHeard) ? rawHeard : []) {
      const value = cleanWord(form);
      const formKey = value && plainKey(value);
      if (!formKey || heardSeen.has(value.toLowerCase())) continue;
      heardSeen.add(value.toLowerCase());
      heard.push(value);
      if (heard.length >= FORMS_LIMIT) break;
    }
    words.push({ word, heard });
    if (words.length >= WORDS_LIMIT) break;
  }
  return words;
}

export function addWord(words: CustomWord[], word: string, heard = ""): CustomWord[] | null {
  const list = normalizeWords(words).map((item) => ({ word: item.word, heard: [...item.heard] }));
  const name = cleanWord(word);
  const form = cleanWord(heard);
  if (!name || !plainKey(name)) return null;
  const formKey = form && plainKey(form);
  if (formKey) {
    for (const item of list) {
      if (item.word.toLowerCase() !== name.toLowerCase()) {
        item.heard = item.heard.filter((other) => plainKey(other) !== formKey);
      }
    }
  }
  const existing = list.find((item) => item.word.toLowerCase() === name.toLowerCase());
  if (existing) {
    if (form) existing.heard.push(form);
  } else {
    list.push({ word: name, heard: form ? [form] : [] });
  }
  const next = normalizeWords(list);
  return next.some((item) => item.word.toLowerCase() === name.toLowerCase()) ? next : null;
}

interface TokenSpan {
  text: string;
  start: number;
  end: number;
}

function tokenize(text: string): TokenSpan[] {
  return [...text.matchAll(TOKEN)].map((m) => ({
    text: m[0],
    start: m.index ?? 0,
    end: (m.index ?? 0) + m[0].length,
  }));
}

interface PreparedEntry {
  word: string;
  joins: boolean;
  hasCapital: boolean;
  shortCaps: boolean;
}

interface PreparedRule {
  entry: PreparedEntry;
  own: boolean;
  parts: number;
}

export function applyWords(text: string, words: CustomWord[]): string {
  if (typeof text !== "string" || !text) return text;
  const normalized = normalizeWords(words);
  if (!normalized.length) return text;

  const exact = new Map<string, PreparedRule>();
  let longest = 1;
  for (const { word, heard } of normalized) {
    const entry: PreparedEntry = {
      word,
      joins: /.\p{Lu}/u.test(word) || /\p{N}/u.test(word),
      hasCapital: /\p{Lu}/u.test(word),
      shortCaps: /^\p{Lu}{1,4}$/u.test(word),
    };
    const forms: Array<[string, boolean]> = [
      [word, true],
      ...heard.map((h): [string, boolean] => [h, false]),
    ];
    for (const [form, own] of forms) {
      const key = plainKey(form);
      if (!key) continue;
      const parts = tokenize(form).length;
      if (parts > longest) longest = parts;
      const prior = exact.get(key);
      if (!prior) exact.set(key, { entry, own, parts });
      else if (prior.entry === entry && !own) prior.own = false;
    }
  }

  const tokens = tokenize(text);
  if (!tokens.length) return text;
  const maxSpan = Math.min(longest + 2, 8);
  let out = "";
  let cursor = 0;

  for (let i = 0; i < tokens.length; ) {
    let best: { end: number; replacement: string; next: number } | null = null;
    let combinedKey = "";

    for (let j = i; j < tokens.length && j - i < maxSpan; j++) {
      if (j > i) {
        const between = text.slice(tokens[j - 1].end, tokens[j].start);
        if (!JOIN.test(between)) break;
      }
      combinedKey += plainKey(tokens[j].text);
      const hit = exact.get(combinedKey);
      if (!hit) continue;
      const span = text.slice(tokens[i].start, tokens[j].end);
      const count = j - i + 1;
      let shouldReplace = false;
      if (!hit.own) {
        shouldReplace = true;
      } else if (count > 1 && count !== hit.parts) {
        shouldReplace = hit.entry.joins;
      } else if (span !== hit.entry.word) {
        if (span.toLowerCase() === hit.entry.word.toLowerCase()) {
          const hasAccents = hit.entry.word.normalize("NFKD") !== hit.entry.word;
          const modelCapitalized = /\p{Lu}/u.test(span);
          shouldReplace =
            hasAccents ||
            hit.entry.joins ||
            (modelCapitalized && hit.entry.hasCapital && !hit.entry.shortCaps);
        } else {
          shouldReplace = true;
        }
      }
      if (shouldReplace) {
        best = { end: tokens[j].end, replacement: hit.entry.word, next: j + 1 };
      }
    }

    if (best) {
      out += text.slice(cursor, tokens[i].start) + best.replacement;
      cursor = best.end;
      i = best.next;
    } else {
      i += 1;
    }
  }

  return out + text.slice(cursor);
}

export function normalizeTexts(list: unknown): SavedText[] {
  if (!Array.isArray(list)) return [];
  const texts: SavedText[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (typeof item !== "object" || item === null) continue;
    const rawName = (item as { name?: unknown }).name;
    const rawText = (item as { text?: unknown }).text;
    const name =
      typeof rawName === "string"
        ? stripControlChars(rawName.normalize("NFC"), false).replace(/\s+/g, " ").trim()
        : "";
    const text =
      typeof rawText === "string"
        ? stripControlChars(rawText.replace(/\r\n?/g, "\n"), true).trim()
        : "";
    const key = plainKey(name);
    if (!key || name.length > NAME_LENGTH || !text || text.length > TEXT_LENGTH || seen.has(key)) {
      continue;
    }
    seen.add(key);
    texts.push({ name, text });
    if (texts.length >= TEXTS_LIMIT) break;
  }
  return texts;
}

export function writeMine(
  text: string,
  mine: { words?: CustomWord[]; texts?: SavedText[] } = {}
): string {
  if (typeof text !== "string" || !text) return text;
  const words = mine.words ?? [];
  const saved = normalizeTexts(mine.texts ?? []);
  if (!saved.length) return applyWords(text, words);

  const names = new Map(saved.map((item) => [plainKey(item.name), item.text]));
  const longest = Math.max(...[...names.keys()].map((k) => k.length));
  const tokens = tokenize(text).map((t) => ({ ...t, key: plainKey(t.text) }));
  const found: Array<{ start: number; end: number; text: string; next: number }> = [];

  for (let i = 0; i < tokens.length; ) {
    let hit: { start: number; end: number; text: string; next: number } | null = null;
    let key = "";
    for (let j = i; j < tokens.length; j++) {
      if (j > i && /[.!?\n]\s/.test(text.slice(tokens[j - 1].end, tokens[j].start))) break;
      key += tokens[j].key;
      if (key.length > longest) break;
      const replacement = names.get(key);
      if (replacement !== undefined) {
        hit = { start: tokens[i].start, end: tokens[j].end, text: replacement, next: j + 1 };
      }
    }
    if (hit) {
      found.push(hit);
      i = hit.next;
    } else {
      i += 1;
    }
  }

  if (!found.length) return applyWords(text, words);
  if (
    found.length === 1 &&
    !/[\p{L}\p{N}]/u.test(text.slice(0, found[0].start) + text.slice(found[0].end))
  ) {
    return found[0].text;
  }

  let out = "";
  let cursor = 0;
  for (const hit of found) {
    out += applyWords(text.slice(cursor, hit.start), words) + hit.text;
    cursor = hit.end;
  }
  const rest = text.slice(cursor);
  const last = found[found.length - 1].text;
  if (
    /^[.!?。]\s*$/.test(rest) &&
    (/[\p{P}\n]$/u.test(last) || last.includes("\n") || /(?:@|:\/\/|www\.)\S*$/.test(last))
  ) {
    return out;
  }
  return out + applyWords(rest, words);
}

const GENERIC_TITLES = new Set([
  "index",
  "home",
  "notes",
  "todo",
  "tasks",
  "inbox",
  "daily",
  "weekly",
  "monthly",
  "readme",
  "untitled",
  "draft",
  "ideas",
  "projects",
  "archive",
  "templates",
  "meeting",
  "meetings",
  "journal",
  "log",
  "未命名",
  "日记",
  "笔记",
  "待办",
  "模板",
]);

/** Extracts safe vocabulary entries from SiYuan document titles. */
export function extractWorkspaceWords(titles: string[], limit = 1000): CustomWord[] {
  const result: CustomWord[] = [];
  const seen = new Set<string>();
  for (const raw of titles) {
    const cleaned = cleanWord(raw);
    if (!cleaned) continue;
    const isCjk = CJK_PATTERN.test(cleaned);
    if (!isCjk && cleaned.length < 4) continue;
    if (isCjk && cleaned.length < 2) continue;
    if (/^\d{4}[-_/]\d{2}[-_/]\d{2}/.test(cleaned) || /^\d+$/.test(cleaned)) continue;
    const lower = cleaned.toLowerCase();
    if (GENERIC_TITLES.has(lower)) continue;
    if (seen.has(lower)) continue;
    const distinctive =
      isCjk ||
      cleaned.includes(" ") ||
      /.\p{Lu}/u.test(cleaned) ||
      /\p{N}/u.test(cleaned) ||
      cleaned.normalize("NFKD") !== cleaned ||
      /^\p{Lu}\p{Ll}{3,}/u.test(cleaned);
    if (!distinctive) continue;
    seen.add(lower);
    result.push({ word: cleaned, heard: [] });
    if (result.length >= limit) break;
  }
  return result;
}

export function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export interface TranscriptSegment {
  startSec: number;
  text: string;
}

export function formatTranscriptMarkdown(
  sourceFileName: string,
  segments: TranscriptSegment[],
  options: { includeTimestamps: boolean; truncatedAtMinutes?: number | null }
): string {
  const lines: string[] = [`## Transcript: ${sourceFileName}`, ""];
  for (const seg of segments) {
    const clean = seg.text.trim();
    if (!clean) continue;
    lines.push(options.includeTimestamps ? `**[${formatTimestamp(seg.startSec)}]** ${clean}` : clean);
    lines.push("");
  }
  if (options.truncatedAtMinutes) {
    lines.push(
      `> Stopped at ${options.truncatedAtMinutes} minutes (free limit). Sign in with Yap Pro in plugin settings to transcribe full-length recordings locally.`
    );
    lines.push("");
  }
  return lines.join("\n").trimEnd() + "\n";
}

export function parseCustomWordsLines(raw: string): CustomWord[] {
  const items: CustomWord[] = [];
  for (const line of String(raw || "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const word = trimmed.slice(0, eq).trim();
      const heard = trimmed
        .slice(eq + 1)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (word) items.push({ word, heard });
    } else {
      items.push({ word: trimmed, heard: [] });
    }
  }
  return normalizeWords(items);
}

export function serializeCustomWordsLines(words: CustomWord[]): string {
  return normalizeWords(words)
    .map((item) => (item.heard.length ? `${item.word} = ${item.heard.join(", ")}` : item.word))
    .join("\n");
}

export function parseTemplatesLines(raw: string): SavedText[] {
  const items: SavedText[] = [];
  for (const line of String(raw || "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const sep = trimmed.indexOf("=>");
    if (sep <= 0) continue;
    const name = trimmed.slice(0, sep).trim();
    const text = trimmed
      .slice(sep + 2)
      .trim()
      .replace(/\\n/g, "\n");
    if (name && text) items.push({ name, text });
  }
  return normalizeTexts(items);
}

export function serializeTemplatesLines(texts: SavedText[]): string {
  return normalizeTexts(texts)
    .map((item) => `${item.name} => ${item.text.replace(/\n/g, "\\n")}`)
    .join("\n");
}
