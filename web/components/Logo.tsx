// Identité frima : tuile bleue (hexagone + point) et mot-symbole minuscule, comme l'en-tête Noya.
// Fichiers de marque : public/brand/frima-tile.svg et app/icon.svg (favicon).
export const MARQUE = { nom: "frima", signature: "le cerveau de l'entreprise" };

/** Tuile frima (même dessin que public/brand/frima-tile.svg), à la taille voulue. */
export function Tuile({ size = 28, className = "", ombre = true }: { size?: number; className?: string; ombre?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden
      style={{ borderRadius: size * 0.234, boxShadow: ombre ? "0 0 0 0.5px rgb(16 24 40 / 0.3), 0 10px 24px -10px rgb(27 36 48 / 0.6)" : undefined }}
    >
      <rect width="64" height="64" rx="15" fill="#2c6aa8" />
      <path d="M32 15l14.7 8.5v17L32 49l-14.7-8.5v-17Z" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="4.5" fill="#fff" />
    </svg>
  );
}

/** Logo complet : tuile à gauche (≈ 1,6 × la hauteur des capitales), puis « frima » en 700, approche -0,06em. */
export default function Logo({ taille = 1.6, sombre = false }: { taille?: number; sombre?: boolean }) {
  return (
    <span className="inline-flex items-center gap-[0.3em] leading-none" style={{ fontSize: `${taille}rem` }} aria-label="frima">
      <Tuile size={0} className="!h-[1.15em] !w-[1.15em]" ombre={false} />
      <span className={`font-bold tracking-[-0.06em] ${sombre ? "text-white" : "text-accent"}`} style={{ marginTop: "-0.08em" }}>frima</span>
    </span>
  );
}
