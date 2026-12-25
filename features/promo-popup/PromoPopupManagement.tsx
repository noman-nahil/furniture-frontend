// features/promo-popup/PromoPopupManagement.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, Loader2, Plus, X } from "lucide-react";
import { getImageUrl } from "@/lib/image";
import { formatCurrency } from "@/lib/formatCurrency";
import { getFinalPrice } from "@/lib/productPrice";
import { toPromoPopupData } from "@/lib/promoPopupData";
import { PromoPopupCard } from "@/components/promo/PromoPopupCard";
import { useCountdown } from "@/components/promo/useCountdown";
import { ProductPickerDialog } from "@/features/homepage-sections/components/ProductPickerDialog";
import type { SectionProduct } from "@/features/homepage-sections/types";
import { isoToLocalInput, localInputToIso } from "@/features/hero-slides/utils/form";
import { PROMO_POPUP_QUERY_KEY, promoPopupApi } from "./promoPopupApi";
import type { PromoPopupAdminProduct, PromoPopupSettings } from "./types";

const MAX_PRODUCTS = 3;

type FormState = {
  enabled: boolean;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  description: string;
  products: PromoPopupAdminProduct[];
  ctaLabel: string;
  ctaHref: string;
  phone: string;
  startsAt: string;
  endsAt: string;
  showCountdown: boolean;
};

const TEXT_LIMITS: Record<string, number> = {
  badge: 40,
  title: 60,
  highlight: 16,
  subtitle: 90,
  description: 300,
  ctaLabel: 40,
  ctaHref: 500,
  phone: 30,
};

function toForm(s: PromoPopupSettings): FormState {
  return {
    enabled: s.enabled,
    badge: s.badge,
    title: s.title,
    highlight: s.highlight,
    subtitle: s.subtitle,
    description: s.description,
    products: s.products,
    ctaLabel: s.ctaLabel,
    ctaHref: s.ctaHref,
    phone: s.phone,
    startsAt: isoToLocalInput(s.startsAt),
    endsAt: isoToLocalInput(s.endsAt),
    showCountdown: s.showCountdown,
  };
}

function fromPicker(p: SectionProduct): PromoPopupAdminProduct {
  return {
    _id: p._id,
    name: { fr: p.name?.fr ?? "", en: p.name?.en },
    slug: { fr: p.slug?.fr ?? "", en: p.slug?.en },
    images: p.images ?? [],
    price: p.price,
    // Shown until the save returns the server's price.
    finalPrice: getFinalPrice(p),
    quantity: p.quantity,
    status: p.status,
  };
}

