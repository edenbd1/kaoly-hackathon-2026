import { getBrain, getMeta, tournee } from "@/lib/data";
import { EnTete, TitreSection } from "@/components/EnTete";
import { dateFr, eur, nb } from "@/lib/format";
import { MODELS } from "@/lib/ai";
import { AGENTS } from "@/lib/gardeFous";
import Confiance from "@/components/Confiance";
import JournalAudit from "@/components/JournalAudit";
import TestsPieges from "@/components/TestsPieges";
import CerveauUnifie from "@/components/CerveauUnifie";
import { backtestPieces, legendeBacktest } from "@/lib/pieces";

export const metadata = { title: "Sources et méthode — frima" };

// Fichiers regroupés par usage ; les nombres de lignes viennent de web/data/meta.json (écrit par le pipeline).
const GROUPES: { fichiers: string[]; role: string }[] = [
  { fichiers: ["interventions/interventions_idf.csv"], role: "visites Paris (appli terrain depuis juin 2025, papier avant)" },
  { fichiers: ["interventions/interventions_lyon.csv"], role: "bons papier lyonnais ressaisis (séparateur ;, BOM, dates jj/mm/aa, durées « 1h16 »)" },
  { fichiers: ["finance/factures_idf_sage.csv", "finance/factures_lyon_ebp.csv"], role: "factures Sage + EBP, rapprochées par n° d'intervention / Réf. bon" },
  { fichiers: ["parc/parc_equipements.csv", "contrats/contrats_maintenance.csv"], role: "machines et contrats : formule active à la date de chaque visite" },
  { fichiers: ["interventions/pieces_utilisees.csv", "stock/catalogue_pieces.csv", "stock/stock_magasins.csv", "stock/stock_vehicules.csv"], role: "pièces posées, catalogue, stock magasins, stock réel des camions vs kit 2019" },
  { fichiers: ["stock/garanties_constructeur.csv"], role: "demandes de garantie réellement envoyées" },
  { fichiers: ["telephonie/appels_aircall.csv"], role: "appels : attente, décroché, motif" },
  { fichiers: ["messagerie/courriels.jsonl", "messagerie/teams.jsonl"], role: "e-mails des boîtes partagées et messages Teams" },
  { fichiers: ["crm/clients_idf_sellsy.csv", "crm/clients_lyon_ebp.csv", "commerce/devis.csv"], role: "clients Sellsy / EBP et devis" },
  { fichiers: ["interventions/interventions_planifiees.csv", "rh/planning_techniciens.csv", "rh/salaries.csv"], role: "semaine du 1er au 5 décembre 2026 et équipes, qui alimentent « Ma tournée »" },
];


