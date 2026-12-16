// features/hero-slides/hooks/useHeroSlideForm.ts
"use client";

import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { useBannerImageUploader } from "@/features/banners/hooks/useBannerImageUploader";
import { heroSlidesApi } from "../api/heroSlidesApi";
import { EMPTY_FORM } from "../constants";
import { isSafeHref } from "../utils/href";
import { formToPayload, slideToForm } from "../utils/form";
import { useAfterHeroSlideWrite } from "./useHeroSlides";
import type { HeroSlide, HeroSlideFormValues } from "../types";

/** Quick client checks; the API re-validates everything. */
function validate(form: HeroSlideFormValues, hasFile: boolean): string | null {
  if (!form.title.trim()) return "Title is required.";
  if (!form.imageAlt.trim()) return "Image alt text is required.";
  if (!hasFile && !form.imageUrl.trim()) return "Upload an image or enter an image URL.";
  const href = form.ctaHref.trim();
  if (Boolean(form.ctaLabel.trim()) !== Boolean(href)) {
    return "Button label and link must both be filled in, or both left empty.";
  }
  if (href && !isSafeHref(href)) {
    return "Button link must be a site path such as /promotions, or an https:// URL.";
  }
  if ((form.circleTop.trim() || form.circleBottom.trim()) && !form.circleMain.trim()) {
    return "Round badge main text is required when the badge is used.";
  }
  if (form.startsAt && form.endsAt && new Date(form.endsAt) <= new Date(form.startsAt)) {
    return "End date must be after the start date.";
  }
  return null;
}

export function useHeroSlideForm() {
  const afterWrite = useAfterHeroSlideWrite();
  const imageUploader = useBannerImageUploader();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<HeroSlideFormValues>({ ...EMPTY_FORM });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChange = useCallback(
    <K extends keyof HeroSlideFormValues>(field: K, value: HeroSlideFormValues[K]) => {
      setForm((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const { clear: clearImage } = imageUploader;

  const resetForm = useCallback(() => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setError(null);
    clearImage();
  }, [clearImage]);

  const startEdit = useCallback(
    (slide: HeroSlide) => {
      setEditingId(slide._id);
      setForm(slideToForm(slide));
      setError(null);
      clearImage();
    },
    [clearImage],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);

      if (imageUploader.hasError) {
        setError("Fix the image error before saving.");
        return;
      }
      const stagedFile = imageUploader.staged?.file;
      const problem = validate(form, Boolean(stagedFile));
      if (problem) {
        setError(problem);
        return;
      }

      const fd = new FormData();
      fd.append("payload", JSON.stringify(formToPayload(form)));
      if (stagedFile) fd.append("image", stagedFile);

      try {
        setSaving(true);
        if (editingId) {
          await heroSlidesApi.update(editingId, fd);
          toast.success("Slide updated.");
        } else {
          await heroSlidesApi.create(fd);
          toast.success("Slide created.");
        }
        afterWrite();
        resetForm();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save slide.");
      } finally {
        setSaving(false);
      }
    },
    [afterWrite, editingId, form, imageUploader, resetForm],
  );

  return {
    form,
    editingId,
    error,
    saving,
    imageUploader,
    handleChange,
    handleSubmit,
    resetForm,
    startEdit,
  };
}