function toPicker(p: PromoPopupAdminProduct): SectionProduct {
  return {
    _id: p._id,
    name: p.name,
    slug: p.slug,
    images: p.images,
    price: p.price,
    quantity: p.quantity,
    status: p.status,
  } as SectionProduct;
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
  const [pickerOpen, setPickerOpen] = useState(false);
  // Page-load time for the status pill; impure calls stay out of render.
  const [loadedAt] = useState(() => Date.now());

  // Seed (and reseed after a save) from the server copy.
  useEffect(() => {
    if (data) setForm(toForm(data));
  }, [data]);

  const save = useMutation({
    mutationFn: (f: FormState) =>
      promoPopupApi.save({
        enabled: f.enabled,
        badge: f.badge,
        title: f.title,
        highlight: f.highlight,
        subtitle: f.subtitle,
        description: f.description,
        products: f.products.map((p) => p._id),
        ctaLabel: f.ctaLabel,
        ctaHref: f.ctaHref,
        phone: f.phone,
        startsAt: localInputToIso(f.startsAt),
        endsAt: localInputToIso(f.endsAt),
        showCountdown: f.showCountdown,
      }),
    onSuccess: (saved) => {
      qc.setQueryData(PROMO_POPUP_QUERY_KEY, saved);
      void promoPopupApi.revalidateStorefront();
      toast.success(saved.enabled ? "Offer popup saved and published." : "Offer popup saved (off).");
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not save the offer popup."),
  });

  const preview = useMemo(() => {
    if (!form) return null;
    return toPromoPopupData({
      version: "preview",
      badge: form.badge,
      title: form.title || "Titre de l’offre",
      highlight: form.highlight,
      subtitle: form.subtitle,
      description: form.description,
      products: form.products.map((p) => ({ ...p, finalPrice: p.finalPrice ?? p.price })),
      ctaLabel: form.ctaLabel,
      ctaHref: form.ctaHref,
      phone: form.phone,
      endsAt: localInputToIso(form.endsAt),
      showCountdown: form.showCountdown,
    });
  }, [form]);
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
  const text = (key: keyof typeof TEXT_LIMITS) => ({
    value: form[key as keyof FormState] as string,
    maxLength: TEXT_LIMITS[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(key as keyof FormState, e.target.value as never),
    className: inputClass,
  });

  function move(index: number, direction: -1 | 1) {
    if (!form) return;
    const target = index + direction;
    if (target < 0 || target >= form.products.length) return;
    const next = [...form.products];
    [next[index], next[target]] = [next[target], next[index]];
    set("products", next);
  }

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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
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
                Needs a title and at least one product.
              </span>
            </span>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => set("enabled", e.target.checked)}
              className="h-5 w-5 accent-amber-400"
            />
          </label>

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
              placeholder="Profitez de nos prix du Nouvel An sur les matelas Letta et Prime Sleep…"
            />
          </Field>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">
                Products on offer ({form.products.length}/{MAX_PRODUCTS})
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden /> Choose products
              </button>
            </div>
            {form.products.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-700 px-3 py-4 text-center text-xs text-slate-500">
                No products yet. Their photos and prices are shown in the popup.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {form.products.map((p, i) => {
                  const final = p.finalPrice ?? p.price;
                  const hidden = p.status && p.status !== "active";
                  return (
                    <li
                      key={p._id}
                      className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-2"
                    >
                      <img
                        src={getImageUrl(p.images?.[0])}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-md border border-slate-700 bg-white object-contain"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs text-slate-100">
                          {p.name.fr || p.name.en}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {final < p.price ? (
                            <>
                              <span className="line-through">{formatCurrency(p.price)}</span>{" "}
                              → <span className="text-amber-300">{formatCurrency(final)}</span>
                            </>
                          ) : (
                            formatCurrency(p.price)
                          )}
                          {hidden ? (
                            <span className="ml-2 text-amber-400">({p.status}, hidden)</span>
                          ) : null}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => move(i, -1)}
                        disabled={i === 0}
                        aria-label="Move up"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i, 1)}
                        disabled={i === form.products.length - 1}
                        aria-label="Move down"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          set(
                            "products",
                            form.products.filter((x) => x._id !== p._id),
                          )
                        }
                        aria-label="Remove"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-1.5 text-[11px] text-slate-500">
              The first product gets the big photo. To show a crossed-out price, give the product a
              discount on its product page. New prices appear after saving.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button text">
              <input {...text("ctaLabel")} placeholder="Voir tous les matelas" />
            </Field>
            <Field label="Button link" hint="A shop page, e.g. /category/matelas">
              <input {...text("ctaHref")} placeholder="/category/matelas" />
            </Field>
          </div>
          <Field label="Phone number" hint="Leave empty to hide the call button">
            <input {...text("phone")} placeholder="06 17 17 52 42" />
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
              onClick={() => data && setForm(toForm(data))}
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
              Choose at least one product to see the preview.
            </p>
          )}
        </div>
      </div>

      {pickerOpen ? (
        <ProductPickerDialog
          selected={form.products.map(toPicker)}
          max={MAX_PRODUCTS}
          onCancel={() => setPickerOpen(false)}
          onConfirm={(picked) => {
            const known = new Map(form.products.map((p) => [p._id, p]));
            set(
              "products",
              picked.map((p) => known.get(p._id) ?? fromPicker(p)),
            );
            setPickerOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
