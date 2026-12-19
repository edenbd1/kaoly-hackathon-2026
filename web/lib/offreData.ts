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
    facturesOublieesAn: L("factures_oubliees")?.annual_eur ?? 0,
    facturesOublieesNow: L("factures_oubliees")?.now_eur ?? 0,
    garantiesAn: L("garanties")?.annual_eur ?? 0,
    garantiesNow: L("garanties")?.now_eur ?? 0,
    renouvellementsAn: L("renouvellements")?.annual_eur ?? 0,
    renouvellementsNow: L("renouvellements")?.now_eur ?? 0,
    delaiPaiementJ: Number(rec?.extra?.delai_paiement_median_j ?? 36),
  };
}
