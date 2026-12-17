import { afterEach, describe, expect, it, vi } from "vitest";
import { cookieJar } from "./testing/cookieJar";
import { CONSENT_COOKIE_NAME } from "@/lib/consent/types";
import {
  buildAddToCartEvent,
  buildBeginCheckoutEvent,
  buildPurchaseEvent,
  buildViewItemEvent,
  trackAddToCart,
} from "./events";
import { buildMetaServerEventBody } from "./metaServer";

function consentCookie(marketing: boolean): string {
  return `${CONSENT_COOKIE_NAME}=${encodeURIComponent(
    JSON.stringify({ v: 1, analytics: true, marketing, ts: Date.now() }),
  )}`;
}

const PAGE = "https://meublesdeparis.com/products/canape-oslo";

describe("buildMetaServerEventBody", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reuses the Pixel event_id and product data for AddToCart", () => {
    vi.stubGlobal("document", cookieJar("_fbp=fb.1.1710000000.123456"));
    const entry = buildAddToCartEvent({
      itemId: "665f0c0a1b2c3d4e5f607182",
      contentId: "canape-oslo",
      itemName: "Canapé Oslo",
      price: 250,
      quantity: 2,
    });

    const body = buildMetaServerEventBody(entry, PAGE);
    expect(body).toEqual({
      event_name: "AddToCart",
      custom_data: {
        currency: "EUR",
        value: 500,
        content_ids: ["canape-oslo"],
        content_name: "Canapé Oslo",
      },
      meta: {
        event_id: entry.event_id,
        fbp: "fb.1.1710000000.123456",
        event_source_url: PAGE,
      },
    });
  });

  it("maps view_item to ViewContent", () => {
    vi.stubGlobal("document", cookieJar(""));
    const entry = buildViewItemEvent({
      itemId: "665f0c0a1b2c3d4e5f607182",
      contentId: "canape-oslo",
      itemName: "Canapé Oslo",
      price: 250,
    });
    expect(buildMetaServerEventBody(entry)?.event_name).toBe("ViewContent");
  });

  it("adds num_items for InitiateCheckout", () => {
    vi.stubGlobal("document", cookieJar(""));
    const entry = buildBeginCheckoutEvent({
      value: 900,
      items: [
        { itemId: "a", contentId: "lit-paris", itemName: "Lit", price: 400, quantity: 1 },
        { itemId: "b", contentId: "chaise-nova", itemName: "Chaise", price: 250, quantity: 2 },
      ],
    });
    const body = buildMetaServerEventBody(entry);
    expect(body?.event_name).toBe("InitiateCheckout");
    expect(body?.custom_data.num_items).toBe(3);
    expect(body?.custom_data.content_ids).toEqual(["lit-paris", "chaise-nova"]);
  });

  it("never mirrors Purchase (the order endpoint sends it)", () => {
    vi.stubGlobal("document", cookieJar(""));
    const entry = buildPurchaseEvent({
      transactionId: "TOKEN",
      value: 10,
      items: [{ itemId: "a", itemName: "Lit", price: 10, quantity: 1 }],
    });
    expect(buildMetaServerEventBody(entry)).toBeNull();
  });
});

describe("trackAddToCart server copy", () => {
  const originalApi = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_API_URL = originalApi;
    vi.unstubAllGlobals();
  });

  function setup(marketing: boolean) {
    process.env.NEXT_PUBLIC_API_URL = "https://api.meublesdeparis.com/api";
    const dataLayer: Record<string, unknown>[] = [];
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));
    vi.stubGlobal("document", cookieJar(consentCookie(marketing)));
    vi.stubGlobal("window", {
      location: { href: PAGE, hostname: "meublesdeparis.com" },
      dataLayer,
    });
    vi.stubGlobal("fetch", fetchMock);
    trackAddToCart({
      itemId: "665f0c0a1b2c3d4e5f607182",
      contentId: "canape-oslo",
      itemName: "Canapé Oslo",
      price: 250,
      quantity: 1,
    });
    return { dataLayer, fetchMock };
  }

  it("sends the same event_id to the Pixel and the server", () => {
    const { dataLayer, fetchMock } = setup(true);
    expect(dataLayer).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.meublesdeparis.com/api/meta-events");
    expect(init.keepalive).toBe(true);
    expect(init.credentials).toBe("omit");
    const body = JSON.parse(String(init.body));
    expect(body.event_name).toBe("AddToCart");
    expect(body.meta.event_id).toBe(dataLayer[0].event_id);
  });

  it("sends nothing without marketing consent", () => {
    const { dataLayer, fetchMock } = setup(false);
    expect(dataLayer).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
