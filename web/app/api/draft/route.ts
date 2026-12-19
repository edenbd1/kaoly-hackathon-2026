import { generateText } from "ai";
import { withModel } from "@/lib/ai";
import { getBrain } from "@/lib/data";

export const maxDuration = 60;

const CONSIGNES: Record<string, string> = {
  facture: "Rédige la facture à émettre (lignes HT selon les champs fournis) puis un court email d'envoi au client.",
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
  const consigne = CONSIGNES[leak.draft_kind] ?? `Rédige le document nécessaire pour l'action « ${leak.action_label} ».`;
  try {
    const { result: { text }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      system:
        "Tu rédiges des documents prêts à envoyer pour Brévane Froid & Cuisine SAS (froid commercial et cuisines pro, Gennevilliers et Vénissieux). " +
        "Français professionnel, concis. Utilise UNIQUEMENT les faits fournis ; ne jamais inventer de nom, téléphone, montant ou date absents des données : mets [à compléter] à la place. " +
        "Format : une ligne 'Objet :' puis le corps. Pas de markdown lourd.",
      prompt: `Action : ${leak.action_label}\nContexte de la fuite : ${leak.title} — ${leak.data_says}\nConsigne : ${consigne}\nDonnées de la ligne (issues des exports Brévane) :\n${JSON.stringify(body.item, null, 2)}`,
    }));
    return Response.json({ draft: text, model });
  } catch (e) {
    console.error(`[${new URL(req.url).pathname}]`, (e as Error).message);
    return Response.json({ error: `Échec de l'appel IA : ${(e as Error).message}` }, { status: 502 });
  }
}
