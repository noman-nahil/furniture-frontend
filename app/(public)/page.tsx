import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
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
import { getActiveCategories } from "@/lib/seo/catalog";
import { tidySeoLabel } from "@/lib/seo/metadata";
import { filterNavbarCategories } from "@/lib/navbarCategories";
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

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-14">
      <div className="mb-6 sm:mb-8 lg:mb-10 text-center">
        <div className="inline-flex items-center gap-2 mb-3 sm:mb-4">
          <div className="h-px w-8 sm:w-12 bg-gradient-to-r from-transparent to-[#B8935A]" />
          <span className="text-xs sm:text-sm font-semibold text-[#B8935A] uppercase tracking-wider">
          Parcourir
          </span>
          <div className="h-px w-8 sm:w-12 bg-gradient-to-l from-transparent to-[#B8935A]" />
        </div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2 sm:mb-3">
        Toutes les catégories
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base lg:text-lg">
        Trouvez exactement ce que vous recherchez, organisé par pièce et par style
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {subcategories.map((sub, i) => (
          <CategoryCard
            key={sub._id}
            name={sub.name}
            image={sub.image}
            href={`/category/${sub.parentCategory.slug}/${sub.slug}`}
            index={i}
          />
        ))}
      </div>

      <div className="mt-8 sm:mt-10 text-center">
        <Link
          href="/categories"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#B8935A] underline-offset-4 hover:underline"
        >
        Voir toutes les catégories
        </Link>
      </div>
    </section>
  );
}

function CategoriesBrowseSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-14 animate-pulse">
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="h-4 w-20 rounded bg-gray-200" />
        <div className="h-8 w-56 rounded bg-gray-200" />
        <div className="h-4 w-72 max-w-full rounded bg-gray-200" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[4/3] rounded-xl bg-gray-200" />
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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5 lg:gap-6">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="aspect-[4/3] rounded-lg sm:rounded-xl bg-gray-200" />
        ))}
      </div>
    </section>
  );
}

/** "La Courneuve, Montreuil et Aubervilliers" from the showroom list. */
function showroomCities(): string {
  // Non-breaking spaces keep "La Courneuve" on one line.
  const cities = SHOWROOMS.map((s) => s.addressLocality.replace(/ /g, "\u00A0"));
  if (cities.length < 2) return cities.join("");
  return `${cities.slice(0, -1).join(", ")} et ${cities[cities.length - 1]}`;
}

/** "10h à 20h" from the showroom data. */
function showroomHours(): string {
  const h = SHOWROOMS[0]?.openingHours;
  if (!h) return "";
  const fr = (t: string) => t.replace(/:00$/, "h").replace(":", "h");
  return `${fr(h.opens)} à ${fr(h.closes)}`;
}

/**
 * Main categories for the intro links: the same list (and order) as the
 * navbar, so links follow the database and never point at a dead slug.
 */
async function IntroCategoryLinks() {
  const categories = await getActiveCategories();
  const main = filterNavbarCategories(categories ?? []).filter((c) => c.slug);
  if (main.length === 0) return null;

  return (
    <nav aria-label="Catégories principales" className="mt-6">
      <ul className="flex flex-wrap justify-center gap-2 sm:gap-3">
        {main.map((c) => (
          <li key={c._id}>
            <Link
              href={`/category/${c.slug}`}
              className="inline-flex items-center rounded-full border border-[#E8E2D9] bg-white px-4 py-1.5 text-sm font-medium text-[#1A1A1A] transition-colors duration-200 hover:border-[#B8935A] hover:text-[#B8935A]"
            >
              {tidySeoLabel(c.name)}
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/categories"
            className="inline-flex items-center rounded-full px-4 py-1.5 text-sm font-semibold text-[#B8935A] underline-offset-4 hover:underline"
          >
            Toutes les catégories
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/**
 * The page's single H1 and a short presentation of the shop (about 190
 * words). Facts only, each with a source in this repo: showroom cities and
 * hours (lib/showrooms.ts), delivery, installation and payment
 * (shipping-delivery page), origin of the furniture (about page).
 */
function HomeIntro() {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 lg:pt-12 text-center">
      <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight tracking-[-0.015em] text-[#1A1A1A]">
        Meubles De Paris{"\u00A0"}: canapés, lits et chambres à coucher
      </h1>
      <div className="mt-4 sm:mt-5 space-y-3 text-sm sm:text-base leading-relaxed text-[#6B6560]">
        <p>
          Meubles De Paris propose du mobilier moderne pour toute la maison{"\u00A0"}:
          canapés d’angle et canapés en cuir, lits coffre, chambres à coucher pour
          adultes et adolescents, tables à manger, tables basses, armoires, buffets et
          meubles TV. Une grande partie de notre collection est importée de Turquie et
          d’Italie.
        </p>
        <p>
          Venez voir nos meubles dans nos {SHOWROOMS.length} showrooms de
          Seine-Saint-Denis, à {showroomCities()}. Ils sont ouverts tous les jours de{" "}
          {showroomHours()}, jours fériés compris. L’adresse et le téléphone de chaque
          showroom figurent en bas de page.
        </p>
        <p>
          Nous livrons à Paris et dans toute l’Île-de-France, en général sous 3 à 7
          jours ouvrables après confirmation de la commande. Le montage et
          l’installation chez vous sont inclus dans le prix. Vous pouvez commander en
          ligne et régler à la livraison, en espèces ou par carte bancaire. Les
          détails sont sur notre page{" "}
          <Link href="/shipping-delivery" className="text-[#B8935A] underline-offset-4 hover:underline">
            livraison et expédition
          </Link>
          .
        </p>
      </div>
      <Suspense fallback={null}>
        <IntroCategoryLinks />
      </Suspense>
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

      <HomeIntro />

      <Suspense fallback={<CategoriesBrowseSkeleton />}>
        <CategoriesBrowseSection />
      </Suspense>

      <SectionDivider />

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-10">
        <Suspense fallback={<HomepageSectionsSkeleton />}>
          <HomepageSections />
        </Suspense>
      </div>
    </>
  );
}