export default function Sources() {
  const b = getBrain();
  const meta = getMeta();
  const rc = meta.row_counts ?? {};
  const v = meta.validation;
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <EnTete chip={<>Calcul du {b.generated_at ? dateFr(b.generated_at) : "—"} · exports du {dateFr(b.export_date)}</>} titre="Sources et méthode"
        sous="Rien n'est saisi à la main. Tout vient des exports bruts." />

      <div><Confiance /></div>
      {!v && <p className="mt-2 text-muted">Validation indisponible (meta.json absent).</p>}

      <div className="mt-20" id="methodes"><TitreSection titre="Chaque chiffre, d'où il vient" sous="La méthode de chaque fuite, telle que le pipeline l'applique." /></div>
      <details className="card mt-3 p-4"><summary className="cursor-pointer font-medium">Voir le détail</summary>
      <ul className="mt-3 space-y-4">
        {b.leaks.map((l) => (
          <li key={l.id} className="rounded-sm border rule bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <a href={`/lundi#${l.id}`} className="font-semibold underline">{l.title}</a>
              <span className="num shrink-0 whitespace-nowrap text-sm">{l.category === "cash" ? `${eur(l.annual_eur)} (une fois)` : l.annual_eur === 0 && l.now_eur > 0 ? `${eur(l.now_eur)} (stock)` : l.montant_unite ? `${eur(l.annual_eur)} ${l.montant_unite}` : `${l.montant_prefixe ? `${l.montant_prefixe} ` : ""}${eur(l.annual_eur)} / an`} · {nb(l.count)} lignes</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted">{l.method}</p>
          </li>
        ))}
      </ul>

      </details>

      <div className="mt-20"><TitreSection titre="Fichiers utilisés" sous="Les exports bruts de Paris et de Lyon, avec leur nombre de lignes." /></div>
      <details className="card mt-3 p-4"><summary className="cursor-pointer font-medium">Voir le détail</summary>
      <ul className="mt-3 divide-y divide-[var(--line)] rounded-sm border rule bg-card">
        {GROUPES.map((g) => (
          <li key={g.fichiers[0]} className="px-4 py-2.5">
            {g.fichiers.map((f) => (
              <div key={f} className="flex justify-between gap-3 text-sm">
                <span className="num min-w-0 break-all">{f}</span>
                <span className="num shrink-0 whitespace-nowrap text-muted">{rc[f] != null ? `${nb(rc[f])} lignes` : ""}</span>
              </div>
            ))}
            <div className="text-sm text-muted">{g.role}</div>
          </li>
        ))}
        <li className="px-4 py-2.5 text-sm"><span className="num">documents/* · entretiens/*</span><div className="text-muted">grille tarifaire, conditions de contrat, mémo F-gas, garanties fabricants, 15 entretiens</div></li>
      </ul>

      </details>

      <div className="mt-20"><TitreSection titre="Où l'IA intervient, et où elle n'intervient pas" /></div>
      <details className="card mt-3 p-4"><summary className="cursor-pointer font-medium">Voir le détail</summary>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
        <li><b>Chiffres, rapprochements, factures, montants des brouillons :</b> code déterministe (pandas côté pipeline, TypeScript côté serveur). Aucun montant n&apos;est calculé par un modèle.</li>
        <li><b>Dictée du technicien → bon structuré :</b> un modèle de langage extrait résultat, pièces, durée et SMS client. Une pièce n&apos;est facturée que si sa référence a été dite ou est la pièce attendue ; sinon elle reste « à confirmer ».</li>
        <li><b>Brouillons d&apos;action</b> (garantie, avoir, relance, renouvellement…) : texte rédigé à partir des champs de la ligne choisie, montants fournis par le moteur, à relire avant envoi.</li>
        <li>Modèles via Vercel AI Gateway : <span className="num">{MODELS.join(" → ")}</span> (bascule automatique en cas d&apos;accès refusé ou de limite de débit ; le modèle utilisé est affiché sous chaque résultat).</li>
      </ul>
      </details>

      <section id="garde-fous" className="mt-20 scroll-mt-24">
        <TitreSection titre="Garde-fous des agents" sous="Aucun agent n'envoie quoi que ce soit, et aucun ne calcule un montant." />
        <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
          <li><b>Aucun agent n&apos;envoie quoi que ce soit.</b> Il prépare un brouillon ; un salarié le relit, le modifie et l&apos;envoie depuis ses outils habituels.</li>
          <li><b>Les montants sont injectés par le moteur</b> (grille 2026, contrats, catalogue) ; il est interdit au modèle d&apos;en calculer ou d&apos;en ajouter.</li>
          <li><b>Chaque agent ne lit que la ligne concernée</b> et ne produit que son type de document.</li>
          <li><b>Chaque préparation est journalisée</b> (ci-dessous pour cette session).</li>
        </ul>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] rounded-sm border rule bg-card text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b rule"><th className="p-2">Agent</th><th className="p-2">Peut préparer</th><th className="p-2">Lit</th><th className="p-2">Calcule un montant</th><th className="p-2">Envoie</th></tr>
            </thead>
            <tbody>
              {AGENTS.map((a) => (
                <tr key={a.agent} className="border-t rule align-top">
                  <td className="p-2 font-medium">{a.agent}</td>
                  <td className="p-2">{a.documents}</td>
                  <td className="p-2 text-muted">{a.lit}</td>
                  <td className="p-2">non — moteur</td>
                  <td className="p-2 font-semibold text-leak">jamais</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4"><JournalAudit /></div>
      </section>

      <CerveauUnifie />

      <BacktestPieces />

      <section id="tests" className="mt-20 scroll-mt-24">
        <TitreSection titre="Tests pièges, en direct" />
        <p className="mt-2 max-w-3xl leading-relaxed">
          13 cas fixes tirés des vraies données (visites, lignes de factures EBP) exécutés maintenant, sur le serveur, contre le code
          qui calcule les factures : moteur de facturation, règle « pièce dite ou non facturée », lecture des montants et dates Lyon.
          Les valeurs attendues viennent de la grille 2026, des conditions de contrat et du catalogue — pas du moteur.
        </p>
        <TestsPieges />
      </section>

      <p className="mt-6 text-sm text-muted">Tournée : {tournee.techs.length} techniciens, {tournee.sources.length} fichiers sources.</p>
    </main>
  );
}

function BacktestPieces() {
  const b = backtestPieces();
  if (!b) return null;
  return (
    <section id="pieces" className="mt-20 scroll-mt-24">
      <TitreSection titre="Pièces à charger : testé avant d'être montré" />
      <div className="mt-3 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-sm border-2 border-ok bg-card p-3"><div className="num text-3xl font-semibold text-ok">{String(b.app_top3_pct ?? b.top3_pct).replace(".", ",")} %</div><div className="text-sm text-muted">top 3 — version de l&apos;appli (symptôme + marque/type)</div></div>
        <div className="rounded-sm border rule bg-card p-3"><div className="num text-3xl font-semibold">{String(b.top3_pct).replace(".", ",")} %</div><div className="text-sm text-muted">top 3 — version complète (+ historique machine)</div></div>
        <div className="rounded-sm border rule bg-card p-3"><div className="num text-3xl font-semibold">{String(b.top5_pct).replace(".", ",")} %</div><div className="text-sm text-muted">top 5 — version complète</div></div>
        <div className="rounded-sm border rule bg-card p-3"><div className="num text-3xl font-semibold text-muted">{String(b.baseline_top3_pct).replace(".", ",")} %</div><div className="text-sm text-muted">kit standard (top 3 global)</div></div>
      </div>
      <p className="mt-3 max-w-3xl font-semibold">{legendeBacktest()}.</p>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">{b.method} {new Intl.NumberFormat("fr-FR").format(b.n_test)} dépannages de test. Calcul déterministe, sans modèle de langage ; utilisé sur la page Client.</p>
    </section>
  );
}
