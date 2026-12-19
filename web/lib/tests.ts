import "server-only";
// « Tests pièges » : cas fixes tirés des vraies données, exécutés à la demande contre le vrai code
// (moteur de facturation, règle de confirmation des pièces, parseurs). Les valeurs attendues viennent
// des documents (grille 2026, conditions des contrats) et des lignes brutes citées, jamais du moteur.
import { calculerFacture, mainOeuvre } from "./billing";
import { catalogueByRef, findJob } from "./data";
import { confirmerPieces } from "./confirmation";
import { frdate, frnum } from "./parse";

export type Resultat = { id: string; titre: string; source: string; attendu: string; obtenu: string; ok: boolean; a: string; ms: number };

const prix = (ref: string) => catalogueByRef.get(ref)!.prix_vente_ht;
const r2 = (n: number) => Math.round(n * 100) / 100;
const job = (id: string) => {
  const f = findJob(id);
  if (!f) throw new Error(`${id} absent de tournee.json`);
  return f.job;
};
const fmt = (v: unknown) => (typeof v === "number" ? `${v}` : JSON.stringify(v));

type Cas = { id: string; titre: string; source: string; run: () => { attendu: unknown; obtenu: unknown } };

const CAS: Cas[] = [
  {
    id: "premium-zero", titre: "Client Premium, retour avec pièce : 0 € facturé",
    source: "PLAN-2026-0030 (Premium, retour) · conditions_contrats_2026.md",
    run: () => {
      const j = job("PLAN-2026-0030");
      const f = calculerFacture(j, { duree_min: 75, pieces: [{ ref: "FLUID-UNI-142", quantite: 2 }] }, catalogueByRef);
      return { attendu: 0, obtenu: f.total_ht };
    },
  },
  {
    id: "confort-retour", titre: "Confort, retour : pièces seulement (ni déplacement ni main-d'œuvre)",
    source: "PLAN-2026-0060 (Confort, retour, pièce attendue VCOND-FRI-149)",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0060"), { duree_min: 50, pieces: [{ ref: "VCOND-FRI-149", quantite: 1 }] }, catalogueByRef);
      return { attendu: prix("VCOND-FRI-149"), obtenu: f.total_ht };
    },
  },
  {
    id: "essentiel-61", titre: "Essentiel, 61 min : 1,5 h de main-d'œuvre + pièce, déplacement inclus",
    source: "PLAN-2026-0164 (Essentiel, IDF) · grille 2026 : 92 €/h, demi-heure entamée",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0164"), { duree_min: 61, pieces: [{ ref: "MOTEX-KAL-100", quantite: 1 }] }, catalogueByRef);
      return { attendu: r2(1.5 * 92 + prix("MOTEX-KAL-100")), obtenu: f.total_ht };
    },
  },
  {
    id: "mo-61", titre: "Main-d'œuvre : 61 min → 1,5 h ; 10 min → 1 h minimum ; 90 min → 1,5 h",
    source: "grille_tarifaire_2026.md",
    run: () => ({ attendu: [1.5, 1, 1.5], obtenu: [mainOeuvre(61, 92).heures, mainOeuvre(10, 92).heures, mainOeuvre(90, 92).heures] }),
  },
  {
    id: "absent-hc", titre: "Client absent, hors contrat : déplacement seul (79 € IDF)",
    source: "PLAN-2026-0144 (hors contrat, IDF)",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0144"), { duree_min: 0, pieces: [], client_absent: true }, catalogueByRef);
      return { attendu: 79, obtenu: f.total_ht };
    },
  },
  {
    id: "hc-litteral", titre: "Formule écrite « Hors contrat » : pas lue comme un contrat",
    source: "PLAN-2026-0144 · champ contrat.formule = \"Hors contrat\"",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0144"), { duree_min: 30, pieces: [] }, catalogueByRef);
      return { attendu: 79 + 92, obtenu: f.total_ht };
    },
  },
  {
    id: "lyon-hc", titre: "Lyon hors contrat, 61 min sans pièce : 69 + 1,5 × 86",
    source: "PLAN-2026-0184 (Vénissieux) · grille Lyon 2026",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0184"), { duree_min: 61, pieces: [] }, catalogueByRef);
      return { attendu: 69 + 1.5 * 86, obtenu: f.total_ht };
    },
  },
  {
    id: "garantie-conso", titre: "Garantie : évaporateur réclamé (achat + 65 €), fluide exclu (consommable)",
    source: "PLAN-2026-0184 (sous garantie) · garanties_fabricants.md",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0184"), { duree_min: 60, pieces: [{ ref: "VEVAP-INO-100", quantite: 1 }, { ref: "FLUID-UNI-100", quantite: 2 }] }, catalogueByRef);
      return { attendu: [{ ref: "VEVAP-INO-100", avoir_estime_ht: r2(catalogueByRef.get("VEVAP-INO-100")!.prix_achat_ht + 65) }], obtenu: f.garantie.pieces };
    },
  },
  {
    id: "piece-non-dite", titre: "Pièce décrite sans référence dite : « à confirmer », non facturée",
    source: "règle de /api/rapport · PLAN-2026-0174",
    run: () => {
      const note = "J'ai changé le régulateur, ça refroidit, 40 minutes.";
      const [p] = confirmerPieces([{ ref: "REGUL-KAL-100", quantite: 1 }], note, catalogueByRef, null);
      const f = calculerFacture(job("PLAN-2026-0174"), { duree_min: 40, pieces: p.confirmee ? [p] : [] }, catalogueByRef);
      return { attendu: { confirmee: false, total_ht: 0 }, obtenu: { confirmee: p.confirmee, total_ht: f.total_ht } };
    },
  },
  {
    id: "piece-dite", titre: "Référence prononcée : confirmée et facturée (Confort → pièce seule)",
    source: "règle de /api/rapport · PLAN-2026-0174",
    run: () => {
      const note = "Changé le régulateur regul kal 100, 40 minutes.";
      const [p] = confirmerPieces([{ ref: "regul-kal-100", quantite: 1 }], note, catalogueByRef, null);
      const f = calculerFacture(job("PLAN-2026-0174"), { duree_min: 40, pieces: [p] }, catalogueByRef);
      return { attendu: { confirmee: true, total_ht: prix("REGUL-KAL-100") }, obtenu: { confirmee: p.confirmee, total_ht: f.total_ht } };
    },
  },
  {
    id: "frnum-lyon", titre: "Montant EBP « 1 140,00 » → 1140 ; « 1\u202f368,00 » (espace fine) → 1368",
    source: "factures_lyon_ebp.csv, ligne LY-F2024-00089",
    run: () => ({ attendu: [1140, 1368, null], obtenu: [frnum("1 140,00"), frnum("1\u202f368,00"), frnum("")] }),
  },
  {
    id: "frdate-mixte", titre: "Dates mélangées : 15/01/25, 15/02/2025, 2026-12-01 ; 31/02/2025 rejetée",
    source: "factures_lyon_ebp.csv, ligne LY-F2024-00089 (échéance jj/mm/aa, règlement jj/mm/aaaa)",
    run: () => ({ attendu: ["2025-01-15", "2025-02-15", "2026-12-01", null], obtenu: [frdate("15/01/25"), frdate("15/02/2025"), frdate("2026-12-01"), frdate("31/02/2025")] }),
  },
  {
    id: "tva", titre: "TVA 20 % et TTC arrondis au centime",
    source: "PLAN-2026-0164",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0164"), { duree_min: 61, pieces: [{ ref: "MOTEX-KAL-100", quantite: 1 }] }, catalogueByRef);
      return { attendu: [r2(f.total_ht * 0.2), r2(f.total_ht * 1.2)], obtenu: [f.tva, f.total_ttc] };
    },
  },
];

export function lancerTests(): Resultat[] {
  return CAS.map((c) => {
    const t0 = performance.now();
    let attendu = "", obtenu = "", ok = false;
    try {
      const r = c.run();
      attendu = fmt(r.attendu); obtenu = fmt(r.obtenu); ok = attendu === obtenu;
    } catch (e) {
      obtenu = `erreur : ${(e as Error).message}`;
    }
    return { id: c.id, titre: c.titre, source: c.source, attendu, obtenu, ok, a: new Date().toISOString(), ms: r2(performance.now() - t0) };
  });
}
