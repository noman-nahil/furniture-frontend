"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "./promoPopupLogic";

/** Remaining time until `endsAt`, ticking every second while `active`. */
export function useCountdown(endsAt: string | null, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active || !endsAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active, endsAt]);
  return endsAt ? countdownParts(endsAt, now) : null;
}
