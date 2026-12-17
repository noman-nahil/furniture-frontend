"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Phone,
  Star,
  Tag,
  Truck,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { isOptimizableImage } from "@/lib/image";
import { isInternalHref, isSafeHref } from "@/features/hero-slides/utils/href";
import type { HeroBadgeIcon, HeroSlideDTO } from "@/features/hero-slides/types";
import styles from "./HeroSlideCarousel.module.css";

const BADGE_ICONS: Record<HeroBadgeIcon, LucideIcon> = {
  star: Star,
  truck: Truck,
  card: CreditCard,
  tag: Tag,
};

const SWIPE_MIN_PX = 50;

// ─── prefers-reduced-motion, read without a setState-in-effect ──────────

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
// Server render: no autoplay timers run there anyway.
const getServerReducedMotion = () => false;

function cx(...names: (string | false | undefined)[]) {
  return names.filter(Boolean).join(" ");
}

export type HeroPhone = { display: string; href: string };

type HeroSlideCarouselProps = {
  slides: readonly HeroSlideDTO[];
  /** Secondary outlined button, e.g. { display: "+33 7 53 30 51 09", href: "tel:+33753305109" }. */
  phone?: HeroPhone;
  /** Autoplay delay in ms; 0 turns autoplay off. */
  intervalMs?: number;
  ariaLabel?: string;
};

/**
 * Home page hero: database-driven slides with a green text panel on the
 * left and the photo on the right (photo on top on narrow screens).
 *
 * - Cross-fade; autoplay pauses on hover / focus and is off for
 *   prefers-reduced-motion.
 * - Inactive slides are `inert`, so only the visible slide's links can be
 *   focused or read.
 * - Layout uses container queries, so the admin live preview renders the
 *   real desktop or mobile layout at whatever width it is given.
 */
