import { describe, expect, it } from "vitest";
import {
  furnitureStoresJsonLd,
  itemListJsonLd,
  organizationId,
  organizationJsonLd,
  productJsonLd,
  productListEntries,
} from "./structuredData";
import { SHOWROOMS } from "@/lib/showrooms";

describe("furnitureStoresJsonLd", () => {
  it("emits one FurnitureStore per showroom linked to the organization", () => {
    const stores = furnitureStoresJsonLd();
    expect(stores).toHaveLength(SHOWROOMS.length);
    for (const store of stores) {
      expect(store["@type"]).toBe("FurnitureStore");
      expect(store.address.addressCountry).toBe("FR");
      expect(store.address.postalCode).toMatch(/^\d{5}$/);
      expect(store.telephone).toMatch(/^\+33\d{9}$/);
      expect(store.parentOrganization["@id"]).toBe(organizationId());
    }
    expect(stores.map((s) => s.address.addressLocality)).toEqual([
      "La Courneuve",
      "Montreuil",
      "Aubervilliers",
    ]);
  });

  it("declares the confirmed daily 10:00–20:00 hours for every store", () => {
    for (const store of furnitureStoresJsonLd()) {
      const [spec] = store.openingHoursSpecification;
      expect(spec.dayOfWeek).toHaveLength(7);
      expect(spec.opens).toBe("10:00");
      expect(spec.closes).toBe("20:00");
    }
  });

  it("never declares ratings without a real review source", () => {
    expect(JSON.stringify(furnitureStoresJsonLd())).not.toContain("aggregateRating");
  });

  it("shares the organization @id", () => {
    expect(organizationJsonLd()["@id"]).toBe(organizationId());
  });
});

describe("itemListJsonLd", () => {
  it("numbers items from the page offset", () => {
    const list = itemListJsonLd(
      [
        { name: "A", path: "/products/a" },
        { name: "B", path: "/products/b" },
      ],
      { startPosition: 13 },
    );
    expect(list.numberOfItems).toBe(2);
    expect(list.itemListElement.map((i) => i.position)).toEqual([13, 14]);
    expect(list.itemListElement[0].url).toMatch(/\/products\/a$/);
  });

  it("skips products without a slug", () => {
    expect(
      productListEntries([
        { name: { fr: "Canapé" }, slug: { fr: "canape" } },
        { name: { fr: "Sans slug" }, slug: { fr: "" } },
      ]),
    ).toEqual([{ name: "Canapé", path: "/products/canape" }]);
  });
});

describe("productJsonLd", () => {
  it("includes sku only when given", () => {
    const base = { name: "Lit", path: "/products/lit", price: 100, inStock: true };
    expect(productJsonLd({ ...base, sku: "abc" })).toMatchObject({ sku: "abc" });
    expect(productJsonLd(base)).not.toHaveProperty("sku");
  });
});
