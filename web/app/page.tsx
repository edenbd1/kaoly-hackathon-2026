import Link from "next/link";
import Scene from "@/components/Scene";
import { Tuile } from "@/components/Logo";
import Fenetre from "@/components/mock/Fenetre";
import Telephone from "@/components/mock/Telephone";
import { findJob, getBrain } from "@/lib/data";
import { eur, keur, nb } from "@/lib/format";
import { backtestPieces, foisSur } from "@/lib/pieces";
import type { Job, Leak } from "@/lib/types";
import { anneeUn, HYP_DEFAUT } from "@/lib/offre";
import { entreesOffre } from "@/lib/offreData";

// Visite réelle mise en scène dans le téléphone (la même que la démo guidée).
const PLAN = "PLAN-2026-0143";

const premierePhrase = (t: string) => (t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t).trim();

export default function Home() {
  const b = getBrain();
  const cats = b.categories ?? {};
  const target = b.objectif_tribunal_eur ?? 1_000_000; // ≈1 M€ de résultat en plus par an demandé par le plan de sauvegarde
  const perte = cats.perte?.annual_eur ?? b.totals!.annual_eur;
  const an1 = anneeUn(entreesOffre(), HYP_DEFAUT).resultatNet;
  const pct = Math.min(100, Math.round((an1 / target) * 100));
  const une = b.leaks.find((l) => l.id === "factures_oubliees");
  const pertes = b.leaks.filter((l) => (l.category ?? "perte") === "perte").sort((x, y) => y.annual_eur - x.annual_eur).slice(0, 4);
  const visite = findJob(PLAN);
  const bt = backtestPieces();
  const titre = "Brévane facture enfin tout ce qu'elle fait.".split(" ");

  return (
    <main>
      {/* 1. Hero */}
      <section className="overflow-hidden pt-6 sm:pt-12">
        <div className="wrap grid justify-items-center gap-5 text-center">
          <Tuile size={64} className="rise" />
          <h1 className="h1 mt-1 max-w-[13em]">
            {titre.map((w, i) => (<span key={i}><span className="w" style={{ ["--i" as string]: i }}>{w}</span>{i < titre.length - 1 ? " " : ""}</span>))}
          </h1>
          <p className="lead rise max-w-[30em]" style={{ animationDelay: "0.55s" }}>frima relit les outils de Paris et Lyon et récupère l&apos;argent qui fuit.</p>
          <div className="rise flex flex-wrap items-center justify-center gap-x-6 gap-y-3" style={{ animationDelay: "0.7s" }}>
            <Link href="/demo" className="btn btn-primary">Voir la démo · 3 min <span aria-hidden>→</span></Link>
            <Link href="/lundi" className="font-medium text-ink underline-offset-4 hover:underline">Lancer l&apos;agent du lundi</Link>
          </div>
        </div>

        {/* 2. Bandeau illustré : les deux maquettes */}
        <div className="mx-auto mt-10 w-[min(100%-1.5rem,88rem)]">
          <div className="rise relative isolate h-[30rem] overflow-hidden rounded-[28px] shadow-[inset_0_0_0_1px_rgb(27_36_48/0.06)] md:h-[clamp(25rem,41vw,37rem)]" style={{ animationDelay: "0.6s" }} role="img" aria-label="Le tableau de bord de la Présidente et le téléphone du technicien">
            <Scene mood="dawn" seed={11} light={0.28} />
            <div className="absolute bottom-[2em] left-1/2 -translate-x-[80%] text-[8px] md:bottom-[-3em] md:-translate-x-[58%] md:text-[clamp(7px,1.02vw,15px)]">
              <Tableau perte={perte} pertes={pertes} />
            </div>
            {visite && (
              <div className="absolute bottom-[-6em] left-1/2 -translate-x-[35%] text-[13px] md:bottom-[-7em] md:left-[calc(50%+min(18.5vw,280px))] md:-translate-x-0 md:text-[clamp(11px,1.08vw,16px)]">
                <TelephoneTech job={visite.job} prenom={visite.tech.prenom} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Trois gestes */}
      <section className="section">
        <div className="wrap">
          <div className="section-head center">
            <h2 className="h2 max-w-[16em]">Trois gestes, et l&apos;argent ne fuit plus</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["01", "Le technicien écoute, touche 3 fois", "Sa journée lue à voix haute. Puis réparé, pièces, temps.", "M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3"],
              ["02", "Le moteur calcule", "La facture est prête avant de repartir.", "M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21zM10 8h4M10 12h4M10 16h2"],
              ["03", "L'agent prépare", "Le lundi, tout est rédigé. Vous validez.", "M4 6h16v12H4zM4 7l8 6 8-6"],
            ].map(([n, t, d, ico]) => (
              <article key={n} className="card p-2">
                <div className="panel-tint grid h-40 place-items-center" aria-hidden>
                  {n === "01" ? (
                    <span className="grid grid-cols-3 gap-2 px-4">
                      {[["✅", "Réparé"], ["📦", "Pièce"], ["🚪", "Absent"]].map(([i, l], k) => (
                        <span key={l} className={`grid h-20 w-20 place-items-center rounded-[14px] border-2 bg-white text-xs font-semibold ${k === 0 ? "border-accent" : "border-line"}`}><span className="text-2xl">{i}</span>{l}</span>
                      ))}
                    </span>
                  ) : (
                  <span className="grid size-16 place-items-center rounded-[18px] bg-white shadow-[var(--shadow-m)]">
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ico} /></svg>
                  </span>
                  )}
                </div>
                <div className="p-4 pt-5">
                  <span className="chip">Étape {n}</span>
                  <h3 className="mt-3 text-[1.25rem] font-semibold tracking-[-0.012em]">{t}</h3>
                  <p className="mt-1 text-muted">{d}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Ce qu'on croit / ce que disent les données */}
      {une?.said && (
        <section className="pb-[var(--section)]">
          <div className="wrap">
            <div className="card-m mx-auto grid max-w-4xl gap-8 p-7 sm:p-10 md:grid-cols-2 md:items-center">
              <div>
                <span className="chip">{une.said.who}</span>
                <blockquote className="display mt-4 text-[clamp(1.6rem,1.1rem+1.6vw,2.3rem)] leading-[1.1]">«&nbsp;{premierePhrase(une.said.quote)}&nbsp;»</blockquote>
              </div>
              <div>
                <span className="chip text-leak">Les données</span>
                <p className="mt-4 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">{interventions(une)}</p>
                <p className="mt-4 text-sm text-muted">Le plan de sauvegarde demande ≈{(target / 1e6).toLocaleString("fr-FR")} M€ de résultat en plus par an.</p>
                <div className="mt-4 flex justify-between text-sm text-muted"><span>Résultat an 1 estimé : <b className="num text-ink">{eur(an1)}</b></span><span className="num">{pct} %</span></div>
                <div className="mt-2 h-2.5 rounded-full bg-tint"><div className="h-2.5 rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
                <p className="mt-2 text-xs text-muted">Nos hypothèses, <Link href="/offre" className="underline">voir l&apos;offre</Link>.</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Trois chiffres */}
      <section className="pb-[var(--section)]">
        <div className="wrap grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Chiffre v={`${keur(perte)} / an`} l="de pertes repérées" d="Factures oubliées, garanties, contrats." />
          <Chiffre v={`≈${keur(Math.round(an1 / 1000) * 1000)}`} l="récupérables dès l'an 1" d="Nos hypothèses, voir l'offre." />
          {cats.cash && <Chiffre v={keur(cats.cash.now_eur)} l="d'impayés à relancer" d="Une fois, pas chaque année." />}
          {bt && <Chiffre v={foisSur(bt.app_top3_pct ?? bt.top3_pct)} l="la pièce posée est dans les 3 suggestions" d="Testé sur des pannes jamais vues." />}
        </div>
        <p className="mt-6 text-center text-sm"><Link href="/sources" className="text-muted underline">D&apos;où viennent ces chiffres</Link></p>
      </section>

      {/* 6. Appel final */}
      <CtaFinal />
    </main>
  );
}

/** « 1 596 interventions jamais facturées. », lu dans la phrase des données (jamais recalculé ici). */
function interventions(l: Leak) {
  const m = l.data_says.match(/^([\d\s\u202f\u00a0]+)\s+interventions/);
  return m ? `${nb(Number(m[1].replace(/\D/g, ""))).replace(/\u202f/g, "\u00a0")} interventions jamais facturées.` : premierePhrase(l.data_says);
}

function Chiffre({ v, l, d }: { v: string; l: string; d: string }) {
  return (
    <div className="card p-7 text-center">
      <div className="num text-[2.3rem] font-semibold leading-none tracking-[-0.035em]">{v}</div>
      <div className="mt-2 font-medium">{l}</div>
      <p className="mt-1 text-sm text-muted">{d}</p>
    </div>
  );
}

function Tableau({ perte, pertes }: { perte: number; pertes: Leak[] }) {
  const max = Math.max(...pertes.map((l) => l.annual_eur), 1);
  return (
    <Fenetre url="frima · Brévane Froid & Cuisine">
      <div className="grid grid-cols-[1fr_1fr] items-start gap-[1.5em] pl-[2.4em] pr-[17em] pb-[6em] pt-[3em]" style={{ height: "33em" }}>
        <div className="pt-[3em]">
          <p className="text-[1em] text-muted">Pertes repérées</p>
          <p className="num mt-[0.2em] text-[3.6em] font-semibold leading-none tracking-[-0.04em]">{eur(perte)}</p>
          <p className="text-[1.2em] text-muted">par an</p>
        </div>
        <div className="flex h-[16em] items-end gap-[0.7em]">
          {pertes.map((l) => (
            <div key={l.id} className="flex flex-1 flex-col items-center gap-[0.4em]">
              <div className="w-full rounded-t-[0.4em] bg-accent" style={{ height: `${Math.max(1.5, (l.annual_eur / max) * 13)}em` }} />
              <span className="num text-[0.75em] text-muted">{keur(l.annual_eur)}</span>
            </div>
          ))}
        </div>
      </div>
    </Fenetre>
  );
}

function TelephoneTech({ job, prenom }: { job: Job; prenom: string }) {
  const alerte = job.brief?.alertes?.find((a) => a.niveau === "rouge") ?? job.brief?.alertes?.find((a) => a.niveau === "orange");
  const charger = (job.brief?.a_charger ?? []).slice(0, 3);
  return (
    <Telephone heure="7:42">
      <div className="h-full px-[0.75em] pt-[0.6em]">
        <p className="mx-[0.1em] mb-[0.5em] text-[1.6em] font-bold tracking-[-0.02em]">Bonjour {prenom}</p>
        {alerte && <p className="rounded-[0.9em] bg-[#fbf0dc] p-[0.8em] text-[0.85em] leading-snug">⚠️ {alerte.texte}</p>}
        {charger.length > 0 && (
          <div className="mt-[0.6em] rounded-[0.9em] bg-white p-[0.8em] text-[0.85em]">
            <p className="font-semibold">À charger</p>
            <ul className="mt-[0.3em] grid gap-[0.25em]">
              {charger.map((p) => <li key={p.ref} className="flex justify-between gap-[0.4em]"><span className="font-mono text-[0.9em]">{p.ref}</span><span className="text-muted">{p.qte_magasin} en stock</span></li>)}
            </ul>
          </div>
        )}
      </div>
    </Telephone>
  );
}

function CtaFinal() {
  return (
    <section className="px-3 pb-3">
      <div
        className="relative isolate mx-auto grid min-h-[clamp(28rem,38vw,33rem)] w-[min(100%,88rem)] overflow-hidden rounded-[28px] text-dark-fg"
        style={{ background: "radial-gradient(circle at 80% 16%, #eef4fa 0 1.1rem, rgb(134 181 232 / 0.25) 1.2rem, transparent 9rem), radial-gradient(40% 50% at 78% 10%, rgb(134 181 232 / 0.14), transparent 70%), linear-gradient(180deg, #0b111c 0%, #111b2d 55%, #152238 100%)" }}
      >
        <div className="absolute inset-x-0 bottom-0 h-[40%] [mask-image:linear-gradient(180deg,transparent_0%,#000_35%)]">
          <Scene mood="night" seed={3} light={0.78} bare />
        </div>
        <div className="relative grid content-start justify-items-center gap-5 px-6 pb-44 pt-14 text-center sm:pt-[4.5rem]">
          <h2 className="h2 max-w-[15em] text-white">Lundi, 8 h. Tout est déjà prêt.</h2>
          <p className="lead max-w-[28em] !text-[#b9c4d2]">Factures, relances et briefs, préparés pendant la nuit.</p>
          <Link href="/demo" className="btn btn-primary">Voir la démo · 3 min</Link>
        </div>
      </div>
    </section>
  );
}
