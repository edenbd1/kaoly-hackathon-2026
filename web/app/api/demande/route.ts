import { generateText, Output } from "ai";
import { z } from "zod";
import { withModel } from "@/lib/ai";
import { parRef } from "@/lib/clients";
import { reponse } from "@/lib/demande";
import { legendeBacktest, piecesACharger } from "@/lib/pieces";

export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { ref?: string; texte?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "JSON invalide" }, { status: 400 }); }
  const c = body.ref ? parRef(body.ref) : undefined;
  const texte = (body.texte || "").trim();
  if (!c || !texte) return Response.json({ error: "Client et description requis" }, { status: 400 });

  const ids = c.machines.map((m) => m.id);
  const schema = z.object({
    machine_id: z.string().describe(`Une des machines du client (${ids.join(", ") || "aucune"}) ou '' si impossible à déterminer`),
    priorite: z.enum(["P1", "P2", "P3"]),
    resume: z.string().describe("Résumé de la panne en une phrase, pour le dispatch"),
    questions_a_poser: z.array(z.string()).describe("2 ou 3 questions fermées (réponse oui ou non), courtes, qui changeraient la priorité ou les pièces à emporter"),
    conseil_en_attendant: z.string().describe("Un conseil simple et sûr en attendant le technicien (ex. garder la porte fermée), ou ''"),
  });

  try {
    const t0 = performance.now();
    const { result: { output }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "Tu tries les demandes de dépannage de Brévane Froid & Cuisine (froid commercial, cuisines pro). " +
        "Priorités (procédure Brévane) : P1 = perte de froid avec marchandise dedans, ou cuisine à l'arrêt pendant le service ; P2 = panne gênante ; P3 = tout le reste. " +
        "Choisis la machine concernée uniquement parmi celles listées. N'annonce ni prix ni délai : ils sont calculés ailleurs.",
      prompt: `Client : ${c.nom} (${c.ville})\nMachines : ${c.machines.map((m) => `${m.id} = ${m.type ?? "?"} ${m.marque ?? ""} ${m.modele ?? ""}`).join(" ; ") || "aucune connue"}\n\nMessage du client :\n"""${texte.slice(0, 2000)}"""`,
    }));
    const t1 = performance.now();
    const machine = c.machines.find((m) => m.id === output.machine_id) ?? null;
    const r = reponse(c, output.priorite);
    const t2 = performance.now();
    const ticket = {
      date_demande: new Date().toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 16),
      canal: "web", client_ref: c.ref, equipement_id: machine?.id ?? "", type: "depannage",
      priorite: output.priorite, symptome_client: texte.slice(0, 300), contrat_id: c.contrat?.id ?? "",
    };
    // Pièces à charger : calcul déterministe (mots du client + marque/type de la machine), pas l'IA.
    const pieces_a_charger = machine ? piecesACharger(texte, machine.marque, machine.type, c.site) : [];
    const t3 = performance.now();
    const ms = { tri: Math.round(t1 - t0), prix: Math.round((t2 - t1) * 10) / 10, pieces: Math.round((t3 - t2) * 10) / 10 };
    return Response.json({ tri: { ...output, machine_id: machine?.id ?? "" }, machine, ...r, ticket, pieces_a_charger, pieces_legende: pieces_a_charger.length ? legendeBacktest() : null, model, ms });
  } catch (e) {
    console.error("[/api/demande]", (e as Error).message);
    return Response.json({ error: `Échec de l'appel IA : ${(e as Error).message}` }, { status: 502 });
  }
}
