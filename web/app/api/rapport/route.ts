import { generateText, Output } from "ai";
import { z } from "zod";
import { withModel } from "@/lib/ai";
import { catalogueByRef, findJob } from "@/lib/data";
import { calculerFacture } from "@/lib/billing";

export const maxDuration = 60;

const schema = z.object({
  resultat: z.enum(["resolu", "piece_a_commander", "non_resolu", "devis_a_faire"]),
  client_absent: z.boolean().describe("true seulement si le technicien dit que le client était absent / fermé"),
  code_panne: z.string().describe("Code panne au format FAMILLE-NN, ex. FROID-03, ELEC-01, EAU-02 ; '' si inconnu"),
  pieces: z.array(z.object({ ref: z.string(), quantite: z.number() })).describe("Pièces POSÉES pendant la visite, avec la référence catalogue exacte"),
  piece_a_commander: z.string().describe("Référence de la pièce à commander si resultat = piece_a_commander, sinon ''"),
  duree_min: z.number().describe("Temps passé sur site en minutes"),
  compte_rendu_propre: z.string().describe("Compte rendu clair en français, 2-4 phrases, style professionnel"),
  garantie_a_reclamer: z.boolean(),
  devis_a_faire: z.boolean(),
  message_client: z.string().describe("SMS court en français pour le client (vouvoiement, < 300 caractères), sans prix"),
});

export async function POST(req: Request) {
  let body: { planif_id?: string; note?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "JSON invalide" }, { status: 400 }); }
  const note = (body.note || "").trim();
  if (!body.planif_id || !note) return Response.json({ error: "planif_id et note requis" }, { status: 400 });
  const found = findJob(body.planif_id);
  if (!found) return Response.json({ error: `Intervention ${body.planif_id} introuvable` }, { status: 404 });
  const { job, tech } = found;

  const refsConnues = [
    ...job.pieces_probables.map((p) => `${p.ref} (${p.libelle.trim()})`),
    ...(job.piece_attendue ? [`${job.piece_attendue} (pièce attendue)`] : []),
  ];
  const famillesMarque = job.equip.marque ? [...catalogueByRef.values()].filter((p) => p.marque === job.equip.marque).map((p) => `${p.ref} ${p.libelle.trim()}`) : [];

  try {
    const { result: { output, usage }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "Tu es l'assistant terrain de Brévane Froid & Cuisine. Un technicien frigoriste dicte son compte rendu à l'oral, en français familier, parfois avec des fautes de reconnaissance vocale. " +
        "Tu le transformes en bon d'intervention structuré. N'invente rien : si une info manque, laisse vide ou false. " +
        "Pour les pièces, retrouve la référence catalogue exacte parmi les listes fournies (format FAMI-MAR-123) ; si le technicien décrit une pièce sans référence, choisis la référence la plus probable de la marque de la machine.",
      prompt: [
        `Intervention ${job.planif_id} — ${job.type} ${job.priorite} — client ${job.client.nom}`,
        `Machine : ${job.equip.type ?? "?"} ${job.equip.marque ?? ""} ${job.equip.modele ?? ""} (${job.equip.id}), fluide ${job.equip.fluide ?? "?"}`,
        `Contrat : ${job.contrat.formule || "hors contrat"}. Sous garantie fabricant : ${job.garantie.sous_garantie ? `oui (${job.garantie.fabricant}, jusqu'au ${job.garantie.jusqu_au})` : "non"}`,
        job.historique[0] ? `Dernière visite : ${job.historique[0].date} — ${job.historique[0].compte_rendu}` : "",
        `Pièces probables : ${refsConnues.join(" ; ") || "aucune"}`,
        famillesMarque.length ? `Catalogue ${job.equip.marque} : ${famillesMarque.slice(0, 80).join(" ; ")}` : "",
        `\nDictée du technicien ${tech.prenom} :\n"""${note.slice(0, 4000)}"""`,
      ].filter(Boolean).join("\n"),
    }));
    const facture = calculerFacture(job, output, catalogueByRef);
    return Response.json({ rapport: output, facture, job: { planif_id: job.planif_id, client: job.client, contrat: job.contrat }, model, usage });
  } catch (e) {
    console.error(`[${new URL(req.url).pathname}]`, (e as Error).message);
    return Response.json({ error: `Échec de l'appel IA : ${(e as Error).message}` }, { status: 502 });
  }
}
