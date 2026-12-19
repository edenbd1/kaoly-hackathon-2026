import { generateText, Output } from "ai";
import { z } from "zod";
import { withModel } from "@/lib/ai";
import { catalogueByRef, findJob } from "@/lib/data";
import { calculerFacture } from "@/lib/billing";
import { confirmerPieces } from "@/lib/confirmation";

export const maxDuration = 60;

const schema = z.object({
  resultat: z.enum(["resolu", "piece_a_commander", "non_resolu", "devis_a_faire"]),
  client_absent: z.boolean().describe("true only if the technician says the customer was absent / closed"),
  code_panne: z.string().describe("Fault code in FAMILY-NN format, e.g. FROID-03, ELEC-01, EAU-02; '' if unknown"),
  pieces: z.array(z.object({
    ref: z.string().describe("EXACT reference if the technician said it or if it appears verbatim in the known parts below; otherwise ''"),
    description: z.string().describe("The part as described by the technician"),
    quantite: z.number(),
  })).describe("Parts FITTED during the visit"),
  piece_a_commander: z.string().describe("Reference of the part to order if resultat = piece_a_commander, otherwise ''"),
  duree_min: z.number().describe("Time spent on site in minutes"),
  compte_rendu_propre: z.string().describe("Clear report in English, 2-4 sentences, professional style"),
  garantie_a_reclamer: z.boolean(),
  devis_a_faire: z.boolean(),
  message_client: z.string().describe("Short SMS in English for the customer (polite, < 300 characters), no prices"),
});

export async function POST(req: Request) {
  let body: { planif_id?: string; note?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const note = (body.note || "").trim();
  if (!body.planif_id || !note) return Response.json({ error: "planif_id and note required" }, { status: 400 });
  const found = findJob(body.planif_id);
  if (!found) return Response.json({ error: `Job ${body.planif_id} not found` }, { status: 404 });
  const { job, tech } = found;

  const refsConnues = [
    ...job.pieces_probables.map((p) => `${p.ref} (${p.libelle.trim()})`),
    ...(job.piece_attendue ? [`${job.piece_attendue} (expected part)`] : []),
  ];

  try {
    const t0 = performance.now();
    const { result: { output, usage }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "You are the field assistant of Brévane Froid & Cuisine. A refrigeration technician dictates their report aloud, informally, sometimes with speech-recognition errors. " +
        "You turn it into a structured job sheet. Write all text fields in English. Invent nothing: if information is missing, leave it empty or false. " +
        "For parts: never guess a reference. Only set the reference if the technician says it, or if their description unambiguously points to ONE part in the \"Known parts for this visit\" list; otherwise leave ref empty and describe the part.",
      prompt: [
        `Job ${job.planif_id} — ${job.type} ${job.priorite} — customer ${job.client.nom}`,
        `Machine: ${job.equip.type ?? "?"} ${job.equip.marque ?? ""} ${job.equip.modele ?? ""} (${job.equip.id}), refrigerant ${job.equip.fluide ?? "?"}`,
        `Contract: ${job.contrat.formule || "no contract"}. Under manufacturer warranty: ${job.garantie.sous_garantie ? `yes (${job.garantie.fabricant}, until ${job.garantie.jusqu_au})` : "no"}`,
        job.historique[0] ? `Last visit: ${job.historique[0].date} — ${job.historique[0].compte_rendu}` : "",
        `Known parts for this visit: ${refsConnues.join("; ") || "none"}`,
        `\nDictation from technician ${tech.prenom}:\n"""${note.slice(0, 4000)}"""`,
      ].filter(Boolean).join("\n"),
    }));
    const t1 = performance.now();
    const pieces = confirmerPieces(output.pieces, note, catalogueByRef, job.piece_attendue);
    const facture = calculerFacture(job, { ...output, pieces: pieces.filter((p) => p.confirmee) }, catalogueByRef);
    const ms = { dictee: Math.round(t1 - t0), facture: Math.round((performance.now() - t1) * 10) / 10 };
    return Response.json({ ms, rapport: { ...output, pieces }, facture, job: { planif_id: job.planif_id, date: job.date, creneau: job.creneau, agence: job.agence, client: job.client, contrat: job.contrat, equip: job.equip }, model, usage });
  } catch (e) {
    console.error(`[${new URL(req.url).pathname}]`, (e as Error).message);
    return Response.json({ error: `AI call failed: ${(e as Error).message}` }, { status: 502 });
  }
}
