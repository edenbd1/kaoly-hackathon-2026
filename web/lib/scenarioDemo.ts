import type { Job } from "@/lib/types";

// Visite de démonstration, choisie par un script sur tournee.json : dépannage sous contrat (Essentiel, donc
// main-d'œuvre et pièces réellement facturables), alerte orange au brief, et c'est la prochaine visite
// du client dans clients.json (même rendez-vous côté client).
export const PLAN_DEMO = "PLAN-2026-0143";

export const DEMANDE_CLIENT = "Bonjour, la machine à glaçons de la réserve ne fait plus de glaçons depuis ce matin et on a le service de midi.";

export function dicteeDemo(job: Job) {
  const p = job.pieces_probables[0];
  return `Machine à glaçons en panne, plus d'arrivée d'eau. ${p ? `J'ai trouvé ${p.libelle.trim().toLowerCase()} HS, je l'ai changée, référence ${p.ref}.` : ""} Essais ok, elle refait des glaçons. Une heure dix sur place. J'ai vu que la chambre froide doit passer son contrôle d'étanchéité, j'en ai parlé au gérant.`;
}
