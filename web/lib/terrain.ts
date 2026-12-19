import type { Job } from "./types";

const FORMULES = ["Essentiel", "Confort", "Premium"];
export const sousContrat = (j: Job) => FORMULES.includes(j.contrat?.formule || "");

/** Le bandeau le plus important pour le technicien : facturer ou pas. */
export function bandeauFacture(j: Job): { tone: "rien" | "partiel" | "tout"; titre: string; detail: string } {
  const r = j.contrat?.regle_facturation || "";
  if (/ne facture rien|tout est inclus/i.test(r)) return { tone: "rien", titre: "Do not invoice", detail: r };
  if (!sousContrat(j)) return { tone: "tout", titre: "No contract — invoice the customer", detail: r };
  return { tone: "partiel", titre: `${j.contrat.formule} contract — invoice only part`, detail: r };
}

export const TYPE_FR: Record<string, string> = {
  depannage: "Repair", revisite: "Return visit (part received)", preventive: "Preventive visit", controle_etancheite: "Leak check",
  installation: "Installation", visite_devis: "Quote visit",
};
export const STATUT_FR: Record<string, string> = { planifiee: "Planned", en_cours: "In progress", en_attente_piece: "Awaiting part" };
export const RESULTAT_FR: Record<string, string> = {
  resolu: "Resolved", piece_a_commander: "Part to order", non_resolu: "Not resolved", devis_a_faire: "Quote needed",
};
