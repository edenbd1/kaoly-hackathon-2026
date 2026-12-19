import { getBrain, getMeta, tournee } from "@/lib/data";
import { dateFr, eur, nb } from "@/lib/format";
import { MODELS } from "@/lib/ai";

export const metadata = { title: "Sources et méthode — Brévane 2.0" };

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

const pct = (n?: number) => (n == null ? "—" : `${String(n).replace(".", ",")} %`);

export default function Sources() {
  const b = getBrain();
  const meta = getMeta();
  const rc = meta.row_counts ?? {};
  const v = meta.validation;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="display text-4xl font-semibold">Sources et méthode</h1>
      <p className="mt-3 text-lg text-muted">
        Rien n&apos;est saisi à la main : un pipeline Python relit les exports bruts et écrit les fichiers que cette application affiche
        (calcul du {b.generated_at ? dateFr(b.generated_at) : "—"}, exports du {dateFr(b.export_date)}).
      </p>

      <h2 className="mt-10 text-xl font-semibold">Contrôle de cohérence</h2>
      {v ? (
        <p className="mt-2 leading-relaxed">
          Le modèle de facturation (grille 2026 × formule du contrat actif × durée × pièces) a été confronté aux factures réellement émises :
          sur <span className="num">{nb(v.n)}</span> interventions facturées, le rapport montant recalculé / montant facturé a une médiane de{" "}
          <span className="num">{String(v.median).replace(".", ",")}</span>, et <span className="num">{pct(v.exact_pct)}</span> tombent exactement juste
          {v.exact_idf != null && v.exact_ly != null && <> (Paris <span className="num">{pct(v.exact_idf)}</span>, Lyon <span className="num">{pct(v.exact_ly)}</span>)</>}.
          C&apos;est ce même modèle qui chiffre les interventions jamais facturées, et qui calcule la facture sur le téléphone du technicien.
        </p>
      ) : (
        <p className="mt-2 text-muted">Validation indisponible (meta.json absent).</p>
      )}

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
        {GROUPES.map((g) => (
          <li key={g.fichiers[0]} className="px-4 py-2.5">
            {g.fichiers.map((f) => (
              <div key={f} className="flex justify-between gap-3 text-sm">
                <span className="num">{f}</span>
                <span className="num text-muted">{rc[f] != null ? `${nb(rc[f])} lignes` : ""}</span>
              </div>
            ))}
            <div className="text-sm text-muted">{g.role}</div>
          </li>
        ))}
        <li className="px-4 py-2.5 text-sm"><span className="num">documents/* · entretiens/*</span><div className="text-muted">grille tarifaire, conditions de contrat, mémo F-gas, garanties fabricants, 15 entretiens</div></li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">Où l&apos;IA intervient (et où elle n&apos;intervient pas)</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
        <li><b>Chiffres, rapprochements, factures, montants des brouillons :</b> code déterministe (pandas côté pipeline, TypeScript côté serveur). Aucun montant n&apos;est calculé par un modèle.</li>
        <li><b>Dictée du technicien → bon structuré :</b> un modèle de langage extrait résultat, pièces, durée et SMS client. Une pièce n&apos;est facturée que si sa référence a été dite ou est la pièce attendue ; sinon elle reste « à confirmer ».</li>
        <li><b>Brouillons d&apos;action</b> (garantie, avoir, relance, renouvellement…) : texte rédigé à partir des champs de la ligne choisie, montants fournis par le moteur, à relire avant envoi.</li>
        <li>Modèles via Vercel AI Gateway : <span className="num">{MODELS.join(" → ")}</span> (bascule automatique en cas d&apos;accès refusé ou de limite de débit ; le modèle utilisé est affiché sous chaque résultat).</li>
      </ul>
      <p className="mt-6 text-sm text-muted">Tournée : {tournee.techs.length} techniciens, {tournee.sources.length} fichiers sources.</p>
    </main>
  );
}
