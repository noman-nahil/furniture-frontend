// features/promo-popup/promoPopupApi.ts
import { apiFetch, authenticatedFetch } from "@/lib/authClient";
import { getClientApiBaseUrl, joinApiUrl } from "@/lib/apiUrl";
import type { PromoPopupPayload, PromoPopupSettings } from "./types";

export const PROMO_POPUP_QUERY_KEY = ["promo-popup", "admin"] as const;

export const promoPopupApi = {
  get: () => apiFetch<PromoPopupSettings>("/promo-popup/admin"),

  /** Multipart: the settings as a JSON `payload` field + optional `image` file. */
  save: async (payload: PromoPopupPayload, image: File | null) => {
    const form = new FormData();
    form.append("payload", JSON.stringify(payload));
    if (image) form.append("image", image);
    const res = await authenticatedFetch(joinApiUrl(getClientApiBaseUrl(), "/promo-popup"), {
      method: "PUT",
      body: form,
    });
    const data = (await res.json().catch(() => ({}))) as PromoPopupSettings & {
      message?: string;
      error?: string;
    };
    if (!res.ok) throw new Error(data.message ?? data.error ?? "Could not save the offer popup.");
    return data as PromoPopupSettings;
  },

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
