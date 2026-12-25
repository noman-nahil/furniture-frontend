// features/promo-popup/promoPopupApi.ts
import { apiFetch, authenticatedFetch } from "@/lib/authClient";
import type { PromoPopupPayload, PromoPopupSettings } from "./types";

export const PROMO_POPUP_QUERY_KEY = ["promo-popup", "admin"] as const;

export const promoPopupApi = {
  get: () => apiFetch<PromoPopupSettings>("/promo-popup/admin"),

  save: (payload: PromoPopupPayload) =>
    apiFetch<PromoPopupSettings>("/promo-popup", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  /**
   * Clears the storefront's cached popup (Next.js route on this origin).
   * Best effort: if it fails, the storefront updates within 5 minutes.
   */
  revalidateStorefront: async () => {
    try {
      await authenticatedFetch("/api/revalidate/promo-popup", { method: "POST" });
    } catch {
      // ignore — see above
    }
  },
};
