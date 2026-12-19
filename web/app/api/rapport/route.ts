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
  pieces: z.array(z.object({
    ref: z.string().describe("Référence EXACTE si le technicien l'a dite ou si elle figure telle quelle dans les pièces connues ci-dessous ; sinon ''"),
    description: z.string().describe("La pièce telle que décrite par le technicien"),
    quantite: z.number(),
  })).describe("Pièces POSÉES pendant la visite"),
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

  try {
    const { result: { output, usage }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "Tu es l'assistant terrain de Brévane Froid & Cuisine. Un technicien frigoriste dicte son compte rendu à l'oral, en français familier, parfois avec des fautes de reconnaissance vocale. " +
        "Tu le transformes en bon d'intervention structuré. N'invente rien : si une info manque, laisse vide ou false. " +
        "Pour les pièces : ne devine jamais une référence. Mets la référence seulement si le technicien la prononce, ou si sa description désigne sans ambiguïté UNE pièce de la liste « Pièces connues pour cette visite » ; sinon laisse ref vide et décris la pièce.",
      prompt: [
        `Intervention ${job.planif_id} — ${job.type} ${job.priorite} — client ${job.client.nom}`,
        `Machine : ${job.equip.type ?? "?"} ${job.equip.marque ?? ""} ${job.equip.modele ?? ""} (${job.equip.id}), fluide ${job.equip.fluide ?? "?"}`,
        `Contrat : ${job.contrat.formule || "hors contrat"}. Sous garantie fabricant : ${job.garantie.sous_garantie ? `oui (${job.garantie.fabricant}, jusqu'au ${job.garantie.jusqu_au})` : "non"}`,
        job.historique[0] ? `Dernière visite : ${job.historique[0].date} — ${job.historique[0].compte_rendu}` : "",
        `Pièces connues pour cette visite : ${refsConnues.join(" ; ") || "aucune"}`,
        `\nDictée du technicien ${tech.prenom} :\n"""${note.slice(0, 4000)}"""`,
      ].filter(Boolean).join("\n"),
    }));
    // Une pièce n'est facturée que si sa référence existe au catalogue ET a été dite par le technicien,
    // ou est la pièce attendue de ce retour. Une référence seulement déduite d'une description
    // reste une suggestion « à confirmer », non facturée.
    const norm = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const dite = norm(note);
    const pieces = output.pieces.map((p) => {
      const ref = p.ref.trim().toUpperCase();
      const confirmee = !!ref && catalogueByRef.has(ref) && (dite.includes(norm(ref)) || ref === job.piece_attendue);
      return { ...p, ref, confirmee };
    });
    const facture = calculerFacture(job, { ...output, pieces: pieces.filter((p) => p.confirmee) }, catalogueByRef);
    return Response.json({ rapport: { ...output, pieces }, facture, job: { planif_id: job.planif_id, date: job.date, creneau: job.creneau, agence: job.agence, client: job.client, contrat: job.contrat, equip: job.equip }, model, usage });
  } catch (e) {
    console.error(`[${new URL(req.url).pathname}]`, (e as Error).message);
    return Response.json({ error: `Échec de l'appel IA : ${(e as Error).message}` }, { status: 502 });
  }
}
