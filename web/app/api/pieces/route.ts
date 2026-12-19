import { catalogue } from "@/lib/data";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Recherche dans le catalogue (référence ou libellé), 8 résultats max. */
export async function GET(req: Request) {
  const q = norm(new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return Response.json([]);
  const mots = q.split(/\s+/);
  const res = catalogue.filter((p) => { const t = norm(`${p.ref} ${p.libelle}`); return mots.every((m) => t.includes(m)); }).slice(0, 8);
  return Response.json(res.map((p) => ({ ref: p.ref, libelle: p.libelle.trim() })));
}
