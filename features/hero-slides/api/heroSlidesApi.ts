// features/hero-slides/api/heroSlidesApi.ts
import { apiFetch, authenticatedFetch } from "@/lib/authClient";
import { getClientApiBaseUrl, joinApiUrl } from "@/lib/apiUrl";
import type { HeroSlide, HeroSlideListResponse } from "../types";

async function parseErrorMessage(res: Response): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
  return data.message ?? data.error ?? "Request failed.";
}

/** Multipart write: the slide as a JSON `payload` field + optional `image` file. */
async function sendSlide(path: string, method: "POST" | "PUT", formData: FormData) {
  const res = await authenticatedFetch(joinApiUrl(getClientApiBaseUrl(), path), {
    method,
    body: formData,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<HeroSlide>;
}

export const heroSlidesApi = {
  list: () => apiFetch<HeroSlideListResponse>("/hero-slides/admin/all"),

  create: (formData: FormData) => sendSlide("/hero-slides", "POST", formData),

  update: (id: string, formData: FormData) => sendSlide(`/hero-slides/${id}`, "PUT", formData),

  setActive: (id: string, active: boolean) =>
    apiFetch<HeroSlide>(`/hero-slides/${id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ active }),
    }),

  reorder: (items: { id: string; order: number }[]) =>
    apiFetch<{ matchedCount: number; modifiedCount: number }>("/hero-slides/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  delete: (id: string) =>
    apiFetch<{ success: boolean }>(`/hero-slides/${id}`, { method: "DELETE" }),

  /**
   * Clears the storefront's cached slides (Next.js route on this origin).
   * Best effort: if it fails, the home page still updates within 5 minutes.
   */
  revalidateStorefront: async () => {
    try {
      await authenticatedFetch("/api/revalidate/hero-slides", { method: "POST" });
    } catch {
      // ignore — see above
    }
  },
};
