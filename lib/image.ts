// lib/image.ts

const R2_PUBLIC_URL = process.env.NEXT_PUBLIC_R2_PUBLIC_URL!;

export function getImageUrl(image?: string) {
  if (!image) {
    return "/images/placeholder.webp";
  }

  // Old products already contain a full URL
  if (
    image.startsWith("http://") ||
    image.startsWith("https://")
  ) {
    return image;
  }

  // Local images
  if (image.startsWith("/")) {
    return image;
  }

  // New R2 object key
  return `${R2_PUBLIC_URL}/${image}`;
}

/** True when the resolved src is a remote URL (R2, ibb, etc.). */
export function isRemoteImage(src?: string): boolean {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

/**
 * Hosts next.config.ts lets the image optimizer fetch. Keep in sync with
 * images.remotePatterns there.
 */
const OPTIMIZABLE_HOSTS = new Set(
  [
    (() => {
      try {
        return R2_PUBLIC_URL ? new URL(R2_PUBLIC_URL).hostname : "";
      } catch {
        return "";
      }
    })(),
    "i.ibb.co",
    "i.ibb.co.com",
  ].filter(Boolean),
);

/**
 * True when next/image can resize this src: local /public files and https
 * URLs on an allowed host. Anything else (blob: previews, a pasted URL on
 * another host) must be rendered with `unoptimized`, or next/image throws.
 */
export function isOptimizableImage(src?: string): boolean {
  if (typeof src !== "string" || !src) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && OPTIMIZABLE_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}