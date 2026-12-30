import { cache, Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { serverFetch, isServerFetchError } from "@/lib/serverFetch";
import ProductCard from "@/components/product/ProductCard";
import ProductAddToCart from "@/components/product/ProductAddToCart";
import ProductImageViewer from "@/components/product/ProductImageViewer";
import { CURRENCY_CODE } from "@/lib/config";
import { ViewItemTracker } from "@/components/analytics/ViewItemTracker";
import {
  discountBadgeLabel,
  formatBDT,
  getFinalPrice,
  hasProductDiscount,
  isLowStock,
  isOutOfStock,
  isProductNew,
} from "@/lib/productPrice";
import type { StoreProduct, LocalizedField } from "@/types/product";
import { fetchProductBySlugOrId, getActiveCategories } from "@/lib/seo/catalog";
import {
  breadcrumbJsonLd,
  JsonLd,
  productJsonLd,
  type BreadcrumbItem,
} from "@/lib/seo/jsonLd";
import type { CategoryNav } from "@/types/categoryNav";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveProductJsonLdDescription, resolveProductPageSeo } from "@/lib/seo/productMeta";
import { absoluteUrl } from "@/lib/seo/site";

export const revalidate = 60;

// Matches the backend's default until locale-prefixed routing exists.
// Centralized here so there's exactly one place to change when/if this
// page moves under app/[locale]/...
const LOCALE: "fr" | "en" = "fr";

// SEO metadata fields, per locale — matches the seo.{locale} schema on
// the backend Product model (admin's SeoMetadataSection writes these).
type SeoBlock = {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  ogImage?: string;
  canonicalUrl?: string;
};

type StructuredDataBlock = {
  gtin?: string;
  mpn?: string;
  brand?: string;
  condition?: "NewCondition" | "UsedCondition" | "RefurbishedCondition";
};

// description is a locale object too, matching the backend's
// product.description shape. seo/structuredData/noIndex are typed here
// directly rather than reached via `as any` — this file is exactly the
// one place that consumes them, so an untyped shape here is where a
// typo or backend drift would go uncaught longest.
type Product = Omit<StoreProduct, "name" | "slug"> & {
  name: LocalizedField;
  slug: LocalizedField;
  description?: LocalizedField;
  category?: string;
  subcategory?: string;
  seo?: Partial<Record<"fr" | "en", SeoBlock>>;
  structuredData?: StructuredDataBlock;
  noIndex?: boolean;
};

type ProductsApiResponse = {
  data?: Product[];
  total?: number;
};

// Single helper for resolving a locale string, falling back to French
// (always populated) rather than crashing or rendering "undefined".
function pickLocale(field: LocalizedField | undefined, locale: "fr" | "en" = LOCALE): string {
  if (!field) return "";
  return field[locale] || field.fr || "";
}

const getProduct = cache(async (slug: string) => fetchProductBySlugOrId(slug));

/**
 * Category trail for breadcrumbs, resolved from the product's category and
 * subcategory ids against the active taxonomy. Missing or inactive entries
 * are simply left out — never guessed.
 */
function categoryTrail(
  categories: CategoryNav[] | null,
  categoryId?: string,
  subcategoryId?: string,
): BreadcrumbItem[] {
  if (!categories || !categoryId) return [];
  const cat = categories.find((c) => c._id === categoryId);
  if (!cat) return [];
  const trail: BreadcrumbItem[] = [
    { name: cat.name, path: `/category/${cat.slug}` },
  ];
  const sub = subcategoryId
    ? cat.subcategories?.find((s) => s._id === subcategoryId)
    : undefined;
  if (sub) {
    trail.push({ name: sub.name, path: `/category/${cat.slug}/${sub.slug}` });
  }
  return trail;
}

