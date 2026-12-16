// features/hero-slides/utils/form.ts
import { getImageUrl } from "@/lib/image";
import type { HeroSlide, HeroSlideDTO, HeroSlideFormValues } from "../types";

/** ISO string → `datetime-local` value in the admin's own time zone. */
export function isoToLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `datetime-local` value → ISO string, or null for "no limit". */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function slideToForm(slide: HeroSlide): HeroSlideFormValues {
  return {
    badgeIcon: slide.badge?.icon ?? "star",
    badgeLabel: slide.badge?.label ?? "",
    title: slide.title ?? "",
    highlight: slide.highlight ?? "",
    description: slide.description ?? "",
    ctaLabel: slide.cta?.label ?? "",
    ctaHref: slide.cta?.href ?? "",
    circleTop: slide.circleBadge?.top ?? "",
    circleMain: slide.circleBadge?.main ?? "",
    circleBottom: slide.circleBadge?.bottom ?? "",
    imageUrl: slide.image?.url ?? "",
    imageAlt: slide.image?.alt ?? "",
    order: String(slide.order ?? 0),
    active: slide.active,
    startsAt: isoToLocalInput(slide.startsAt),
    endsAt: isoToLocalInput(slide.endsAt),
  };
}

/** The JSON body the API expects (sent as the multipart `payload` field). */
export function formToPayload(form: HeroSlideFormValues) {
  const t = (s: string) => s.trim();
  return {
    badge: { icon: form.badgeIcon, label: t(form.badgeLabel) },
    title: t(form.title),
    highlight: t(form.highlight),
    description: t(form.description),
    cta: { label: t(form.ctaLabel), href: t(form.ctaHref) },
    circleBadge: { top: t(form.circleTop), main: t(form.circleMain), bottom: t(form.circleBottom) },
    image: { url: t(form.imageUrl), alt: t(form.imageAlt) },
    ...(t(form.order) ? { order: Number(t(form.order)) } : {}),
    active: form.active,
    startsAt: localInputToIso(form.startsAt),
    endsAt: localInputToIso(form.endsAt),
  };
}

/** What the live preview renders for the current form state. */
export function formToPreviewSlide(
  form: HeroSlideFormValues,
  stagedPreview?: string,
): HeroSlideDTO {
  const url = stagedPreview || (form.imageUrl.trim() ? getImageUrl(form.imageUrl.trim()) : "");
  return {
    _id: "preview",
    badge: { icon: form.badgeIcon, label: form.badgeLabel },
    title: form.title || "Titre du slide",
    highlight: form.highlight,
    description: form.description,
    cta: { label: form.ctaLabel, href: form.ctaHref },
    circleBadge: { top: form.circleTop, main: form.circleMain, bottom: form.circleBottom },
    image: { url: url || "/og-default.jpg", alt: form.imageAlt },
  };
}

export type ScheduleState = "live" | "scheduled" | "expired" | "inactive";

export function scheduleState(slide: HeroSlide, now = Date.now()): ScheduleState {
  if (!slide.active) return "inactive";
  if (slide.startsAt && new Date(slide.startsAt).getTime() > now) return "scheduled";
  if (slide.endsAt && new Date(slide.endsAt).getTime() <= now) return "expired";
  return "live";
}
