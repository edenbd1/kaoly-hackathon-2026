import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import BoutonImprimer from "@/components/BoutonImprimer";
import { TresorerieS1 } from "@/components/Simulateur";
import { getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { TARIF } from "@/lib/offre";
import { dateFr, eur } from "@/lib/format";

export const metadata = { title: "Note to the court-appointed administrator — frima" };

export default function Administrateur() {
  const b = getBrain();
  const e = entreesOffre();
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <EnTete chip="One-page note · safeguard proceedings opened 14/10/2026" titre="Cash generated in H1 2027"
        sous={<>For Maître Claire Dorval. Brévane exports dated {dateFr(b.export_date)}.</>}>
        <BoutonImprimer /><Link href="/offre" className="btn btn-ghost">← Full proposal</Link>
      </EnTete>

      <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
        <li className="card p-4 text-center"><b>{eur(TARIF.installation)} investment</b><br /><span className="text-muted">Below the €10k threshold.</span></li>
        <li className="card p-4 text-center"><b>No jobs affected</b><br /><span className="text-muted">No hiring, no redundancies.</span></li>
        <li className="card p-4 text-center"><b>Paid from cash collected</b><br /><span className="text-muted">Same fees as the proposal.</span></li>
      </ul>

      <section className="mt-8"><TresorerieS1 e={e} /></section>

      <details className="card mt-8 p-4 text-sm text-muted">
        <summary className="cursor-pointer text-base font-medium text-ink">Assumptions and limits</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Start on 1 January 2027; payment delay = median observed in the exports ({e.delaiPaiementJ} days).</li>
          <li>Input amounts computed by the pipeline from the raw exports (see “Sources”): forgotten invoices still billable {eur(e.facturesOublieesNow)} excl. VAT, uncollected overdue {eur(e.echu)} incl. VAT, of which {eur(e.echuBase)} credited to the tool ({e.echuBaseLibelle}), warranties still claimable {eur(e.garantiesNow)}, contracts up for renewal within 90 days {eur(e.renouvellementsNow)} excl. VAT.</li>
          <li>Recovery percentages are adjustable assumptions, not commitments; January’s “shadow” mode exists precisely to measure them.</li>
          <li>Reminders speed up collection of existing receivables (cash); only recurring leaks improve profit.</li>
        </ul>
      </details>
    </main>
  );
}
