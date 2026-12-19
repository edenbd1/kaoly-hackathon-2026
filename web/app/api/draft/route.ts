import { generateText } from "ai";
import { withModel } from "@/lib/ai";
import { getBrain } from "@/lib/data";
import { formatMontant, montantsPour } from "@/lib/montants";

export const maxDuration = 60;

const CONSIGNES: Record<string, string> = {
  facture: "Si les montants comportent « Déjà facturé », rédige une facture complémentaire et un e-mail explicatif courtois ; sinon rédige la facture à émettre (lignes HT selon les champs fournis) puis un court email d'envoi au client.",
  facture_a_tort: "Rédige un email d'excuse au client et l'avoir correspondant : il est sous contrat et n'aurait pas dû être facturé.",
  avoir: "Rédige un email d'excuse au client et l'avoir correspondant : il est sous contrat et n'aurait pas dû être facturé.",
  garantie: "Rédige la demande de prise en garantie au fabricant (référence pièce, n° de machine, date de pose, montant réclamé = prix d'achat + forfait main-d'œuvre 65 € HT).",
  renouvellement: "Rédige la proposition de renouvellement du contrat de maintenance (reconduction expresse : le client doit signer).",
  relance_paiement: "Rédige une relance de paiement courtoise mais ferme, adaptée au retard et au montant.",
  proposition_contrat: "Rédige une proposition de contrat de maintenance (Essentiel / Confort / Premium) pour ce client hors contrat qui a beaucoup de pannes : chiffre ce qu'il a payé en dépannages vs le prix du contrat, d'après les données fournies.",
  kit_van: "Rédige une note interne courte au magasin et au technicien : quelles pièces ajouter au véhicule et pourquoi (revisites évitées), d'après les données fournies.",
  autre: "Rédige la note ou le message le plus utile pour déclencher l'action, d'après les données fournies.",
  proposition_controle_fgas: "Rédige une proposition commerciale du contrôle d'étanchéité obligatoire (règlement F-gas), en expliquant simplement l'obligation de l'exploitant.",
};

export async function POST(req: Request) {
  let body: { leak_id?: string; item?: Record<string, unknown> };
  try { body = await req.json(); } catch { return Response.json({ error: "JSON invalide" }, { status: 400 }); }
  const leak = getBrain().leaks.find((l) => l.id === body.leak_id);
  if (!leak || !body.item) return Response.json({ error: "leak_id ou item manquant" }, { status: 400 });
  const montants = montantsPour(leak.draft_kind, body.item);
  // Le modèle ne voit pas les champs monétaires bruts : seulement les montants calculés ci-dessus.
  // Noms explicites pour éviter les contresens (ex. « deadline » = coupure de facturation, pas l'échéance de paiement).
  const RENOMME: Record<string, string> = { deadline: "facturable_jusqu_au (coupure comptable des 6 semaines, pas une échéance client)", limite: "reclamation_possible_jusqu_au" };
  const faits = Object.fromEntries(
    Object.entries(body.item).filter(([k]) => !/eur|prix|montant|essentiel|premium/i.test(k)).map(([k, v]) => [RENOMME[k] ?? k, v]),
  );
  const consigne = (leak.draft_kind === "autre" && body.item.devis
    ? "Rédige le devis prêt à envoyer (objet, prestations décrites à partir de l'objet, montant HT fourni, validité 30 jours) puis un court e-mail au client qui s'excuse du délai d'attente indiqué."
    : CONSIGNES[leak.draft_kind]) ?? `Rédige le document nécessaire pour l'action « ${leak.action_label} ».`;
  try {
    const { result: { text }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      system:
        "Tu rédiges des documents prêts à envoyer pour Brévane Froid & Cuisine SAS (froid commercial et cuisines pro, Gennevilliers et Vénissieux). " +
        "Français professionnel, concis. Utilise UNIQUEMENT les faits fournis ; ne jamais inventer de nom, téléphone, montant ou date absents des données : mets [à compléter] à la place. " +
        "N'invente ni ne recalcule aucun montant : recopie exactement ceux fournis dans MONTANTS, au centime près, sans en ajouter. " +
        "Format : une ligne 'Objet :' puis le corps. Pas de markdown lourd.",
      prompt: `Action : ${leak.action_label}\nContexte de la fuite : ${leak.title} — ${leak.data_says}\nConsigne : ${consigne}\nDonnées de la ligne (issues des exports Brévane) :\n${JSON.stringify(faits, null, 2)}\nMONTANTS (calculés par le moteur, à recopier tels quels) :\n${montants.map(formatMontant).join("\n") || "aucun"}`,
    }));
    return Response.json({ draft: text, model, montants });
  } catch (e) {
    console.error(`[${new URL(req.url).pathname}]`, (e as Error).message);
    return Response.json({ error: `Échec de l'appel IA : ${(e as Error).message}` }, { status: 502 });
  }
}
