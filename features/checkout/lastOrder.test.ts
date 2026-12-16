import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LAST_ORDER_KEY,
  confirmationUrl,
  markPurchaseSent,
  readLastOrder,
  saveLastOrder,
} from "./lastOrder";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  };
}

const PURCHASE = {
  transactionId: "TOKEN123",
  value: 499,
  eventId: "evt-1",
  items: [{ itemId: "a", contentId: "canape-oslo", itemName: "Canapé", price: 499, quantity: 1 }],
};

describe("lastOrder hand-off", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the token after the Purchase is marked as sent", () => {
    const sessionStorage = memoryStorage();
    vi.stubGlobal("window", { sessionStorage });

    expect(saveLastOrder({ trackingToken: "TOKEN123", purchase: PURCHASE })).toBe(true);
    expect(readLastOrder()).toEqual({ trackingToken: "TOKEN123", purchase: PURCHASE });

    markPurchaseSent();
    expect(readLastOrder()).toEqual({ trackingToken: "TOKEN123" });
  });

  it("returns null for missing or corrupt data", () => {
    const sessionStorage = memoryStorage();
    vi.stubGlobal("window", { sessionStorage });
    expect(readLastOrder()).toBeNull();
    sessionStorage.setItem(LAST_ORDER_KEY, "{not json");
    expect(readLastOrder()).toBeNull();
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ purchase: PURCHASE }));
    expect(readLastOrder()).toBeNull();
  });

  it("reports failure when storage is blocked", () => {
    vi.stubGlobal("window", {
      get sessionStorage(): Storage {
        throw new Error("blocked");
      },
    });
    expect(saveLastOrder({ trackingToken: "TOKEN123" })).toBe(false);
    expect(readLastOrder()).toBeNull();
  });

  it("builds the confirmation URL without the tracking token", () => {
    vi.stubGlobal("window", { location: { origin: "https://meublesdeparis.com" } });
    expect(confirmationUrl()).toBe("https://meublesdeparis.com/checkout/confirmation");
  });
});
