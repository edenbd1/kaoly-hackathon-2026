import { lienWhatsApp } from "@/lib/partage";

/** Bouton de partage WhatsApp (lien wa.me, aucune API, aucun envoi automatique). */
export default function PartagerWhatsApp({ texte, label = "Partager sur WhatsApp", compact = false }: { texte: string; label?: string; compact?: boolean }) {
  return (
    <div className={compact ? "inline-flex flex-col" : "mt-3"}>
      <a href={lienWhatsApp(texte)} target="_blank" rel="noopener noreferrer"
        className="btn btn-ghost min-h-0 px-4 py-2 text-sm">
        <span aria-hidden>💬</span> {label}
      </a>
      {!compact && <span className="mt-1 block text-xs text-muted">Via WhatsApp. Rien ne part sans vous.</span>}
    </div>
  );
}
