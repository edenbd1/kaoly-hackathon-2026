import type { Brief } from "@/lib/types";
import { eur } from "@/lib/format";

const ORDRE: Record<string, number> = { rouge: 0, orange: 1, info: 2 };
const STYLE: Record<string, string> = {
  rouge: "border-[#f3c4bd] bg-[#fdecec] text-ink",
  orange: "border-[#efd5a8] bg-[#fbf0dc] text-ink",
  info: "border-line bg-paper text-ink",
};
const ICONE: Record<string, string> = { rouge: "⛔", orange: "⚠️", info: "ℹ️" };

export const alertesTriees = (b?: Brief) => [...(b?.alertes ?? [])].sort((x, y) => (ORDRE[x.niveau] ?? 3) - (ORDRE[y.niveau] ?? 3));

/** Version courte pour la carte de la journée : alertes seulement + nombre de pièces à charger. */
export function AvantDePartirCourt({ brief }: { brief?: Brief }) {
  const al = alertesTriees(brief);
  const n = brief?.a_charger?.length ?? 0;
  if (!al.length && !n) return null;
  return (
    <div className="space-y-1.5 px-4 pt-3">
      {al.slice(0, 2).map((a, i) => (
        <div key={i} className={`rounded-sm border px-3 py-2 text-base font-semibold leading-snug ${STYLE[a.niveau] ?? STYLE.info}`}>{ICONE[a.niveau] ?? "•"} {a.texte}</div>
      ))}
      {al.length > 2 && <div className="text-sm text-muted">+ {al.length - 2} autre{al.length > 3 ? "s" : ""} alerte{al.length > 3 ? "s" : ""}</div>}
      {n > 0 && <div className="text-base">📦 {n} pièce{n > 1 ? "s" : ""} à prendre au magasin avant de partir</div>}
    </div>
  );
}

/** Version complète pour la fiche de visite. */
export default function AvantDePartir({ brief }: { brief?: Brief }) {
  if (!brief) return null;
  const al = alertesTriees(brief);
  const charger = brief.a_charger ?? [];
  const autres = brief.autres_machines ?? [];
  const rien = !al.length && !charger.length && !autres.length && !brief.impayes_client_eur && !brief.contrat_echu;
  if (rien) return null;
  return (
    <section className="mt-4 rounded-sm border-2 border-ink bg-card p-4">
      <h2 className="text-xl font-bold">Avant de partir</h2>
      {al.length > 0 && (
        <ul className="mt-3 space-y-2">
          {al.map((a, i) => (
            <li key={i} className={`rounded-sm border px-3 py-2.5 text-lg font-semibold leading-snug ${STYLE[a.niveau] ?? STYLE.info}`}>{ICONE[a.niveau] ?? "•"} {a.texte}</li>
          ))}
        </ul>
      )}
      {charger.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">📦 À charger dans le camion</h3>
          <ul className="mt-1 divide-y divide-[var(--line)] rounded-sm border rule bg-paper">
            {charger.map((p) => (
              <li key={p.ref} className="flex items-center justify-between gap-2 px-3 py-2">
                <span><span className="num text-sm font-semibold">{p.ref}</span><br /><span className="text-sm text-muted">{p.libelle.trim()}</span></span>
                <span className="shrink-0 text-right text-sm">{p.source}{p.qte_magasin != null && <><br /><span className="num text-muted">{p.qte_magasin} en stock</span></>}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {autres.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">🔧 Sur place, profites-en pour</h3>
          <ul className="mt-1 space-y-1 text-base">
            {autres.map((m) => <li key={m.id}><span className="num text-sm">{m.id}</span> {m.type} — <span className="text-muted">{m.raison}</span></li>)}
          </ul>
        </div>
      )}
      {(brief.impayes_client_eur ?? 0) > 0 && (
        <p className="mt-4 text-base">💶 Ce client nous doit <b className="num">{eur(brief.impayes_client_eur!)}</b> d&apos;échu : pas de remise, le bureau est prévenu.</p>
      )}
      {brief.contrat_echu && <p className="mt-2 text-base">📄 Son contrat est échu : propose le renouvellement, le commercial est prévenu.</p>}
    </section>
  );
}
