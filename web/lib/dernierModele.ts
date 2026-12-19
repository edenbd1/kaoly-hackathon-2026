"use client";
// Petit store client : le modèle réellement utilisé au dernier appel IA (affiché en haut de « Lundi matin »).
let courant: string | null = null;
const abonnes = new Set<() => void>();

export function noterModele(m: string | undefined) {
  if (!m || m === courant) return;
  courant = m;
  abonnes.forEach((f) => f());
}
export const abonner = (f: () => void) => { abonnes.add(f); return () => abonnes.delete(f); };
export const lireModele = () => courant;
