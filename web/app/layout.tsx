import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fraunces, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: "Brévane 2.0 — Le Cerveau",
  description: "Où Brévane Froid & Cuisine perd de l'argent, chiffré ligne par ligne sur ses propres exports, et l'outil terrain qui l'arrête.",
};
export const viewport: Viewport = { themeColor: "#f3eee4", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${plex.variable} ${plexMono.variable}`}>
      <body className="min-h-screen overflow-x-hidden">
        <header className="border-b rule">
          <nav className="mx-auto flex max-w-6xl items-center gap-0.5 px-3 py-3 text-sm sm:gap-4 sm:px-4">
            <Link href="/" className="mr-auto flex items-baseline gap-2">
              <span className="display text-lg font-semibold sm:text-xl">Brévane 2.0</span>
              <span className="hidden text-muted sm:inline">le cerveau de l&apos;entreprise</span>
            </Link>
            <Link href="/" className="rounded px-1.5 py-1 hover:bg-card sm:px-2">Lundi<span className="hidden sm:inline"> matin</span></Link>
            <Link href="/tournee" className="rounded px-1.5 py-1 hover:bg-card sm:px-2">Tournée</Link>
            <Link href="/sources" className="rounded px-1.5 py-1 hover:bg-card sm:px-2">Sources</Link>
          </nav>
        </header>
        {children}
        <footer className="mx-auto max-w-6xl px-4 py-10 text-xs text-muted">
          Données 100 % synthétiques (Kaoly Hackathon 2026) — Brévane Froid &amp; Cuisine n&apos;existe pas. Calculs refaits à chaque build depuis les exports bruts.
        </footer>
      </body>
    </html>
  );
}
