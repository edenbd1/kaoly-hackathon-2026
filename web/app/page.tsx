import Link from "next/link";
import LeakCard from "@/components/LeakCard";
import ModeleIA from "@/components/ModeleIA";
import Confiance from "@/components/Confiance";
import CerveauUnifie from "@/components/CerveauUnifie";
import { MODELS } from "@/lib/ai";
import { getBrain, getMeta } from "@/lib/data";
import { dateFr, eur, keur } from "@/lib/format";

const ORDER = ["perte", "risque", "cash", "capacite", "croissance"];
const SECTION: Record<string, { title: string; sub: string }> = {
  capacite: { title: "Rendre du temps aux équipes", sub: "Temps technicien et standard libéré, valorisé au coût horaire : ce n'est pas du cash tant qu'il n'est pas refacturé ou réaffecté." },
  perte: { title: "Arrêter de perdre l'argent déjà gagné", sub: "Pertes récurrentes : elles comptent pour le plan de sauvegarde." },
  risque: { title: "Arrêter de fâcher les clients sous contrat", sub: "Des factures que nous n'aurions jamais dû envoyer." },
  cash: { title: "Encaisser ce qu'on nous doit", sub: "Trésorerie : un montant ponctuel, pas un gain annuel." },
  croissance: { title: "Vendre ce que Brévane 1.0 ne propose jamais", sub: "Potentiel de chiffre d'affaires, pas de marge — sans embaucher." },
};

// Première phrase (point ou point-virgule suivi d'un espace), sans ponctuation finale orpheline.
const premiere = (t: string) => t.split(/(?<=[.;])\s/)[0].replace(/\s*;$/, ".");
const suite = (t: string) => t.slice(t.split(/(?<=[.;])\s/)[0].length).trim();

export default function Home() {
  const b = getBrain();
  const cats = b.categories ?? {};
  const target = b.objectif_tribunal_eur ?? 1_000_000;
  const perte = cats.perte?.annual_eur ?? b.totals!.annual_eur;
  const pct = Math.min(100, Math.round((perte / target) * 100));
  let rank = 0;
  const une = b.leaks.find((l) => l.id === "factures_oubliees" && l.said) ?? b.leaks.find((l) => l.said);
  const autres = b.leaks.filter((l) => l.said && l.id !== une?.id).slice(0, 3);
  const nbFichiers = Object.keys(getMeta().row_counts ?? {}).length || 20;

  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-sm uppercase tracking-wider text-muted">Lundi matin · pour la Présidente · exports du {dateFr(b.export_date)}</p>
          {une?.said ? (
            <>
              <p className="mt-4 text-xs uppercase tracking-wider text-muted">Ce qu&apos;on nous a dit — {une.said.who}</p>
              <blockquote className="display mt-1 text-3xl italic leading-tight sm:text-4xl">« {une.said.quote} »</blockquote>
              <p className="mt-5 text-xs uppercase tracking-wider text-leak">Ce que disent les données</p>
              <p className="display mt-1 text-2xl font-semibold leading-snug sm:text-3xl">{premiere(une.data_says)}</p>
              {suite(une.data_says) && <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{suite(une.data_says)}</p>}
            </>
          ) : (
            <h1 className="display mt-3 text-4xl font-semibold leading-[1.05] sm:text-6xl">Brévane perd l&apos;argent qu&apos;elle gagne déjà.</h1>
          )}
          <p className="mt-5 max-w-xl leading-relaxed text-muted">
            Nous avons recoupé les {nbFichiers} exports Paris et Lyon avec les 15 entretiens. Sur chaque fuite, l&apos;<b className="text-ink">agent du lundi</b> prépare
            les dix premiers documents (factures, avoirs, relances, garanties) avec des montants calculés par le moteur — un salarié valide et envoie.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={`#${une?.id ?? "leaks"}`} className="rounded-sm bg-ink px-4 py-2.5 font-medium text-paper">Lancer l&apos;agent sur cette fuite</a>
            <a href="#leaks" className="rounded-sm border rule px-4 py-2.5 font-medium hover:bg-card">Voir les {b.leaks.length} fuites</a>
            <Link href="/tournee" className="rounded-sm border rule px-4 py-2.5 font-medium hover:bg-card">Le téléphone du technicien →</Link>
          </div>
          <div className="mt-3"><ModeleIA chaine={MODELS} /></div>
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

      {autres.length > 0 && (
        <section className="pb-10">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted">D&apos;autres choses qu&apos;on nous a dites… et ce que montrent les exports</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {autres.map((l) => (
              <a key={l.id} href={`#${l.id}`} className="block rounded-sm border rule bg-card p-4 hover:border-ink">
                <p className="display italic leading-snug">« {l.said!.quote} »</p>
                <p className="mt-1 text-xs text-muted">— {l.said!.who}</p>
                <p className="mt-3 text-sm leading-snug"><span className="font-semibold text-leak">Les données : </span>{premiere(l.data_says)}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="pb-6"><Confiance compact /></div>
      <div className="pb-12"><CerveauUnifie compact /></div>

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
