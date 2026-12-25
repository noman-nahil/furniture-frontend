"use client";

import type { RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone, X } from "lucide-react";
import { formatCurrency } from "@/lib/formatCurrency";
import { isRemoteImage } from "@/lib/image";
import type { PromoPopupData } from "@/lib/promoPopupData";
import { countdownParts, discountPercent, telHref } from "./promoPopupLogic";

/** Photo layout per product count: a row on phones, a column on larger screens. */
const PHOTO_GRID: Record<number, string> = {
  1: "grid-cols-1 md:min-h-[26rem]",
  2: "grid-cols-2 md:min-h-[26rem] md:grid-cols-1 md:grid-rows-2",
  3: "grid-cols-3 md:min-h-[26rem] md:grid-cols-2 md:grid-rows-[1.6fr_1fr]",
};

function CountdownBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-[3.25rem] flex-col items-center rounded-lg border border-[#C9A45C]/30 bg-white/[0.04] px-2 py-1.5">
      <span className="text-xl font-bold tabular-nums text-[#F3DFA2] sm:text-2xl">
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-[#C9B58A]/80">
        {label}
      </span>
    </div>
  );
}

/**
 * The offer poster itself: product photos on an ivory panel, the offer on a
 * deep navy panel with gold. Used by the storefront popup and by the admin
 * preview (dialog = false).
 */
export function PromoPopupCard({
  popup,
  onClose,
  closeRef,
  countdown,
  dialog = true,
  titleId = "promo-popup-title",
}: {
  popup: PromoPopupData;
  onClose: () => void;
  closeRef?: RefObject<HTMLButtonElement | null>;
  countdown: ReturnType<typeof countdownParts> | null;
  dialog?: boolean;
  titleId?: string;
}) {
  return (
    <div
      {...(dialog
        ? { role: "dialog", "aria-modal": true, "aria-labelledby": titleId }
        : {})}
      className={`relative grid w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-[#C9A45C]/40 bg-[#0B1322] text-white shadow-[0_30px_80px_rgba(0,0,0,0.55)] grid-cols-1 sm:rounded-3xl md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] ${
        dialog ? "max-h-[92vh] animate-[promoRise_420ms_cubic-bezier(0.16,1,0.3,1)]" : ""
      }`}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fermer l’offre"
        className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#C9A45C]/60 bg-[#0B1322]/80 text-[#F3DFA2] backdrop-blur transition hover:bg-[#C9A45C] hover:text-[#0B1322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DFA2]"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>

      {/* Product photos on a warm ivory panel, so white product shots blend in. */}
    <div className="relative bg-[radial-gradient(ellipse_at_top,#FFFDF8_0%,#F3EBDD_70%,#E9DDC8_100%)] p-3 sm:p-5">
      <div className={`grid h-full gap-3 ${PHOTO_GRID[popup.products.length] ?? PHOTO_GRID[1]}`}>
        {popup.products.map((product, i) => (
          <Link
            key={product.id}
            href={product.href}
            onClick={onClose}
            className={`group relative block h-36 overflow-hidden rounded-2xl border border-[#C9A45C]/20 bg-white/50 sm:h-48 md:h-auto md:min-h-0 ${
              popup.products.length === 3 && i === 0 ? "md:col-span-2" : ""
            }`}
          >
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 45vw, 460px"
              className="object-contain p-2 transition-transform duration-700 group-hover:scale-[1.04]"
              unoptimized={isRemoteImage(product.imageUrl)}
              priority={dialog && i === 0}
            />
            <span className="absolute bottom-2 left-2 hidden rounded-full bg-[#0B1322]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F3DFA2] backdrop-blur md:inline-block">
              {product.name}
            </span>
          </Link>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-transparent via-[#C9A45C] to-transparent md:block" />
    </div>

    {/* Offer */}
      <div className="relative overflow-hidden px-6 pb-7 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#C9A45C]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-64 w-64 rounded-full bg-[#1E3A5F]/40 blur-3xl" />

        <div className="relative">
          {popup.badge ? (
            <p className="inline-flex items-center gap-2 rounded-full border border-[#C9A45C]/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#E8CF8E]">
              <span className="h-1 w-1 rotate-45 bg-[#E8CF8E]" aria-hidden />
              {popup.badge}
            </p>
          ) : null}

          <h2
            id={titleId}
            className="mt-4 font-serif text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl"
          >
            {popup.title}
            {popup.highlight ? (
              <span className="mt-1 block bg-gradient-to-b from-[#FBEBB5] via-[#D9B35E] to-[#A97B2C] bg-clip-text text-5xl font-bold leading-none text-transparent drop-shadow-[0_2px_12px_rgba(217,179,94,0.25)] sm:text-6xl">
                {popup.highlight}
              </span>
            ) : null}
          </h2>

          {popup.subtitle ? (
            <p className="mt-3 text-sm font-semibold text-[#E8CF8E]">{popup.subtitle}</p>
          ) : null}
          {popup.description ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{popup.description}</p>
          ) : null}

          <ul className="mt-5 space-y-2">
            {popup.products.map((product) => {
              const percent = discountPercent(product.price, product.finalPrice);
              return (
                <li key={product.id}>
                  <Link
                    href={product.href}
                    onClick={onClose}
                    className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 transition hover:border-[#C9A45C]/60 hover:bg-white/[0.06]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">
                        {product.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm">
                        <span className="font-semibold text-[#F3DFA2]">
                          {formatCurrency(product.finalPrice)}
                        </span>
                        {percent > 0 ? (
                          <>
                            <span className="text-xs text-slate-400 line-through">
                              {formatCurrency(product.price)}
                            </span>
                            <span className="rounded bg-[#C9A45C] px-1.5 py-px text-[10px] font-bold text-[#0B1322]">
                              −{percent} %
                            </span>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#E8CF8E] transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                    <span className="sr-only">Voir le produit</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {countdown && !countdown.ended ? (
            <div className="mt-5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                L’offre se termine dans
              </p>
              <div className="flex gap-2" role="timer" aria-live="off">
                <CountdownBox value={countdown.days} label="jours" />
                <CountdownBox value={countdown.hours} label="heures" />
                <CountdownBox value={countdown.minutes} label="min" />
                <CountdownBox value={countdown.seconds} label="sec" />
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-2.5 lg:flex-row">
            {popup.cta ? (
              <Link
                href={popup.cta.href}
                onClick={onClose}
                className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#F3DFA2] to-[#C9A45C] px-5 py-3 text-sm font-bold text-[#0B1322] shadow-[0_8px_24px_rgba(201,164,92,0.3)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {popup.cta.label}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : null}
            {popup.phone ? (
              <a
                href={telHref(popup.phone)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C9A45C]/60 px-5 py-3 text-sm font-semibold text-[#F3DFA2] transition hover:bg-[#C9A45C]/10"
              >
                <Phone className="h-4 w-4" aria-hidden />
                {popup.phone}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
