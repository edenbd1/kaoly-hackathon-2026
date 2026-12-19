// Réponse au client : tout ce qui engage Brévane (prix, délai, rendez-vous) est calculé ici, pas par l'IA.
// Sources : grille_tarifaire_2026.md, conditions_contrats_2026.md, procedure_depannage_2019.md.
import { RATES } from "./billing";

type C = {
  site: string; contrat: { id: string; formule: string } | null; machines: unknown[];
  prochaine_visite: { date: string; creneau: string; tech_prenom: string; statut: string } | null;
  pannes_12m?: number; paye_12m_ht?: number;
};

export const OFFRES = [
  { formule: "Essentiel", base: 480, parEquipement: 60, inclus: "call-out included, 1 preventive visit/yr, 48 working hours" },
  { formule: "Confort", base: 890, parEquipement: 110, inclus: "call-out and labour included, 2 preventive visits/yr, 24 working hours" },
  { formule: "Premium", base: 1450, parEquipement: 190, inclus: "all-inclusive (parts included), 4 h emergency response, customer portal" },
];

const e0 = (n: number) => `€${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n)}`;
const e2 = (n: number) => `€${new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;

export function reponse(c: C, priorite: string) {
  const R = RATES[c.site === "Lyon" ? "LY" : "IDF"];
  const f = c.contrat?.formule ?? "";
  const majoration = "On Saturdays and on-call, labour is charged at +50%.";

  const prix =
    f === "Premium" ? { titre: "You pay nothing", detail: "Premium contract: call-out, labour and parts included." }
    : f === "Confort" ? { titre: "Only parts are charged", detail: "Confort contract: call-out and labour included; parts at list price." }
    : f === "Essentiel" ? { titre: `Labour ${e0(R.heure)}/h excl. VAT + parts`, detail: `Essentiel contract: call-out included; labour billed per half-hour started, 1 h minimum; parts at list price. ${majoration}` }
    : { titre: `Call-out ${e0(R.deplacement)} + ${e0(R.heure)}/h excl. VAT + parts`, detail: `No contract: labour billed per half-hour started, 1 h minimum; parts at list price. Example, 1 h with no parts: ${e2(R.deplacement + R.heure)} excl. VAT (${e2((R.deplacement + R.heure) * 1.2)} incl. VAT). ${majoration}` };

  const delai =
    f === "Premium" ? (priorite === "P1" ? { titre: "Guaranteed visit within 4 hours", garanti: true } : { titre: "Handled with Premium priority (4 h guarantee reserved for emergencies)", garanti: true })
    : f === "Confort" ? { titre: "Guaranteed visit within 24 working hours", garanti: true }
    : f === "Essentiel" ? { titre: "Guaranteed visit within 48 working hours", garanti: true }
    : { titre: priorite === "P1" ? "Target: same day (not guaranteed without a contract)" : priorite === "P2" ? "Target: within 24 hours (not guaranteed without a contract)" : "Scheduled appointment (not guaranteed without a contract)", garanti: false };

  const v = c.prochaine_visite;
  const visite = v
    ? {
        texte: `Your technician ${v.tech_prenom} is already coming on ${v.date.split("-").reverse().slice(0, 2).join("/")} between ${v.creneau.replace("-", " and ")}.`,
        statut: v.statut === "en_attente_piece" ? "The part is on order: the appointment will be confirmed as soon as it arrives." : v.statut === "en_cours" ? "They are on the way or already on site." : "Appointment confirmed.",
      }
    : null;

  const nb = Math.max(1, c.machines.length);
  const offre = !f && (c.pannes_12m ?? 0) >= 3
    ? { pannes: c.pannes_12m ?? 0, paye: c.paye_12m_ht ?? 0, nb, formules: OFFRES.map((o) => ({ ...o, prix: o.base + o.parEquipement * nb })) }
    : null;

  return { prix, delai, visite, offre };
}
