import { readStoredConsent } from "@/lib/consent/storage";

export type MetaCapiContext = {
  event_id: string;
  fbp?: string;
  fbc?: string;
  external_id?: string;
  event_source_url?: string;
};

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      try {
        return decodeURIComponent(part.slice(prefix.length));
      } catch {
        return part.slice(prefix.length);
      }
    }
  }
  return null;
}

function readQueryParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return new URL(window.location.href).searchParams.get(name);
  } catch {
    return null;
  }
}

const FBCLID_RE = /^[A-Za-z0-9_-]{8,512}$/;
const FBP_RE = /^fb\.\d+\.\d+\.\d+$/;
const FBC_RE = /^fb\.\d+\.\d+\.[A-Za-z0-9_-]+$/;

function sanitizeFbclid(value: string): string | undefined {
  const trimmed = value.trim();
  return FBCLID_RE.test(trimmed) ? trimmed : undefined;
}

function sanitizeFbp(value: string | undefined): string | undefined {
  return value && FBP_RE.test(value) ? value : undefined;
}

function sanitizeFbc(value: string | undefined): string | undefined {
  return value && FBC_RE.test(value) ? value : undefined;
}

/** Reconstruct `_fbc` from `fbclid` when the cookie is not set yet. */
function buildFbcFromClickId(fbclid: string): string | undefined {
  const clean = sanitizeFbclid(fbclid);
  if (!clean) return undefined;
  return `fb.1.${Date.now()}.${clean}`;
}

/**
 * Anonymous visitor id sent to Meta as `external_id` (Pixel and Conversions
 * API), which improves event match quality. It is random — it says nothing
 * about the person — and exists only with marketing consent: created on the
 * first tracked event after consent, deleted when consent is withdrawn.
 * 64 hex characters, the same shape as the SHA-256 Meta expects, so the
 * Pixel and the server send the identical string.
 */
export const EXTERNAL_ID_COOKIE = "_mdp_eid";
/** 13 months: the CNIL maximum for a tracking cookie. */
const EXTERNAL_ID_MAX_AGE_SECONDS = 60 * 60 * 24 * 395;
const EXTERNAL_ID_RE = /^[a-f0-9]{64}$/;

function randomHex(bytes: number): string | undefined {
  if (typeof crypto === "undefined" || typeof crypto.getRandomValues !== "function") {
    return undefined;
  }
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

function writeExternalIdCookie(value: string, maxAge: number): void {
  if (typeof document === "undefined") return;
  const secure =
    typeof window !== "undefined" && window.location?.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${EXTERNAL_ID_COOKIE}=${value}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
}

/** The visitor id, created if needed. Undefined without marketing consent. */
export function getOrCreateExternalId(): string | undefined {
  if (typeof document === "undefined") return undefined;
  if (readStoredConsent()?.marketing !== true) return undefined;

  const existing = readCookie(EXTERNAL_ID_COOKIE);
  if (existing && EXTERNAL_ID_RE.test(existing)) return existing;

  const created = randomHex(32);
  if (!created) return undefined;
  writeExternalIdCookie(created, EXTERNAL_ID_MAX_AGE_SECONDS);
  return created;
}

/** Called when marketing consent is refused or withdrawn. */
export function clearExternalId(): void {
  if (readCookie(EXTERNAL_ID_COOKIE) === null) return;
  writeExternalIdCookie("", 0);
}

export function createAnalyticsEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function readMetaClickIds(): { fbp?: string; fbc?: string } {
  const fbp = sanitizeFbp(readCookie("_fbp") || undefined);
  const fbcCookie = sanitizeFbc(readCookie("_fbc") || undefined);
  if (fbcCookie) return { fbp, fbc: fbcCookie };

  const fbclid = readQueryParam("fbclid");
  if (fbclid) {
    const fbc = buildFbcFromClickId(fbclid);
    return fbc ? { fbp, fbc } : { fbp };
  }
  return { fbp };
}

/**
 * Browser context for Graph API `user_data` + Pixel/CAPI `event_id` dedup.
 * Returns null unless marketing consent is granted.
 */
export function getMetaCapiContext(): MetaCapiContext | null {
  if (typeof window === "undefined") return null;
  if (readStoredConsent()?.marketing !== true) return null;

  const clickIds = readMetaClickIds();
  const externalId = getOrCreateExternalId();
  return {
    event_id: createAnalyticsEventId(),
    ...clickIds,
    ...(externalId ? { external_id: externalId } : {}),
    event_source_url: window.location.href,
  };
}
