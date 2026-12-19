// Réponse au client : tout ce qui engage Brévane (prix, délai, rendez-vous) est calculé ici, pas par l'IA.
// Sources : grille_tarifaire_2026.md, conditions_contrats_2026.md, procedure_depannage_2019.md.
import { RATES } from "./billing";

type C = {
  site: string; contrat: { id: string; formule: string } | null; machines: unknown[];
  prochaine_visite: { date: string; creneau: string; tech_prenom: string; statut: string } | null;
  pannes_12m?: number; paye_12m_ht?: number;
};

export const OFFRES = [
  { formule: "Essentiel", base: 480, parEquipement: 60, inclus: "déplacement inclus, 1 préventive/an, 48 h ouvrées" },
  { formule: "Confort", base: 890, parEquipement: 110, inclus: "déplacement et main-d'œuvre inclus, 2 préventives/an, 24 h ouvrées" },
  { formule: "Premium", base: 1450, parEquipement: 190, inclus: "tout inclus (pièces comprises), 4 h en urgence, portail client" },
];

const e0 = (n: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n)} €`;
const e2 = (n: number) => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} €`;

export function reponse(c: C, priorite: string) {
  const R = RATES[c.site === "Lyon" ? "LY" : "IDF"];
  const f = c.contrat?.formule ?? "";
  const majoration = "Le samedi et en astreinte, la main-d'œuvre est majorée de 50 %.";

  const prix =
    f === "Premium" ? { titre: "Vous ne payez rien", detail: "Contrat Premium : déplacement, main-d'œuvre et pièces inclus." }
    : f === "Confort" ? { titre: "Seules les pièces sont facturées", detail: "Contrat Confort : déplacement et main-d'œuvre inclus ; pièces au prix catalogue." }
    : f === "Essentiel" ? { titre: `Main-d'œuvre ${e0(R.heure)} HT/h + pièces`, detail: `Contrat Essentiel : déplacement inclus ; main-d'œuvre par demi-heure entamée, 1 h minimum ; pièces au prix catalogue. ${majoration}` }
    : { titre: `Déplacement ${e0(R.deplacement)} HT + ${e0(R.heure)} HT/h + pièces`, detail: `Sans contrat : main-d'œuvre par demi-heure entamée, 1 h minimum ; pièces au prix catalogue. Exemple, 1 h sans pièce : ${e2(R.deplacement + R.heure)} HT (${e2((R.deplacement + R.heure) * 1.2)} TTC). ${majoration}` };

  const delai =
    f === "Premium" ? (priorite === "P1" ? { titre: "Intervention garantie sous 4 heures", garanti: true } : { titre: "Traitée en priorité Premium (garantie 4 h réservée aux urgences)", garanti: true })
    : f === "Confort" ? { titre: "Intervention garantie sous 24 heures ouvrées", garanti: true }
    : f === "Essentiel" ? { titre: "Intervention garantie sous 48 heures ouvrées", garanti: true }
    : { titre: priorite === "P1" ? "Objectif : le jour même (sans garantie hors contrat)" : priorite === "P2" ? "Objectif : sous 24 heures (sans garantie hors contrat)" : "Rendez-vous planifié (sans garantie hors contrat)", garanti: false };

  const v = c.prochaine_visite;
  const visite = v
    ? {
        texte: `Votre technicien ${v.tech_prenom} passe déjà le ${v.date.split("-").reverse().slice(0, 2).join("/")} entre ${v.creneau.replace("-", " et ")}.`,
        statut: v.statut === "en_attente_piece" ? "La pièce est commandée : le rendez-vous sera confirmé dès sa réception." : v.statut === "en_cours" ? "Il est en route ou déjà sur place." : "Rendez-vous confirmé.",
      }
    : null;

  const nb = Math.max(1, c.machines.length);
  const offre = !f && (c.pannes_12m ?? 0) >= 3
    ? { pannes: c.pannes_12m ?? 0, paye: c.paye_12m_ht ?? 0, nb, formules: OFFRES.map((o) => ({ ...o, prix: o.base + o.parEquipement * nb })) }
    : null;

  return { prix, delai, visite, offre };
}
