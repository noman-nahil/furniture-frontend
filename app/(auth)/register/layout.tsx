import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Créez votre compte client Meubles De Paris.",
  robots: { index: false, follow: false },
};

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return <div className="w-full max-w-[420px]">{children}</div>;
}
