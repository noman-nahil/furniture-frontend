// features/promo-popup/types.ts

/** The product the poster links to (only its link is used). */
export type PromoPopupLinkedProduct = {
  _id: string;
  name: { fr: string; en?: string };
  slug: { fr: string; en?: string };
  images: string[];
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
  /** R2 key or URL of the uploaded photo, "" when none. */
  image: string;
  imageAlt: string;
  offerName: string;
  price: number | null;
  oldPrice: number | null;
  product: PromoPopupLinkedProduct | null;
  ctaLabel: string;
  ctaHref: string;
  phone: string;
  startsAt: string | null;
  endsAt: string | null;
  showCountdown: boolean;
  updatedAt: string | null;
  limits: Record<string, number>;
};

/** PUT /promo-popup `payload`: the product is an id; the photo travels as a file. */
export type PromoPopupPayload = Omit<
  PromoPopupSettings,
  "product" | "image" | "updatedAt" | "limits"
> & {
  product: string | null;
  removeImage: boolean;
};
