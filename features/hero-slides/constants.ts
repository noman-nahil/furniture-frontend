// features/hero-slides/constants.ts
import { SHOWROOMS } from "@/lib/showrooms";
import type { HeroBadgeIcon, HeroSlideFormValues } from "./types";

/** Secondary hero button: the main showroom line (+33 7 53 30 51 09). */
const MAIN_PHONE = SHOWROOMS[0]?.phones[0];
export const HERO_PHONE = MAIN_PHONE
  ? { display: MAIN_PHONE.display, href: `tel:${MAIN_PHONE.e164}` }
  : undefined;

export const HERO_SLIDES_QUERY_KEY = ["admin-hero-slides"] as const;

export const BADGE_ICON_OPTIONS: { value: HeroBadgeIcon; label: string }[] = [
  { value: "star", label: "Star" },
  { value: "truck", label: "Truck (delivery)" },
  { value: "card", label: "Card (payment)" },
  { value: "tag", label: "Tag (price)" },
];

/** Mirrors LIMITS in the backend's normalizeHeroSlidePayload.js. */
export const FIELD_LIMITS = {
  badgeLabel: 40,
  title: 80,
  highlight: 16,
  description: 300,
  ctaLabel: 40,
  href: 500,
  circleTop: 20,
  circleMain: 12,
  circleBottom: 20,
  imageUrl: 1000,
  imageAlt: 160,
} as const;

export const EMPTY_FORM: HeroSlideFormValues = {
  badgeIcon: "star",
  badgeLabel: "",
  title: "",
  highlight: "",
  description: "",
  ctaLabel: "",
  ctaHref: "",
  circleTop: "",
  circleMain: "",
  circleBottom: "",
  imageUrl: "",
  imageAlt: "",
  order: "",
  active: true,
  startsAt: "",
  endsAt: "",
};

/** Same split as banners: DELETE /hero-slides/:id is admin-only on the API. */
export const ROLE_PERMISSIONS = {
  admin: { canDelete: true },
  manager: { canDelete: false },
} as const;
