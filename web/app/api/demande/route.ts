import { generateText, Output } from "ai";
import { z } from "zod";
import { withModel } from "@/lib/ai";
import { parRef } from "@/lib/clients";
import { reponse } from "@/lib/demande";
import { legendeBacktest, piecesACharger } from "@/lib/pieces";

export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { ref?: string; texte?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const c = body.ref ? parRef(body.ref) : undefined;
  const texte = (body.texte || "").trim();
  if (!c || !texte) return Response.json({ error: "Customer and description required" }, { status: 400 });

  const ids = c.machines.map((m) => m.id);
  const schema = z.object({
    machine_id: z.string().describe(`One of the customer's machines (${ids.join(", ") || "none"}) or '' if it cannot be determined`),
    priorite: z.enum(["P1", "P2", "P3"]),
    resume: z.string().describe("One-sentence summary of the fault, for dispatch"),
    questions_a_poser: z.array(z.string()).describe("2 or 3 short yes/no questions that would change the priority or the parts to bring"),
    conseil_en_attendant: z.string().describe("One simple, safe tip while waiting for the technician (e.g. keep the door closed), or ''"),
  });

  try {
    const t0 = performance.now();
    const { result: { output }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "You triage repair requests for Brévane Froid & Cuisine (commercial refrigeration, professional kitchens). " +
        "Priorities (Brévane procedure): P1 = loss of cooling with stock inside, or kitchen down during service; P2 = disruptive fault; P3 = everything else. " +
        "Pick the affected machine only from those listed. Do not state any price or lead time: they are computed elsewhere. Answer in English.",
      prompt: `Customer: ${c.nom} (${c.ville})\nMachines: ${c.machines.map((m) => `${m.id} = ${m.type ?? "?"} ${m.marque ?? ""} ${m.modele ?? ""}`).join("; ") || "none known"}\n\nCustomer message:\n"""${texte.slice(0, 2000)}"""`,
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
    return Response.json({ error: `AI call failed: ${(e as Error).message}` }, { status: 502 });
  }
}
