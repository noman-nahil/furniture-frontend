import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { ArrowRight, Store, Truck, Wallet, Wrench, type LucideIcon } from "lucide-react";
import HeroSlideCarousel, { HeroSlideSkeleton } from "@/components/banner/HeroSlideCarousel";
import { FeaturedProducts } from "@/components/product/FeaturedProducts";
import { CategoryCard } from "@/features/catalog/components/CategoryCard";
import type { PublicHomepageSection } from "@/features/homepage-sections/types";
import { serverFetch, isServerFetchError } from "@/lib/serverFetch";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { furnitureStoresJsonLd, JsonLd } from "@/lib/seo/jsonLd";
import { getHeroSlides } from "@/lib/heroSlides";
import { HERO_PHONE } from "@/features/hero-slides/constants";
import { SHOWROOMS } from "@/lib/showrooms";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_KEYWORDS,
} from "@/lib/seo/site";

export const revalidate = 60;

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    path: "/",
    keywords: [...SITE_KEYWORDS],
  }),
  // Avoid "Home | Brand" when using the root title template
  title: {
    absolute: DEFAULT_TITLE,
  },
};

// ─────────────────────────────────────────────
// Async sections — isolated so Suspense can stream
// each in without blocking the rest of the page.
// ─────────────────────────────────────────────

/** Hero: database-driven slides (admin → Hero slides). Hidden when none are live. */
async function HeroCarouselSection() {
  const slides = await getHeroSlides();

  if (!slides || slides.length === 0) {
    return null;
  }

  return <HeroSlideCarousel slides={slides} phone={HERO_PHONE} intervalMs={10_000} />;
}

function SectionDivider() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-hidden>
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#E8E2D9]" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#B8935A]/50" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#E8E2D9]" />
      </div>
    </div>
  );
}

/** Shape of GET /subcategories/active (parentCategory populated). */
type ActiveSubcategory = {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  parentCategory?: {
    _id: string;
    name: string;
    slug: string;
  } | null;
};

const HOME_CATEGORY_COUNT = 8;
const HOME_CATEGORY_COUNT_MOBILE = 4;

async function CategoriesBrowseSection() {
  const res = await serverFetch<ActiveSubcategory[]>("/subcategories/active", {
    revalidate: 60,
  });

  const subcategories = isServerFetchError(res)
    ? []
    : Array.isArray(res)
      ? res.filter(
          (
            sub,
          ): sub is ActiveSubcategory & {
            parentCategory: { _id: string; name: string; slug: string };
          } => Boolean(sub?.slug && sub?.parentCategory?.slug),
        )
      : [];

  if (subcategories.length === 0) return null;

  // A short preview, not the whole list: 4 on phones, 8 from tablets up.
  // The full list is one tap away on /categories.
  const preview = subcategories.slice(0, HOME_CATEGORY_COUNT);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
      <div data-reveal className="mb-8 sm:mb-10 lg:mb-12 text-center">
        <div className="inline-flex items-center gap-2 mb-3 sm:mb-4">
          <div className="h-px w-8 sm:w-12 bg-gradient-to-r from-transparent to-[#B8935A]" />
          <span className="text-xs sm:text-sm font-semibold text-[#B8935A] uppercase tracking-wider">
          Parcourir
          </span>
          <div className="h-px w-8 sm:w-12 bg-gradient-to-l from-transparent to-[#B8935A]" />
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.015em] text-[#1A1A1A] mb-2 sm:mb-3">
        Toutes les catégories
        </h2>
        <p className="text-[#6B6560] max-w-2xl mx-auto text-sm sm:text-base lg:text-lg">
        Trouvez exactement ce que vous recherchez, organisé par pièce et par style
        </p>
      </div>

      <div data-reveal-stagger className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {preview.map((sub, i) => (
          <div key={sub._id} className={i >= HOME_CATEGORY_COUNT_MOBILE ? "hidden md:block" : undefined}>
            <CategoryCard
              name={sub.name}
              image={sub.image}
              href={`/category/${sub.parentCategory.slug}/${sub.slug}`}
              index={i}
              animate={false}
            />
          </div>
        ))}
      </div>

      <div data-reveal className="mt-10 sm:mt-12 text-center">
        <Link
          href="/categories"
          className="group inline-flex items-center gap-2 rounded-full border border-[#B8935A] px-6 py-3 text-sm font-semibold tracking-[0.02em] text-[#B8935A] transition-all duration-300 ease-out hover:bg-[#B8935A] hover:text-white hover:shadow-[0_8px_24px_rgba(184,147,90,0.28)] active:scale-[0.98]"
        >
          Voir toutes les catégories
          {subcategories.length > preview.length ? ` (${subcategories.length})` : ""}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function CategoriesBrowseSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 animate-pulse">
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="h-4 w-20 rounded bg-gray-200" />
        <div className="h-8 w-56 rounded bg-gray-200" />
        <div className="h-4 w-72 max-w-full rounded bg-gray-200" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {Array.from({ length: HOME_CATEGORY_COUNT }).map((_, i) => (
          <div
            key={i}
            className={`aspect-[4/3] rounded-xl bg-gray-200 ${i >= HOME_CATEGORY_COUNT_MOBILE ? "hidden md:block" : ""}`}
          />
        ))}
      </div>
    </section>
  );
}

