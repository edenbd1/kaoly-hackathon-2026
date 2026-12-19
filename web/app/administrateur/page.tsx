import Link from "next/link";
import BoutonImprimer from "@/components/BoutonImprimer";
import { TresorerieS1 } from "@/components/Simulateur";
import { getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { TARIF } from "@/lib/offre";
import { dateFr, eur } from "@/lib/format";

export const metadata = { title: "Note à l'administratrice judiciaire — Brévane 2.0" };

export default function Administrateur() {
  const b = getBrain();
  const e = entreesOffre();
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-wider text-muted">Note d&apos;une page · procédure de sauvegarde ouverte le 14/10/2026</p>
          <h1 className="display mt-2 text-4xl font-semibold leading-tight">Trésorerie générée au 1er semestre 2027</h1>
          <p className="mt-2 max-w-3xl text-lg text-muted">
            À l&apos;attention de Maître Claire Dorval. Le plan doit montrer de la trésorerie dès le premier semestre : voici ce que l&apos;outil
            peut faire entrer, mois par mois, à partir des exports Brévane du {dateFr(b.export_date)}.
          </p>
        </div>
        <div className="flex gap-2"><BoutonImprimer /><Link href="/offre" className="no-print rounded-sm border rule px-3 py-1.5 text-sm hover:bg-card">← Offre complète</Link></div>
      </div>

      <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
        <li className="rounded-sm border rule bg-card p-3"><b>Aucun investissement</b> : {eur(TARIF.installation)} de mise en place, rien à autoriser au titre du seuil de 10 k€.</li>
        <li className="rounded-sm border rule bg-card p-3"><b>Aucune embauche, aucun licenciement</b> : les documents sont préparés pour les équipes en place.</li>
        <li className="rounded-sm border rule bg-card p-3"><b>Rémunération sur l&apos;encaissé</b> : 0 € en janvier (mode ombre), puis {TARIF.successFee * 100} % du HT effectivement encaissé ({TARIF.successFeeRelances * 100} % sur les relances).</li>
      </ul>

      <section className="mt-8"><TresorerieS1 e={e} /></section>

      <section className="mt-8 text-sm text-muted">
        <h2 className="text-base font-semibold text-ink">Hypothèses et limites</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Démarrage au 1er janvier 2027 ; délai de paiement = médiane observée dans les exports ({e.delaiPaiementJ} jours).</li>
          <li>Montants d&apos;entrée calculés par le pipeline sur les exports bruts (voir « Sources ») : factures oubliées encore facturables {eur(e.facturesOublieesNow)} HT, échu non encaissé {eur(e.echu)} TTC dont {eur(e.echuBase)} crédités à l&apos;outil ({e.echuBaseLibelle}), garanties encore réclamables {eur(e.garantiesNow)}, contrats à renouveler sous 90 jours {eur(e.renouvellementsNow)} HT.</li>
          <li>Les pourcentages de récupération sont des hypothèses réglables, pas des engagements ; le mode « ombre » de janvier sert justement à les mesurer.</li>
          <li>Les relances accélèrent l&apos;encaissement de créances existantes (trésorerie) ; seules les fuites récurrentes améliorent le résultat.</li>
        </ul>
      </section>
    </main>
  );
}
