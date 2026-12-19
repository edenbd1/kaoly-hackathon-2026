// Clôture en 3 touches : résultat, pièces posées, temps sur place. Aucune IA, aucune saisie libre :
// la facture vient du même moteur (lib/billing.ts) que partout ailleurs.
import type { Job, Piece } from "@/lib/types";
import { calculerFacture } from "@/lib/billing";

export type ResultatCloture = "resolu" | "piece_a_commander" | "client_absent";
export type EntreeCloture = { resultat: ResultatCloture; pieces: string[]; duree_min: number };

export const DUREES = [30, 60, 90, 120];
export const RESULTATS: { id: ResultatCloture; label: string; icone: string }[] = [
  { id: "resolu", label: "Réparé", icone: "✅" },
  { id: "piece_a_commander", label: "Pièce à commander", icone: "📦" },
  { id: "client_absent", label: "Client absent", icone: "🚪" },
];

const heures = (min: number) => (min % 60 ? `${Math.floor(min / 60) ? `${Math.floor(min / 60)} h ` : ""}${min % 60} min` : `${min / 60} h`);

export function cloturer(job: Job, e: EntreeCloture, catalogue: Map<string, Piece>, today = new Date()) {
  const absent = e.resultat === "client_absent";
  // Seules les références du catalogue sont acceptées (jamais de pièce inventée).
  const refs = absent ? [] : [...new Set(e.pieces)].filter((r) => catalogue.has(r));
  const duree = absent ? 0 : Math.max(0, Math.min(8 * 60, Math.round(e.duree_min)));
  const pieces = refs.map((ref) => ({ ref, description: catalogue.get(ref)!.libelle.trim(), quantite: 1, confirmee: true }));
  const facture = calculerFacture(job, { duree_min: duree, pieces, client_absent: absent }, catalogue, today);
  const machine = [job.equip.type, job.equip.marque].filter(Boolean).join(" ") || "machine";
  const liste = pieces.map((p) => p.description).join(", ");
  const compte_rendu_propre = absent
    ? "Client absent à l'arrivée du technicien."
    : `${e.resultat === "resolu" ? "Réparé" : "Pièce à commander, retour à planifier"}. ${liste ? `Pièces posées : ${liste}. ` : ""}${heures(duree)} sur place.`;
  const message_client = absent
    ? `Bonjour, notre technicien est passé pour votre ${machine} mais n'a trouvé personne. Appelez-nous pour reprogrammer. Brévane Froid & Cuisine`
    : e.resultat === "resolu"
      ? `Bonjour, votre ${machine} a été réparée${liste ? ` (${liste})` : ""}. Merci de votre confiance. Brévane Froid & Cuisine`
      : `Bonjour, une pièce est à commander pour votre ${machine}. Nous vous rappelons pour fixer le retour du technicien. Brévane Froid & Cuisine`;
  return {
    rapport: {
      resultat: absent ? "resolu" : e.resultat, client_absent: absent, code_panne: "", pieces, piece_a_commander: e.resultat === "piece_a_commander" ? "à préciser avec le magasin" : "",
      duree_min: duree, compte_rendu_propre, garantie_a_reclamer: facture.garantie.a_reclamer, devis_a_faire: false, message_client,
    },
    facture,
    model: "moteur frima, sans IA",
    job: { planif_id: job.planif_id, date: job.date, creneau: job.creneau, agence: job.agence, client: job.client, contrat: job.contrat, equip: job.equip },
  };
}
