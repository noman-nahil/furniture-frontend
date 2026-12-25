import { describe, expect, it } from "vitest";
import { toPromoPopupData } from "./promoPopupData";

const base = {
  version: "abc",
  title: "Bonne Année",
  highlight: "2027",
  offer: {
    name: "Matelas Letta",
    image: "https://cdn.example.com/promo-popup/poster.jpg",
    imageAlt: "",
    price: 499,
    oldPrice: 799,
    productSlug: "matelas-letta",
  },
  ctaLabel: "Voir tous les matelas",
  ctaHref: "/category/lits",
  phone: "07 53 30 51 09",
  endsAt: "2027-01-31T22:59:00.000Z",
  showCountdown: true,
};

describe("toPromoPopupData", () => {
  it("maps the popup and its own offer", () => {
    const data = toPromoPopupData(base);
    expect(data?.offer).toEqual({
      name: "Matelas Letta",
      imageUrl: "https://cdn.example.com/promo-popup/poster.jpg",
      imageAlt: "Matelas Letta",
      price: 499,
      oldPrice: 799,
      href: "/products/matelas-letta",
    });
    expect(data?.cta).toEqual({ label: "Voir tous les matelas", href: "/category/lits" });
    expect(data?.showCountdown).toBe(true);
  });

  it("keeps a local preview image and drops an old price that is not higher", () => {
    const data = toPromoPopupData({
      ...base,
      offer: { ...base.offer, image: "blob:http://localhost/1", oldPrice: 400, productSlug: "" },
    });
    expect(data?.offer.imageUrl).toBe("blob:http://localhost/1");
    expect(data?.offer.oldPrice).toBeNull();
    expect(data?.offer.href).toBeNull();
  });

  it("returns null without a title or a photo", () => {
    expect(toPromoPopupData(null)).toBeNull();
    expect(toPromoPopupData({ ...base, title: "" })).toBeNull();
    expect(toPromoPopupData({ ...base, offer: { ...base.offer, image: "" } })).toBeNull();
  });

  it("drops a half-set button and a countdown without an end date", () => {
    const data = toPromoPopupData({ ...base, ctaHref: "", endsAt: null });
    expect(data?.cta).toBeNull();
    expect(data?.showCountdown).toBe(false);
  });
});
