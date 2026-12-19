import Link from "next/link";
import LeakCard from "@/components/LeakCard";
import ModeleIA from "@/components/ModeleIA";
import { MODELS } from "@/lib/ai";
import { getBrain } from "@/lib/data";
import { dateFr, eur, keur } from "@/lib/format";

const ORDER = ["perte", "risque", "cash", "capacite", "croissance"];
const SECTION: Record<string, { title: string; sub: string }> = {
  capacite: { title: "Rendre du temps aux équipes", sub: "Temps technicien et standard libéré, valorisé au coût horaire : ce n'est pas du cash tant qu'il n'est pas refacturé ou réaffecté." },
  perte: { title: "Arrêter de perdre l'argent déjà gagné", sub: "Pertes récurrentes : elles comptent pour le plan de sauvegarde." },
  risque: { title: "Arrêter de fâcher les clients sous contrat", sub: "Des factures que nous n'aurions jamais dû envoyer." },
  cash: { title: "Encaisser ce qu'on nous doit", sub: "Trésorerie : un montant ponctuel, pas un gain annuel." },
  croissance: { title: "Vendre ce que Brévane 1.0 ne propose jamais", sub: "Potentiel de chiffre d'affaires, pas de marge — sans embaucher." },
};

export default function Home() {
  const b = getBrain();
  const cats = b.categories ?? {};
  const target = b.objectif_tribunal_eur ?? 1_000_000;
  const perte = cats.perte?.annual_eur ?? b.totals!.annual_eur;
  const pct = Math.min(100, Math.round((perte / target) * 100));
  let rank = 0;

  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-sm uppercase tracking-wider text-muted">Lundi matin · pour la Présidente · exports du {dateFr(b.export_date)}</p>
          <div className="mt-1"><ModeleIA chaine={MODELS} /></div>
          <h1 className="display mt-3 text-4xl font-semibold leading-[1.05] sm:text-6xl">
            Brévane ne manque pas de clients. Elle perd l&apos;argent qu&apos;elle gagne déjà.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Nous avons recoupé les 20 exports Paris et Lyon (Sage, EBP, Sellsy, Aircall, appli terrain, bons papier) avec les 15 entretiens.
            Chaque euro ci-dessous renvoie à des lignes précises, et chaque ligne a son bouton d&apos;action.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#leaks" className="rounded-sm bg-ink px-4 py-2.5 font-medium text-paper">Voir quoi faire lundi</a>
            <Link href="/tournee" className="rounded-sm border rule px-4 py-2.5 font-medium hover:bg-card">Le téléphone du technicien →</Link>
          </div>
        </div>

        <div className="self-end rounded-sm border rule bg-card p-6">
          <div className="text-sm text-muted">Pertes récurrentes identifiées</div>
          <div className="num mt-1 text-5xl font-semibold text-leak">{eur(perte)}</div>
          <div className="text-sm text-muted">par an, sans embauche ni licenciement</div>
          <div className="mt-5">
            <div className="flex justify-between text-xs text-muted">
              <span>Objectif du plan de sauvegarde</span>
              <span className="num">{eur(target)} / an</span>
            </div>
            <div className="mt-1.5 h-3 w-full rounded-full bg-paper ring-1 ring-[var(--line)]">
              <div className="h-3 rounded-full bg-leak" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1 text-xs"><span className="num font-semibold">{pct} %</span> de l&apos;effort demandé par Maître Dorval</div>
          </div>
          <dl className="mt-6 grid grid-cols-3 gap-3 border-t rule pt-4 text-sm">
            {cats.cash && (<div><dt className="text-muted">Échu à encaisser</dt><dd className="num text-lg font-semibold text-cold">{keur(cats.cash.now_eur)}</dd><dd className="text-xs text-muted">une fois, pas par an</dd></div>)}
            {cats.capacite && (<div><dt className="text-muted">Temps rendu aux équipes</dt><dd className="num text-lg font-semibold">{keur(cats.capacite.annual_eur)}</dd><dd className="text-xs text-muted">équivalent / an, pas du cash</dd></div>)}
            {cats.risque && (<div><dt className="text-muted">Facturé à tort</dt><dd className="num text-lg font-semibold text-warn">{keur(cats.risque.annual_eur)}</dd><dd className="text-xs text-muted">par an, litiges</dd></div>)}
          </dl>
          {cats.croissance && (
            <p className="mt-4 border-t rule pt-3 text-sm text-muted">
              Et à côté : <span className="num font-semibold text-ok">{keur(cats.croissance.annual_eur)}</span> / an de <b>potentiel de chiffre d&apos;affaires</b> (contrats, contrôles F-gas) — du CA, pas de la marge.
            </p>
          )}
        </div>
      </section>

      <div id="leaks" className="space-y-14 pb-10">
        {[...ORDER, ...[...new Set(b.leaks.map((l) => l.category ?? "perte"))].filter((k) => !ORDER.includes(k))]
          .filter((k) => b.leaks.some((l) => (l.category ?? "perte") === k)).map((k) => (
          <section key={k}>
            <div className="mb-5 border-b rule pb-3">
              <h2 className="display text-3xl font-semibold">{SECTION[k]?.title ?? cats[k]?.label}</h2>
              <p className="text-muted">{SECTION[k]?.sub}</p>
            </div>
            <div className="space-y-6">
              {b.leaks.filter((l) => (l.category ?? "perte") === k).map((l) => <LeakCard key={l.id} leak={l} rank={++rank} info={cats[k]} />)}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
