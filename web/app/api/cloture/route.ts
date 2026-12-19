import { catalogueByRef, findJob } from "@/lib/data";
import { cloturer, type EntreeCloture } from "@/lib/cloture";
import { calculerFacture } from "@/lib/billing";
import { parRef } from "@/lib/clients";
import { OFFRES } from "@/lib/demande";

export async function POST(req: Request) {
  let body: Partial<EntreeCloture> & { planif_id?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "JSON invalide" }, { status: 400 }); }
  const found = body.planif_id ? findJob(body.planif_id) : null;
  if (!found) return Response.json({ error: `Intervention ${body.planif_id ?? "?"} introuvable` }, { status: 404 });
  if (!["resolu", "piece_a_commander", "client_absent"].includes(String(body.resultat))) return Response.json({ error: "Résultat requis" }, { status: 400 });
  const job = found.job;
  const t0 = performance.now();
  const r = cloturer(job, { resultat: body.resultat!, pieces: Array.isArray(body.pieces) ? body.pieces.map(String) : [], duree_min: Number(body.duree_min) || 0 }, catalogueByRef);
  const ms = Math.round((performance.now() - t0) * 10) / 10;

  // Écran client : le même moteur, relancé avec d'autres règles de contrat pour cette même visite.
  const entree = { duree_min: r.rapport.duree_min, pieces: r.rapport.pieces, client_absent: r.rapport.client_absent };
  const avec = (formule: string) => calculerFacture({ ...job, contrat: { ...job.contrat, formule } }, entree, catalogueByRef).total_ht;
  const formule = job.contrat?.formule || "";
  const c = parRef(job.client.ref);
  const nb = Math.max(1, c?.machines?.length ?? 1);
  const confort = OFFRES.find((o) => o.formule === "Confort")!;
  const ecran = {
    formule,
    hors_contrat_ht: formule ? avec("") : null,
    confort: formule === "Confort" || formule === "Premium" ? null : { ht: avec("Confort"), prix_annuel_ht: confort.base + confort.parEquipement * nb, nb_machines: nb },
    paye_12m_ht: c?.paye_12m_ht ?? null,
    pannes_12m: c?.pannes_12m ?? null,
    fgas: (job.brief?.autres_machines ?? []).filter((m) => /f-gas|étanchéité/i.test(m.raison ?? "")).map((m) => ({ id: m.id, type: m.type ?? "machine", raison: m.raison ?? "" })),
  };
  return Response.json({ ...r, ecran, ms: { facture: ms } });
}
