// features/hero-slides/components/HeroSlidePreview.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import HeroSlideCarousel from "@/components/banner/HeroSlideCarousel";
import { HERO_PHONE } from "../constants";
import type { HeroSlideDTO } from "../types";

const DEVICES = {
  desktop: { width: 1920, label: "Desktop", Icon: Monitor },
  mobile: { width: 390, label: "Mobile", Icon: Smartphone },
} as const;

type Device = keyof typeof DEVICES;

/**
 * Renders the real storefront carousel at a real device width (1920 or 390
 * CSS px) and scales it down to fit the panel. The carousel's breakpoints
 * are container queries, so what's shown is the exact production layout.
 */
export function HeroSlidePreview({ slide }: { slide: HeroSlideDTO }) {
  const [device, setDevice] = useState<Device>("desktop");
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [stageHeight, setStageHeight] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return;
    const observer = new ResizeObserver(() => {
      setFrameWidth(frame.clientWidth);
      setStageHeight(stage.offsetHeight);
    });
    observer.observe(frame);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const designWidth = DEVICES[device].width;
  // Mobile is shown at up to 60% scale so it doesn't fill the whole panel.
  const maxScale = device === "mobile" ? 0.6 : 1;
  const scale = frameWidth ? Math.min(maxScale, frameWidth / designWidth) : 0;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-200">Live preview</p>
        <div className="flex gap-1" role="group" aria-label="Preview size">
          {(Object.keys(DEVICES) as Device[]).map((key) => {
            const { label, Icon } = DEVICES[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setDevice(key)}
                aria-pressed={device === key}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] ${
                  device === key
                    ? "border-slate-300 bg-slate-100 text-slate-900"
                    : "border-slate-700 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={frameRef}
        className="relative w-full overflow-hidden rounded-lg bg-slate-900"
        style={{ height: stageHeight * scale || 200 }}
        // Links inside the preview must not navigate away from the form.
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest("a")) e.preventDefault();
        }}
      >
        <div
          ref={stageRef}
          className="absolute left-1/2 top-0 origin-top"
          style={{
            width: designWidth,
            transform: `translateX(-50%) scale(${scale})`,
            visibility: scale ? "visible" : "hidden",
          }}
        >
          <HeroSlideCarousel
            slides={[slide]}
            phone={HERO_PHONE}
            intervalMs={0}
            ariaLabel="Aperçu du slide"
          />
        </div>
      </div>
      <p className="mt-2 text-[10px] text-slate-500">
        Shown at {designWidth}px wide. The photo fills the right 70% on desktop
        (about 1340×660): a landscape image of about 2000×1000 (2:1) is shown almost
        untrimmed.
      </p>
    </div>
  );
}
