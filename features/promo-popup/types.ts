// features/promo-popup/types.ts

export type PromoPopupAdminProduct = {
  _id: string;
  name: { fr: string; en?: string };
  slug: { fr: string; en?: string };
  images: string[];
  price: number;
  finalPrice?: number;
  quantity?: number;
  status?: string;
};

/** GET /promo-popup/admin and PUT /promo-popup response. */
export type PromoPopupSettings = {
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
  startsAt: string | null;
  endsAt: string | null;
  showCountdown: boolean;
  updatedAt: string | null;
  limits: Record<string, number>;
};

/** PUT /promo-popup body: products are ids. */
export type PromoPopupPayload = Omit<PromoPopupSettings, "products" | "updatedAt" | "limits"> & {
  products: string[];
};
