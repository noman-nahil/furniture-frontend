// features/hero-slides/components/HeroSlideTable.tsx
"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { getImageUrl } from "@/lib/image";
import { scheduleState, type ScheduleState } from "../utils/form";
import type { HeroSlide } from "../types";

const STATE_META: Record<ScheduleState, { label: string; badge: string; dot: string }> = {
  live: { label: "Live", badge: "bg-emerald-500/10 text-emerald-400", dot: "bg-emerald-400" },
  scheduled: { label: "Scheduled", badge: "bg-sky-500/10 text-sky-400", dot: "bg-sky-400" },
  expired: { label: "Ended", badge: "bg-amber-500/10 text-amber-400", dot: "bg-amber-400" },
  inactive: { label: "Inactive", badge: "bg-slate-500/10 text-slate-400", dot: "bg-slate-400" },
};

const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

function scheduleText(slide: HeroSlide): string {
  const from = slide.startsAt ? dateFmt.format(new Date(slide.startsAt)) : null;
  const to = slide.endsAt ? dateFmt.format(new Date(slide.endsAt)) : null;
  if (from && to) return `${from} → ${to}`;
  if (from) return `From ${from}`;
  if (to) return `Until ${to}`;
  return "Always";
}

type HeroSlideTableProps = {
  slides: HeroSlide[];
  loading: boolean;
  editingId: string | null;
  onEdit: (slide: HeroSlide) => void;
  onDelete: (id: string) => void;
  onToggleActive: (slide: HeroSlide) => void;
  onMove: (slide: HeroSlide, direction: -1 | 1) => void;
  canDelete: boolean;
  reordering: boolean;
  togglingId: string | null;
};

export function HeroSlideTable({
  slides,
  loading,
  editingId,
  onEdit,
  onDelete,
  onToggleActive,
  onMove,
  canDelete,
  reordering,
  togglingId,
}: HeroSlideTableProps) {
  const lastIndex = slides.length - 1;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-300">All slides</p>
        {loading && <p className="text-xs text-slate-500">Loading…</p>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-900/80 text-slate-400">
            <tr>
              <th className="px-4 py-2 font-medium">Order</th>
              <th className="px-4 py-2 font-medium">Photo</th>
              <th className="px-4 py-2 font-medium">Title</th>
              <th className="px-4 py-2 font-medium">Schedule</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {slides.length === 0 && !loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  No slides yet. The home page hero stays hidden until one is live.
                </td>
              </tr>
            ) : (
              slides.map((slide, index) => {
                const state = STATE_META[scheduleState(slide)];
                return (
                  <tr
                    key={slide._id}
                    className={`border-t border-slate-800/80 hover:bg-slate-900/60 ${
                      editingId === slide._id ? "bg-slate-900/80" : ""
                    }`}
                  >
                    <td className="px-4 py-2 align-middle">
                      <div className="flex items-center gap-2">
                        <span className="w-6 font-mono text-[11px] text-slate-500">{slide.order}</span>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() => onMove(slide, -1)}
                            disabled={reordering || index === 0}
                            className="rounded border border-slate-700 p-0.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                            aria-label={`Move ${slide.title} up`}
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMove(slide, 1)}
                            disabled={reordering || index === lastIndex}
                            className="rounded border border-slate-700 p-0.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                            aria-label={`Move ${slide.title} down`}
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2 align-middle">
                      {/* eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail */}
                      <img
                        src={getImageUrl(slide.image?.url)}
                        alt=""
                        className="h-10 w-20 rounded-md border border-slate-700 bg-slate-950/60 object-cover"
                      />
                    </td>
                    <td className="px-4 py-2 align-middle">
                      <span className="text-slate-50">{slide.title}</span>
                      {slide.highlight && <span className="ml-1 text-amber-300">{slide.highlight}</span>}
                      {slide.badge?.label && (
                        <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                          {slide.badge.label}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 align-middle text-slate-400">
                      {scheduleText(slide)}
                    </td>
                    <td className="px-4 py-2 align-middle">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${state.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${state.dot}`} aria-hidden />
                        {state.label}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right align-middle">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleActive(slide)}
                          disabled={togglingId === slide._id}
                          className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                        >
                          {slide.active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(slide)}
                          className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                        >
                          Edit
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(slide._id)}
                            className="rounded-md border border-red-600/70 px-2 py-1 text-[11px] text-red-300 hover:bg-red-950"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
