import { CURRENCY_CODE, LOCALE } from "@/lib/config";
import type { PromoPopupData } from "@/lib/promoPopupData";

/**
 * Remembers, for the current visit (browser tab session), that this offer
 * was shown. A new visit shows it again; moving around the shop doesn't.
 */
const STORAGE_PREFIX = "mdp_promo_seen:";

/** The popup opens only on the home page. */
const HOME_PATH = "/";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export function shouldShowPromo(
  popup: Pick<PromoPopupData, "version" | "endsAt">,
  pathname: string,
  storage: StorageLike | null,
  now = Date.now(),
): boolean {
  if ((pathname || "/") !== HOME_PATH) return false;
  if (popup.endsAt && new Date(popup.endsAt).getTime() <= now) return false;
  try {
    if (storage?.getItem(STORAGE_PREFIX + popup.version)) return false;
  } catch {
    // Storage blocked: show it; it still closes normally.
  }
  return true;
}

/** Marks the offer as seen for this visit and forgets older offers. */
export function rememberPromoSeen(version: string, storage: StorageLike | null): void {
  try {
    if (!storage) return;
    const stale: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key?.startsWith(STORAGE_PREFIX) && key !== STORAGE_PREFIX + version) stale.push(key);
    }
    stale.forEach((key) => storage.removeItem(key));
    storage.setItem(STORAGE_PREFIX + version, "1");
  } catch {
    // ignore
  }
}

export function countdownParts(endsAt: string, now = Date.now()) {
  const remaining = Math.max(0, new Date(endsAt).getTime() - now);
  const totalSeconds = Math.floor(remaining / 1000);
  return {
    ended: remaining <= 0,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/** 690 → "690 €", 499.9 → "499,90 €" (no ",00" on whole prices). */
export function formatOfferPrice(amount: number): string {
  const whole = Number.isInteger(amount);
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: CURRENCY_CODE,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount} €`;
  }
}

/** Whole-percent saving, 0 when there is none. */
export function discountPercent(price: number, finalPrice: number): number {
  if (!(price > 0) || !(finalPrice < price)) return 0;
  return Math.round(((price - finalPrice) / price) * 100);
}

/** "06 17 17 52 42" → "tel:+33617175242"; other formats keep their digits. */
export function telHref(phone: string): string {
  const compact = phone.replace(/[^\d+]/g, "");
  if (/^0\d{9}$/.test(compact)) return `tel:+33${compact.slice(1)}`;
  return `tel:${compact}`;
}
