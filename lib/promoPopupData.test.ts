import { describe, expect, it } from "vitest";
import { toPromoPopupData } from "./promoPopupData";

const product = {
  _id: "p1",
  name: { fr: "Matelas Letta" },
  slug: { fr: "matelas-letta" },
  images: ["products/letta.jpg"],
  price: 800,
  finalPrice: 600,
};

describe("toPromoPopupData", () => {
  it("maps the API popup", () => {
    const data = toPromoPopupData({
      version: "abc",
      title: "Bonne Année",
      highlight: "2027",
      products: [product, { name: { fr: "No slug" } }],
      ctaLabel: "Voir tous les matelas",
      ctaHref: "/category/matelas",
      phone: "06 17 17 52 42",
      endsAt: "2027-01-31T22:59:00.000Z",
      showCountdown: true,
    });
    expect(data?.products).toHaveLength(1);
    expect(data?.products[0]).toMatchObject({
      name: "Matelas Letta",
      href: "/products/matelas-letta",
      price: 800,
      finalPrice: 600,
    });
    expect(data?.cta).toEqual({ label: "Voir tous les matelas", href: "/category/matelas" });
    expect(data?.showCountdown).toBe(true);
  });

  it("returns null without a title or products", () => {
    expect(toPromoPopupData(null)).toBeNull();
    expect(toPromoPopupData({ title: "", products: [product] })).toBeNull();
    expect(toPromoPopupData({ title: "X", products: [] })).toBeNull();
  });

  it("drops a half-set button and a countdown without an end date", () => {
    const data = toPromoPopupData({ title: "X", products: [product], ctaLabel: "Go", showCountdown: true });
    expect(data?.cta).toBeNull();
    expect(data?.showCountdown).toBe(false);
  });
});
