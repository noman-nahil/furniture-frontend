import { describe, expect, it } from "vitest";
import {
  countdownParts,
  discountPercent,
  formatOfferPrice,
  rememberPromoSeen,
  shouldShowPromo,
  telHref,
} from "./promoPopupLogic";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

const NOW = Date.parse("2026-12-26T10:00:00Z");
const popup = { version: "v2", endsAt: "2027-01-31T22:59:00Z" };

describe("shouldShowPromo", () => {
  it("opens only on the home page", () => {
    const s = memoryStorage();
    expect(shouldShowPromo(popup, "/", s, NOW)).toBe(true);
    expect(shouldShowPromo(popup, "/products/matelas-letta", s, NOW)).toBe(false);
    expect(shouldShowPromo(popup, "/category/lits", s, NOW)).toBe(false);
    expect(shouldShowPromo(popup, "/checkout", s, NOW)).toBe(false);
  });

  it("shows once per visit, and a new offer counts as unseen", () => {
    const s = memoryStorage({ "mdp_promo_seen:v1": "1" });
    expect(shouldShowPromo(popup, "/", s, NOW)).toBe(true);
    rememberPromoSeen("v2", s);
    expect(s.data.has("mdp_promo_seen:v1")).toBe(false);
    expect(shouldShowPromo(popup, "/", s, NOW)).toBe(false);
    expect(shouldShowPromo({ ...popup, version: "v3" }, "/", s, NOW)).toBe(true);
    // A new visit starts with empty session storage.
    expect(shouldShowPromo(popup, "/", memoryStorage(), NOW)).toBe(true);
  });

  it("does not show an ended offer and survives blocked storage", () => {
    expect(shouldShowPromo({ ...popup, endsAt: "2026-12-01T00:00:00Z" }, "/", null, NOW)).toBe(false);
    const broken = {
      length: 0,
      key: () => null,
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {},
    };
    expect(shouldShowPromo(popup, "/", broken, NOW)).toBe(true);
    expect(() => rememberPromoSeen("v2", broken)).not.toThrow();
  });
});

describe("helpers", () => {
  it("countdownParts splits the remaining time", () => {
    const parts = countdownParts("2026-12-27T12:30:15Z", NOW);
    expect(parts).toEqual({ ended: false, days: 1, hours: 2, minutes: 30, seconds: 15 });
    expect(countdownParts("2026-12-01T00:00:00Z", NOW).ended).toBe(true);
  });

  it("discountPercent", () => {
    expect(discountPercent(800, 600)).toBe(25);
    expect(discountPercent(800, 800)).toBe(0);
    expect(discountPercent(0, 0)).toBe(0);
  });

  it("formatOfferPrice drops cents on whole prices", () => {
    expect(formatOfferPrice(690).replace(/\s/g, " ")).toBe("690 €");
    expect(formatOfferPrice(499.9).replace(/\s/g, " ")).toBe("499,90 €");
  });

  it("telHref makes a French number international", () => {
    expect(telHref("06 17 17 52 42")).toBe("tel:+33617175242");
    expect(telHref("+33 1 88 50 23 94")).toBe("tel:+33188502394");
  });
});
