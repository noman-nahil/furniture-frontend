// lib/promoPopup.ts — server-side loader for the storefront offer popup.
import { serverFetch, isServerFetchError } from "@/lib/serverFetch";
import { toPromoPopupData, type PromoPopupData } from "@/lib/promoPopupData";

export { toPromoPopupData } from "@/lib/promoPopupData";
export type { PromoPopupData, PromoPopupProduct } from "@/lib/promoPopupData";

/** Cache tag cleared by POST /api/revalidate/promo-popup after admin edits. */
export const PROMO_POPUP_TAG = "promo-popup";
export const PROMO_POPUP_REVALIDATE_SECONDS = 300;

/** The live popup, or null when there is none or the API is unreachable. */
export async function getPromoPopup(): Promise<PromoPopupData | null> {
  const res = await serverFetch<{ popup?: unknown }>("/promo-popup", {
    revalidate: PROMO_POPUP_REVALIDATE_SECONDS,
    tags: [PROMO_POPUP_TAG],
  });
  if (isServerFetchError(res) || !res || typeof res !== "object") return null;
  return toPromoPopupData(res.popup);
}