// ─────────────────────────────────────────────
// Metadata
// ─────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lookup = await getProduct(slug);
  if (lookup.state === "unavailable") {
    throw new Error("Product catalog is unavailable");
  }
  const resolved = resolveProductPageSeo(
    lookup.state === "found" ? lookup.value : null,
    slug,
    LOCALE,
  );

  if (resolved.missing) notFound();

  const meta = buildPageMetadata({
    title: resolved.title,
    description: resolved.description,
    path: resolved.path,
    image: resolved.image,
    imageAlt: resolved.imageAlt,
    keywords: resolved.keywords,
    type: "product",
    noIndex: resolved.noIndex,
    noFollow: resolved.noIndex,
  });

  // Allow an explicit absolute canonical override from admin SEO fields.
  if (resolved.canonicalOverride) {
    const canonical = absoluteUrl(resolved.canonicalOverride);
    return {
      ...meta,
      alternates: { canonical },
      openGraph: {
        ...meta.openGraph,
        url: canonical,
      },
    };
  }

  return meta;
}

// ─────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lookup = await getProduct(slug);
  if (lookup.state === "unavailable") {
    throw new Error("Product catalog is unavailable");
  }
  if (lookup.state === "missing") notFound();
  const product = lookup.value;

  const displayName = pickLocale(product.name);
  const displayDescription = product.description ? pickLocale(product.description) : undefined;

  // Related products + taxonomy for breadcrumbs (fetched in parallel)
  let relatedProducts: Product[] = [];
  const categoriesPromise = getActiveCategories();
  if (product.category) {
    const res = await serverFetch(
      `/products?category=${product.category}&limit=4&exclude=${product._id}`,
      { revalidate: 60 },
    );
    if (!isServerFetchError(res)) {
      const payload = res as ProductsApiResponse | Product[];
      relatedProducts = Array.isArray(payload) ? payload : (payload?.data ?? []);
    }
  }

  // Derived
  const discounted = hasProductDiscount(product);
  const final      = getFinalPrice(product);
  const stock      = product.quantity ?? 0;
  const oos        = isOutOfStock(product.quantity);
  const low        = isLowStock(product.quantity);
  const isNew      = isProductNew(product.createdAt);
  const offLabel   = discountBadgeLabel(product);

  const TRUST = [
    { text: "Free shipping around Paris" },
    { text: "Retours selon la politique de retour", href: "/returns-exchanges" },
  ] as const;

  const sd = product.structuredData;
  const productSlug = pickLocale(product.slug) || slug;
  const productPath = `/products/${productSlug}`;

  const crumbs: BreadcrumbItem[] = [
    { name: "Accueil", path: "/" },
    ...categoryTrail(await categoriesPromise, product.category, product.subcategory),
    { name: displayName, path: productPath },
  ];
  // No category resolved → fall back to the catalogue as the parent level.
  if (crumbs.length === 2) {
    crumbs.splice(1, 0, { name: "Produits", path: "/products" });
  }

  const productLd = productJsonLd({
    sku: product._id,
    name: displayName,
    description: resolveProductJsonLdDescription(displayName, displayDescription),
    images: product.images,
    path: productPath,
    price: discounted ? final : product.price,
    inStock: !oos,
    brand: sd?.brand,
    gtin: sd?.gtin,
    mpn: sd?.mpn,
    condition: sd?.condition,
  });

  const breadcrumbLd = breadcrumbJsonLd(crumbs);

  return (
    <>
      <JsonLd data={productLd} />
      <JsonLd data={breadcrumbLd} />
      <ViewItemTracker
        itemId={product._id}
        contentId={product.slug?.fr}
        itemName={displayName}
        price={final}
        currency={CURRENCY_CODE}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">

        {/* ── Breadcrumb ───────────────────────────────────────────────── */}
        <nav aria-label="Fil d’Ariane" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#A09080]">
            {crumbs.slice(0, -1).map((crumb) => (
              <Fragment key={crumb.path}>
                <li>
                  <Link href={crumb.path} className="hover:text-[#B8935A] transition-colors">
                    {crumb.name}
                  </Link>
                </li>
                <li aria-hidden className="select-none">›</li>
              </Fragment>
            ))}
            <li className="text-[#1A1A1A] font-medium truncate max-w-[180px] sm:max-w-sm" aria-current="page">
              {displayName}
            </li>
          </ol>
        </nav>

        {/* ── Main grid ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] xl:grid-cols-[1fr_460px] gap-8 lg:gap-14">

          {/* Left — image viewer */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <div className="relative flex flex-col h-[360px] sm:h-[480px] lg:h-[580px] xl:h-[640px] rounded-2xl border border-[#E8E2D9] overflow-hidden bg-[#F5F0EA]">
              <ProductImageViewer images={product.images} alt={displayName} />
            </div>
          </div>

          {/* Right — product info */}
          <div className="flex flex-col gap-6">

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {offLabel && (
                  <span className="text-[10px] font-bold tracking-[0.1em] uppercase bg-[#B8935A] text-white px-3 py-1 rounded-full">
                    {offLabel}
                  </span>
                )}
                {isNew && !offLabel && (
                  <span className="text-[10px] font-bold tracking-[0.1em] uppercase bg-[#1A1A1A] text-white px-3 py-1 rounded-full">
                    New arrival
                  </span>
                )}
                {oos && (
                  <span className="text-[10px] font-semibold tracking-wide text-[#6B6560] bg-[#F0EBE3] border border-[#E8E2D9] px-3 py-1 rounded-full">
                    Rupture de stock
                  </span>
                )}
                {!oos && low && (
                  <span className="text-[10px] font-semibold tracking-wide text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                    Plus que {stock} en stock
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-[28px] font-semibold text-[#1A1A1A] leading-snug tracking-tight">
                {displayName}
              </h1>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pb-5 border-b border-[#E8E2D9]">
              {discounted ? (
                <>
                  <span className="text-[2rem] font-bold text-[#B8935A] tabular-nums leading-none">
                    {formatBDT(final)}
                  </span>
                  <span className="text-base text-[#A09080] line-through tabular-nums">
                    {formatBDT(product.price)}
                  </span>
                  <span className="text-xs font-semibold text-[#2D6A4F] bg-[#EAF4EE] px-2 py-0.5 rounded-full">
                    Vous économisez {formatBDT(product.price - final)}
                  </span>
                </>
              ) : (
                <span className="text-[2rem] font-bold text-[#1A1A1A] tabular-nums leading-none">
                  {formatBDT(product.price)}
                </span>
              )}
            </div>

            {/* <div className="flex items-center gap-2 -mt-2">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${oos ? "bg-[#A09080]" : "bg-[#2D6A4F]"}`}
                aria-hidden
              />
               <span className="text-xs text-[#6B6560]">
                {oos ? "Actuellement indisponible" : "En stock"}
              </span> 
            </div> */}

            {displayDescription && (
              <div className="pb-5 border-b border-[#E8E2D9]">
                <p className="text-[13px] text-[#6B6560] leading-[1.8] whitespace-pre-line">
                  {displayDescription}
                </p>
              </div>
            )}

            <ProductAddToCart product={product} />

            <div className="flex flex-col gap-2 pt-1">
              {TRUST.map((item) => (
                <div key={item.text} className="flex items-center gap-2.5">
                  <span className="w-4 h-4 rounded-full bg-[#F5EDD8] flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 text-[#B8935A]" aria-hidden />
                  </span>
                  {"href" in item ? (
                    <Link
                      href={item.href}
                      className="text-xs text-[#6B6560] hover:text-[#B8935A] transition-colors"
                    >
                      {item.text}
                    </Link>
                  ) : (
                    <span className="text-xs text-[#6B6560]">{item.text}</span>
                  )}
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* ── Related products ──────────────────────────────────────────── */}
        {relatedProducts.length > 0 && (
          <section
            aria-label="Related products"
            className="mt-20 pt-12 border-t border-[#E8E2D9]"
          >
            <div className="flex items-center justify-between mb-7">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#B8935A] mb-1">
                  Vous aimerez aussi
                </p>
                <h2 className="text-xl font-semibold text-[#1A1A1A] tracking-tight">
                  Complétez votre intérieur
                </h2>
              </div>
              <Link
                href="/products"
                className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-[#6B6560] hover:text-[#B8935A] transition-colors duration-200 group"
              >
                Voir tout
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" aria-hidden />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p._id} product={p} locale={LOCALE} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}