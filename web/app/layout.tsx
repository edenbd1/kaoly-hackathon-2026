import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/dm-mono/400.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";
export const metadata: Metadata = {
  title: "frima — le cerveau de Brévane Froid & Cuisine",
  description: "frima : où Brévane Froid & Cuisine perd de l'argent, chiffré ligne par ligne sur ses propres exports, et l'outil terrain qui l'arrête.",
};
export const viewport: Viewport = { themeColor: "#f8f9fb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="min-h-screen overflow-x-hidden">
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
