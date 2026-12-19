import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import BoutonImprimer from "@/components/BoutonImprimer";
import { TresorerieS1 } from "@/components/Simulateur";
import { getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { TARIF } from "@/lib/offre";
import { dateFr, eur } from "@/lib/format";

export const metadata = { title: "Note à l'administratrice judiciaire — frima" };

export default function Administrateur() {
  const b = getBrain();
  const e = entreesOffre();
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <EnTete chip="Note d'une page · procédure de sauvegarde ouverte le 14/10/2026" titre="Trésorerie générée au 1er semestre 2027"
        sous={<>Pour Maître Claire Dorval. Exports Brévane du {dateFr(b.export_date)}.</>}>
        <BoutonImprimer /><Link href="/offre" className="btn btn-ghost">← Offre complète</Link>
      </EnTete>

      <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
        <li className="card p-4 text-center"><b>{eur(TARIF.installation)} d&apos;investissement</b><br /><span className="text-muted">Sous le seuil des 10 k€.</span></li>
        <li className="card p-4 text-center"><b>Aucun poste touché</b><br /><span className="text-muted">Ni embauche, ni licenciement.</span></li>
        <li className="card p-4 text-center"><b>Payé sur l&apos;encaissé</b><br /><span className="text-muted">{TARIF.successFee * 100} % du HT, après un mois gratuit.</span></li>
      </ul>

      <section className="mt-8"><TresorerieS1 e={e} /></section>

      <details className="card mt-8 p-4 text-sm text-muted">
        <summary className="cursor-pointer text-base font-medium text-ink">Hypothèses et limites</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Démarrage au 1er janvier 2027 ; délai de paiement = médiane observée dans les exports ({e.delaiPaiementJ} jours).</li>
          <li>Montants d&apos;entrée calculés par le pipeline sur les exports bruts (voir « Sources ») : factures oubliées encore facturables {eur(e.facturesOublieesNow)} HT, échu non encaissé {eur(e.echu)} TTC dont {eur(e.echuBase)} crédités à l&apos;outil ({e.echuBaseLibelle}), garanties encore réclamables {eur(e.garantiesNow)}, contrats à renouveler sous 90 jours {eur(e.renouvellementsNow)} HT.</li>
          <li>Les pourcentages de récupération sont des hypothèses réglables, pas des engagements ; le mode « ombre » de janvier sert justement à les mesurer.</li>
          <li>Les relances accélèrent l&apos;encaissement de créances existantes (trésorerie) ; seules les fuites récurrentes améliorent le résultat.</li>
        </ul>
      </details>
    </main>
  );
}
