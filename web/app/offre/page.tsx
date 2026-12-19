import Link from "next/link";
import BoutonImprimer from "@/components/BoutonImprimer";
import { RoiAnneeUn } from "@/components/Simulateur";
import { getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { TARIF } from "@/lib/offre";
import { dateFr, eur } from "@/lib/format";

export const metadata = { title: "Proposition commerciale — frima pour Brévane" };

const PERIMETRE: [string, string][] = [
  ["Présidente", "« Lundi matin » : où l'argent fuit, chiffré ligne par ligne, et l'agent qui prépare les documents à valider."],
  ["Facturation / assistante d'exploitation Lyon", "Interventions jamais facturées détectées avant la coupure des 6 semaines, facture pré-calculée avec la grille 2026."],
  ["Recouvrement / DAF", "Relances priorisées (y compris les petites factures jamais relancées), avoirs pour les clients sous contrat facturés à tort."],
  ["Achats & garanties", "Pièces sous garantie repérées à la pose, demande fabricant pré-remplie avant les 60 jours."],
  ["Gestionnaire des contrats", "Propositions de renouvellement envoyées un mois avant l'échéance (reconduction expresse)."],
  ["Techniciens Paris et Lyon", "« Ma tournée » sur leur téléphone : facturer ou pas, garantie, pièces au camion ; compte rendu dicté au lieu du bon papier."],
];

export default function Offre() {
  const b = getBrain();
  const e = entreesOffre();
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-wider text-muted">Proposition commerciale · données du {dateFr(b.export_date)}</p>
          <h1 className="display mt-2 text-4xl font-semibold leading-tight sm:text-5xl">frima pour Brévane Froid &amp; Cuisine</h1>
          <p className="mt-2 text-lg text-muted">À l&apos;attention de la Présidente — copie à Maître Claire Dorval, administratrice judiciaire.</p>
        </div>
        <div className="flex gap-2"><BoutonImprimer /><Link href="/administrateur" className="no-print rounded-sm border rule px-3 py-1.5 text-sm hover:bg-card">Version administrateur →</Link></div>
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-sm border-2 border-ink bg-card p-5">
          <div className="text-sm text-muted">Mise en place</div>
          <div className="num text-3xl font-semibold">{eur(TARIF.installation)}</div>
          <p className="mt-1 text-sm">Aucun investissement, aucun matériel : rien à soumettre au titre de la règle des 10 k€.</p>
        </div>
        <div className="rounded-sm border-2 border-ink bg-card p-5">
          <div className="text-sm text-muted">30 premiers jours</div>
          <div className="text-3xl font-semibold">Mode « ombre », gratuit</div>
          <p className="mt-1 text-sm">L&apos;outil tourne à côté de vos équipes, prépare les documents, et mesure les euros réellement récupérés.</p>
        </div>
        <div className="rounded-sm border-2 border-ink bg-card p-5">
          <div className="text-sm text-muted">Ensuite</div>
          <div className="text-3xl font-semibold"><span className="num">{TARIF.successFee * 100} %</span> du HT encaissé</div>
          <p className="mt-1 text-sm"><span className="num">{TARIF.successFeeRelances * 100} %</span> sur les relances, pendant {TARIF.moisSuccessFee} mois, puis <b className="num">{eur(TARIF.forfaitMensuel)}</b>/mois résiliable chaque mois.</p>
        </div>
      </section>
      <p className="mt-3 text-sm text-muted">
        Base des 15 % : HT des factures rattrapées et payées, avoirs garantie reçus, contrats renouvelés et payés. Base des 10 % : HT des factures
        jamais relancées avant l&apos;outil puis payées après sa relance. Tout est constaté dans Sage / EBP, pas estimé ; rien n&apos;est dû sur ce qui aurait été payé sans nous.
      </p>

      <section className="mt-12">
        <h2 className="display text-3xl font-semibold">Ce que ça rapporte à Brévane, année 1</h2>
        <p className="mt-2 text-muted">
          Calculé en direct sur vos exports du {dateFr(b.export_date)} : <b className="num text-ink">{eur(e.perteAnnuelle)}</b> de pertes récurrentes par an
          (factures oubliées ou sous-facturées, contrats non renouvelés, garanties non réclamées) ; et <b className="num text-ink">{eur(e.echu)}</b> d&apos;échu non encaissé, dont <b className="num text-ink">{eur(e.echuBase)}</b> de {e.echuBaseLibelle} —
          seule cette part est créditée à l&apos;outil. Résultat et trésorerie sont présentés séparément.
          Les deux curseurs sont des hypothèses : réglez-les vous-même.
        </p>
        <div className="mt-5"><RoiAnneeUn e={e} /></div>
      </section>

      <section className="mt-12">
        <h2 className="display text-3xl font-semibold">Ce que fait l&apos;outil, pour qui</h2>
        <ul className="mt-4 divide-y divide-[var(--line)] rounded-sm border rule bg-card">
          {PERIMETRE.map(([qui, quoi]) => <li key={qui} className="grid gap-1 px-4 py-3 sm:grid-cols-[220px_1fr]"><b>{qui}</b><span>{quoi}</span></li>)}
        </ul>
      </section>

      <section className="mt-12 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold">Ce que nous ne faisons pas</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Aucun envoi à un client, un fabricant ou un fournisseur sans validation d&apos;un salarié Brévane.</li>
            <li>Aucune embauche, aucun licenciement, aucun poste supprimé : l&apos;outil rend du temps aux équipes en place.</li>
            <li>Aucun montant calculé par l&apos;IA : les montants viennent de la grille tarifaire et des contrats.</li>
            <li>Pas de remplacement de Sage, EBP, Sellsy ou de l&apos;appli terrain : on lit leurs exports.</li>
          </ul>
        </div>
        <div>
          <h2 className="text-xl font-semibold">Données et RGPD</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Cette démonstration tourne sur des données 100 % synthétiques.</li>
            <li>En production : noms, téléphones et e-mails masqués avant tout appel à un modèle de langage ; seules les lignes utiles sont transmises.</li>
            <li>Hébergement en Union européenne, accès nominatifs, journal de chaque document préparé.</li>
            <li>Fin de contrat : export complet et suppression sous 30 jours.</li>
          </ul>
        </div>
      </section>

      <section className="mt-14 grid gap-8 border-t rule pt-8 sm:grid-cols-2">
        {["Pour Brévane Froid & Cuisine SAS", "Pour frima"].map((qui) => (
          <div key={qui}>
            <div className="font-semibold">{qui}</div>
            <div className="mt-8 border-b border-ink" />
            <div className="mt-1 text-xs text-muted">Nom, qualité, date et signature</div>
          </div>
        ))}
        <div className="sm:col-span-2">
          <div className="font-semibold">Vu par l&apos;administratrice judiciaire (procédure de sauvegarde du 14/10/2026)</div>
          <div className="mt-8 border-b border-ink sm:w-1/2" />
        </div>
      </section>
    </main>
  );
}
