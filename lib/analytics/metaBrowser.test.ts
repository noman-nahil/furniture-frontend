import { afterEach, describe, expect, it, vi } from "vitest";
import { cookieJar } from "./testing/cookieJar";
import {
  clearExternalId,
  createAnalyticsEventId,
  EXTERNAL_ID_COOKIE,
  getMetaCapiContext,
  getOrCreateExternalId,
  readMetaClickIds,
} from "./metaBrowser";
import { CONSENT_COOKIE_NAME } from "@/lib/consent/types";

function consentCookie(marketing: boolean): string {
  return `${CONSENT_COOKIE_NAME}=${encodeURIComponent(
    JSON.stringify({ v: 1, analytics: true, marketing, ts: Date.now() }),
  )}`;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createAnalyticsEventId", () => {
  it("returns a non-empty id", () => {
    const id = createAnalyticsEventId();
    expect(id.length).toBeGreaterThan(8);
  });
});

describe("readMetaClickIds", () => {
  it("reads _fbp and _fbc cookies", () => {
    vi.stubGlobal("document", cookieJar("_fbp=fb.1.1710000000.123456; _fbc=fb.1.1710000000.IwAR0click"));
    vi.stubGlobal("window", {
      location: { href: "https://meublesdeparis.com/" },
    });

    expect(readMetaClickIds()).toEqual({
      fbp: "fb.1.1710000000.123456",
      fbc: "fb.1.1710000000.IwAR0click",
    });
  });

  it("builds fbc from fbclid when the cookie is missing", () => {
    vi.stubGlobal("document", cookieJar("_fbp=fb.1.1710000000.999"));
    vi.stubGlobal("window", {
      location: {
        href: "https://meublesdeparis.com/products/canape?fbclid=IwAR0test",
      },
    });

    const ids = readMetaClickIds();
    expect(ids.fbp).toBe("fb.1.1710000000.999");
    expect(ids.fbc).toMatch(/^fb\.1\.\d+\.IwAR0test$/);
  });

  it("drops invalid cookies and does not invent fbp", () => {
    vi.stubGlobal("document", cookieJar("_fbp=not-a-pixel-cookie; _fbc=also-bad"));
    vi.stubGlobal("window", {
      location: { href: "https://meublesdeparis.com/" },
    });
    expect(readMetaClickIds()).toEqual({ fbp: undefined });
  });

  it("ignores a malformed fbclid", () => {
    vi.stubGlobal("document", cookieJar(""));
    vi.stubGlobal("window", {
      location: { href: "https://meublesdeparis.com/?fbclid=bad value" },
    });
    expect(readMetaClickIds()).toEqual({ fbp: undefined });
  });
});

describe("external_id visitor cookie", () => {
  function stubPage(cookie: string) {
    const doc = cookieJar(cookie);
    vi.stubGlobal("document", doc);
    vi.stubGlobal("window", {
      location: { href: "https://meublesdeparis.com/", protocol: "https:" },
    });
    return doc;
  }

  it("is never created without marketing consent", () => {
    const doc = stubPage(consentCookie(false));
    expect(getOrCreateExternalId()).toBeUndefined();
    expect(doc.cookie).not.toContain(EXTERNAL_ID_COOKIE);
  });

  it("is created once with consent, as 64 hex characters, and then reused", () => {
    const doc = stubPage(consentCookie(true));
    const first = getOrCreateExternalId();
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(doc.cookie).toContain(`${EXTERNAL_ID_COOKIE}=${first}`);
    expect(getOrCreateExternalId()).toBe(first);
    expect(getMetaCapiContext()?.external_id).toBe(first);
  });

  it("is deleted when consent is withdrawn", () => {
    const doc = stubPage(consentCookie(true));
    getOrCreateExternalId();
    clearExternalId();
    expect(doc.cookie).not.toContain(EXTERNAL_ID_COOKIE);
  });

  it("replaces a malformed cookie value", () => {
    stubPage(`${consentCookie(true)}; ${EXTERNAL_ID_COOKIE}=not-valid`);
    expect(getOrCreateExternalId()).toMatch(/^[a-f0-9]{64}$/);
  });
});
