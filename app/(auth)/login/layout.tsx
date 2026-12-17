import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre compte client Meubles De Paris.",
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <div className="w-full max-w-[420px]">{children}</div>;
}
