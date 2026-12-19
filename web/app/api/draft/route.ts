import { generateText } from "ai";
import { withModel } from "@/lib/ai";
import { getBrain } from "@/lib/data";
import { formatMontant, montantsPour } from "@/lib/montants";

export const maxDuration = 60;

const CONSIGNES: Record<string, string> = {
  facture: "If the amounts include \"Already invoiced\", write a supplementary invoice and a courteous explanatory email; otherwise write the invoice to issue (lines excl. VAT from the fields provided) then a short cover email to the customer.",
  facture_a_tort: "Write an apology email to the customer and the matching credit note: they are under contract and should not have been invoiced.",
  avoir: "Write an apology email to the customer and the matching credit note: they are under contract and should not have been invoiced.",
  garantie: "Write the warranty claim to the manufacturer (part reference, machine number, fitting date, amount claimed = purchase price + €65 excl. VAT labour flat fee).",
  renouvellement: "Write the maintenance contract renewal proposal (express renewal: the customer must sign).",
  relance_paiement: "Write a courteous but firm payment reminder, suited to the delay and the amount.",
  proposition_contrat: "Write a maintenance contract proposal (Essentiel / Confort / Premium) for this out-of-contract customer with many breakdowns: compare what they paid in repairs vs the contract price, from the data provided.",
  kit_van: "Write a short internal note to the stores and the technician: which parts to add to the van and why (return visits avoided), from the data provided.",
  autre: "Write the most useful note or message to trigger the action, from the data provided.",
  proposition_controle_fgas: "Write a sales proposal for the mandatory leak check (F-gas regulation), explaining the operator's obligation in simple terms.",
};

export async function POST(req: Request) {
  let body: { leak_id?: string; item?: Record<string, unknown> };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const leak = getBrain().leaks.find((l) => l.id === body.leak_id);
  if (!leak || !body.item) return Response.json({ error: "Missing leak_id or item" }, { status: 400 });
  const montants = montantsPour(leak.draft_kind, body.item);
  // Le modèle ne voit pas les champs monétaires bruts : seulement les montants calculés ci-dessus.
  // Noms explicites pour éviter les contresens (ex. « deadline » = coupure de facturation, pas l'échéance de paiement).
  const RENOMME: Record<string, string> = { deadline: "billable_until (6-week accounting cut-off, not a customer due date)", limite: "claim_possible_until" };
  const faits = Object.fromEntries(
    Object.entries(body.item).filter(([k]) => !/eur|prix|montant|essentiel|premium/i.test(k)).map(([k, v]) => [RENOMME[k] ?? k, v]),
  );
  const consigne = (leak.draft_kind === "autre" && body.item.devis
    ? "Write the ready-to-send quote (subject, services described from the subject, amount excl. VAT provided, valid 30 days) then a short email to the customer apologising for the stated waiting time."
    : CONSIGNES[leak.draft_kind]) ?? `Write the document needed for the action "${leak.action_label}".`;
  try {
    const { result: { text }, model } = await withModel((model) => generateText({
      model, maxRetries: 0,
      system:
        "You write ready-to-send documents for Brévane Froid & Cuisine SAS (commercial refrigeration and professional kitchens, Gennevilliers and Vénissieux). " +
        "Write in English: professional and concise. Use ONLY the facts provided; never invent a name, phone number, amount or date missing from the data: put [to be completed] instead. " +
        "Do not invent or recalculate any amount: copy exactly those given in AMOUNTS, to the cent, without adding any. " +
        "Format: a 'Subject:' line then the body. No heavy markdown.",
      prompt: `Action: ${leak.action_label}\nLeak context: ${leak.title} — ${leak.data_says}\nInstruction: ${consigne}\nRow data (from Brévane exports):\n${JSON.stringify(faits, null, 2)}\nAMOUNTS (computed by the engine, copy as is):\n${montants.map(formatMontant).join("\n") || "none"}`,
    }));
    return Response.json({ draft: text, model, montants });
  } catch (e) {
    console.error(`[${new URL(req.url).pathname}]`, (e as Error).message);
    return Response.json({ error: `AI call failed: ${(e as Error).message}` }, { status: 502 });
  }
}
