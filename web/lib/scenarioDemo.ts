import type { Job } from "@/lib/types";

// Visite de démonstration, choisie par un script sur tournee.json : dépannage sous contrat (Essentiel, donc
// main-d'œuvre et pièces réellement facturables), alerte orange au brief, et c'est la prochaine visite
// du client dans clients.json (même rendez-vous côté client).
export const PLAN_DEMO = "PLAN-2026-0143";

export const DEMANDE_CLIENT = "Hi, the ice machine in the storeroom has stopped making ice since this morning and we have lunch service at noon.";

/** Clôture de démonstration : Réparé, la première pièce suggérée, 1 h 30 sur place. */
export function clotureDemo(job: Job) {
  const p = job.pieces_probables[0];
  return { resultat: "resolu" as const, pieces: p ? [p.ref] : [], duree_min: 90 };
}
