// features/hero-slides/components/BannerImagePicker.tsx
"use client";

import { useState } from "react";
import { Check, ChevronDown, Images } from "lucide-react";
import { getImageUrl } from "@/lib/image";
import { useBannersQuery } from "@/features/banners/hooks/useBanners";
import type { Banner } from "@/features/banners/types";

type BannerImagePickerProps = {
  /** The slide's current image value, to mark the matching banner. */
  selected: string;
  onPick: (banner: Banner) => void;
};

/**
 * Lets a hero slide reuse a photo already uploaded in Admin → Banners
 * (stored in R2). The slide stores the banner's R2 key; the backend only
 * accepts keys that belong to an existing banner.
 */
export function BannerImagePicker({ selected, onPick }: BannerImagePickerProps) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useBannersQuery();
  const banners = (data?.data ?? []).filter((b) => b.image);

  return (
    <div className="rounded-lg border border-slate-800">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="hero-banner-picker"
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-900"
      >
        <span className="inline-flex items-center gap-2">
          <Images className="h-4 w-4 text-slate-400" aria-hidden />
          Choose from Banners
          {data && <span className="text-slate-500">({banners.length})</span>}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div id="hero-banner-picker" className="border-t border-slate-800 p-3">
          {isLoading && <p className="text-[11px] text-slate-500">Loading banners…</p>}
          {isError && <p className="text-[11px] text-red-400">Couldn&apos;t load banners.</p>}
          {!isLoading && !isError && banners.length === 0 && (
            <p className="text-[11px] text-slate-500">
              No banner images yet. Upload some in Admin → Banners, or upload directly above.
            </p>
          )}

          {banners.length > 0 && (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {banners.map((banner) => {
                const isSelected = banner.image === selected;
                const name = banner.title || banner.alt || "Untitled banner";
                return (
                  <li key={banner._id}>
                    <button
                      type="button"
                      onClick={() => onPick(banner)}
                      aria-pressed={isSelected}
                      aria-label={`Use image: ${name}`}
                      className={`group relative block w-full overflow-hidden rounded-md border-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 ${
                        isSelected ? "border-emerald-400" : "border-transparent hover:border-slate-500"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                      <img
                        src={getImageUrl(banner.image)}
                        alt=""
                        loading="lazy"
                        className="aspect-[16/9] w-full bg-slate-900 object-cover"
                      />
                      <span className="block truncate bg-slate-900 px-1.5 py-1 text-[10px] text-slate-300">
                        {name}
                        {banner.status === "inactive" && (
                          <span className="ml-1 text-slate-500">· inactive</span>
                        )}
                      </span>
                      {isSelected && (
                        <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-3 w-3" aria-hidden />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-2 text-[10px] text-slate-500">
            Using a banner image here doesn&apos;t change the banner. Its file is kept in storage
            while a slide uses it, even if the banner is deleted.
          </p>
        </div>
      )}
    </div>
  );
}
