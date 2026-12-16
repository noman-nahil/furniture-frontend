// features/checkout/lastOrder.ts
import type { PurchasePayload } from "@/lib/analytics/events";

/**
 * Hand-off from the checkout form to /checkout/confirmation.
 *
 * The tracking token stays in sessionStorage instead of the URL: it opens
 * the order-tracking page, and the page URL is sent to Meta and Google with
 * every event.
 */
export const LAST_ORDER_KEY = "mdp-last-order";
export const CONFIRMATION_PATH = "/checkout/confirmation";

export type LastOrder = {
  trackingToken: string;
  /** Present until the Purchase event has been sent once. */
  purchase?: PurchasePayload;
};

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Returns false when storage is unavailable (private mode, blocked). */
export function saveLastOrder(order: LastOrder): boolean {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(LAST_ORDER_KEY, JSON.stringify(order));
    return true;
  } catch {
    return false;
  }
}

export function readLastOrder(): LastOrder | null {
  const raw = storage()?.getItem(LAST_ORDER_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LastOrder>;
    if (typeof parsed?.trackingToken !== "string" || !parsed.trackingToken) {
      return null;
    }
    return {
      trackingToken: parsed.trackingToken,
      ...(parsed.purchase ? { purchase: parsed.purchase } : {}),
    };
  } catch {
    return null;
  }
}

/** Keeps the token (for a page refresh) but drops the pending Purchase. */
export function markPurchaseSent(): void {
  const order = readLastOrder();
  if (!order) return;
  saveLastOrder({ trackingToken: order.trackingToken });
}

export function confirmationUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return new URL(CONFIRMATION_PATH, window.location.origin).toString();
}
