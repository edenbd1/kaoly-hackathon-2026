import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import BoutonImprimer from "@/components/BoutonImprimer";
import { RoiAnneeUn } from "@/components/Simulateur";
import { getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { anneeUn, HYP_DEFAUT, TARIF } from "@/lib/offre";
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
  const an1 = anneeUn(e, HYP_DEFAUT);
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <EnTete chip={<>Proposition commerciale · données du {dateFr(b.export_date)}</>} titre="frima pour Brévane Froid & Cuisine"
        sous="Pour la Présidente, copie à Maître Claire Dorval.">
        <BoutonImprimer /><Link href="/administrateur" className="btn btn-ghost">Version administrateur →</Link>
      </EnTete>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ["Mise en place", eur(TARIF.installation), "Aucun matériel, aucun investissement."],
          ["30 premiers jours", "Gratuit", "On mesure les euros récupérés."],
          ["Ensuite", `${TARIF.successFee * 100} % du HT encaissé`, `${TARIF.moisSuccessFee} mois, puis ${eur(TARIF.forfaitMensuel)} / mois.`],
        ].map(([t, v, d]) => (
          <div key={t} className="card p-6 text-center">
            <div className="text-sm text-muted">{t}</div>
            <div className="num mt-2 text-[1.7rem] font-semibold leading-tight tracking-[-0.02em]">{v}</div>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>

      <section className="card-m mt-8 p-8 text-center sm:p-10">
        <div className="text-sm text-muted">Année 1, honoraires déduits</div>
        <div className="num mt-2 text-[clamp(2.6rem,1.8rem+3vw,4rem)] font-semibold leading-none tracking-[-0.04em] text-accent">+{eur(an1.resultatNet)}</div>
        <div className="mt-2 text-lg font-medium">de résultat en année 1</div>
        <p className="mt-2 text-sm text-muted">Si la moitié des pertes est récupérée. Réglable dans le détail.</p>
      </section>

      <details className="card mt-6 p-5">
        <summary className="cursor-pointer font-medium">Voir le détail du calcul</summary>
        <p className="mt-3 text-sm text-muted">
          Exports du {dateFr(b.export_date)} : <b className="num text-ink">{eur(e.perteAnnuelle)}</b> de pertes récurrentes par an ;{" "}
          <b className="num text-ink">{eur(e.echu)}</b> d&apos;échu non encaissé, dont <b className="num text-ink">{eur(e.echuBase)}</b> de {e.echuBaseLibelle} crédités à l&apos;outil.
          Base des {TARIF.successFee * 100} % : HT rattrapé et payé, constaté dans Sage / EBP. {TARIF.successFeeRelances * 100} % sur les relances.
        </p>
        <div className="mt-4"><RoiAnneeUn e={e} /></div>
      </details>

      <details className="card mt-4 p-5">
        <summary className="cursor-pointer font-medium">Qui l&apos;utilise, et ce que nous ne faisons pas</summary>
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {PERIMETRE.map(([qui, quoi]) => <li key={qui} className="grid gap-1 py-3 sm:grid-cols-[220px_1fr]"><b>{qui}</b><span>{quoi}</span></li>)}
        </ul>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="font-semibold">Ce que nous ne faisons pas</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              <li>Aucun envoi sans validation d&apos;un salarié Brévane.</li>
              <li>Aucun poste supprimé : on rend du temps aux équipes.</li>
              <li>Aucun montant calculé par l&apos;IA.</li>
              <li>On lit Sage, EBP, Sellsy et l&apos;appli terrain, sans les remplacer.</li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold">Données et RGPD</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              <li>Démo sur données 100 % synthétiques.</li>
              <li>En production : noms et contacts masqués avant l&apos;IA.</li>
              <li>Hébergement UE, accès nominatifs, journal complet.</li>
              <li>Fin de contrat : export puis suppression sous 30 jours.</li>
            </ul>
          </div>
        </div>
      </details>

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
