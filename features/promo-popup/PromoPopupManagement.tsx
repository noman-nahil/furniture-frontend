// features/promo-popup/PromoPopupManagement.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ImagePlus, Link2, Loader2, Trash2, X } from "lucide-react";
import { getImageUrl } from "@/lib/image";
import { toPromoPopupData } from "@/lib/promoPopupData";
import { PromoPopupCard } from "@/components/promo/PromoPopupCard";
import { useCountdown } from "@/components/promo/useCountdown";
import { ProductPickerDialog } from "@/features/homepage-sections/components/ProductPickerDialog";
import type { SectionProduct } from "@/features/homepage-sections/types";
import { isoToLocalInput, localInputToIso } from "@/features/hero-slides/utils/form";
import { PROMO_POPUP_QUERY_KEY, promoPopupApi } from "./promoPopupApi";
import type { PromoPopupLinkedProduct, PromoPopupSettings } from "./types";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type FormState = {
  enabled: boolean;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  description: string;
  offerName: string;
  price: string;
  oldPrice: string;
  imageAlt: string;
  product: PromoPopupLinkedProduct | null;
  ctaLabel: string;
  ctaHref: string;
  phone: string;
  startsAt: string;
  endsAt: string;
  showCountdown: boolean;
};

type TextKey =
  | "badge"
  | "title"
  | "highlight"
  | "subtitle"
  | "description"
  | "offerName"
  | "imageAlt"
  | "ctaLabel"
  | "ctaHref"
  | "phone";

const TEXT_LIMITS: Record<TextKey, number> = {
  badge: 40,
  title: 60,
  highlight: 16,
  subtitle: 90,
  description: 300,
  offerName: 80,
  imageAlt: 120,
  ctaLabel: 40,
  ctaHref: 500,
  phone: 30,
};

function priceToInput(value: number | null): string {
  return value == null ? "" : String(value).replace(".", ",");
}

/** "499,90" → 499.9; "" → null; anything else is sent as typed for the API to reject. */
function inputToPrice(value: string): number | string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed.replace(",", "."));
  return Number.isFinite(n) ? n : trimmed;
}

function toForm(s: PromoPopupSettings): FormState {
  return {
    enabled: s.enabled,
    badge: s.badge,
    title: s.title,
    highlight: s.highlight,
    subtitle: s.subtitle,
    description: s.description,
    offerName: s.offerName,
    price: priceToInput(s.price),
    oldPrice: priceToInput(s.oldPrice),
    imageAlt: s.imageAlt,
    product: s.product,
    ctaLabel: s.ctaLabel,
    ctaHref: s.ctaHref,
    phone: s.phone,
    startsAt: isoToLocalInput(s.startsAt),
    endsAt: isoToLocalInput(s.endsAt),
    showCountdown: s.showCountdown,
  };
}

function fromPicker(p: SectionProduct): PromoPopupLinkedProduct {
  return {
    _id: p._id,
    name: { fr: p.name?.fr ?? "", en: p.name?.en },
    slug: { fr: p.slug?.fr ?? "", en: p.slug?.en },
    images: p.images ?? [],
    status: p.status,
  };
}

function toPicker(p: PromoPopupLinkedProduct): SectionProduct {
  return { ...p, price: 0 } as SectionProduct;
}

