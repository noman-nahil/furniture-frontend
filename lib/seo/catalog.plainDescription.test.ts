import { describe, expect, it } from "vitest";
import { plainDescription } from "./catalog";

describe("plainDescription", () => {
  it("drops emojis but keeps the words and French spacing", () => {
    const raw =
      "Lit Coffre PIANO 160×200 🛒 Disponible Chez : 🛍️ Meubles De Paris 📍 Showroom : La Courneuve ✅ 160×200 cm 🇫🇷";
    expect(plainDescription(raw, 500)).toBe(
      "Lit Coffre PIANO 160×200 Disponible Chez : Meubles De Paris Showroom : La Courneuve 160×200 cm",
    );
  });

  it("keeps accented letters, symbols and numbers", () => {
    expect(plainDescription("<p>Canapé d’angle — L: 220cm &amp; P: 140cm</p>")).toBe(
      "Canapé d’angle — L: 220cm & P: 140cm",
    );
  });

  it("does not leave a space before a comma or full stop", () => {
    expect(plainDescription("Confort 😊 , élégance 👍 .")).toBe("Confort, élégance.");
  });
});
