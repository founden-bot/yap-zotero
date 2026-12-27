import type { AccountLease, YapAccount } from "./types";

export const YAP_SITE = "https://yapapp.cc";
const HOUR = 3_600_000;
const OFFLINE_DAYS = 7;

export interface HttpResponse {
  status: number;
  json: Record<string, unknown>;
}

export type HttpPostFn = (
  url: string,
  body: Record<string, unknown>,
  token?: string
) => Promise<HttpResponse>;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function readLease(lease: unknown): AccountLease | null {
  try {
    const body = typeof lease === "string" ? lease.split(".")[0] : "";
    if (!body) return null;
    const value = JSON.parse(decodeBase64Url(body)) as Partial<AccountLease>;
    if (
      value?.kind === "lease" &&
      typeof value.allowed === "boolean" &&
      typeof value.expiresAt === "number" &&
      Number.isFinite(value.expiresAt)
    ) {
      return value as AccountLease;
    }
    return null;
  } catch {
    return null;
  }
}

export function hasActivePro(account: YapAccount | null | undefined, now = Date.now()): boolean {
  const lease = account?.lease;
  if (!lease?.allowed) return false;
  if (now < lease.expiresAt) return true;
  // How long Pro goes on without a connection: the site signs it, up to a year and never past the end of the plan.
  if (typeof lease.offlineUntil === "number" && Number.isFinite(lease.offlineUntil)) return now < lease.offlineUntil;
  // A sign-in from before the site signed it.
  if (typeof lease.until === "number" && Number.isFinite(lease.until)) {
    const offlineCeiling = (lease.issuedAt ?? 0) + OFFLINE_DAYS * 24 * HOUR;
    return now < Math.min(lease.until, offlineCeiling);
  }
  return false;
}

export function isFreeTrial(account: YapAccount | null | undefined, now = Date.now()): boolean {
  return hasActivePro(account, now) && account?.lease?.state === "free";
}

export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  );
  return toHex(new Uint8Array(digest));
}

export async function fetchJsonPost(
  url: string,
  body: Record<string, unknown>,
  token?: string
): Promise<HttpResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  let json: Record<string, unknown> = {};
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    json = {};
  }
  return { status: res.status, json };
}

export async function sendSignInCode(email: string, post: HttpPostFn = fetchJsonPost): Promise<void> {
  const res = await post(`${YAP_SITE}/api/account/code`, { email });
  if (res.status < 200 || res.status >= 300) {
    const msg = typeof res.json.error === "string" ? res.json.error : "Could not send sign-in code.";
    throw new Error(msg);
  }
}

export async function verifySignInCode(
  email: string,
  code: string,
  post: HttpPostFn = fetchJsonPost
): Promise<{ account: YapAccount; free: string }> {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const token = toHex(randomBytes);
  const challenge = await sha256Hex(new TextEncoder().encode(token));

  const res = await post(`${YAP_SITE}/api/account/verify`, {
    email,
    code,
    device: { challenge, platform: "editor" },
  });
  if (res.status < 200 || res.status >= 300) {
    const msg = typeof res.json.error === "string" ? res.json.error : "Could not verify sign-in code.";
    throw new Error(msg);
  }
  const lease = readLease(res.json.lease);
  if (!lease) throw new Error("Received an invalid license response from Yap.");
  const account: YapAccount = {
    token,
    email: typeof res.json.email === "string" ? res.json.email : email,
    lease,
    checkAgainAt:
      typeof res.json.checkAgainAt === "number" ? res.json.checkAgainAt : Date.now() + 12 * HOUR,
  };
  return { account, free: typeof res.json.free === "string" ? res.json.free : "none" };
}

export async function refreshAccount(
  account: YapAccount | null,
  post: HttpPostFn = fetchJsonPost
): Promise<YapAccount | null> {
  if (!account || !/^[0-9a-f]{64}$/.test(account.token)) return null;
  try {
    const res = await post(`${YAP_SITE}/api/desktop/license`, {}, account.token);
    if (res.status === 202) return null;
    if (res.status < 200 || res.status >= 300) return account;
    const lease = readLease(res.json.lease);
    return {
      ...account,
      email: lease?.email ?? account.email,
      lease: lease ?? account.lease,
      checkAgainAt:
        typeof res.json.checkAgainAt === "number" ? res.json.checkAgainAt : Date.now() + 12 * HOUR,
    };
  } catch {
    return account;
  }
}

export async function getPlansUrl(
  account: YapAccount | null,
  fallbackUrl: string,
  post: HttpPostFn = fetchJsonPost,
  plugin?: "obsidian" | "logseq" | "siyuan" | "zotero"
): Promise<string> {
  if (!account) return fallbackUrl;
  try {
    const body = plugin ? { action: "plugin_pro", plugin } : { action: "trial" };
    const res = await post(`${YAP_SITE}/api/desktop/link`, body, account.token);
    const url = typeof res.json.url === "string" ? res.json.url : "";
    if (url && new URL(url).origin === YAP_SITE) return url;
    return fallbackUrl;
  } catch {
    return fallbackUrl;
  }
}
