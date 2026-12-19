import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/dm-mono/400.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";
export const metadata: Metadata = {
  title: "frima — the brain of Brévane Froid & Cuisine",
  description: "frima: where Brévane Froid & Cuisine loses money, priced line by line from its own exports, and the field tool that stops it.",
};
export const viewport: Viewport = { themeColor: "#f8f9fb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-hidden">
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
