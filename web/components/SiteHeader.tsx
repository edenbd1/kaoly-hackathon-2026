"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";

const LIENS = [
  { href: "/", label: "Lundi matin" },
  { href: "/tournee", label: "Tournée" },
  { href: "/client", label: "Client" },
  { href: "/offre", label: "Offre" },
  { href: "/sources", label: "Sources" },
];

/** En-tête flottant : transparent en haut de page, barre arrondie floutée dès qu'on défile (comme Noya). */
export default function SiteHeader() {
  const [defile, setDefile] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const chemin = usePathname();
  useEffect(() => {
    const maj = () => setDefile(window.scrollY > 24);
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    return () => window.removeEventListener("scroll", maj);
  }, []);
  const actif = (h: string) => (h === "/" ? chemin === "/" : chemin.startsWith(h));

  return (
    <header className="pointer-events-none sticky top-0 z-30 px-3 pt-3 sm:px-5">
      <div
        className={`pointer-events-auto mx-auto grid min-h-14 grid-cols-[1fr_auto] items-center gap-4 rounded-[18px] transition-all duration-300 lg:grid-cols-[1fr_auto_1fr] ${
          defile || ouvert
            ? "max-w-6xl bg-white/80 py-1.5 pl-3.5 pr-1.5 shadow-[0_0_0_1px_rgb(27_36_48/0.08),0_10px_30px_-14px_rgb(16_24_40/0.3)] backdrop-blur-[14px] backdrop-saturate-150"
            : "max-w-[88rem] py-1.5 pl-1 pr-0"
        }`}
      >
        <Link href="/" className="no-underline" onClick={() => setOuvert(false)}><Logo /></Link>
        <nav className="hidden gap-0.5 lg:flex" aria-label="Navigation principale">
          {LIENS.map((l) => (
            <Link key={l.href} href={l.href} className={`rounded-[10px] px-3 py-2 text-[0.95rem] no-underline transition-colors ${actif(l.href) ? "bg-tint text-ink" : "text-muted hover:text-ink"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-1.5">
          <Link href="/demo" className="btn btn-primary hidden min-h-10 px-4 py-2 text-[0.95rem] sm:inline-flex">Démo 3 min</Link>
          <button onClick={() => setOuvert((o) => !o)} className="grid size-10 place-items-center rounded-[10px] text-ink lg:hidden" aria-expanded={ouvert} aria-label="Menu">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {ouvert ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 9h16M4 15h16" />}
            </svg>
          </button>
        </div>
        {ouvert && (
          <nav className="col-span-full grid gap-1 pb-2 pr-2 lg:hidden">
            {LIENS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOuvert(false)} className={`rounded-[10px] px-3 py-2.5 text-lg no-underline ${actif(l.href) ? "bg-tint" : ""}`}>{l.label}</Link>
            ))}
            <Link href="/demo" onClick={() => setOuvert(false)} className="btn btn-primary mt-1">Démo 3 minutes</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
