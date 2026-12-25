// lib/promoPopupData.ts — the offer popup's shape and API mapping (no server
// code, so the admin preview and the back office can use it too).
import { getImageUrl } from "@/lib/image";

/** The offer on the poster: its own photo, name and price (set in the admin). */
export type PromoPopupOffer = {
  name: string;
  imageUrl: string;
  imageAlt: string;
  /** Offer price in euros, or null to show no price. */
  price: number | null;
  /** Crossed-out "before" price, or null. */
  oldPrice: number | null;
  /** Product page the poster links to, or null. */
  href: string | null;
};

export type PromoPopupData = {
  version: string;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  description: string;
  offer: PromoPopupOffer;
  cta: { label: string; href: string } | null;
  phone: string;
  /** ISO time the offer ends, or null. */
  endsAt: string | null;
  showCountdown: boolean;
};

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function price(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Turns the API response into what the popup renders, or null if unusable. */
export function toPromoPopupData(raw: unknown): PromoPopupData | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const o = (p.offer && typeof p.offer === "object" ? p.offer : {}) as Record<string, unknown>;

  const title = str(p.title);
  const image = str(o.image);
  if (!title || !image) return null;

  const offerPrice = price(o.price);
  const oldPrice = price(o.oldPrice);
  const slug = str(o.productSlug);
  const endsAt = str(p.endsAt);
  const endsAtValid = endsAt && !Number.isNaN(new Date(endsAt).getTime()) ? endsAt : null;
  const ctaLabel = str(p.ctaLabel);
  const ctaHref = str(p.ctaHref);

  return {
    version: str(p.version) || "1",
    badge: str(p.badge),
    title,
    highlight: str(p.highlight),
    subtitle: str(p.subtitle),
    description: str(p.description),
    offer: {
      name: str(o.name),
      // Admin previews pass a local blob: URL for a photo not yet uploaded.
      imageUrl: image.startsWith("blob:") ? image : getImageUrl(image),
      imageAlt: str(o.imageAlt) || str(o.name) || title,
      price: offerPrice,
      oldPrice: offerPrice != null && oldPrice != null && oldPrice > offerPrice ? oldPrice : null,
      href: slug ? `/products/${encodeURIComponent(slug)}` : null,
    },
    cta: ctaLabel && ctaHref ? { label: ctaLabel, href: ctaHref } : null,
    phone: str(p.phone),
    endsAt: endsAtValid,
    showCountdown: p.showCountdown === true && Boolean(endsAtValid),
  };
}
