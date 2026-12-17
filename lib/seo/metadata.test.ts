import { describe, expect, it } from "vitest";
import {
  buildPageMetadata,
  catalogDescription,
  documentTitle,
  fitMetaDescription,
  fitTitle,
  META_DESCRIPTION_MAX,
  META_DESCRIPTION_MIN,
  META_TITLE_MAX,
  TITLE_SUFFIX,
  paginatedPath,
  paginatedTitle,
  parsePageParam,
  tidySeoLabel,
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

  it("keeps the full <title> under 60 characters but the OG title whole", () => {
    const title =
      "Chambre à Coucher MONZA Beige Ensemble Complet Avec Armoire Et Coiffeuse";
    const meta = buildPageMetadata({
      title,
      description: "Un lit confortable pour la chambre.",
      path: "/products/monza",
    });
    expect(typeof meta.title).toBe("string");
    const full = `${meta.title as string}${TITLE_SUFFIX}`;
    expect(full.length).toBeLessThanOrEqual(META_TITLE_MAX);
    expect(title.startsWith(meta.title as string)).toBe(true);
    expect(meta.openGraph?.title).toBe(title);
  });

  it("does not pad descriptions of noindex pages", () => {
    const meta = buildPageMetadata({
      title: "Page introuvable",
      description: "Cette page n’existe pas.",
      path: "/404",
      noIndex: true,
    });
    expect(meta.description).toBe("Cette page n’existe pas.");
  });
});

describe("fitTitle", () => {
  it("leaves short titles alone", () => {
    expect(fitTitle("Canapés")).toBe("Canapés");
  });

  it("cuts at a word boundary and keeps the page suffix", () => {
    const fitted = fitTitle(
      "Lits Coffre et Sommiers avec Rangement Intégré Grande Capacité – Page 3",
    );
    expect(fitted.endsWith(" – Page 3")).toBe(true);
    expect((fitted + TITLE_SUFFIX).length).toBeLessThanOrEqual(META_TITLE_MAX);
  });
});

describe("fitMetaDescription", () => {
  it("completes short text with whole factual sentences", () => {
    const out = fitMetaDescription("Découvrez Canapé Milano chez Meubles De Paris.");
    expect(out.length).toBeGreaterThanOrEqual(META_DESCRIPTION_MIN);
    expect(out.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    expect(out).toMatch(/Aubervilliers/);
    expect(out.endsWith(".")).toBe(true);
  });

  it("does not repeat facts the text already states", () => {
    const out = fitMetaDescription(
      "Lits : découvrez notre sélection chez Meubles De Paris. Commandez en ligne et payez à la livraison.",
    );
    expect(out).not.toMatch(/Paiement à la livraison/);
    expect(out.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
  });

  it("trims long text to 160 characters", () => {
    expect(fitMetaDescription("mot ".repeat(80)).length).toBeLessThanOrEqual(
      META_DESCRIPTION_MAX,
    );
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

describe("documentTitle", () => {
  it("keeps the layout template for ordinary titles", () => {
    expect(documentTitle("Lit Coffre PIANO Gris")).toBe("Lit Coffre PIANO Gris");
  });

  it("skips the template when the title already names the shop", () => {
    expect(documentTitle("Chambre à Coucher Moderne Beige | Meubles De Paris")).toEqual({
      absolute: "Chambre à Coucher Moderne Beige | Meubles De Paris",
    });
    expect(documentTitle("Canapés — MEUBLES DE PARIS")).toEqual({
      absolute: "Canapés — MEUBLES DE PARIS",
    });
  });

  it("is applied by buildPageMetadata", () => {
    const meta = buildPageMetadata({ title: "Lits | Meubles De Paris", path: "/category/lits" });
    expect(meta.title).toEqual({ absolute: "Lits | Meubles De Paris" });
  });
});

describe("tidySeoLabel", () => {
  it("title-cases shouting labels and collapses spaces", () => {
    expect(tidySeoLabel("LES  CHAMBRES")).toBe("Les Chambres");
    expect(tidySeoLabel("LITS COFFRE")).toBe("Lits Coffre");
    expect(tidySeoLabel("SALLE À MANGER")).toBe("Salle à Manger");
    expect(tidySeoLabel("LIT AVEC COFFRE")).toBe("Lit avec Coffre");
  });

  it("keeps mixed-case and short labels as typed", () => {
    expect(tidySeoLabel("Chambres Ado")).toBe("Chambres Ado");
    expect(tidySeoLabel(" Canapé  d’angle ")).toBe("Canapé d’angle");
    expect(tidySeoLabel("TV")).toBe("TV");
  });
});

describe("catalogDescription", () => {
  it.each([
    "Lits",
    "Canapés",
    "Les Chambres",
    "Canapés d’angle",
    "Lit Metal + Superpose",
    "Chambres Adulte (Les Chambres)",
    "Sélection « Nouveautés »",
  ])("lands in 140–160 characters for %s", (label) => {
    const d = catalogDescription(label);
    expect(d.length).toBeGreaterThanOrEqual(META_DESCRIPTION_MIN);
    expect(d.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    expect(d.startsWith(label)).toBe(true);
  });
});
