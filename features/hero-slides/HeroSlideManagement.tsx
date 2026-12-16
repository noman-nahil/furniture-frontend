// features/hero-slides/HeroSlideManagement.tsx
"use client";

import { useCallback, useMemo, useState } from "react";
import { ROLE_PERMISSIONS } from "./constants";
import {
  useDeleteHeroSlide,
  useHeroSlidesQuery,
  useReorderHeroSlides,
  useToggleHeroSlide,
} from "./hooks/useHeroSlides";
import { useHeroSlideForm } from "./hooks/useHeroSlideForm";
import { HeroSlideTable } from "./components/HeroSlideTable";
import { HeroSlideForm } from "./components/HeroSlideForm";
import { HeroSlidePreview } from "./components/HeroSlidePreview";
import { formToPreviewSlide } from "./utils/form";
import type { HeroSlide, HeroSlideManagementRole } from "./types";

export function HeroSlideManagement({ role = "admin" }: { role?: HeroSlideManagementRole }) {
  const permissions = ROLE_PERMISSIONS[role];
  const { data, isLoading } = useHeroSlidesQuery();
  const formState = useHeroSlideForm();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const deleteSlide = useDeleteHeroSlide();
  const toggleSlide = useToggleHeroSlide();
  const reorderSlides = useReorderHeroSlides();

  const slides = useMemo(() => data?.data ?? [], [data]);

  const handleMove = useCallback(
    (slide: HeroSlide, direction: -1 | 1) => {
      const index = slides.findIndex((s) => s._id === slide._id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= slides.length) return;
      const next = [...slides];
      [next[index], next[target]] = [next[target], next[index]];
      // Compact positions so order stays gap-free.
      reorderSlides.mutate(next.map((s, order) => ({ id: s._id, order })));
    },
    [slides, reorderSlides],
  );

  const pendingDelete =
    permissions.canDelete && confirmDeleteId
      ? slides.find((s) => s._id === confirmDeleteId) ?? null
      : null;

  const previewSlide = formToPreviewSlide(formState.form, formState.imageUploader.staged?.preview);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-50">Hero slides</h2>
          <p className="text-xs text-slate-400">
            {data?.counts.total
              ? `${data.counts.total} slide${data.counts.total === 1 ? "" : "s"} · ${data.counts.active} active`
              : "The big carousel at the top of the home page."}
          </p>
        </div>
        <button
          type="button"
          onClick={formState.resetForm}
          className="shrink-0 rounded-lg bg-slate-50 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-white"
        >
          New slide
        </button>
      </div>

      <HeroSlideTable
        slides={slides}
        loading={isLoading}
        editingId={formState.editingId}
        onEdit={formState.startEdit}
        onDelete={setConfirmDeleteId}
        onToggleActive={(slide) => toggleSlide.mutate({ id: slide._id, active: !slide.active })}
        onMove={handleMove}
        canDelete={permissions.canDelete}
        reordering={reorderSlides.isPending}
        togglingId={toggleSlide.isPending ? toggleSlide.variables?.id ?? null : null}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <HeroSlideForm formState={formState} />
        <div className="xl:sticky xl:top-4 xl:self-start">
          <HeroSlidePreview slide={previewSlide} />
        </div>
      </div>

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-hero-slide-title"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="delete-hero-slide-title" className="text-sm font-semibold text-slate-50">
              Delete slide
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              Delete &ldquo;{pendingDelete.title}&rdquo;? An uploaded photo is removed from storage too.
              This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSlide.isPending}
                onClick={() =>
                  deleteSlide.mutate(pendingDelete._id, {
                    onSettled: () => setConfirmDeleteId(null),
                    onSuccess: () => {
                      if (formState.editingId === pendingDelete._id) formState.resetForm();
                    },
                  })
                }
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60"
              >
                {deleteSlide.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
