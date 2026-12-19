import { lienWhatsApp } from "@/lib/partage";

/** Bouton de partage WhatsApp (lien wa.me, aucune API, aucun envoi automatique). */
export default function PartagerWhatsApp({ texte, label = "Partager sur WhatsApp", compact = false }: { texte: string; label?: string; compact?: boolean }) {
  return (
    <div className={compact ? "inline-flex flex-col" : "mt-3"}>
      <a href={lienWhatsApp(texte)} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-sm bg-[#1f7a4d] px-3 py-2 text-sm font-semibold text-white hover:opacity-90">
        <span aria-hidden>💬</span> {label}
      </a>
      <span className="mt-1 block text-xs text-muted">Ça sort dans WhatsApp, rien à installer. Vous choisissez le destinataire, rien ne part sans vous.</span>
    </div>
  );
}
