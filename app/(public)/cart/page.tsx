import type { Metadata } from "next";
//import CartContent from "@/components/cart/CartContent";
import CartContent from "@/features/cart/CartContent";

export const metadata: Metadata = {
  title: "Mon panier",
  description: "Vérifiez les articles de votre panier avant de passer commande chez Meubles De Paris.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartContent />;
}
