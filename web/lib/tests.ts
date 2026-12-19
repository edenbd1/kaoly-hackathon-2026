import "server-only";
// « Tests pièges » : cas fixes tirés des vraies données, exécutés à la demande contre le vrai code
// (moteur de facturation, règle de confirmation des pièces, parseurs). Les valeurs attendues viennent
// des documents (grille 2026, conditions des contrats) et des lignes brutes citées, jamais du moteur.
import { calculerFacture, mainOeuvre } from "./billing";
import { catalogueByRef, findJob } from "./data";
import { frdate, frnum } from "./parse";
import { cloturer } from "./cloture";

export type Resultat = { id: string; titre: string; source: string; attendu: string; obtenu: string; ok: boolean; a: string; ms: number };

const prix = (ref: string) => catalogueByRef.get(ref)!.prix_vente_ht;
const r2 = (n: number) => Math.round(n * 100) / 100;
const job = (id: string) => {
  const f = findJob(id);
  if (!f) throw new Error(`${id} missing from tournee.json`);
  return f.job;
};
const fmt = (v: unknown) => (typeof v === "number" ? `${v}` : JSON.stringify(v));

type Cas = { id: string; titre: string; source: string; run: () => { attendu: unknown; obtenu: unknown } };

const CAS: Cas[] = [
  {
    id: "premium-zero", titre: "Premium customer, return visit with part: €0 invoiced",
    source: "PLAN-2026-0030 (Premium, return visit) · conditions_contrats_2026.md",
    run: () => {
      const j = job("PLAN-2026-0030");
      const f = calculerFacture(j, { duree_min: 75, pieces: [{ ref: "FLUID-UNI-142", quantite: 2 }] }, catalogueByRef);
      return { attendu: 0, obtenu: f.total_ht };
    },
  },
  {
    id: "confort-retour", titre: "Confort, return visit: parts only (no call-out or labour)",
    source: "PLAN-2026-0060 (Confort, return visit, expected part VCOND-FRI-149)",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0060"), { duree_min: 50, pieces: [{ ref: "VCOND-FRI-149", quantite: 1 }] }, catalogueByRef);
      return { attendu: prix("VCOND-FRI-149"), obtenu: f.total_ht };
    },
  },
  {
    id: "essentiel-61", titre: "Essentiel, 61 min: 1.5 h labour + part, call-out included",
    source: "PLAN-2026-0164 (Essentiel, IDF) · 2026 rate card: €92/h, per started half-hour",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0164"), { duree_min: 61, pieces: [{ ref: "MOTEX-KAL-100", quantite: 1 }] }, catalogueByRef);
      return { attendu: r2(1.5 * 92 + prix("MOTEX-KAL-100")), obtenu: f.total_ht };
    },
  },
  {
    id: "mo-61", titre: "Labour: 61 min → 1.5 h; 10 min → 1 h minimum; 90 min → 1.5 h",
    source: "grille_tarifaire_2026.md",
    run: () => ({ attendu: [1.5, 1, 1.5], obtenu: [mainOeuvre(61, 92).heures, mainOeuvre(10, 92).heures, mainOeuvre(90, 92).heures] }),
  },
  {
    id: "absent-hc", titre: "Customer absent, no contract: call-out only (€79 IDF)",
    source: "PLAN-2026-0144 (no contract, IDF)",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0144"), { duree_min: 0, pieces: [], client_absent: true }, catalogueByRef);
      return { attendu: 79, obtenu: f.total_ht };
    },
  },
  {
    id: "hc-litteral", titre: "Plan written as “Hors contrat”: not read as a contract",
    source: "PLAN-2026-0144 · field contrat.formule = \"Hors contrat\"",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0144"), { duree_min: 30, pieces: [] }, catalogueByRef);
      return { attendu: 79 + 92, obtenu: f.total_ht };
    },
  },
  {
    id: "lyon-hc", titre: "Lyon, no contract, 61 min without parts: 69 + 1.5 × 86",
    source: "PLAN-2026-0184 (Vénissieux) · 2026 Lyon rate card",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0184"), { duree_min: 61, pieces: [] }, catalogueByRef);
      return { attendu: 69 + 1.5 * 86, obtenu: f.total_ht };
    },
  },
  {
    id: "garantie-conso", titre: "Warranty: evaporator claimed (cost + €65), refrigerant excluded (consumable)",
    source: "PLAN-2026-0184 (under warranty) · garanties_fabricants.md",
    run: () => {
      const f = calculerFacture(job("PLAN-2026-0184"), { duree_min: 60, pieces: [{ ref: "VEVAP-INO-100", quantite: 1 }, { ref: "FLUID-UNI-100", quantite: 2 }] }, catalogueByRef);
      return { attendu: [{ ref: "VEVAP-INO-100", avoir_estime_ht: r2(catalogueByRef.get("VEVAP-INO-100")!.prix_achat_ht + 65) }], obtenu: f.garantie.pieces };
    },
  },
  {
    id: "cloture-hors-catalogue", titre: "3-tap close-out: an off-catalogue reference is rejected, nothing is invoiced",
    source: "/api/cloture rule · PLAN-2026-0174",
    run: () => {
      const r = cloturer(job("PLAN-2026-0174"), { resultat: "resolu", pieces: ["XXX-INVENTEE-999"], duree_min: 30 }, catalogueByRef);
      return { attendu: { pieces: 0, total_ht: 0 }, obtenu: { pieces: r.rapport.pieces.length, total_ht: r.facture.total_ht } };
    },
  },
  {
    id: "cloture-piece-touchee", titre: "3-tap close-out: part tapped, invoiced (Confort → part only)",
    source: "/api/cloture rule · PLAN-2026-0174",
    run: () => {
      const r = cloturer(job("PLAN-2026-0174"), { resultat: "resolu", pieces: ["REGUL-KAL-100"], duree_min: 30 }, catalogueByRef);
      return { attendu: { total_ht: prix("REGUL-KAL-100") }, obtenu: { total_ht: r.facture.total_ht } };
    },
  },
  {
    id: "frnum-lyon", titre: "EBP amount “1 140,00” → 1140; “1\u202f368,00” (thin space) → 1368",
    source: "factures_lyon_ebp.csv, row LY-F2024-00089",
    run: () => ({ attendu: [1140, 1368, null], obtenu: [frnum("1 140,00"), frnum("1\u202f368,00"), frnum("")] }),
  },
  {
    id: "frdate-mixte", titre: "Mixed dates: 15/01/25, 15/02/2025, 2026-12-01; 31/02/2025 rejected",
    source: "factures_lyon_ebp.csv, row LY-F2024-00089 (due date dd/mm/yy, payment dd/mm/yyyy)",
    run: () => ({ attendu: ["2025-01-15", "2025-02-15", "2026-12-01", null], obtenu: [frdate("15/01/25"), frdate("15/02/2025"), frdate("2026-12-01"), frdate("31/02/2025")] }),
  },
  {
    id: "tva", titre: "20% VAT and total incl. VAT rounded to the cent",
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
      obtenu = `error: ${(e as Error).message}`;
    }
    return { id: c.id, titre: c.titre, source: c.source, attendu, obtenu, ok, a: new Date().toISOString(), ms: r2(performance.now() - t0) };
  });
}
