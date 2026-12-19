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

export const metadata = { title: "Sources and method — frima" };

// Fichiers regroupés par usage ; les nombres de lignes viennent de web/data/meta.json (écrit par le pipeline).
const GROUPES: { fichiers: string[]; role: string }[] = [
  { fichiers: ["interventions/interventions_idf.csv"], role: "Paris visits (field app since June 2025, paper before)" },
  { fichiers: ["interventions/interventions_lyon.csv"], role: "Lyon paper job sheets re-keyed (; separator, BOM, dd/mm/yy dates, durations like “1h16”)" },
  { fichiers: ["finance/factures_idf_sage.csv", "finance/factures_lyon_ebp.csv"], role: "Sage + EBP invoices, matched by job number / sheet ref." },
  { fichiers: ["parc/parc_equipements.csv", "contrats/contrats_maintenance.csv"], role: "equipment and contracts: plan active on the date of each visit" },
  { fichiers: ["interventions/pieces_utilisees.csv", "stock/catalogue_pieces.csv", "stock/stock_magasins.csv", "stock/stock_vehicules.csv"], role: "parts fitted, catalogue, warehouse stock, actual van stock vs 2019 kit" },
  { fichiers: ["stock/garanties_constructeur.csv"], role: "warranty claims actually sent" },
  { fichiers: ["telephonie/appels_aircall.csv"], role: "calls: wait time, answered, reason" },
  { fichiers: ["messagerie/courriels.jsonl", "messagerie/teams.jsonl"], role: "shared-mailbox e-mails and Teams messages" },
  { fichiers: ["crm/clients_idf_sellsy.csv", "crm/clients_lyon_ebp.csv", "commerce/devis.csv"], role: "Sellsy / EBP customers and quotes" },
  { fichiers: ["interventions/interventions_planifiees.csv", "rh/planning_techniciens.csv", "rh/salaries.csv"], role: "week of 1–5 December 2026 and teams, feeding “My round”" },
];


