// features/hero-slides/hooks/useHeroSlides.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { heroSlidesApi } from "../api/heroSlidesApi";
import { HERO_SLIDES_QUERY_KEY } from "../constants";

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}

export function useHeroSlidesQuery() {
  return useQuery({
    queryKey: HERO_SLIDES_QUERY_KEY,
    queryFn: () => heroSlidesApi.list(),
    staleTime: 30_000,
  });
}

/** Refresh the admin list and the storefront cache after any write. */
export function useAfterHeroSlideWrite() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: HERO_SLIDES_QUERY_KEY });
    void heroSlidesApi.revalidateStorefront();
  };
}

export function useDeleteHeroSlide() {
  const afterWrite = useAfterHeroSlideWrite();
  return useMutation({
    mutationFn: (id: string) => heroSlidesApi.delete(id),
    onSuccess: () => {
      afterWrite();
      toast.success("Slide deleted.");
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to delete slide.")),
  });
}

export function useToggleHeroSlide() {
  const afterWrite = useAfterHeroSlideWrite();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      heroSlidesApi.setActive(id, active),
    onSuccess: (slide) => {
      afterWrite();
      toast.success(slide.active ? "Slide enabled." : "Slide disabled.");
    },
    onError: (err) => toast.error(errorMessage(err, "Failed to update slide.")),
  });
}

export function useReorderHeroSlides() {
  const afterWrite = useAfterHeroSlideWrite();
  return useMutation({
    mutationFn: (items: { id: string; order: number }[]) => heroSlidesApi.reorder(items),
    onSuccess: afterWrite,
    onError: (err) => toast.error(errorMessage(err, "Failed to reorder slides.")),
  });
}
