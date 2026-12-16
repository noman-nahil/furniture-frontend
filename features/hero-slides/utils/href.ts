/**
 * Mirrors isSafeHref in the backend's normalizeHeroSlidePayload.js: a
 * site-relative path ("/promotions") or an absolute http(s) URL. The API
 * already refuses anything else; the storefront checks again so a bad
 * value that reached the database some other way is never rendered.
 */
export function isSafeHref(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  if (/[\s\u0000-\u001f\u007f\\]/.test(value)) return false;

  if (value.startsWith("/")) return !value.startsWith("//");

  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/** True for a link that stays on this site and can use next/link. */
export function isInternalHref(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}
