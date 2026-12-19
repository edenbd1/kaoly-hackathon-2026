import { getBrain, tournee } from "@/lib/data";
import { dateFr, eur, nb } from "@/lib/format";
import { MODELS } from "@/lib/ai";

export const metadata = { title: "Sources et méthode — Brévane 2.0" };

const FICHIERS: [string, string][] = [
  ["interventions/interventions_idf.csv", "41 277 visites Paris (appli terrain depuis juin 2025, papier avant)"],
  ["interventions/interventions_lyon.csv", "12 942 bons papier lyonnais ressaisis (; , BOM, dates jj/mm/aa, durées « 1h16 »)"],
  ["finance/factures_idf_sage.csv · factures_lyon_ebp.csv", "41 324 factures Sage + EBP, rapprochées par n° d'intervention / Réf. bon"],
  ["parc/parc_equipements.csv · contrats/contrats_maintenance.csv", "28 580 machines et 1 675 contrats : formule active à la date de chaque visite"],
  ["interventions/pieces_utilisees.csv · stock/*", "pièces posées, catalogue, stock magasins, stock réel de 62 camions vs kit 2019"],
  ["stock/garanties_constructeur.csv", "84 demandes de garantie réellement envoyées"],
  ["telephonie/appels_aircall.csv", "93 113 appels : attente, décroché, motif"],
  ["messagerie/courriels.jsonl · teams.jsonl", "37 462 e-mails et 10 830 messages Teams"],
  ["interventions/interventions_planifiees.csv · rh/planning_techniciens.csv", "la semaine du 1er au 5 décembre 2026 (190 visites) qui alimente « Ma tournée »"],
  ["documents/* · entretiens/*", "grille tarifaire, conditions de contrat, mémo F-gas, garanties fabricants, 15 entretiens"],
];

export default function Sources() {
  const b = getBrain();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="display text-4xl font-semibold">Sources et méthode</h1>
      <p className="mt-3 text-lg text-muted">
        Rien n&apos;est saisi à la main : un pipeline Python relit les exports bruts à chaque build et écrit les fichiers que cette application affiche
        (calcul du {b.generated_at ? dateFr(b.generated_at) : "—"}, exports du {dateFr(b.export_date)}).
      </p>

      <h2 className="mt-10 text-xl font-semibold">Contrôle de cohérence</h2>
      <p className="mt-2 leading-relaxed">
        Le modèle de facturation (grille 2026 × formule du contrat actif × durée × pièces) a été validé contre les factures réellement émises :
        sur 34 863 interventions facturées, le montant recalculé égale le montant facturé (médiane 1,00). C&apos;est ce même modèle qui chiffre
        les interventions jamais facturées, et qui calcule la facture sur le téléphone du technicien.
      </p>

      <h2 className="mt-10 text-xl font-semibold">Chaque chiffre, d&apos;où il vient</h2>
      <ul className="mt-3 space-y-4">
        {b.leaks.map((l) => (
          <li key={l.id} className="rounded-sm border rule bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <a href={`/#${l.id}`} className="font-semibold underline">{l.title}</a>
              <span className="num text-sm">{eur(l.annual_eur)} · {nb(l.count)} lignes</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted">{l.method}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-semibold">Fichiers utilisés</h2>
      <ul className="mt-3 divide-y divide-[var(--line)] rounded-sm border rule bg-card">
        {FICHIERS.map(([f, d]) => (
          <li key={f} className="px-4 py-2.5"><div className="num text-sm">{f}</div><div className="text-sm text-muted">{d}</div></li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-semibold">Où l&apos;IA intervient (et où elle n&apos;intervient pas)</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
        <li><b>Chiffres, rapprochements, factures :</b> code déterministe (pandas côté pipeline, TypeScript côté serveur). Aucune estimation par un modèle.</li>
        <li><b>Dictée du technicien → bon structuré :</b> un modèle de langage extrait résultat, pièces, durée et SMS client ; la facture est ensuite calculée par le serveur.</li>
        <li><b>Brouillons d&apos;action</b> (garantie, avoir, relance, renouvellement…) : rédigés uniquement à partir des champs de la ligne choisie, à relire avant envoi.</li>
        <li>Modèles via Vercel AI Gateway : <span className="num">{MODELS.join(" → ")}</span> (repli automatique, le modèle utilisé est affiché sous chaque résultat).</li>
      </ul>
      <p className="mt-6 text-sm text-muted">Tournée : {tournee.techs.length} techniciens, {tournee.sources.length} fichiers sources.</p>
    </main>
  );
}