async function HomepageSections() {
  const res = await serverFetch<PublicHomepageSection[]>("/homepage-sections", {
    revalidate: 60,
  });

  if (isServerFetchError(res)) {
    return (
      <section className="max-w-7xl mx-auto px-4 py-14 sm:py-20 text-center">
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">Nos produits</h2>
        <p className="text-gray-500 mt-3 text-sm sm:text-base">
          Impossible de charger les produits pour le moment. Veuillez actualiser la page.
        </p>
      </section>
    );
  }

  const sections = res.filter((section) => section.products.length > 0);

  return sections.map((section, index) => (
    <Fragment key={section._id}>
      {index > 0 && <SectionDivider />}
      <FeaturedProducts
        eyebrow="Notre sélection"
        anchorId={section.slug}
        title={section.title}
        products={section.products}
        viewAllHref={`/${section.slug}`}
      />
    </Fragment>
  ));
}

function HomepageSectionsSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 animate-pulse">
      <div className="mb-7 sm:mb-9 lg:mb-11 flex items-center justify-between gap-3 sm:gap-6">
        <div className="h-6 sm:h-8 w-36 sm:w-56 rounded bg-gray-200" />
        <div className="h-8 sm:h-10 w-24 sm:w-28 rounded-full bg-gray-200" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[4/3] rounded-lg sm:rounded-xl bg-gray-200" />
        ))}
      </div>
    </section>
  );
}

/** "10h à 20h" from the showroom data. */
function showroomHours(): string {
  const h = SHOWROOMS[0]?.openingHours;
  if (!h) return "";
  const fr = (t: string) => t.replace(/:00$/, "h").replace(":", "h");
  return `${fr(h.opens)} à ${fr(h.closes)}`;
}

/**
 * The page's single H1, kept for search engines and screen readers but not
 * shown: the client asked for no intro text on the home page. Only this
 * heading is hidden, never paragraphs, so it is not "hidden text".
 */
function HomeHeading() {
  return (
    <h1 className="sr-only">
      Meubles De Paris{" "}: canapés, lits et chambres à coucher
    </h1>
  );
}

/**
 * Four short reassurances under the hero. Facts only (shipping-delivery
 * page, lib/showrooms.ts) — no new claims.
 */
function ServiceHighlights() {
  const items: { icon: LucideIcon; title: string; text: string; href?: string }[] = [
    {
      icon: Truck,
      title: "Livraison Paris & Île-de-France",
      text: "En général sous 3 à 7 jours ouvrables",
      href: "/shipping-delivery",
    },
    {
      icon: Wrench,
      title: "Montage inclus",
      text: "Installation chez vous comprise dans le prix",
    },
    {
      icon: Wallet,
      title: "Paiement à la livraison",
      text: "En espèces ou par carte bancaire",
    },
    {
      icon: Store,
      title: `${SHOWROOMS.length} showrooms`,
      text: `Ouverts tous les jours de ${showroomHours()}`,
    },
  ];

  return (
    <section aria-label="Nos services" className="border-b border-[#E8E2D9] bg-white">
      <ul
        data-reveal-stagger
        className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        {items.map(({ icon: Icon, title, text, href }) => {
          const body = (
            <>
              <span className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full border border-[#B8935A]/30 bg-[#FAF6EF] text-[#B8935A] transition-colors duration-300 group-hover:bg-[#B8935A] group-hover:text-white">
                <Icon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={1.6} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] sm:text-sm font-semibold leading-snug text-[#1A1A1A]">
                  {title}
                </span>
                <span className="mt-0.5 block text-xs sm:text-[13px] leading-snug text-[#6B6560]">
                  {text}
                </span>
              </span>
            </>
          );
          const cls = "group flex items-center gap-3 sm:gap-4";
          return (
            <li key={title}>
              {href ? (
                <Link href={href} className={cls}>
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ─────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      <JsonLd data={furnitureStoresJsonLd()} />

      <Suspense fallback={<HeroSlideSkeleton />}>
        <HeroCarouselSection />
      </Suspense>

      <HomeHeading />

      <ServiceHighlights />

      {/* Cream band: sets the categories apart from the product lists. */}
      <div className="border-b border-[#E8E2D9] bg-[#FAFAF8]">
        <Suspense fallback={<CategoriesBrowseSkeleton />}>
          <CategoriesBrowseSection />
        </Suspense>
      </div>

      <div className="pt-4 pb-10 sm:pt-8 sm:pb-16">
        <Suspense fallback={<HomepageSectionsSkeleton />}>
          <HomepageSections />
        </Suspense>
      </div>
    </>
  );
}
