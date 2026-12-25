// lib/promoPopupData.ts — the offer popup's shape and API mapping (no server
// code, so the admin preview and the back office can use it too).
import { getImageUrl } from "@/lib/image";

export type PromoPopupProduct = {
  id: string;
  name: string;
  href: string;
  imageUrl: string;
  price: number;
  finalPrice: number;
};

export type PromoPopupData = {
  version: string;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  description: string;
  products: PromoPopupProduct[];
  cta: { label: string; href: string } | null;
  phone: string;
  /** ISO time the offer ends, or null. */
  endsAt: string | null;
  showCountdown: boolean;
};

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function localized(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    const v = value as { fr?: unknown; en?: unknown };
    return str(v.fr) || str(v.en);
  }
  return "";
}

function toProduct(raw: unknown): PromoPopupProduct | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const name = localized(p.name);
  const slug = localized(p.slug);
  if (!name || !slug) return null;
  const images = Array.isArray(p.images) ? p.images : [];
  const price = num(p.price);
  const finalPrice = p.finalPrice == null ? price : num(p.finalPrice);
  return {
    id: String(p._id ?? slug),
    name,
    href: `/products/${encodeURIComponent(slug)}`,
    imageUrl: getImageUrl(str(images[0]) || "/placeholder.png"),
    price,
    finalPrice: finalPrice > 0 ? finalPrice : price,
  };
}

/** Turns the API response into what the popup renders, or null if unusable. */
export function toPromoPopupData(raw: unknown): PromoPopupData | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const title = str(p.title);
  const products = (Array.isArray(p.products) ? p.products : [])
    .map(toProduct)
    .filter((x): x is PromoPopupProduct => x !== null)
    .slice(0, 3);
  if (!title || products.length === 0) return null;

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
    products,
    cta: ctaLabel && ctaHref ? { label: ctaLabel, href: ctaHref } : null,
    phone: str(p.phone),
    endsAt: endsAtValid,
    showCountdown: p.showCountdown === true && Boolean(endsAtValid),
  };
}
