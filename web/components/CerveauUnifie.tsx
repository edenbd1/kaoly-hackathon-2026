import Link from "next/link";
import { getMeta } from "@/lib/data";
import { dateFr, nb } from "@/lib/format";
import { TitreSection } from "./EnTete";

// Citations verbatim : data/entretiens/15_directeur_agence_lyon.md et 07_planificatrice_lyon.md
const Q_DIRECTEUR = "Ce qu'il me faut, c'est l'app, et que Paris arrête de créer nos clients en double dans son CRM.";
const Q_PLANIF = "Les techniciens s'appellent par leurs initiales sur les bons. Il y a deux paires de techniciens avec les mêmes initiales, ça fait des erreurs.";

/** Ce que Paris (Sellsy) et Lyon (EBP) ne savaient pas l'une de l'autre, rapproché par le pipeline. */
export default function CerveauUnifie({ compact = false }: { compact?: boolean }) {
  const r = getMeta().reconciliation;
  if (!r) return null;
  const pctAmb = r.bons_lyon_total ? Math.round(((r.bons_lyon_ambigus ?? 0) / r.bons_lyon_total) * 100) : null;

  if (compact)
    return (
      <section className="rounded-sm border rule bg-card p-5 sm:p-7">
        <div className="text-xs uppercase tracking-wider text-muted">Le cerveau unifié</div>
        <h2 className="display mt-1 text-2xl font-semibold">Ce que Paris et Lyon ne savaient pas l&apos;une de l&apos;autre</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div><div className="num text-3xl font-semibold text-leak">{nb(r.clients_lyon_recrees_dans_sellsy ?? 0)}</div><div className="text-sm">clients lyonnais recréés dans le CRM de Paris{r.dont_contrat_cote_lyon ? `, dont ${r.dont_contrat_cote_lyon} sous contrat à Lyon` : ""}</div></div>
          <div><div className="num text-3xl font-semibold text-warn">{nb(r.bons_lyon_ambigus ?? 0)}</div><div className="text-sm">bons lyonnais signés d&apos;initiales partagées par deux techniciens{pctAmb != null ? ` (${pctAmb} %)` : ""}</div></div>
          <div><div className="num text-3xl font-semibold text-ok">{nb(r.bons_resolus ?? 0)}</div><div className="text-sm">attribués au bon technicien grâce au planning RH et au métier</div></div>
        </div>
        <p className="mt-4 text-sm italic text-muted">« {Q_DIRECTEUR} » — directeur d&apos;agence Lyon</p>
        <p className="mt-2 text-sm"><Link href="/sources#cerveau" className="underline">Le détail et la méthode →</Link></p>
      </section>
    );

  return (
    <section id="cerveau" className="mt-20 scroll-mt-24">
      <TitreSection titre="Le cerveau unifié : ce que les deux sociétés ne savaient pas l'une de l'autre" sous="Paris (Sellsy) et Lyon (EBP) relus ensemble, client par client et bon par bon." />
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="rounded-sm border rule bg-card p-4">
          <blockquote className="display text-lg italic leading-snug">« {Q_DIRECTEUR} »</blockquote>
          <p className="text-sm text-muted">Directeur d&apos;agence Lyon (entretien)</p>
          <p className="mt-3">
            <b className="num">{nb(r.clients_doublons_paris ?? 0)}</b> fiches en double dans Sellsy
            {r.clients_doublons_paris_siret ? <> (<span className="num">{r.clients_doublons_paris_siret}</span> SIRET)</> : null}.
            {" "}<b className="num">{nb(r.clients_lyon_recrees_dans_sellsy ?? 0)}</b> clients lyonnais ont été recréés côté Paris
            {r.dont_contrat_cote_lyon ? <>, dont <b className="num">{r.dont_contrat_cote_lyon}</b> sous contrat à Lyon</> : null}.
          </p>
          {!!r.exemples_doublons?.length && (
            <table className="mt-3 w-full text-xs">
              <thead className="text-left text-muted"><tr><th className="py-1">Sellsy (Paris)</th><th>EBP (Lyon)</th><th>SIRET</th><th>Créé côté Paris</th></tr></thead>
              <tbody>
                {r.exemples_doublons.slice(0, 5).map((d) => (
                  <tr key={d.paris} className="border-t rule align-top">
                    <td className="py-1 pr-2">{d.nom_paris}<br /><span className="num text-muted">{d.paris}</span></td>
                    <td className="pr-2">{d.nom_lyon}<br /><span className="num text-muted">{d.lyon}</span></td>
                    <td className="num pr-2">{d.siret}</td>
                    <td className="num whitespace-nowrap">{d.cree_dans_sellsy ? dateFr(d.cree_dans_sellsy) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="rounded-sm border rule bg-card p-4">
          <blockquote className="display text-lg italic leading-snug">« {Q_PLANIF} »</blockquote>
          <p className="text-sm text-muted">Planificatrice Lyon (entretien)</p>
          <ul className="mt-3 space-y-1">
            {r.initiales_ambigues?.map((a) => (
              <li key={a.initiales}><span className="num font-semibold">{a.initiales}</span> = {a.techniciens.join(" ou ")}</li>
            ))}
          </ul>
          <p className="mt-3">
            <b className="num">{nb(r.bons_lyon_ambigus ?? 0)}</b> bons lyonnais sur <span className="num">{nb(r.bons_lyon_total ?? 0)}</span> portent ces initiales.
            {" "}<b className="num text-ok">{nb(r.bons_resolus ?? 0)}</b> sont désormais attribués sans ambiguïté ; les autres restent signalés, pas devinés.
          </p>
        </div>
      </div>
      {r.methode && <p className="mt-3 max-w-3xl text-sm text-muted">Méthode : {r.methode}</p>}
    </section>
  );
}
