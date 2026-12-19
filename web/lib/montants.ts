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
  const P = pieces > 0 ? [{ libelle: "Pièces (prix catalogue)", montant: pieces, unite: "HT" as const }] : [];
  const MO = { libelle: `Main-d'œuvre ${String(mo.heures).replace(".", ",")} h (grille ${site === "LY" ? "Lyon" : "IDF"} ${R.heure} €/h)`, montant: mo.montant, unite: "HT" as const };
  const DEP = { libelle: "Déplacement (forfait)", montant: R.deplacement, unite: "HT" as const };
  if (formule.includes("hors")) candidats.push([DEP, MO, ...P], [MO, ...P], [{ libelle: "Client absent : déplacement", montant: R.deplacement, unite: "HT" }], [{ libelle: "Contrôle d'étanchéité (forfait)", montant: R.controle, unite: "HT" }]);
  if (formule.includes("essentiel")) candidats.push([MO, ...P], P);
  if (formule.includes("confort")) candidats.push(P);
  for (const c of candidats) if (c.length && Math.abs(c.reduce((s, l) => s + l.montant, 0) - total) < 0.02) return c;
  return [{ libelle: "Intervention (montant recalculé avec la grille 2026)", montant: total, unite: "HT" }];
}

export function montantsPour(kind: string, item: Record<string, unknown>): LigneMontant[] {
  const eur = r2(num(item.eur));
  switch (kind) {
    case "facture": {
      // Facture complémentaire (sous-facturation) : attendu − déjà facturé = complément, tout vient des données.
      const l = item.attendu_ht != null && item.facture_ht != null
        ? [
            { libelle: "Montant dû selon la grille 2026 et le contrat", montant: r2(num(item.attendu_ht)), unite: "HT" as const },
            { libelle: `Déjà facturé${item.facture ? ` (${item.facture})` : ""}`, montant: -r2(num(item.facture_ht)), unite: "HT" as const },
          ]
        : lignesFacture(item);
      const ht = r2(l.reduce((s, x) => s + x.montant, 0));
      return [...l, { libelle: "Total HT", montant: ht, unite: "HT" }, { libelle: "TVA 20 %", montant: r2(ht * 0.2), unite: "TVA" }, { libelle: "Total TTC", montant: r2(ht * 1.2), unite: "TTC" }];
    }
    case "garantie": {
      const achat = r2(num(item.prix_achat));
      return [
        { libelle: "Prix d'achat de la pièce", montant: achat, unite: "HT" },
        { libelle: "Forfait main-d'œuvre fabricant", montant: 65, unite: "HT" },
        { libelle: "Avoir réclamé", montant: r2(achat + 65), unite: "HT" },
      ];
    }
    case "avoir":
      return [{ libelle: "Montant facturé à tort (avoir)", montant: eur, unite: "HT" }, { libelle: "Avoir TTC", montant: r2(eur * 1.2), unite: "TTC" }];
    case "relance_paiement":
      if (item.du_ttc != null && item.encours_autorise != null)
        return [
          { libelle: `Total dû${item.factures_ouvertes ? ` (${item.factures_ouvertes} factures ouvertes)` : ""}`, montant: r2(num(item.du_ttc)), unite: "TTC" },
          { libelle: "Encours autorisé", montant: r2(num(item.encours_autorise)), unite: "TTC" },
          { libelle: "Dépassement de l'encours", montant: eur, unite: "TTC" },
        ];
      return [{ libelle: `Total échu${item.nb_factures ? ` (${item.nb_factures} factures)` : ""}`, montant: eur, unite: "TTC" }];
    case "renouvellement":
      return [{ libelle: "Prix annuel du contrat actuel", montant: eur, unite: "HT" }];
    case "proposition_contrat": {
      const l: LigneMontant[] = [];
      if (item.paye_depannages_12m != null) l.push({ libelle: "Payé en dépannages sur 12 mois", montant: r2(num(item.paye_depannages_12m)), unite: "HT" });
      if (item.essentiel != null) l.push({ libelle: "Contrat Essentiel (prix catalogue)", montant: r2(num(item.essentiel)), unite: "HT" });
      l.push({ libelle: "Contrat Confort (prix catalogue)", montant: eur, unite: "HT" });
      if (item.premium != null) l.push({ libelle: "Contrat Premium (prix catalogue)", montant: r2(num(item.premium)), unite: "HT" });
      return l;
    }
    case "proposition_controle_fgas":
      return [{ libelle: `Contrôles d'étanchéité${item.nb_equipements ? ` (${item.nb_equipements} machines)` : ""}, forfait grille 2026`, montant: eur, unite: "HT" }];
    case "kit_van":
      return [
        ...(item.prix_achat != null ? [{ libelle: "Prix d'achat unitaire", montant: r2(num(item.prix_achat)), unite: "HT" as const }] : []),
        { libelle: "Coût estimé des retours liés à cette pièce (12 mois)", montant: eur, unite: "HT" },
      ];
    default:
      if (item.devis) return [{ libelle: `Montant du devis ${item.devis}`, montant: eur, unite: "HT" }];
      return eur ? [{ libelle: "Montant concerné", montant: eur, unite: "HT" }] : [];
  }
}

export const formatMontant = (l: LigneMontant) =>
  `${l.libelle} : ${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(l.montant)} €${l.unite === "TVA" ? "" : ` ${l.unite}`}`;
