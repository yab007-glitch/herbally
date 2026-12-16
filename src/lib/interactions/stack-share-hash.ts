export const STACK_SHARE_HASH_PREFIX = "#s=v1:";
export const STACK_SHARE_MAX_ITEMS = 10;
export const STACK_SHARE_MAX_QR_URL_LENGTH = 380;
const MAX_HASH_CHARS = 4096;
const MAX_TERM_CHARS = 120;

export interface StackSharePayload {
  herbs: string[];
  drugs: string[];
  locale?: "en" | "fr";
}

interface CompactWirePayload {
  h: string[];
  d: string[];
  l?: "en" | "fr";
}

function normalizeTermList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > MAX_TERM_CHARS) continue;
    if (/[\u0000-\u001f\u007f]/.test(trimmed)) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= STACK_SHARE_MAX_ITEMS) break;
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined" && typeof btoa !== "function") {
    return Buffer.from(bytes)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlToBytes(encoded: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
  const padded = encoded + "=".repeat((4 - (encoded.length % 4)) % 4);
  const b64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  try {
    if (typeof Buffer !== "undefined" && typeof atob !== "function") {
      return new Uint8Array(Buffer.from(b64, "base64"));
    }
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

export function encodeStackShareFragment(input: {
  herbs: ReadonlyArray<string>;
  drugs: ReadonlyArray<string>;
  locale?: "en" | "fr";
}): string {
  const herbs = normalizeTermList(input.herbs);
  const drugs = normalizeTermList(input.drugs);
  if (herbs.length === 0 && drugs.length === 0) {
    return "";
  }

  const wire: CompactWirePayload = { h: herbs, d: drugs };
  if (input.locale === "en" || input.locale === "fr") {
    wire.l = input.locale;
  }

  const json = JSON.stringify(wire);
  const bytes = new TextEncoder().encode(json);
  return `${STACK_SHARE_HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function decodeStackShareFragment(
  rawHash: string
): StackSharePayload | null {
  if (typeof rawHash !== "string") return null;
  const trimmed = rawHash.trim();
  if (!trimmed || trimmed.length > MAX_HASH_CHARS) return null;

  const normalized = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  if (!normalized.startsWith(STACK_SHARE_HASH_PREFIX)) return null;

  const encoded = normalized.slice(STACK_SHARE_HASH_PREFIX.length);
  if (!encoded) return null;

  const bytes = base64UrlToBytes(encoded);
  if (!bytes || bytes.length === 0) return null;

  try {
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parsed = JSON.parse(json) as Partial<CompactWirePayload>;
    if (!parsed || typeof parsed !== "object") return null;

    const herbs = normalizeTermList(parsed.h);
    const drugs = normalizeTermList(parsed.d);
    if (herbs.length === 0 && drugs.length === 0) return null;

    const locale =
      parsed.l === "fr" || parsed.l === "en" ? parsed.l : undefined;
    return locale ? { herbs, drugs, locale } : { herbs, drugs };
  } catch {
    return null;
  }
}

export interface StackShareUrlResult {
  url: string;
  qrUrl: string;
  fragment: string;
  truncatedForQr: boolean;
  isEmpty: boolean;
}

/**
 * Build a zero-PII client-only `#s=v1:` URL for clipboard sharing and a bounded
 * (`<= 380` char by default) QR target URL so offline printed codes remain scannable.
 */
export function buildStackShareUrl(options: {
  herbs: ReadonlyArray<string>;
  drugs: ReadonlyArray<string>;
  locale: "en" | "fr";
  origin?: string;
  maxQrLength?: number;
}): StackShareUrlResult {
  const origin = (options.origin ?? "https://herbally.app").replace(/\/+$/, "");
  const path =
    options.locale === "fr"
      ? "/fr/herb-drug-interactions"
      : "/herb-drug-interactions";
  const baseUrl = `${origin}${path}`;
  const maxQrLength = options.maxQrLength ?? STACK_SHARE_MAX_QR_URL_LENGTH;

  const herbs = normalizeTermList(options.herbs);
  const drugs = normalizeTermList(options.drugs);
  const fragment = encodeStackShareFragment({ herbs, drugs });

  if (!fragment) {
    return {
      url: baseUrl,
      qrUrl: baseUrl,
      fragment: "",
      truncatedForQr: false,
      isEmpty: true,
    };
  }

  const fullUrl = `${baseUrl}${fragment}`;
  if (fullUrl.length <= maxQrLength) {
    return {
      url: fullUrl,
      qrUrl: fullUrl,
      fragment,
      truncatedForQr: false,
      isEmpty: false,
    };
  }

  // Trim proportionally from the longer list first until the encoded `#s=v1:` URL
  // fits within `maxQrLength` so printed Wallet Card / Consultation QR stays readable.
  const qrHerbs = [...herbs];
  const qrDrugs = [...drugs];
  while (qrHerbs.length > 0 || qrDrugs.length > 0) {
    if (qrHerbs.length >= qrDrugs.length && qrHerbs.length > 0) {
      qrHerbs.pop();
    } else if (qrDrugs.length > 0) {
      qrDrugs.pop();
    }
    const candidateFragment = encodeStackShareFragment({
      herbs: qrHerbs,
      drugs: qrDrugs,
    });
    if (!candidateFragment) break;
    const candidateUrl = `${baseUrl}${candidateFragment}`;
    if (candidateUrl.length <= maxQrLength) {
      return {
        url: fullUrl,
        qrUrl: candidateUrl,
        fragment,
        truncatedForQr: true,
        isEmpty: false,
      };
    }
  }

  return {
    url: fullUrl,
    qrUrl: baseUrl,
    fragment,
    truncatedForQr: true,
    isEmpty: false,
  };
}