/** Where the popup stands right now, from the saved settings. */
function liveStatus(s: PromoPopupSettings | undefined, now: number) {
  if (!s?.enabled) return { label: "Off", className: "bg-slate-500/10 text-slate-400" };
  if (s.startsAt && new Date(s.startsAt).getTime() > now) {
    return { label: "Scheduled", className: "bg-sky-500/10 text-sky-400" };
  }
  if (s.endsAt && new Date(s.endsAt).getTime() <= now) {
    return { label: "Ended", className: "bg-amber-500/10 text-amber-400" };
  }
  return { label: "Live on the website", className: "bg-emerald-500/10 text-emerald-400" };
}

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-slate-500";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-300">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function PromoPopupManagement() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: PROMO_POPUP_QUERY_KEY,
    queryFn: () => promoPopupApi.get(),
    staleTime: 30_000,
  });
  const [form, setForm] = useState<FormState | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Page-load time for the status pill; impure calls stay out of render.
  const [loadedAt] = useState(() => Date.now());

  // Seed (and reseed after a save) from the server copy.
  useEffect(() => {
    if (!data) return;
    setForm(toForm(data));
    setImageFile(null);
    setRemoveImage(false);
  }, [data]);

  // A local preview URL for a chosen file, released when replaced.
  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const save = useMutation({
    mutationFn: (f: FormState) =>
      promoPopupApi.save(
        {
          enabled: f.enabled,
          badge: f.badge,
          title: f.title,
          highlight: f.highlight,
          subtitle: f.subtitle,
          description: f.description,
          offerName: f.offerName,
          price: inputToPrice(f.price) as number | null,
          oldPrice: inputToPrice(f.oldPrice) as number | null,
          imageAlt: f.imageAlt,
          product: f.product?._id ?? null,
          ctaLabel: f.ctaLabel,
          ctaHref: f.ctaHref,
          phone: f.phone,
          startsAt: localInputToIso(f.startsAt),
          endsAt: localInputToIso(f.endsAt),
          showCountdown: f.showCountdown,
          removeImage,
        },
        imageFile,
      ),
    onSuccess: (saved) => {
      qc.setQueryData(PROMO_POPUP_QUERY_KEY, saved);
      void promoPopupApi.revalidateStorefront();
      toast.success(saved.enabled ? "Offer popup saved and published." : "Offer popup saved (off).");
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not save the offer popup."),
  });

  /** The photo the popup will show: new file, else saved photo, else the linked product's. */
  const effectiveImage = useMemo(() => {
    if (imagePreviewUrl) return imagePreviewUrl;
    if (!removeImage && data?.image) return data.image;
    return form?.product?.images?.[0] ?? "";
  }, [imagePreviewUrl, removeImage, data?.image, form?.product]);

  const preview = useMemo(() => {
    if (!form || !effectiveImage) return null;
    const price = inputToPrice(form.price);
    const oldPrice = inputToPrice(form.oldPrice);
    return toPromoPopupData({
      version: "preview",
      badge: form.badge,
      title: form.title || "Titre de l’offre",
      highlight: form.highlight,
      subtitle: form.subtitle,
      description: form.description,
      offer: {
        name: form.offerName || form.product?.name.fr || "",
        image: effectiveImage,
        imageAlt: form.imageAlt,
        price: typeof price === "number" ? price : null,
        oldPrice: typeof oldPrice === "number" ? oldPrice : null,
        productSlug: form.product?.slug.fr ?? "",
      },
      ctaLabel: form.ctaLabel,
      ctaHref: form.ctaHref,
      phone: form.phone,
      endsAt: localInputToIso(form.endsAt),
      showCountdown: form.showCountdown,
    });
  }, [form, effectiveImage]);
  const countdown = useCountdown(preview?.showCountdown ? preview.endsAt : null, true);

  if (isLoading || (!form && !error)) {
    return (
      <p className="flex items-center gap-2 py-10 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading offer popup…
      </p>
    );
  }
  if (error || !form) {
    return (
      <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
        {error instanceof Error ? error.message : "Could not load the offer popup."}
      </p>
    );
  }

  const status = liveStatus(data, loadedAt);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  const text = (key: TextKey) => ({
    value: form[key],
    maxLength: TEXT_LIMITS[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(key, e.target.value),
    className: inputClass,
  });

  function chooseFile(file: File | undefined) {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error("Use a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("The image must be 5 MB or smaller.");
      return;
    }
    setImageFile(file);
    setRemoveImage(false);
  }

  const hasSavedImage = Boolean(data?.image) && !removeImage;
  const photoSource = imageFile
    ? "New photo (saved when you press Save)"
    : hasSavedImage
      ? "Uploaded photo"
      : form.product?.images?.[0]
        ? "No photo uploaded: using the linked product’s photo"
        : "No photo yet";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Offer popup</h1>
          <p className="mt-1 text-sm text-slate-400">
            A poster shown on the home page at the start of every visit.
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${status.className}`}>
          {status.label}
        </span>
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <form
          className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/60 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          <label className="flex items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3">
            <span>
              <span className="block text-sm font-medium text-slate-100">Show on the website</span>
              <span className="block text-[11px] text-slate-500">
                Needs a title and a photo.
              </span>
            </span>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => set("enabled", e.target.checked)}
              className="h-5 w-5 accent-amber-400"
            />
          </label>

          {/* Offer: photo, name, price — the popup's own, independent of the product page. */}
          <fieldset className="space-y-4 rounded-lg border border-slate-800 p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-amber-300">
              The offer
            </legend>

            <div className="flex gap-4">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
                {effectiveImage ? (
                  <img
                    src={effectiveImage.startsWith("blob:") ? effectiveImage : getImageUrl(effectiveImage)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-[11px] text-slate-600">
                    No photo
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs text-slate-400">{photoSource}</p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden />
                    {hasSavedImage || imageFile ? "Replace photo" : "Upload photo"}
                    <input
                      type="file"
                      accept={IMAGE_TYPES.join(",")}
                      className="sr-only"
                      onChange={(e) => {
                        chooseFile(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {imageFile ? (
                    <button
                      type="button"
                      onClick={() => setImageFile(null)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden /> Cancel new photo
                    </button>
                  ) : hasSavedImage ? (
                    <button
                      type="button"
                      onClick={() => setRemoveImage(true)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove photo
                    </button>
                  ) : null}
                </div>
                <p className="text-[11px] text-slate-500">
                  JPEG, PNG or WebP, up to 5 MB. A portrait or square photo looks best.
                </p>
              </div>
            </div>

            <Field label="Product name shown" hint="E.g. Matelas Letta 160×200">
              <input {...text("offerName")} placeholder="Matelas Letta" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Offer price (€)" hint="Shown big, in gold">
                <input
                  value={form.price}
                  onChange={(e) => set("price", e.target.value)}
                  inputMode="decimal"
                  placeholder="499"
                  className={inputClass}
                />
              </Field>
              <Field label="Old price (€), optional" hint="Shown crossed out">
                <input
                  value={form.oldPrice}
                  onChange={(e) => set("oldPrice", e.target.value)}
                  inputMode="decimal"
                  placeholder="799"
                  className={inputClass}
                />
              </Field>
            </div>
            <p className="text-[11px] text-slate-500">
              These prices are only for the popup. They do not change the product’s price in the shop
              or at checkout.
            </p>

            <div>
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Link to a product (optional)
              </span>
              {form.product ? (
                <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-2">
                  <img
                    src={getImageUrl(form.product.images?.[0])}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-md border border-slate-700 bg-white object-contain"
                  />
                  <span className="min-w-0 flex-1 truncate text-xs text-slate-100">
                    {form.product.name.fr || form.product.name.en}
                    {form.product.status && form.product.status !== "active" ? (
                      <span className="ml-2 text-amber-400">({form.product.status}: link hidden)</span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => set("product", null)}
                    aria-label="Remove link"
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden /> Choose a product
                </button>
              )}
              <span className="mt-1 block text-[11px] text-slate-500">
                Clicking the photo or “Voir le produit” opens this product’s page.
              </span>
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Badge" hint="Small label at the top">
              <input {...text("badge")} placeholder="Promotion du Nouvel An" />
            </Field>
            <Field label="Big gold text" hint="E.g. 2027 or −30 %">
              <input {...text("highlight")} placeholder="2027" />
            </Field>
          </div>
          <Field label="Title">
            <input {...text("title")} placeholder="Bonne Année" />
          </Field>
          <Field label="Subtitle">
            <input {...text("subtitle")} placeholder="Bien dormir commence maintenant" />
          </Field>
          <Field label="Text">
            <textarea
              {...text("description")}
              rows={3}
              placeholder="Profitez de notre prix du Nouvel An sur le matelas Letta…"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button text">
              <input {...text("ctaLabel")} placeholder="Voir tous les matelas" />
            </Field>
            <Field label="Button link" hint="A shop page, e.g. /category/lits">
              <input {...text("ctaHref")} placeholder="/category/lits" />
            </Field>
          </div>
          <Field label="Phone number" hint="Leave empty to hide the call button">
            <input {...text("phone")} placeholder="07 53 30 51 09" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts" hint="Empty = now">
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => set("startsAt", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Ends" hint="The popup disappears by itself after this">
              <input
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => set("endsAt", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.showCountdown}
              onChange={(e) => set("showCountdown", e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Show a countdown to the end date
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                if (!data) return;
                setForm(toForm(data));
                setImageFile(null);
                setRemoveImage(false);
              }}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={save.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
            >
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Save
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Preview</p>
          {preview ? (
            <div className="pointer-events-none select-none">
              <PromoPopupCard
                popup={preview}
                onClose={() => {}}
                countdown={countdown}
                dialog={false}
                titleId="promo-popup-preview-title"
              />
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">
              Upload a photo to see the preview.
            </p>
          )}
        </div>
      </div>

      {pickerOpen ? (
        <ProductPickerDialog
          selected={form.product ? [toPicker(form.product)] : []}
          max={1}
          onCancel={() => setPickerOpen(false)}
          onConfirm={(picked) => {
            const chosen = picked.at(-1);
            set("product", chosen ? fromPicker(chosen) : null);
            setPickerOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
