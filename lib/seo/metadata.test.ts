import { describe, expect, it } from "vitest";
import {
  buildPageMetadata,
  paginatedPath,
  paginatedTitle,
  parsePageParam,
  trimMetaDescription,
} from "./metadata";
import { DEFAULT_DESCRIPTION } from "./site";

describe("trimMetaDescription", () => {
  it("leaves short copy unchanged", () => {
    expect(trimMetaDescription("Canapés et lits.")).toBe("Canapés et lits.");
  });

  it("cuts at a word boundary without an ellipsis", () => {
    const long =
      "L’histoire de Meubles De Paris – Bangladesh Furniture : plus de 12 ans au service de Paris, mobilier importé de Turquie et d’Italie, trois magasins dont un showroom de 5 000 m² à La Courneuve.";
    const trimmed = trimMetaDescription(long);
    expect(trimmed.length).toBeLessThanOrEqual(160);
    expect(trimmed.endsWith("…")).toBe(false);
    expect(trimmed.endsWith(" ")).toBe(false);
    expect(trimmed.includes("showroom")).toBe(false);
  });
});

describe("buildPageMetadata", () => {
  it("replaces an empty description with the French default", () => {
    const meta = buildPageMetadata({
      title: "Canapés",
      description: "   ",
      path: "/category/canape",
    });
    expect(meta.description).toBe(DEFAULT_DESCRIPTION);
    expect(meta.openGraph?.description).toBe(DEFAULT_DESCRIPTION);
  });

  it("does not truncate titles", () => {
    const title =
      "Chambre à Coucher MONZA Beige Ensemble Complet Avec Armoire Et Coiffeuse";
    const meta = buildPageMetadata({
      title,
      description: "Un lit confortable pour la chambre.",
      path: "/products/monza",
    });
    expect(meta.title).toBe(title);
    expect(meta.openGraph?.title).toBe(title);
  });
});

describe("pagination helpers", () => {
  it("treats missing, invalid and page 1 as page 1", () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("1")).toBe(1);
    expect(parsePageParam(["2"])).toBe(1);
    expect(parsePageParam("3")).toBe(3);
  });

  it("keeps page 1 on the clean path and self-canonicalises later pages", () => {
    expect(paginatedPath("/products", 1)).toBe("/products");
    expect(paginatedPath("/category/table", 2)).toBe("/category/table?page=2");
  });

  it("suffixes titles only after page 1", () => {
    expect(paginatedTitle("Canapés", 1)).toBe("Canapés");
    expect(paginatedTitle("Canapés", 2)).toBe("Canapés – Page 2");
  });

  it("emits a page-2 canonical through buildPageMetadata", () => {
    const meta = buildPageMetadata({
      title: paginatedTitle("Tous les produits", 2),
      path: paginatedPath("/products", 2),
    });
    expect(String(meta.alternates?.canonical)).toMatch(/\/products\?page=2$/);
  });
});
