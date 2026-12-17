import type { Metadata } from "next";
import {
  absoluteUrl,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  socialImageUrl,
  usableSeoText,
} from "@/lib/seo/site";
import { SHOWROOMS } from "@/lib/showrooms";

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
export const META_DESCRIPTION_MIN = 140;

/** Whole <title> budget, suffix included. */
export const META_TITLE_MAX = 60;
/** " | Meubles De Paris", appended by the root layout's title template. */
export const TITLE_SUFFIX = ` | ${SITE_NAME}`;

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

/**
 * Keep the full <title> (suffix included) within META_TITLE_MAX. Long CMS
 * names are cut at a word boundary; a " – Page N" suffix is preserved.
 */
export function fitTitle(title: string, max = META_TITLE_MAX - TITLE_SUFFIX.length): string {
  const normalized = title.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;

  const pageMatch = normalized.match(/ – Page \d+$/);
  const pageSuffix = pageMatch ? pageMatch[0] : "";
  const base = pageSuffix ? normalized.slice(0, -pageSuffix.length) : normalized;
  const budget = max - pageSuffix.length;

  const slice = base.slice(0, budget);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = (lastSpace > budget / 2 ? slice.slice(0, lastSpace) : slice).replace(
    /[\s.,;:!?·–-]+$/u,
    "",
  );
  return `${cut}${pageSuffix}`;
}

function showroomCityList(): string {
  const cities = SHOWROOMS.map((s) => s.addressLocality);
  return cities.length < 2
    ? cities.join("")
    : `${cities.slice(0, -1).join(", ")} et ${cities[cities.length - 1]}`;
}

/**
 * Whole, true sentences that can complete a short description. Facts only:
 * showroom cities and hours (lib/showrooms.ts), Île-de-France delivery and
 * payment on delivery (shipping page).
 */
function descriptionTails() {
  const cities = showroomCityList();
  const h = SHOWROOMS[0]?.openingHours;
  const frTime = (t: string) => t.replace(/:00$/, "h").replace(":", "h");
  const hours =
    h && h.days.length === 7
      ? `, ouverts tous les jours de ${frTime(h.opens)} à ${frTime(h.closes)}`
      : "";
  return {
    /** Alternatives: at most one is used. */
    showrooms: [`Showrooms à ${cities}${hours}.`, `À voir dans nos showrooms de ${cities}.`],
    delivery: "Livraison en Île-de-France.",
    payment: "Paiement à la livraison.",
  };
}

/**
 * Meta description in the 140–160 character range. Too long: trimmed at a
 * word boundary. Too short: completed with whole factual sentences (never
 * cut mid-sentence), skipping facts the text already states. Every
 * combination is tried; the longest that fits wins.
 */
export function fitMetaDescription(text: string): string {
  const out = trimMetaDescription(text);
  if (out.length >= META_DESCRIPTION_MIN || !out) return out;

  const tails = descriptionTails();
  const showroomOptions = /showroom|aubervilliers|montreuil|courneuve/i.test(out)
    ? [""]
    : ["", ...tails.showrooms];
  const deliveryOptions = /livraison en île-de-france|livrons/i.test(out)
    ? [""]
    : ["", tails.delivery];
  const paymentOptions = /(paiement|payez) à la livraison/i.test(out)
    ? [""]
    : ["", tails.payment];

  const base = /[.!?…]$/.test(out) ? out : `${out}.`;
  let best = out;
  for (const a of showroomOptions) {
    for (const b of deliveryOptions) {
      for (const c of paymentOptions) {
        const candidate = [base, a, b, c].filter(Boolean).join(" ");
        if (candidate.length > META_DESCRIPTION_MAX) continue;
        if (candidate.length > best.length) best = candidate;
      }
    }
  }
  return best;
}

/**
 * Description for a catalogue listing (category, subcategory, section) built
 * from its database name. Tries a few phrasings and keeps the first that
 * lands in 140–160 characters once completed by fitMetaDescription.
 */
export function catalogDescription(label: string): string {
  const templates = [
    `${label} : découvrez notre sélection chez ${SITE_NAME}. Commandez en ligne et payez à la livraison.`,
    `${label} : découvrez notre sélection chez ${SITE_NAME} et payez à la livraison.`,
    `${label} : découvrez notre sélection chez ${SITE_NAME}.`,
    `${label} chez ${SITE_NAME}.`,
  ];
  let best = "";
  for (const t of templates) {
    const fitted = fitMetaDescription(t);
    if (fitted.length >= META_DESCRIPTION_MIN && fitted.length <= META_DESCRIPTION_MAX) {
      return fitted;
    }
    if (fitted.length > best.length && fitted.length <= META_DESCRIPTION_MAX) best = fitted;
  }
  return best || trimMetaDescription(templates[0]);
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
  const rawDescription = usableSeoText(description) ?? DEFAULT_DESCRIPTION;
  // Pages kept out of the index do not need padding to 140 characters.
  const resolvedDescription = noIndex
    ? trimMetaDescription(rawDescription)
    : fitMetaDescription(rawDescription);
  const docTitle = documentTitle(title);
  const fittedTitle: Metadata["title"] =
    typeof docTitle === "string"
      ? fitTitle(docTitle)
      : { absolute: fitTitle((docTitle as { absolute: string }).absolute, META_TITLE_MAX) };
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
    title: fittedTitle,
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
