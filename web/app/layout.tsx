import type { Metadata, Viewport } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import "./globals.css";

// Polices auto-hébergées (Fraunces variable, IBM Plex — licence OFL) : aucun appel réseau au build.
const fraunces = localFont({ src: "./fonts/fraunces-latin-full-normal.woff2", weight: "100 900", variable: "--font-fraunces", display: "swap" });
const plex = localFont({
  src: [
    { path: "./fonts/ibm-plex-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibm-plex-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/ibm-plex-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/ibm-plex-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-plex", display: "swap",
});
const plexMono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/ibm-plex-mono-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-plex-mono", display: "swap",
});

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
          <nav className="mx-auto flex max-w-6xl items-center gap-0 px-3 py-3 text-[13px] sm:gap-4 sm:text-sm sm:px-4">
            <Link href="/" className="mr-auto flex items-baseline gap-2">
              <span className="display whitespace-nowrap text-lg font-semibold sm:text-xl">Brévane 2.0</span>
              <span className="hidden text-muted sm:inline">le cerveau de l&apos;entreprise</span>
            </Link>
            <Link href="/" className="rounded px-1 py-1 hover:bg-card sm:px-2">Lundi<span className="hidden sm:inline"> matin</span></Link>
            <Link href="/tournee" className="rounded px-1 py-1 hover:bg-card sm:px-2">Tournée</Link>
            <Link href="/offre" className="rounded px-1 py-1 hover:bg-card sm:px-2">Offre</Link>
            <Link href="/client" className="rounded px-1 py-1 hover:bg-card sm:px-2">Client</Link>
            <Link href="/sources" className="rounded px-1 py-1 hover:bg-card sm:px-2">Sources</Link>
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
