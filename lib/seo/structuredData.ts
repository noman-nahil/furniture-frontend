/**
 * Pure schema.org builders (no JSX, so they are unit-testable).
 * Render them with <JsonLd> from ./jsonLd.
 */
import { APP_NAME, CURRENCY_CODE, LOGO_PATH } from "@/lib/config";
import {
  absoluteImageUrl,
  absoluteUrl,
  DEFAULT_DESCRIPTION,
  productFallbackDescription,
  SITE_NAME,
  usableSeoText,
} from "@/lib/seo/site";
import { SHOWROOMS, type Showroom } from "@/lib/showrooms";
import { pickLocale } from "@/lib/locale";
import type { LocalizedField } from "@/types/product";

/** Stable node id so stores and the website can point at one Organization. */
export function organizationId(): string {
  return `${absoluteUrl("/")}#organization`;
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId(),
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl(LOGO_PATH),
    description: DEFAULT_DESCRIPTION,
    sameAs: [
      "https://www.facebook.com/meublesdeparisofficial",
      "https://www.instagram.com/meubles_de_paris/",
      "https://www.tiktok.com/@meublesdeparis",
    ],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description: DEFAULT_DESCRIPTION,
    inLanguage: "fr-FR",
    publisher: { "@id": organizationId() },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${absoluteUrl("/products")}?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * One FurnitureStore per showroom (local pack / Maps). Address, phone and
 * hours all come from lib/showrooms.ts, the same data the footer shows.
 * Never add ratings here without a real review source.
 */
export function furnitureStoresJsonLd(showrooms: readonly Showroom[] = SHOWROOMS) {
  return showrooms.map((store) => ({
    "@context": "https://schema.org",
    "@type": "FurnitureStore",
    "@id": `${absoluteUrl("/")}#store-${store.id}`,
    name: `${SITE_NAME} – ${store.addressLocality}`,
    url: absoluteUrl("/contact"),
    image: absoluteUrl(LOGO_PATH),
    telephone: store.phones[0]?.e164,
    email: store.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: store.streetAddress,
      postalCode: store.postalCode,
      addressLocality: store.addressLocality,
      addressRegion: "Île-de-France",
      addressCountry: "FR",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: store.openingHours.days.map((d) => `https://schema.org/${d}`),
        opens: store.openingHours.opens,
        closes: store.openingHours.closes,
      },
    ],
    parentOrganization: { "@id": organizationId() },
  }));
}

export type ItemListEntry = { name: string; path: string };

/** Product list for category, section and catalogue pages (current page only). */
export function itemListJsonLd(
  items: ItemListEntry[],
  { startPosition = 1 }: { startPosition?: number } = {},
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: startPosition + index,
      url: absoluteUrl(item.path),
      name: item.name,
    })),
  };
}

/** Map storefront product cards to ItemList entries (skips products without a slug). */
export function productListEntries(
  products: { name: LocalizedField | string; slug: LocalizedField | string }[],
): ItemListEntry[] {
  return products.flatMap((p) => {
    const slug = pickLocale(p.slug);
    if (!slug) return [];
    return [{ name: pickLocale(p.name), path: `/products/${slug}` }];
  });
}

export type ProductJsonLdInput = {
  /** Merchant identifier for the offer (internal product id until a real SKU field exists). */
  sku?: string;
  name: string;
  description?: string;
  images?: string[];
  path: string;
  price: number;
  currency?: string;
  inStock: boolean;
  brand?: string;
  gtin?: string;
  mpn?: string;
  condition?: "NewCondition" | "UsedCondition" | "RefurbishedCondition";
};

export function productJsonLd({
  sku,
  name,
  description,
  images = [],
  path,
  price,
  currency = CURRENCY_CODE,
  inStock,
  brand,
  gtin,
  mpn,
  condition,
}: ProductJsonLdInput) {
  const absoluteImages = (images.length ? images : [undefined]).map((img) =>
    absoluteImageUrl(img),
  );

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description:
      usableSeoText(description) || productFallbackDescription(name),
    image: absoluteImages,
    url: absoluteUrl(path),
    ...(sku ? { sku } : {}),
    brand: {
      "@type": "Brand",
      name: brand || APP_NAME,
    },
    ...(gtin ? { gtin } : {}),
    ...(mpn ? { mpn } : {}),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(path),
      priceCurrency: currency,
      price: Number(price).toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@id": organizationId() },
      ...(condition
        ? { itemCondition: `https://schema.org/${condition}` }
        : { itemCondition: "https://schema.org/NewCondition" }),
    },
  };
}
