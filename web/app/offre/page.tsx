import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import BoutonImprimer from "@/components/BoutonImprimer";
import { RoiAnneeUn } from "@/components/Simulateur";
import { getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { anneeUn, BASE_HONORAIRES, HYP_DEFAUT, TARIF } from "@/lib/offre";
import { dateFr, eur } from "@/lib/format";

export const metadata = { title: "Commercial proposal — frima for Brévane" };

const PERIMETRE: [string, string][] = [
  ["CEO", "“Monday morning”: where money leaks, costed line by line, and the agent that drafts documents for approval."],
  ["Billing / Lyon operations assistant", "Never-invoiced jobs caught before the 6-week cut-off, invoice pre-calculated with the 2026 rate card."],
  ["Collections / CFO", "Prioritised reminders (including small invoices never chased), credit notes for contract customers billed in error."],
  ["Purchasing & warranties", "Parts under warranty spotted when fitted, manufacturer claim pre-filled before the 60-day limit."],
  ["Contract manager", "Renewal proposals sent one month before expiry (express renewal)."],
  ["Paris and Lyon technicians", "“My round” on their phone: bill or not, warranty, parts for the van; 3-tap close-out instead of the paper job sheet."],
];

export default function Offre() {
  const b = getBrain();
  const e = entreesOffre();
  const an1 = anneeUn(e, HYP_DEFAUT);
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <EnTete chip={<>Commercial proposal · data as of {dateFr(b.export_date)}</>} titre="frima for Brévane Froid & Cuisine"
        sous="For the CEO, copy to Maître Claire Dorval.">
        <BoutonImprimer /><Link href="/administrateur" className="btn btn-ghost">Administrator version →</Link>
      </EnTete>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ["Set-up", eur(TARIF.installation), "No hardware, no investment."],
          ["First 30 days", "Free", "We measure the euros recovered."],
          ["Then", `${TARIF.successFee * 100}% of losses recovered`, `${TARIF.moisSuccessFee} months, then ${eur(TARIF.forfaitMensuel)} / month.`],
        ].map(([t, v, d]) => (
          <div key={t} className="card p-6 text-center">
            <div className="text-sm text-muted">{t}</div>
            <div className="num mt-2 text-[1.7rem] font-semibold leading-tight tracking-[-0.02em]">{v}</div>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>

      <section className="card-m mt-8 p-8 text-center sm:p-10">
        <div className="text-sm text-muted">Year 1, net of fees</div>
        <div className="num mt-2 text-[clamp(2.6rem,1.8rem+3vw,4rem)] font-semibold leading-none tracking-[-0.04em] text-accent">+{eur(an1.resultatNet)}</div>
        <div className="mt-2 text-lg font-medium">profit in year 1</div>
        <p className="mt-2 text-sm text-muted">If half the losses are recovered. Adjustable in the breakdown.</p>
      </section>

      <details className="card mt-6 p-5">
        <summary className="cursor-pointer font-medium">See the calculation</summary>
        <p className="mt-3 text-sm text-muted">
          Exports dated {dateFr(b.export_date)}: <b className="num text-ink">{eur(e.perteAnnuelle)}</b> of recurring losses per year;{" "}
          <b className="num text-ink">{eur(e.echu)}</b> overdue and uncollected, of which <b className="num text-ink">{eur(e.echuBase)}</b> ({e.echuBaseLibelle}) credited to the tool.
          Fees: {BASE_HONORAIRES} As recorded in Sage / EBP.
        </p>
        <div className="mt-4"><RoiAnneeUn e={e} /></div>
      </details>

      <details className="card mt-4 p-5">
        <summary className="cursor-pointer font-medium">Who uses it, and what we don&apos;t do</summary>
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {PERIMETRE.map(([qui, quoi]) => <li key={qui} className="grid gap-1 py-3 sm:grid-cols-[220px_1fr]"><b>{qui}</b><span>{quoi}</span></li>)}
        </ul>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="font-semibold">What we don&apos;t do</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              <li>Nothing is sent without approval from a Brévane employee.</li>
              <li>No jobs cut: we give time back to the teams.</li>
              <li>No amount is calculated by AI.</li>
              <li>We read Sage, EBP, Sellsy and the field app, without replacing them.</li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold">Data and GDPR</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              <li>Demo on 100% synthetic data.</li>
              <li>In production: names and contact details masked before AI.</li>
              <li>EU hosting, named access, full audit log.</li>
              <li>End of contract: export, then deletion within 30 days.</li>
            </ul>
          </div>
        </div>
      </details>

      <section className="mt-14 grid gap-8 border-t rule pt-8 sm:grid-cols-2">
        {["For Brévane Froid & Cuisine SAS", "For frima"].map((qui) => (
          <div key={qui}>
            <div className="font-semibold">{qui}</div>
            <div className="mt-8 border-b border-ink" />
            <div className="mt-1 text-xs text-muted">Name, title, date and signature</div>
          </div>
        ))}
        <div className="sm:col-span-2">
          <div className="font-semibold">Seen by the court-appointed administrator (safeguard proceedings of 14/10/2026)</div>
          <div className="mt-8 border-b border-ink sm:w-1/2" />
        </div>
      </section>
    </main>
  );
}
