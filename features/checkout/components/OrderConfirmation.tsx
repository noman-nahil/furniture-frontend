// features/checkout/components/OrderConfirmation.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { trackPurchase } from "@/lib/analytics/events";
import { markPurchaseSent, readLastOrder } from "../lastOrder";
import { OrderSuccessPanel } from "./OrderSuccessPanel";

type State = { status: "loading" } | { status: "ready"; trackingToken: string | null };

/**
 * /checkout/confirmation — the page Meta sees the Purchase event on.
 * The order details come from sessionStorage (see lastOrder.ts); the
 * Purchase is sent once, a refresh only shows the confirmation again.
 */
export function OrderConfirmation() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const order = readLastOrder();
    if (order?.purchase) {
      trackPurchase(order.purchase);
      markPurchaseSent();
    }
    setState({ status: "ready", trackingToken: order?.trackingToken ?? null });
  }, []);

  if (state.status === "loading") {
    return <div className="max-w-lg mx-auto px-4 py-16 text-center text-gray-500">Loading...</div>;
  }

  if (!state.trackingToken) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-gray-900 mb-2">No recent order</h1>
        <p className="text-gray-600 mb-6">
          We could not find an order from this session. You can look up an order with its reference.
        </p>
        <div className="flex flex-col items-center gap-3">
          <Link
            href="/order-tracking"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            Track an order
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return <OrderSuccessPanel trackingToken={state.trackingToken} />;
}
