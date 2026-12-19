import Link from "next/link";
import Logo, { MARQUE } from "./Logo";

const COLONNES = [
  { titre: "L'outil", liens: [["/", "Lundi matin"], ["/tournee", "Tournée des techniciens"], ["/client", "Demande de dépannage"], ["/demo", "Démo 3 minutes"]] },
  { titre: "L'offre", liens: [["/offre", "Offre et ROI"], ["/administrateur", "Note à l'administrateur"]] },
  { titre: "Preuves", liens: [["/sources", "Sources et méthode"], ["/sources#tests", "Tests pièges"], ["/sources#garde-fous", "Garde-fous des agents"]] },
];

export default function SiteFooter() {
  return (
    <footer className="no-print mt-8 border-t rule bg-surface">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="grid content-start gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted">{MARQUE.signature[0].toUpperCase() + MARQUE.signature.slice(1)} : les exports de Paris et de Lyon relus ensemble, chaque euro sourcé.</p>
        </div>
        {COLONNES.map((c) => (
          <div key={c.titre}>
            <p className="mono text-muted">{c.titre}</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {c.liens.map(([h, l]) => <li key={h}><Link href={h} className="text-ink no-underline hover:underline">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap border-t rule py-5 text-xs text-muted">
        Données 100 % synthétiques (Kaoly Hackathon 2026) — Brévane Froid &amp; Cuisine n&apos;existe pas. Calculs refaits à chaque build depuis les exports bruts.
      </div>
    </footer>
  );
}
