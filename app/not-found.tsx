import type { Metadata } from "next";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { NotFoundView } from "@/components/NotFoundView";

// Unmatched URLs outside the (public) group (e.g. /a/b/c) land here instead
// of Next's default English page. Next adds robots noindex for 404s itself.
export const metadata: Metadata = {
  title: "Page introuvable",
};

export default function RootNotFound() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen">
        <NotFoundView />
      </main>
      <Footer />
    </>
  );
}
