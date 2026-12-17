import { getClientApiBaseUrl, joinApiUrl } from "@/lib/apiUrl";
import type { DataLayerEntry } from "./dataLayer";
import { getOrCreateExternalId, readMetaClickIds } from "./metaBrowser";

/**
 * Funnel events the backend mirrors to the Meta Conversions API. Purchase and
 * contact are not listed: the order and contact endpoints send those from
 * trusted server data.
 */
const SERVER_MIRRORED_EVENTS = new Set([
  "ViewContent",
  "AddToCart",
  "InitiateCheckout",
]);

export type MetaServerEventBody = {
  event_name: string;
  custom_data: {
    currency?: string;
    value?: number;
    content_ids?: string[];
    content_name?: string;
    num_items?: number;
  };
  meta: {
    event_id: string;
    fbp?: string;
    fbc?: string;
    external_id?: string;
    event_source_url?: string;
  };
};

function countItems(entry: DataLayerEntry): number | undefined {
  const ecommerce = entry.ecommerce as { items?: unknown } | undefined;
  if (!Array.isArray(ecommerce?.items)) return undefined;
  return ecommerce.items.reduce((sum: number, item) => {
    const quantity = (item as { quantity?: unknown })?.quantity;
    return sum + (Number.isInteger(quantity) ? (quantity as number) : 1);
  }, 0);
}

/**
 * Builds the /api/meta-events body from a dataLayer entry, reusing its
 * event_id so Meta deduplicates the Pixel and server copies. Returns null for
 * events the server does not mirror.
 */
export function buildMetaServerEventBody(
  entry: DataLayerEntry,
  pageUrl?: string,
): MetaServerEventBody | null {
  const eventName = typeof entry.meta_event === "string" ? entry.meta_event : "";
  const eventId = typeof entry.event_id === "string" ? entry.event_id : "";
  if (!SERVER_MIRRORED_EVENTS.has(eventName) || !eventId) return null;

  const customData: MetaServerEventBody["custom_data"] = {};
  if (typeof entry.currency === "string") customData.currency = entry.currency;
  if (typeof entry.value === "number" && Number.isFinite(entry.value)) {
    customData.value = entry.value;
  }
  if (Array.isArray(entry.content_ids) && entry.content_ids.length > 0) {
    customData.content_ids = entry.content_ids as string[];
  }
  if (typeof entry.content_name === "string" && entry.content_name) {
    customData.content_name = entry.content_name;
  }
  if (eventName === "InitiateCheckout") {
    const numItems = countItems(entry);
    if (numItems !== undefined) customData.num_items = numItems;
  }

  const externalId = getOrCreateExternalId();
  return {
    event_name: eventName,
    custom_data: customData,
    meta: {
      event_id: eventId,
      ...readMetaClickIds(),
      ...(externalId ? { external_id: externalId } : {}),
      ...(pageUrl ? { event_source_url: pageUrl } : {}),
    },
  };
}

/**
 * Fire-and-forget copy of a Pixel event to the backend Conversions API.
 * Call only after marketing consent was checked. Never throws.
 */
export function mirrorToConversionsApi(entry: DataLayerEntry): void {
  if (typeof window === "undefined" || typeof fetch !== "function") return;
  const base = getClientApiBaseUrl();
  if (!base) return;

  const body = buildMetaServerEventBody(entry, window.location.href);
  if (!body) return;

  try {
    fetch(joinApiUrl(base, "/meta-events"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "omit",
      // AddToCart can be followed by a navigation; keepalive lets it finish.
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Tracking must never break the page.
  }
}
