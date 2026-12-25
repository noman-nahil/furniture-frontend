import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import { PromoPopup } from "@/components/promo/PromoPopup";
import { getPromoPopup } from "@/lib/promoPopup";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const promo = await getPromoPopup();

  return (
    <>
      <Navbar />
      <main className="min-h-screen">{children}</main>
      <Footer />
      <WhatsAppButton />
      {promo ? <PromoPopup popup={promo} /> : null}
    </>
  );
}
