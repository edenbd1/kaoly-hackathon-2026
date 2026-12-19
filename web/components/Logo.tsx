// Identité provisoire (nom et logo en cours de choix) : tout est ici, un seul fichier à changer.
export const MARQUE = { nom: "Brévane 2.0", signature: "le cerveau de l'entreprise" };

/** Tuile bleue arrondie (pictogramme : un flocon stylisé dans un carré, le froid + la donnée). */
export function Tuile({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center bg-accent text-white ${className}`}
      style={{ width: size, height: size, borderRadius: size * 0.26, boxShadow: "0 0 0 0.5px rgb(16 24 40 / 0.3), 0 10px 24px -10px rgb(27 36 48 / 0.6), inset 0 1px 0 rgb(255 255 255 / 0.16)" }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
        <rect x="4" y="4" width="16" height="16" rx="4.5" />
        <path d="M12 8.5v7M8.97 10.25l6.06 3.5M8.97 13.75l6.06-3.5" strokeWidth={1.8} />
      </svg>
    </span>
  );
}

/** Logo complet : tuile + mot-symbole. */
export default function Logo({ size = 28, sombre = false }: { size?: number; sombre?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Tuile size={size} />
      <span className={`whitespace-nowrap text-[1.15rem] font-semibold tracking-[-0.03em] ${sombre ? "text-white" : "text-ink"}`}>{MARQUE.nom}</span>
    </span>
  );
}