export default function HeroSlideCarousel({
  slides,
  phone,
  intervalMs = 10_000,
  ariaLabel = "Offres du moment",
}: HeroSlideCarouselProps) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );

  // Clamp in case the slide list shrinks (e.g. the admin preview).
  const active = count > 0 ? Math.min(index, count - 1) : 0;

  const go = useCallback(
    (next: number) => {
      if (count > 0) setIndex(((next % count) + count) % count);
    },
    [count],
  );

  const autoplay = intervalMs > 0 && count > 1 && !reducedMotion;
  const paused = hovered || focusWithin;

  useEffect(() => {
    if (!autoplay || paused) return;
    const timer = window.setTimeout(() => go(active + 1), intervalMs);
    return () => window.clearTimeout(timer);
  }, [autoplay, paused, active, intervalMs, go]);

  if (count === 0) return null;

  // Mouse only: a tap on a touch screen fires pointerenter and would
  // otherwise stop autoplay for good.
  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType === "mouse") setHovered(true);
  };
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") setHovered(false);
  };

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (count < 2) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    }
  };

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    const t = e.changedTouches[0];
    if (!start || !t || count < 2) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // Horizontal swipes only — a vertical scroll must never change slides.
    if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
      go(active + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <div className={styles.root}>
      <section
        className={styles.hero}
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={() => setFocusWithin(true)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Controls come first in reading order (WAI-ARIA carousel pattern). */}
        {count > 1 && (
          <>
            <button
              type="button"
              className={cx(styles.arrow, styles.prev)}
              onClick={() => go(active - 1)}
              aria-label="Diapositive précédente"
            >
              <ChevronLeft aria-hidden strokeWidth={2.5} />
            </button>
            <button
              type="button"
              className={cx(styles.arrow, styles.next)}
              onClick={() => go(active + 1)}
              aria-label="Diapositive suivante"
            >
              <ChevronRight aria-hidden strokeWidth={2.5} />
            </button>
            <div className={styles.dots} role="group" aria-label="Choisir une diapositive">
              {slides.map((slide, i) => (
                <button
                  key={slide._id || i}
                  type="button"
                  className={cx(styles.dot, i === active && styles.dotActive)}
                  onClick={() => go(i)}
                  aria-label={`Diapositive ${i + 1} sur ${count} : ${slide.title}`}
                  aria-current={i === active ? "true" : undefined}
                />
              ))}
            </div>
          </>
        )}

        {/* Announce slide changes only while autoplay isn't driving them. */}
        <div className={styles.slides} aria-live={autoplay && !paused ? "off" : "polite"}>
          {slides.map((slide, i) => (
            <Slide
              key={slide._id || i}
              slide={slide}
              position={i}
              count={count}
              isActive={i === active}
              phone={phone}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function Slide({
  slide,
  position,
  count,
  isActive,
  phone,
}: {
  slide: HeroSlideDTO;
  position: number;
  count: number;
  isActive: boolean;
  phone?: HeroPhone;
}) {
  const BadgeIcon = BADGE_ICONS[slide.badge?.icon ?? "star"] ?? Star;
  const ctaHref = slide.cta?.href;
  const ctaLabel = slide.cta?.label;
  const showCta = Boolean(ctaLabel) && isSafeHref(ctaHref);
  const circle = slide.circleBadge;

  const ctaContent = (
    <>
      <span className={styles.btnLabel}>{ctaLabel}</span>
      <ArrowRight aria-hidden className={styles.btnIcon} />
    </>
  );

  return (
    <div
      className={cx(styles.slide, isActive && styles.active)}
      role="group"
      aria-roledescription="slide"
      aria-label={`${position + 1} sur ${count}`}
      aria-hidden={!isActive}
      inert={!isActive}
    >
      <div className={styles.photo}>
        <Image
          src={slide.image.url}
          // Admin alt text first; the slide title is a better fallback than none.
          alt={slide.image.alt || slide.title}
          fill
          // Photo fills the right ~70% on desktop, full width on mobile.
          sizes="(max-width: 768px) 100vw, 70vw"
          priority={position === 0}
          unoptimized={!isOptimizableImage(slide.image.url)}
          className={styles.img}
        />
        {circle?.main && (
          <p className={styles.circle}>
            {circle.top && <span className={styles.circleSmall}>{circle.top}</span>}
            <span className={styles.circleMain}>{circle.main}</span>
            {circle.bottom && <span className={styles.circleSmall}>{circle.bottom}</span>}
          </p>
        )}
      </div>

      <div className={styles.panel}>
        <div className={styles.content}>
          {slide.badge?.label && (
            <p className={styles.pill}>
              <BadgeIcon aria-hidden className={styles.pillIcon} />
              <span>{slide.badge.label}</span>
            </p>
          )}

          {/* Not a heading: slide text is promotional, the page H1 sits below. */}
          <p className={styles.title}>
            {slide.title}
            {slide.highlight && <span className={styles.highlight}> {slide.highlight}</span>}
          </p>

          <span className={styles.rule} aria-hidden />

          {slide.description && <p className={styles.desc}>{slide.description}</p>}

          {(showCta || phone) && (
            <div className={styles.actions}>
              {showCta &&
                (isInternalHref(ctaHref!) ? (
                  <Link href={ctaHref!} className={cx(styles.btn, styles.btnPrimary)}>
                    {ctaContent}
                  </Link>
                ) : (
                  <a href={ctaHref} className={cx(styles.btn, styles.btnPrimary)}>
                    {ctaContent}
                  </a>
                ))}
              {phone && (
                <a
                  href={phone.href}
                  className={cx(styles.btn, styles.btnGhost)}
                  aria-label={`Appeler le ${phone.display}`}
                >
                  <Phone aria-hidden className={cx(styles.btnIcon, styles.phoneIcon)} />
                  <span className={styles.btnLabel}>{phone.display}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Same footprint as the carousel, so streaming it in causes no layout shift. */
export function HeroSlideSkeleton() {
  return (
    <div className={styles.root} aria-hidden>
      <div className={cx(styles.hero, styles.skeleton)}>
        <div className={styles.panel} />
      </div>
    </div>
  );
}
