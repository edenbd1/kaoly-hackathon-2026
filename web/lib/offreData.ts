import "server-only";
import { getBrain } from "./data";
import type { Entrees } from "./offre";

export function entreesOffre(): Entrees {
  const b = getBrain();
  const L = (id: string) => b.leaks.find((l) => l.id === id);
  const c = b.categories ?? {};
  const rec = L("recouvrement");
  return {
    perteAnnuelle: c.perte?.annual_eur ?? 0,
    echu: c.cash?.now_eur ?? 0,
    ...baseRelances(rec?.extra, c.cash?.now_eur ?? 0),
    facturesOublieesAn: L("factures_oubliees")?.annual_eur ?? 0,
    facturesOublieesNow: L("factures_oubliees")?.now_eur ?? 0,
    garantiesAn: L("garanties")?.annual_eur ?? 0,
    garantiesNow: L("garanties")?.now_eur ?? 0,
    renouvellementsAn: L("renouvellements")?.annual_eur ?? 0,
    renouvellementsNow: L("renouvellements")?.now_eur ?? 0,
    delaiPaiementJ: Number(rec?.extra?.delai_paiement_median_j ?? 36),
  };
}

/** Base des relances créditées à l'outil : factures échues jamais relancées (ou > 90 j si le pipeline fournit l'union). */
function baseRelances(x: Record<string, unknown> | undefined, echu: number) {
  const n = (k: string) => (typeof x?.[k] === "number" ? (x[k] as number) : undefined);
  const union = n("jamais_relancees_ou_90j_eur");
  if (union != null) return { echuBase: union, echuBaseLibelle: "overdue invoices never chased or more than 90 days late" };
  const jamais = n("jamais_relancees_eur");
  if (jamais != null) return { echuBase: jamais, echuBaseLibelle: "overdue invoices never chased to date" };
  return { echuBase: echu, echuBaseLibelle: "all overdue amounts (base not broken down)" };
}
