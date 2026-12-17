import type { Metadata } from "next";
import { OrderConfirmation } from "@/features/checkout/components/OrderConfirmation";

export const metadata: Metadata = {
  title: "Commande confirmée",
  description: "Votre commande Meubles De Paris a bien été enregistrée.",
  robots: { index: false, follow: false },
};

export default function CheckoutConfirmationPage() {
  return <OrderConfirmation />;
}
