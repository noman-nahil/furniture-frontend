// features/hero-slides/types.ts

export type HeroBadgeIcon = "star" | "truck" | "card" | "tag";

/** One slide as the storefront carousel renders it (GET /hero-slides). */
export type HeroSlideDTO = {
  _id: string;
  badge?: { icon?: HeroBadgeIcon; label?: string };
  title: string;
  /** Large gold text under the title, e.g. a year (pair it with endsAt). */
  highlight?: string;
  description?: string;
  cta?: { label?: string; href?: string };
  /** Round badge over the photo, e.g. { main: "3x 4x", bottom: "sans frais" }. */
  circleBadge?: { top?: string; main?: string; bottom?: string };
  /**
   * `url` is an R2 object key, a /public path or an absolute URL as stored;
   * getHeroSlides() resolves it to a loadable src before rendering.
   */
  image: { url: string; alt: string };
};

/** Full document as the admin list returns it (GET /hero-slides/admin/all). */
export type HeroSlide = HeroSlideDTO & {
  order: number;
  active: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type HeroSlideListResponse = {
  data: HeroSlide[];
  total: number;
  counts: { total: number; active: number; inactive: number };
};

/** Admin form state — every field a string so inputs stay controlled. */
export type HeroSlideFormValues = {
  badgeIcon: HeroBadgeIcon;
  badgeLabel: string;
  title: string;
  highlight: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  circleTop: string;
  circleMain: string;
  circleBottom: string;
  imageUrl: string;
  imageAlt: string;
  order: string;
  active: boolean;
  /** `datetime-local` value (local time), "" for no limit. */
  startsAt: string;
  endsAt: string;
};

export type HeroSlideManagementRole = "admin" | "manager";
