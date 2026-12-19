import { chercher, parRef } from "@/lib/clients";

// GET /api/clients?q=boulangerie  → 8 meilleurs résultats (résumé)
// GET /api/clients?ref=CLI-10348  → fiche complète
export async function GET(req: Request) {
  const u = new URL(req.url);
  const ref = u.searchParams.get("ref");
  if (ref) {
    const c = parRef(ref);
    return c ? Response.json(c) : Response.json({ error: "Client introuvable" }, { status: 404 });
  }
  const q = u.searchParams.get("q") ?? "";
  return Response.json(chercher(q).map((c) => ({ ref: c.ref, nom: c.nom, ville: c.ville, site: c.site, contrat: c.contrat?.formule ?? null })));
}
