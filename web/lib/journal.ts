"use client";
// Journal d'audit des agents, conservé dans le navigateur (localStorage) pour cette démonstration.
// En production il serait écrit côté serveur, horodaté et nominatif.
export type Entree = { t: string; agent: string; fuite: string; documents: number; erreurs: number; montant: number; modeles: string[]; envoye: false };

const CLE = "brevane-journal-agents";
const abonnes = new Set<() => void>();
let cache: string | null = null;

export function ajouter(e: Omit<Entree, "t" | "envoye">) {
  const liste = lire();
  liste.unshift({ ...e, t: new Date().toISOString(), envoye: false });
  localStorage.setItem(CLE, JSON.stringify(liste.slice(0, 200)));
  cache = null;
  abonnes.forEach((f) => f());
}
export function vider() { localStorage.removeItem(CLE); cache = null; abonnes.forEach((f) => f()); }
export const abonner = (f: () => void) => { abonnes.add(f); return () => abonnes.delete(f); };
export function brut(): string {
  if (cache === null) cache = localStorage.getItem(CLE) ?? "[]";
  return cache;
}
export function lire(): Entree[] {
  try { return JSON.parse(brut()) as Entree[]; } catch { return []; }
}
