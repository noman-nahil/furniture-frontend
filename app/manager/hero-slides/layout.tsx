import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Hero slides",
  description: "Manage the home page hero carousel at Meubles De Paris.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
