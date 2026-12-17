import type { Metadata } from "next";
import CheckoutFlow from "@/features/checkout/CheckoutFlow";
import { getServerUser } from "@/lib/auth/getServerUser";

export const metadata: Metadata = {
  title: "Finaliser ma commande",
  description:
    "Indiquez votre adresse de livraison et finalisez votre commande chez Meubles De Paris. Paiement à la livraison.",
  openGraph: {
    title: "Finaliser ma commande",
    description:
      "Indiquez votre adresse de livraison et finalisez votre commande chez Meubles De Paris. Paiement à la livraison.",
  },
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const user = await getServerUser();
  return <CheckoutFlow userData={user} />;
}