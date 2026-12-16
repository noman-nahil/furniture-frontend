import type { Metadata } from "next";
import { OrderConfirmation } from "@/features/checkout/components/OrderConfirmation";

export const metadata: Metadata = {
  title: "Order confirmed",
  description: "Your Meubles De Paris order has been placed.",
  robots: { index: false, follow: false },
};

export default function CheckoutConfirmationPage() {
  return <OrderConfirmation />;
}
