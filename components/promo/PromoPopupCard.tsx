"use client";

import type { RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone, X } from "lucide-react";
import { isRemoteImage } from "@/lib/image";
import type { PromoPopupData } from "@/lib/promoPopupData";
import { countdownParts, discountPercent, formatOfferPrice, telHref } from "./promoPopupLogic";

function CountdownBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-[3.25rem] flex-col items-center rounded-lg border border-[#C9A45C]/30 bg-white/[0.04] px-2 py-1">
      <span className="text-xl font-bold tabular-nums text-[#F3DFA2] sm:text-2xl">
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#C9B58A]/80">
        {label}
      </span>
    </div>
  );
}

/**
 * The offer poster itself: the offer's photo on the left, the offer on a deep
 * navy panel with gold on the right. Used by the storefront popup and by the
 * admin preview (dialog = false).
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
  const { offer } = popup;
  const percent =
    offer.price != null && offer.oldPrice != null ? discountPercent(offer.oldPrice, offer.price) : 0;
  const unoptimized = isRemoteImage(offer.imageUrl) || offer.imageUrl.startsWith("blob:");

  const photo = (
    <Image
      src={offer.imageUrl}
      alt={offer.imageAlt}
      fill
      sizes="(max-width: 768px) 100vw, 560px"
      className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
      unoptimized={unoptimized}
      priority={dialog}
    />
  );

  return (
    <div
      {...(dialog ? { role: "dialog", "aria-modal": true, "aria-labelledby": titleId } : {})}
      className={`relative grid w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-t-3xl border border-[#C9A45C]/40 bg-[#0B1322] text-white shadow-[0_30px_80px_rgba(0,0,0,0.55)] sm:rounded-3xl md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] ${
        dialog ? "max-h-[92vh] animate-[promoRise_420ms_cubic-bezier(0.16,1,0.3,1)]" : ""
      }`}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fermer l’offre"
        className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A45C]/60 bg-[#0B1322]/80 text-[#F3DFA2] backdrop-blur transition hover:bg-[#C9A45C] hover:text-[#0B1322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DFA2]"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>

      {/* The offer photo, full bleed. */}
      <div className="relative h-52 overflow-hidden bg-[#F3EBDD] sm:h-64 md:h-auto md:min-h-[28rem]">
        {offer.href ? (
          <Link href={offer.href} onClick={onClose} className="group absolute inset-0 block">
            {photo}
          </Link>
        ) : (
          <div className="group absolute inset-0">{photo}</div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B1322]/60 to-transparent md:hidden" />
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[3px] bg-gradient-to-b from-[#C9A45C]/0 via-[#C9A45C] to-[#C9A45C]/0 md:block" />
      </div>

      {/* Offer */}
      <div className="relative overflow-hidden px-6 pb-6 pt-6 sm:px-9 sm:pb-7 sm:pt-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C9A45C]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-[#1E3A5F]/40 blur-3xl" />

        <div className="relative">
          {popup.badge ? (
            <p className="inline-flex items-center gap-2 rounded-full border border-[#C9A45C]/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#E8CF8E]">
              <span className="h-1 w-1 rotate-45 bg-[#E8CF8E]" aria-hidden />
              {popup.badge}
            </p>
          ) : null}

          <h2
            id={titleId}
            className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl"
          >
            {popup.title}
            {popup.highlight ? (
              <span className="mt-1 block bg-gradient-to-b from-[#FBEBB5] via-[#D9B35E] to-[#A97B2C] bg-clip-text text-5xl font-bold leading-none text-transparent drop-shadow-[0_2px_12px_rgba(217,179,94,0.25)] sm:text-6xl">
                {popup.highlight}
              </span>
            ) : null}
          </h2>

          {popup.subtitle ? (
            <p className="mt-3 text-sm font-semibold text-[#E8CF8E] sm:text-base">{popup.subtitle}</p>
          ) : null}
          {popup.description ? (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300 sm:text-[15px]">{popup.description}</p>
          ) : null}

          {offer.name || offer.price != null ? (
            <div className="mt-4 rounded-2xl border border-[#C9A45C]/40 bg-gradient-to-br from-white/[0.06] to-white/[0.02] px-5 py-3.5">
              {offer.name ? (
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-200">
                  {offer.name}
                </p>
              ) : null}
              {offer.price != null ? (
                <div className="mt-1.5 flex flex-wrap items-end gap-x-3 gap-y-1">
                  <span className="text-4xl font-bold leading-none text-[#F3DFA2] sm:text-5xl">
                    {formatOfferPrice(offer.price)}
                  </span>
                  {offer.oldPrice != null ? (
                    <span className="pb-1 text-lg text-slate-400 line-through">
                      {formatOfferPrice(offer.oldPrice)}
                    </span>
                  ) : null}
                  {percent > 0 ? (
                    <span className="mb-1 rounded-md bg-[#C9A45C] px-2 py-0.5 text-xs font-bold text-[#0B1322]">
                      −{percent} %
                    </span>
                  ) : null}
                </div>
              ) : null}
              {offer.href ? (
                <Link
                  href={offer.href}
                  onClick={onClose}
                  className="group mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#E8CF8E] hover:text-[#F3DFA2]"
                >
                  Voir le produit
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              ) : null}
            </div>
          ) : null}

          {countdown && !countdown.ended ? (
            <div className="mt-4">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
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

          <div className="mt-5 flex flex-col gap-2.5 lg:flex-row">
            {popup.cta ? (
              <Link
                href={popup.cta.href}
                onClick={onClose}
                className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#F3DFA2] to-[#C9A45C] px-6 py-3 text-[15px] font-bold text-[#0B1322] shadow-[0_8px_24px_rgba(201,164,92,0.3)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {popup.cta.label}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : null}
            {popup.phone ? (
              <a
                href={telHref(popup.phone)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C9A45C]/60 px-6 py-3 text-[15px] font-semibold text-[#F3DFA2] transition hover:bg-[#C9A45C]/10"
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