export default function Sources() {
  const b = getBrain();
  const meta = getMeta();
  const rc = meta.row_counts ?? {};
  const v = meta.validation;
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <EnTete chip={<>Computed {b.generated_at ? dateFr(b.generated_at) : "—"} · exports dated {dateFr(b.export_date)}</>} titre="Sources and method"
        sous="Nothing is entered by hand. Everything comes from the raw exports." />

      <div><Confiance /></div>
      {!v && <p className="mt-2 text-muted">Validation unavailable (meta.json missing).</p>}

      <div className="mt-20" id="methodes"><TitreSection titre="Where every number comes from" sous="The method for each leak, as the pipeline applies it." /></div>
      <details className="card mt-3 p-4"><summary className="cursor-pointer font-medium">See details</summary>
      <ul className="mt-3 space-y-4">
        {b.leaks.map((l) => (
          <li key={l.id} className="rounded-sm border rule bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <a href={`/lundi#${l.id}`} className="font-semibold underline">{l.title}</a>
              <span className="num shrink-0 whitespace-nowrap text-sm">{l.category === "cash" ? `${eur(l.annual_eur)} (one-off)` : l.annual_eur === 0 && l.now_eur > 0 ? `${eur(l.now_eur)} (stock)` : l.montant_unite ? `${eur(l.annual_eur)} ${l.montant_unite}` : `${l.montant_prefixe ? `${l.montant_prefixe} ` : ""}${eur(l.annual_eur)} / year`} · {nb(l.count)} rows</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted">{l.method}</p>
          </li>
        ))}
      </ul>

      </details>

      <div className="mt-20"><TitreSection titre="Files used" sous="The raw Paris and Lyon exports, with their row counts." /></div>
      <details className="card mt-3 p-4"><summary className="cursor-pointer font-medium">See details</summary>
      <ul className="mt-3 divide-y divide-[var(--line)] rounded-sm border rule bg-card">
        {GROUPES.map((g) => (
          <li key={g.fichiers[0]} className="px-4 py-2.5">
            {g.fichiers.map((f) => (
              <div key={f} className="flex justify-between gap-3 text-sm">
                <span className="num min-w-0 break-all">{f}</span>
                <span className="num shrink-0 whitespace-nowrap text-muted">{rc[f] != null ? `${nb(rc[f])} rows` : ""}</span>
              </div>
            ))}
            <div className="text-sm text-muted">{g.role}</div>
          </li>
        ))}
        <li className="px-4 py-2.5 text-sm"><span className="num">documents/* · entretiens/*</span><div className="text-muted">rate card, contract terms, F-gas memo, manufacturer warranties, 15 interviews</div></li>
      </ul>

      </details>

      <div className="mt-20"><TitreSection titre="Where AI is used, and where it isn't" /></div>
      <details className="card mt-3 p-4"><summary className="cursor-pointer font-medium">See details</summary>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
        <li><b>Numbers, matching, invoices, draft amounts:</b> deterministic code (pandas in the pipeline, TypeScript on the server). No amount is calculated by a model.</li>
        <li><b>Technician close-out:</b> 3 taps (outcome, catalogue parts, time). No AI: the invoice and customer SMS come from the engine.</li>
        <li><b>Action drafts</b> (warranty, credit note, reminder, renewal…): text written from the fields of the selected row, amounts supplied by the engine, to be reviewed before sending.</li>
        <li>Models via Vercel AI Gateway: <span className="num">{MODELS.join(" → ")}</span> (automatic fallback on access denied or rate limit; the model used is shown under each result).</li>
      </ul>
      </details>

      <section id="garde-fous" className="mt-20 scroll-mt-24">
        <TitreSection titre="Agent guardrails" sous="No agent sends anything, and none calculates an amount." />
        <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
          <li><b>No agent sends anything.</b> It prepares a draft; an employee reviews, edits and sends it from their usual tools.</li>
          <li><b>Amounts are injected by the engine</b> (2026 rate card, contracts, catalogue); the model is forbidden to calculate or add any.</li>
          <li><b>Each agent reads only the relevant row</b> and produces only its own document type.</li>
          <li><b>Every draft is logged</b> (below for this session).</li>
        </ul>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] rounded-sm border rule bg-card text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b rule"><th className="p-2">Agent</th><th className="p-2">Can prepare</th><th className="p-2">Reads</th><th className="p-2">Calculates an amount</th><th className="p-2">Sends</th></tr>
            </thead>
            <tbody>
              {AGENTS.map((a) => (
                <tr key={a.agent} className="border-t rule align-top">
                  <td className="p-2 font-medium">{a.agent}</td>
                  <td className="p-2">{a.documents}</td>
                  <td className="p-2 text-muted">{a.lit}</td>
                  <td className="p-2">no — engine</td>
                  <td className="p-2 font-semibold text-leak">never</td>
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
        <TitreSection titre="Live trap tests" />
        <p className="mt-2 max-w-3xl leading-relaxed">
          13 fixed cases drawn from the real data (visits, EBP invoice rows), run now, on the server, against the code
          that calculates invoices: billing engine, “part stated or not invoiced” rule, parsing of Lyon amounts and dates.
          Expected values come from the 2026 rate card, contract terms and the catalogue — not from the engine.
        </p>
        <TestsPieges />
      </section>

      <p className="mt-6 text-sm text-muted">Round: {tournee.techs.length} technicians, {tournee.sources.length} source files.</p>
    </main>
  );
}

function BacktestPieces() {
  const b = backtestPieces();
  if (!b) return null;
  return (
    <section id="pieces" className="mt-20 scroll-mt-24">
      <TitreSection titre="Parts to load: tested before being shown" />
      <div className="mt-3 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-sm border-2 border-ok bg-card p-3"><div className="num text-3xl font-semibold text-ok">{b.app_top3_pct ?? b.top3_pct}%</div><div className="text-sm text-muted">top 3 — app version (symptom + brand/type)</div></div>
        <div className="rounded-sm border rule bg-card p-3"><div className="num text-3xl font-semibold">{b.top3_pct}%</div><div className="text-sm text-muted">top 3 — full version (+ machine history)</div></div>
        <div className="rounded-sm border rule bg-card p-3"><div className="num text-3xl font-semibold">{b.top5_pct}%</div><div className="text-sm text-muted">top 5 — full version</div></div>
        <div className="rounded-sm border rule bg-card p-3"><div className="num text-3xl font-semibold text-muted">{b.baseline_top3_pct}%</div><div className="text-sm text-muted">standard kit (overall top 3)</div></div>
      </div>
      <p className="mt-3 max-w-3xl font-semibold">{legendeBacktest()}.</p>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">{b.method} {new Intl.NumberFormat("en-GB").format(b.n_test)} test repairs. Deterministic calculation, no language model; used on the Customer page.</p>
    </section>
  );
}
