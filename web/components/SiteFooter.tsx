import Link from "next/link";
import Logo, { MARQUE } from "./Logo";
import { MODELS } from "@/lib/ai";

const COLONNES = [
  { titre: "The tool", liens: [["/lundi", "Monday morning"], ["/tournee", "Technician"], ["/client", "Breakdown request"], ["/demo", "3-minute demo"], ["/demo/live", "The live chain"]] },
  { titre: "The offer", liens: [["/offre", "Offer and ROI"], ["/administrateur", "Note to the administrator"]] },
  { titre: "Proof", liens: [["/sources", "Sources and method"], ["/sources#tests", "Live trap tests"], ["/sources#garde-fous", "Agent guardrails"]] },
];

export default function SiteFooter() {
  return (
    <footer className="no-print mt-8 border-t rule bg-surface">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="grid content-start gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted">{MARQUE.signature[0].toUpperCase() + MARQUE.signature.slice(1)}: Paris and Lyon exports read together, every euro sourced.</p>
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
        <p>100% synthetic data (Kaoly Hackathon 2026) — Brévane Froid &amp; Cuisine does not exist.</p>
        <p className="mt-1">AI: {MODELS.length} models relayed via Vercel AI Gateway. No amount is ever computed by AI.</p>
      </div>
    </footer>
  );
}
