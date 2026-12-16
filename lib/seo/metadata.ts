import type { Metadata } from "next";
import {
  absoluteUrl,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  socialImageUrl,
  usableSeoText,
} from "@/lib/seo/site";

export type BuildPageMetadataInput = {
  title: string;
  description?: string;
  /** Site-relative path, e.g. `/products/sofa` — used for canonical + og:url */
  path: string;
  /** Raw image key, absolute URL, or site path. Falls back to default OG image. */
  image?: string | null;
  imageAlt?: string;
  keywords?: string[];
  type?: "website" | "article" | "product";
  noIndex?: boolean;
  /** When true, skip follow as well as index */
  noFollow?: boolean;
};

export const META_DESCRIPTION_MAX = 160;

/** Parse a `?page=` search param; anything invalid means page 1. */
export function parsePageParam(raw: string | string[] | undefined): number {
  const n = parseInt(typeof raw === "string" ? raw : "1", 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

/**
 * Paginated listings: page 1 is the clean path, page N ≥ 2 is a distinct,
 * self-canonical URL (Google indexes each page of a series on its own).
 */
export function paginatedPath(path: string, page: number): string {
  return page > 1 ? `${path}?page=${page}` : path;
}

/** "Canapés" → "Canapés – Page 2", so paginated titles are not duplicates. */
export function paginatedTitle(title: string, page: number): string {
  return page > 1 ? `${title} – Page ${page}` : title;
}

/**
 * Catalogue text is often typed in capitals with stray spaces
 * ("LES  CHAMBRES"). Titles and descriptions read better — and look less
 * spammy in search results — as "Les Chambres". Mixed-case text is kept.
 */
export function tidySeoLabel(label: string): string {
  const collapsed = label.replace(/\s+/g, " ").trim();
  const letters = collapsed.replace(/[^\p{L}]/gu, "");
  const isShouting = letters.length > 3 && letters === letters.toLocaleUpperCase("fr");
  if (!isShouting) return collapsed;
  return collapsed
    .toLocaleLowerCase("fr")
    .split(" ")
    .map((word, index) =>
      index > 0 && FRENCH_MINOR_WORDS.has(word)
        ? word
        : word.replace(/(^|[\-'’(])(\p{L})/gu, (_, sep: string, ch: string) =>
            sep + ch.toLocaleUpperCase("fr"),
          ),
    )
    .join(" ");
}

/** Stay lowercase inside a title: "Salle à Manger", "Lits de Rangement". */
const FRENCH_MINOR_WORDS = new Set([
  "à", "au", "aux", "avec", "de", "des", "du", "en", "et", "la", "le", "les",
  "ou", "par", "pour", "sans", "sur",
]);

function normalizeForCompare(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The root layout appends " | Meubles De Paris" to every title. When the
 * title already names the shop (admin SEO titles often do), use it as-is so
 * results do not show "… | Meubles De Paris | Meubles De Paris".
 */
export function documentTitle(title: string): Metadata["title"] {
  return normalizeForCompare(title).includes(normalizeForCompare(SITE_NAME))
    ? { absolute: title }
    : title;
}

/** Trim at a word boundary. Titles are never truncated here. */
export function trimMetaDescription(
  text: string,
  max = META_DESCRIPTION_MAX,
): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (normalized.length <= max) return normalized;

  const slice = normalized.slice(0, max);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[\s.,;:!?-]+$/u, "");
}

/**
 * Shared metadata builder for Open Graph + Twitter Card + canonical URLs.
 * Every public page should go through this so crawlers (Facebook, WhatsApp,
 * LinkedIn, X, Discord, Telegram, Slack, Teams, etc.) get consistent tags.
 *
 * Images go through socialImageUrl so WhatsApp/Messenger get JPEG instead of
 * R2 WebP (which those clients often drop from the preview).
 */
export function buildPageMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  imageAlt,
  keywords,
  type = "website",
  noIndex = false,
  noFollow = false,
}: BuildPageMetadataInput): Metadata {
  const resolvedDescription = trimMetaDescription(
    usableSeoText(description) ?? DEFAULT_DESCRIPTION,
  );
  const canonical = absoluteUrl(path);
  const ogImageUrl = socialImageUrl(image);
  const ogImages = [
    {
      url: ogImageUrl,
      secureUrl: ogImageUrl,
      width: DEFAULT_OG_IMAGE.width,
      height: DEFAULT_OG_IMAGE.height,
      alt: imageAlt || title,
      type: "image/jpeg",
    },
  ];

  return {
    title: documentTitle(title),
    description: resolvedDescription,
    ...(keywords?.length ? { keywords } : {}),
    alternates: {
      canonical,
    },
    openGraph: {
      type: type === "product" ? "website" : type,
      locale: "fr_FR",
      url: canonical,
      siteName: SITE_NAME,
      title,
      description: resolvedDescription,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: resolvedDescription,
      images: [ogImageUrl],
    },
    ...(noIndex || noFollow
      ? {
          robots: {
            index: !noIndex,
            follow: !noFollow,
            googleBot: {
              index: !noIndex,
              follow: !noFollow,
            },
          },
        }
      : {}),
  };
}
