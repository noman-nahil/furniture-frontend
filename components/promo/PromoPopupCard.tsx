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
    <div className="flex min-w-[2.9rem] flex-col items-center rounded-lg border border-[#C9A45C]/30 bg-white/[0.04] px-1.5 py-0.5 sm:min-w-[3.25rem] sm:px-2 sm:py-1">
      <span className="text-lg font-bold tabular-nums text-[#F3DFA2] sm:text-2xl">
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-[#C9B58A]/80 sm:text-[10px] sm:tracking-[0.18em]">
        {label}
      </span>
    </div>
  );
}

/**
 * The offer poster itself: the offer's whole photo on the left, the offer on
 * a deep navy panel with gold on the right. Used by the storefront popup and
 * by the admin preview (dialog = false). On phones it is a bottom sheet laid
 * out to fit one screen: photo on top, title and year on one line,
 * description cut to two lines, and the two buttons side by side. Short
 * phones (iPhone SE) get a smaller photo and no description.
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

  // The whole photo is always shown (contain), whatever its shape: a wide
  // product shot or a tall poster. The space around it is filled with a
  // blurred, darkened copy of the same photo instead of empty bars.
  const photo = (
    <>
      <Image
        src={offer.imageUrl}
        alt=""
        aria-hidden
        fill
        sizes="(max-width: 768px) 100vw, 560px"
        className="scale-110 object-cover opacity-60 blur-2xl"
        unoptimized={unoptimized}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B1322]/55 via-[#0B1322]/25 to-[#0B1322]/55" aria-hidden />
      <Image
        src={offer.imageUrl}
        alt={offer.imageAlt}
        fill
        sizes="(max-width: 768px) 100vw, 560px"
        className="object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
        unoptimized={unoptimized}
        priority={dialog}
      />
    </>
  );

  return (
    <div
      {...(dialog ? { role: "dialog", "aria-modal": true, "aria-labelledby": titleId } : {})}
      className={`relative grid w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-t-3xl border border-[#C9A45C]/40 bg-[#0B1322] text-white shadow-[0_30px_80px_rgba(0,0,0,0.55)] sm:rounded-3xl md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] ${
        dialog ? "max-h-[92vh] supports-[height:100dvh]:max-h-[92dvh] animate-[promoRise_420ms_cubic-bezier(0.16,1,0.3,1)]" : ""
      }`}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fermer l’offre"
        className="absolute right-3 top-3 z-10 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-[#C9A45C]/60 bg-[#0B1322]/80 text-[#F3DFA2] backdrop-blur transition hover:bg-[#C9A45C] hover:text-[#0B1322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DFA2]"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>

      {/* The offer photo, never cropped. Phones: about a third of the screen
          height, so the buttons still fit. */}
      <div className="relative h-[30vh] min-h-40 max-h-72 overflow-hidden bg-[#0B1322] supports-[height:100dvh]:h-[30dvh] sm:h-72! sm:max-h-none md:h-auto! md:min-h-[28rem] max-sm:[@media(max-height:640px)]:h-32! max-sm:[@media(max-height:640px)]:min-h-0">
        {offer.href ? (
          <Link href={offer.href} onClick={onClose} className="group absolute inset-0 block">
            {photo}
          </Link>
        ) : (
          <div className="group absolute inset-0">{photo}</div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0B1322]/60 to-transparent md:hidden" />
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[3px] bg-gradient-to-b from-[#C9A45C]/0 via-[#C9A45C] to-[#C9A45C]/0 md:block" />
      </div>

      {/* Offer */}
      <div className="relative overflow-hidden px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-9 sm:pb-7 sm:pt-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C9A45C]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-[#1E3A5F]/40 blur-3xl" />

        <div className="relative">
          {popup.badge ? (
            <p className="inline-flex items-center gap-2 rounded-full border border-[#C9A45C]/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8CF8E] sm:text-[11px] sm:tracking-[0.25em]">
              <span className="h-1 w-1 rotate-45 bg-[#E8CF8E]" aria-hidden />
              {popup.badge}
            </p>
          ) : null}

          <h2
            id={titleId}
            className="mt-2.5 font-serif text-[1.7rem] font-semibold leading-tight tracking-tight text-white sm:mt-3 sm:text-4xl"
          >
            {popup.title}
            {popup.highlight ? (
              <span className="ml-2 inline-block bg-gradient-to-b from-[#FBEBB5] via-[#D9B35E] to-[#A97B2C] bg-clip-text align-baseline text-[2.4rem] font-bold leading-none text-transparent drop-shadow-[0_2px_12px_rgba(217,179,94,0.25)] sm:ml-0 sm:mt-1 sm:block sm:text-6xl">
                {popup.highlight}
              </span>
            ) : null}
          </h2>

          {popup.subtitle ? (
            <p className="mt-2 text-sm font-semibold text-[#E8CF8E] sm:mt-3 sm:text-base">{popup.subtitle}</p>
          ) : null}
          {popup.description ? (
            <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-300 sm:mt-1.5 sm:line-clamp-none sm:text-[15px] max-sm:[@media(max-height:640px)]:hidden">{popup.description}</p>
          ) : null}

          {offer.name || offer.price != null ? (
            <div className="mt-3 rounded-2xl border border-[#C9A45C]/40 bg-gradient-to-br from-white/[0.06] to-white/[0.02] px-4 py-3 sm:mt-4 sm:px-5 sm:py-3.5">
              {offer.name ? (
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-200 sm:text-sm sm:tracking-[0.12em]">
                  {offer.name}
                </p>
              ) : null}
              {offer.price != null ? (
                <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1 sm:mt-1.5">
                  <span className="text-[2.1rem] font-bold leading-none text-[#F3DFA2] sm:text-5xl">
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
                  className="group mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#E8CF8E] hover:text-[#F3DFA2] sm:mt-2 sm:text-sm"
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
            <div className="mt-3 sm:mt-4">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400 sm:text-[11px] sm:tracking-[0.22em]">
                L’offre se termine dans
              </p>
              <div className="flex gap-1.5 sm:gap-2" role="timer" aria-live="off">
                <CountdownBox value={countdown.days} label="jours" />
                <CountdownBox value={countdown.hours} label="heures" />
                <CountdownBox value={countdown.minutes} label="min" />
                <CountdownBox value={countdown.seconds} label="sec" />
              </div>
            </div>
          ) : null}

          <div className="mt-4 flex gap-2.5 sm:mt-5 sm:flex-col lg:flex-row">
            {popup.cta ? (
              <Link
                href={popup.cta.href}
                onClick={onClose}
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#F3DFA2] to-[#C9A45C] px-4 py-3 text-sm font-bold sm:px-6 sm:text-[15px] text-[#0B1322] shadow-[0_8px_24px_rgba(201,164,92,0.3)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {popup.cta.label}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : null}
            {popup.phone ? (
              <a
                href={telHref(popup.phone)}
                aria-label={`Appeler le ${popup.phone}`}
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C9A45C]/60 px-4 py-3 text-sm font-semibold text-[#F3DFA2] transition hover:bg-[#C9A45C]/10 sm:px-6 sm:text-[15px]"
              >
                <Phone className="h-4 w-4" aria-hidden />
                {/* Phones: a short label so both buttons fit on one line. */}
                <span className="sm:hidden">Appeler</span>
                <span className="hidden sm:inline">{popup.phone}</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
