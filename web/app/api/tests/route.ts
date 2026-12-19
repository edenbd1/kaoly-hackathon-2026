import { lancerTests } from "@/lib/tests";

// Exécute réellement les tests à chaque appel (aucun résultat en cache).
export async function POST() {
  const debut = new Date().toISOString();
  const resultats = lancerTests();
  return Response.json({ debut, fin: new Date().toISOString(), resultats }, { headers: { "cache-control": "no-store" } });
}
