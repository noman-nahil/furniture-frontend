// lib/heroSlides.ts — server-side loader for the home page hero carousel.
import { serverFetch, isServerFetchError } from "@/lib/serverFetch";
import { getImageUrl } from "@/lib/image";
import type { HeroSlideDTO } from "@/features/hero-slides/types";

/** Cache tag cleared by POST /api/revalidate/hero-slides after admin edits. */
export const HERO_SLIDES_TAG = "hero-slides";

/** Seconds a fetched slide list is reused before the backend is asked again. */
export const HERO_SLIDES_REVALIDATE_SECONDS = 300;

/** The storefront never shows more than this many slides (backend caps too). */
export const MAX_HERO_SLIDES = 8;

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Turns one API slide into the shape the carousel renders, or null when it
 * can't be shown (no title or no image). Image keys are resolved to a
 * loadable URL here so the client component never needs env config.
 */
export function toHeroSlideDTO(raw: unknown): HeroSlideDTO | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown> & Partial<HeroSlideDTO>;

  const title = str(s.title);
  const imageUrl = str(s.image?.url);
  if (!title || !imageUrl) return null;

  return {
    _id: String(s._id ?? ""),
    badge: s.badge ? { icon: s.badge.icon, label: str(s.badge.label) } : undefined,
    title,
    highlight: str(s.highlight),
    description: str(s.description),
    cta: s.cta ? { label: str(s.cta.label), href: str(s.cta.href) } : undefined,
    circleBadge: s.circleBadge
      ? {
          top: str(s.circleBadge.top),
          main: str(s.circleBadge.main),
          bottom: str(s.circleBadge.bottom),
        }
      : undefined,
    image: { url: getImageUrl(imageUrl), alt: str(s.image?.alt) },
  };
}

/**
 * Active, in-schedule slides sorted by order (the backend applies the
 * query; see heroSlideService.liveSlidesQuery). Returns null when the API
 * is unreachable so callers can tell "no slides" from "couldn't load".
 */
export async function getHeroSlides(): Promise<HeroSlideDTO[] | null> {
  const res = await serverFetch<unknown[]>("/hero-slides", {
    revalidate: HERO_SLIDES_REVALIDATE_SECONDS,
    tags: [HERO_SLIDES_TAG],
  });

  if (isServerFetchError(res) || !Array.isArray(res)) return null;

  return res
    .map(toHeroSlideDTO)
    .filter((s): s is HeroSlideDTO => s !== null)
    .slice(0, MAX_HERO_SLIDES);
}
