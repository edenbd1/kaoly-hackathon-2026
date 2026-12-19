// Montants des brouillons calculés par le code, jamais par le modèle de langage.
// Le modèle reçoit ces lignes comme des faits à recopier tels quels.
import { RATES, mainOeuvre } from "./billing";

export type LigneMontant = { libelle: string; montant: number; unite: "HT" | "TTC" | "TVA" };
const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: unknown) => (typeof v === "number" ? v : Number(String(v ?? "").replace(",", ".")) || 0);

/** Décompose une intervention non facturée en lignes de la grille 2026 dont la somme = item.eur. */
function lignesFacture(item: Record<string, unknown>): LigneMontant[] {
  const total = r2(num(item.eur));
  const site = item.site === "Lyon" || item.site === "LY" ? "LY" : "IDF";
  const R = RATES[site];
  const formule = String(item.formule ?? "").toLowerCase();
  const pieces = r2(num(item.pieces_eur));
  const mo = mainOeuvre(num(item.minutes), R.heure);
  const candidats: LigneMontant[][] = [];
  const P = pieces > 0 ? [{ libelle: "Parts (list price)", montant: pieces, unite: "HT" as const }] : [];
  const MO = { libelle: `Labour ${mo.heures} h (${site === "LY" ? "Lyon" : "IDF"} rate €${R.heure}/h)`, montant: mo.montant, unite: "HT" as const };
  const DEP = { libelle: "Call-out (flat fee)", montant: R.deplacement, unite: "HT" as const };
  if (formule.includes("hors")) candidats.push([DEP, MO, ...P], [MO, ...P], [{ libelle: "Customer absent: call-out", montant: R.deplacement, unite: "HT" }], [{ libelle: "Leak check (flat fee)", montant: R.controle, unite: "HT" }]);
  if (formule.includes("essentiel")) candidats.push([MO, ...P], P);
  if (formule.includes("confort")) candidats.push(P);
  for (const c of candidats) if (c.length && Math.abs(c.reduce((s, l) => s + l.montant, 0) - total) < 0.02) return c;
  return [{ libelle: "Job (amount recalculated with the 2026 rate card)", montant: total, unite: "HT" }];
}

export function montantsPour(kind: string, item: Record<string, unknown>): LigneMontant[] {
  const eur = r2(num(item.eur));
  switch (kind) {
    case "facture": {
      // Facture complémentaire (sous-facturation) : attendu − déjà facturé = complément, tout vient des données.
      const l = item.attendu_ht != null && item.facture_ht != null
        ? [
            { libelle: "Amount due under the 2026 rate card and contract", montant: r2(num(item.attendu_ht)), unite: "HT" as const },
            { libelle: `Already invoiced${item.facture ? ` (${item.facture})` : ""}`, montant: -r2(num(item.facture_ht)), unite: "HT" as const },
          ]
        : lignesFacture(item);
      const ht = r2(l.reduce((s, x) => s + x.montant, 0));
      return [...l, { libelle: "Total excl. VAT", montant: ht, unite: "HT" }, { libelle: "VAT 20%", montant: r2(ht * 0.2), unite: "TVA" }, { libelle: "Total incl. VAT", montant: r2(ht * 1.2), unite: "TTC" }];
    }
    case "garantie": {
      const achat = r2(num(item.prix_achat));
      return [
        { libelle: "Part purchase price", montant: achat, unite: "HT" },
        { libelle: "Manufacturer labour flat fee", montant: 65, unite: "HT" },
        { libelle: "Credit claimed", montant: r2(achat + 65), unite: "HT" },
      ];
    }
    case "avoir":
      return [{ libelle: "Amount wrongly invoiced (credit note)", montant: eur, unite: "HT" }, { libelle: "Credit note incl. VAT", montant: r2(eur * 1.2), unite: "TTC" }];
    case "relance_paiement":
      if (item.du_ttc != null && item.encours_autorise != null)
        return [
          { libelle: `Total due${item.factures_ouvertes ? ` (${item.factures_ouvertes} open invoices)` : ""}`, montant: r2(num(item.du_ttc)), unite: "TTC" },
          { libelle: "Credit limit", montant: r2(num(item.encours_autorise)), unite: "TTC" },
          { libelle: "Credit limit exceeded by", montant: eur, unite: "TTC" },
        ];
      return [{ libelle: `Total overdue${item.nb_factures ? ` (${item.nb_factures} invoices)` : ""}`, montant: eur, unite: "TTC" }];
    case "renouvellement":
      return [{ libelle: "Current contract annual price", montant: eur, unite: "HT" }];
    case "proposition_contrat": {
      const l: LigneMontant[] = [];
      if (item.paye_depannages_12m != null) l.push({ libelle: "Paid in repairs over 12 months", montant: r2(num(item.paye_depannages_12m)), unite: "HT" });
      if (item.essentiel != null) l.push({ libelle: "Essentiel contract (list price)", montant: r2(num(item.essentiel)), unite: "HT" });
      l.push({ libelle: "Confort contract (list price)", montant: eur, unite: "HT" });
      if (item.premium != null) l.push({ libelle: "Premium contract (list price)", montant: r2(num(item.premium)), unite: "HT" });
      return l;
    }
    case "proposition_controle_fgas":
      return [{ libelle: `Leak checks${item.nb_equipements ? ` (${item.nb_equipements} machines)` : ""}, 2026 rate card flat fee`, montant: eur, unite: "HT" }];
    case "kit_van":
      return [
        ...(item.prix_achat != null ? [{ libelle: "Unit purchase price", montant: r2(num(item.prix_achat)), unite: "HT" as const }] : []),
        { libelle: "Estimated cost of return visits due to this part (12 months)", montant: eur, unite: "HT" },
      ];
    default:
      if (item.devis) return [{ libelle: `Quote amount ${item.devis}`, montant: eur, unite: "HT" }];
      return eur ? [{ libelle: "Amount concerned", montant: eur, unite: "HT" }] : [];
  }
}

export const formatMontant = (l: LigneMontant) =>
  `${l.libelle}: ${l.montant < 0 ? "-" : ""}€${new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(l.montant))}${l.unite === "TVA" ? "" : l.unite === "HT" ? " excl. VAT" : " incl. VAT"}`;
