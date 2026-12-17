// features/hero-slides/components/HeroSlideForm.tsx
"use client";

import type { ReactNode } from "react";
import { BannerImageUploader } from "@/features/banners/components/BannerImageUploader";
import { BannerImagePicker } from "./BannerImagePicker";
import { BADGE_ICON_OPTIONS, FIELD_LIMITS } from "../constants";
import type { useHeroSlideForm } from "../hooks/useHeroSlideForm";
import type { HeroBadgeIcon, HeroSlideFormValues } from "../types";

const INPUT =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-50 outline-none placeholder:text-slate-600 focus:ring-1 focus:ring-slate-300";

type FormState = ReturnType<typeof useHeroSlideForm>;

function Field({
  id,
  label,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-200">
        {label} {optional && <span className="font-normal text-slate-500">(optional)</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[10px] text-slate-500">{hint}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-lg border border-slate-800 p-3">
      <legend className="px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function HeroSlideForm({ formState }: { formState: FormState }) {
  const { form, editingId, error, saving, imageUploader, handleChange, handleSubmit, resetForm } =
    formState;

  const text = (field: keyof HeroSlideFormValues, max: number, placeholder?: string) => ({
    id: `hero-${field}`,
    value: form[field] as string,
    maxLength: max,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      handleChange(field, e.target.value as never),
    className: INPUT,
  });

  return (
    <div className="h-fit rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-4">
      <p className="mb-1 text-xs font-medium text-slate-200">
        {editingId ? "Edit slide" : "Create slide"}
      </p>
      <p className="mb-3 text-[11px] text-slate-500">
        Live slides appear on the home page hero, lowest order first (max 8).
      </p>

      {error && (
        <p
          role="alert"
          className="mb-3 rounded-md border border-red-900/70 bg-red-950/40 px-3 py-2 text-xs text-red-400"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Section title="Photo">
          <BannerImageUploader
            staged={imageUploader.staged}
            removeExisting={false}
            existingImage={form.imageUrl || undefined}
            onFile={imageUploader.setFile}
            onClearStaged={imageUploader.clear}
            onMarkRemoveExisting={() => {}}
            onUndoRemoveExisting={() => {}}
            allowRemove={false}
            label="Upload hero slide photo"
          />
          <BannerImagePicker
            selected={imageUploader.staged ? "" : form.imageUrl}
            onPick={(banner) => {
              // A picked banner replaces any file staged for upload.
              imageUploader.clear();
              handleChange("imageUrl", banner.image);
              if (!form.imageAlt.trim() && banner.alt) handleChange("imageAlt", banner.alt);
            }}
          />
          <Field
            id="hero-imageUrl"
            label="…or image URL"
            optional
            hint="An https:// link or a site path like /banners/Banner-1.jpg. Filled in for you when you choose a banner; ignored when a file is uploaded."
          >
            <input {...text("imageUrl", FIELD_LIMITS.imageUrl, "https://…")} />
          </Field>
          <Field id="hero-imageAlt" label="Alt text" hint="Describe the photo for screen readers and SEO.">
            <input {...text("imageAlt", FIELD_LIMITS.imageAlt, "Salon avec canapé d'angle blanc")} required />
          </Field>
        </Section>

        <Section title="Text">
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
            <Field id="hero-badgeIcon" label="Badge icon">
              <select
                id="hero-badgeIcon"
                value={form.badgeIcon}
                onChange={(e) => handleChange("badgeIcon", e.target.value as HeroBadgeIcon)}
                className={INPUT}
              >
                {BADGE_ICON_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="hero-badgeLabel" label="Badge text" optional>
              <input {...text("badgeLabel", FIELD_LIMITS.badgeLabel, "Promotion du nouvel an")} />
            </Field>
          </div>
          <Field id="hero-title" label="Title">
            <input {...text("title", FIELD_LIMITS.title, "Bonne Année")} required />
          </Field>
          <Field id="hero-highlight" label="Highlight" optional hint="Large gold text under the title. For a dated message (e.g. a year), set an end date below so it stops showing on time.">
            <input {...text("highlight", FIELD_LIMITS.highlight, String(new Date().getFullYear()))} />
          </Field>
          <Field
            id="hero-description"
            label="Description"
            optional
            hint={`${form.description.length}/${FIELD_LIMITS.description} · shown on up to 3 lines on mobile.`}
          >
            <textarea {...text("description", FIELD_LIMITS.description)} rows={3} />
          </Field>
        </Section>

        <Section title="Button">
          <div className="grid grid-cols-2 gap-3">
            <Field id="hero-ctaLabel" label="Label" optional>
              <input {...text("ctaLabel", FIELD_LIMITS.ctaLabel, "Voir les promotions")} />
            </Field>
            <Field id="hero-ctaHref" label="Link" optional>
              <input {...text("ctaHref", FIELD_LIMITS.href, "/promotions")} />
            </Field>
          </div>
          <p className="text-[10px] text-slate-500">
            A site path (/category/canape) or an https:// URL. The phone button is added automatically.
          </p>
        </Section>

        <Section title="Round badge (optional)">
          <div className="grid grid-cols-3 gap-3">
            <Field id="hero-circleTop" label="Top">
              <input {...text("circleTop", FIELD_LIMITS.circleTop)} />
            </Field>
            <Field id="hero-circleMain" label="Main">
              <input {...text("circleMain", FIELD_LIMITS.circleMain, "3x 4x")} />
            </Field>
            <Field id="hero-circleBottom" label="Bottom">
              <input {...text("circleBottom", FIELD_LIMITS.circleBottom, "sans frais")} />
            </Field>
          </div>
        </Section>

        <Section title="Publishing">
          <div className="grid grid-cols-2 gap-3">
            <Field id="hero-startsAt" label="Starts" optional>
              <input
                id="hero-startsAt"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => handleChange("startsAt", e.target.value)}
                className={INPUT}
              />
            </Field>
            <Field id="hero-endsAt" label="Ends" optional>
              <input
                id="hero-endsAt"
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => handleChange("endsAt", e.target.value)}
                className={INPUT}
              />
            </Field>
            <Field id="hero-order" label="Order" optional>
              <input
                id="hero-order"
                type="number"
                min={0}
                max={9999}
                value={form.order}
                onChange={(e) => handleChange("order", e.target.value)}
                placeholder="Auto (last)"
                className={INPUT}
              />
            </Field>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => handleChange("active", e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Active
              </label>
            </div>
          </div>
          <p className="text-[10px] text-slate-500">
            Times are in your local time zone. The home page can take up to 5 minutes to pick
            up a scheduled start or end.
          </p>
        </Section>

        <div className="flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-900"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-white disabled:opacity-60"
          >
            {saving ? "Saving…" : editingId ? "Save changes" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
