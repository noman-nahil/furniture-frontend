"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useConsent } from "@/contexts/ConsentContext";
import type { PromoPopupData } from "@/lib/promoPopupData";
import { PromoPopupCard } from "./PromoPopupCard";
import { rememberPromoSeen, shouldShowPromo } from "./promoPopupLogic";
import { useCountdown } from "./useCountdown";

/** Wait a moment after the page appears so the popup doesn't feel like a wall. */
const OPEN_DELAY_MS = 1500;

/**
 * The storefront offer popup, managed in the admin (Offer popup page).
 * Opens on the home page once per visit: a new visit (new tab or browser
 * session) shows it again, going back to the home page in the same visit
 * doesn't. A new offer (any admin save) counts as unseen. Not on top of the
 * cookie banner.
 */
export function PromoPopup({ popup }: { popup: PromoPopupData }) {
  const pathname = usePathname();
  const { ready, decision, preferencesOpen } = useConsent();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const countdown = useCountdown(popup.showCountdown ? popup.endsAt : null, open);

  // The cookie banner is showing until the visitor decides.
  const bannerVisible = !ready || decision === null || preferencesOpen;

  useEffect(() => {
    if (open || bannerVisible) return;
    if (!shouldShowPromo(popup, pathname, window.sessionStorage)) return;
    const id = window.setTimeout(() => {
      // Counted as seen once shown, so returning to the home page in this visit doesn't reopen it.
      rememberPromoSeen(popup.version, window.sessionStorage);
      setOpen(true);
    }, OPEN_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [open, bannerVisible, popup, pathname]);

  const close = useCallback(() => {
    setOpen(false);
    rememberPromoSeen(popup.version, window.sessionStorage);
    previousFocus.current?.focus?.();
  }, [popup.version]);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  // The offer ended while the popup was open.
  useEffect(() => {
    if (open && countdown?.ended) setOpen(false);
  }, [open, countdown?.ended]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Fermer l’offre"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 bg-black/70 backdrop-blur-[3px] animate-[promoFade_300ms_ease-out]"
      />

      <PromoPopupCard
        popup={popup}
        onClose={close}
        closeRef={closeRef}
        countdown={countdown}
      />
    </div>
  );
}
