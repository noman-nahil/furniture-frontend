// features/catalog/components/CategoryCard.tsx
import Link from "next/link";
import Image from "next/image";
import { getImageUrl, isRemoteImage } from "@/lib/image";
import { tidySeoLabel } from "@/lib/seo/metadata";
import { shimmerBlurDataUrl } from "../utils/shimmer";

type CategoryCardProps = {
  name: string;
  href: string;
  image?: string;
  /** Used to stagger the entrance animation across the grid — purely visual. */
  index?: number;
  /** Set false where the page animates the grid itself (the home page). */
  animate?: boolean;
};

export function CategoryCard({ name, href, image, index = 0, animate = true }: CategoryCardProps) {
  const imageSrc = image ? getImageUrl(image) : null;
  // CMS names are sometimes typed in capitals ("TABLE BASSE"); show them
  // as "Table Basse". The real fix is renaming them in the back office.
  const label = tidySeoLabel(name);

  return (
    <Link
      href={href}
      aria-label={`Voir la catégorie ${label}`}
      style={animate ? { animationDelay: `${Math.min(index, 8) * 50}ms` } : undefined}
      className={`group relative flex flex-col overflow-hidden rounded-xl border border-[#E8E2D9] bg-[#FAFAF8] transition-all duration-500 ease-out hover:border-[#B8935A]/40 hover:shadow-[0_14px_40px_rgba(26,26,26,0.14)] motion-safe:hover:-translate-y-1 ${animate ? "opacity-0 animate-fade-in-up" : ""}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F0EBE3]">
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={`${label} – sélection de meubles Meubles De Paris`}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 50vw, 33vw"
            placeholder="blur"
            blurDataURL={shimmerBlurDataUrl()}
            unoptimized={isRemoteImage(imageSrc)}
            className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.06]"
          />
        ) : null}

        {/* Base gradient — always visible, keeps text legible over any photo,
            light ones included (white wardrobes, mattresses). */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A]/80 via-[#1A1A1A]/25 via-40% to-transparent to-70%" />

        {/* Deeper veil on hover — same interaction language as ProductCard */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A]/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
          <span className="block text-base sm:text-xl font-semibold text-white tracking-tight [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]">
            {label}
          </span>
          <span className="mt-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-white/0 -translate-y-1 group-hover:text-white/90 group-hover:translate-y-0 transition-all duration-300 ease-out">
            Découvrir
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 12 12" aria-hidden>
              <path d="M2 6h8M6 2l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
