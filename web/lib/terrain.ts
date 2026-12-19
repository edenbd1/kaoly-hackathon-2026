import type { Job } from "./types";

const FORMULES = ["Essentiel", "Confort", "Premium"];
export const sousContrat = (j: Job) => FORMULES.includes(j.contrat?.formule || "");

/** Le bandeau le plus important pour le technicien : facturer ou pas. */
export function bandeauFacture(j: Job): { tone: "rien" | "partiel" | "tout"; titre: string; detail: string } {
  const r = j.contrat?.regle_facturation || "";
  if (/ne facture rien|tout est inclus/i.test(r)) return { tone: "rien", titre: "Ne rien facturer", detail: r };
  if (!sousContrat(j)) return { tone: "tout", titre: "Client hors contrat — à facturer", detail: r };
  return { tone: "partiel", titre: `Contrat ${j.contrat.formule} — facturer seulement une partie`, detail: r };
}

export const TYPE_FR: Record<string, string> = {
  depannage: "Dépannage", revisite: "Retour (pièce reçue)", preventive: "Visite préventive", controle_etancheite: "Contrôle d'étanchéité",
  installation: "Installation", visite_devis: "Visite devis",
};
export const STATUT_FR: Record<string, string> = { planifiee: "Prévue", en_cours: "En cours", en_attente_piece: "Attente pièce" };
export const RESULTAT_FR: Record<string, string> = {
  resolu: "Résolu", piece_a_commander: "Pièce à commander", non_resolu: "Non résolu", devis_a_faire: "Devis à faire",
};
