import { describe, expect, it } from "vitest";
import { isInternalHref, isSafeHref } from "./href";

describe("isSafeHref", () => {
  it.each(["/promotions", "/category/canape?tri=prix", "https://meublesdeparis.com/a", "http://x.fr"])(
    "allows %s",
    (href) => expect(isSafeHref(href)).toBe(true),
  );

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,x",
    "//evil.example",
    "/\\evil.example",
    "promotions",
    "mailto:a@b.fr",
    "/a b",
    "",
    undefined,
  ])("rejects %s", (href) => expect(isSafeHref(href)).toBe(false));
});

describe("isInternalHref", () => {
  it("treats only single-slash paths as internal", () => {
    expect(isInternalHref("/contact")).toBe(true);
    expect(isInternalHref("https://meublesdeparis.com/contact")).toBe(false);
  });
});
