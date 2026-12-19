import Link from "next/link";
import LeakCard from "@/components/LeakCard";
import ModeleIA from "@/components/ModeleIA";
import Confiance from "@/components/Confiance";
import CerveauUnifie from "@/components/CerveauUnifie";
import Scene from "@/components/Scene";
import { Tuile } from "@/components/Logo";
import Fenetre from "@/components/mock/Fenetre";
import Telephone from "@/components/mock/Telephone";
import { MODELS } from "@/lib/ai";
import { calculerFacture } from "@/lib/billing";
import { catalogueByRef, findJob, getBrain, getMeta } from "@/lib/data";
import { dateFr, eur, joliLabel, keur } from "@/lib/format";
import type { Brain, Job, Leak } from "@/lib/types";

const ORDER = ["perte", "risque", "cash", "capacite", "croissance"];
const SECTION: Record<string, { title: string; sub: string }> = {
  capacite: { title: "Rendre du temps aux équipes", sub: "Temps technicien et standard libéré, valorisé au coût horaire : ce n'est pas du cash tant qu'il n'est pas refacturé ou réaffecté." },
  perte: { title: "Arrêter de perdre l'argent déjà gagné", sub: "Pertes récurrentes : elles comptent pour le plan de sauvegarde." },
  risque: { title: "Arrêter de fâcher les clients sous contrat", sub: "Des factures que nous n'aurions jamais dû envoyer, et des encours que personne ne voit." },
  cash: { title: "Encaisser ce qu'on nous doit", sub: "Trésorerie : un montant ponctuel, pas un gain annuel." },
  croissance: { title: "Vendre ce que Brévane ne propose jamais", sub: "Potentiel de chiffre d'affaires, pas de marge — sans embaucher." },
};

// Visite réelle mise en scène dans le téléphone et dans l'étape 02 (la même que la démo guidée).
const PLAN = "PLAN-2026-0143";

const premiere = (t: string) => t.split(/(?<=[.;])\s/)[0].replace(/\s*;$/, ".");
const suite = (t: string) => t.slice(t.split(/(?<=[.;])\s/)[0].length).trim();
const e2 = (n: number) => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} €`;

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
  const visite = findJob(PLAN);
  const titre = "Brévane perd l'argent qu'elle gagne déjà.".split(" ");

  return (
    <main>
      {/* Hero, centré comme la page d'accueil Noya */}
      <section className="overflow-hidden pt-6 sm:pt-12">
        <div className="wrap grid justify-items-center gap-5 text-center">
          <Tuile size={64} className="rise" />
          <h1 className="h1 mt-1 max-w-[13.5em]">
            {titre.map((w, i) => (<span key={i}><span className="w" style={{ ["--i" as string]: i }}>{w}</span>{i < titre.length - 1 ? " " : ""}</span>))}
          </h1>
          <p className="lead rise max-w-[36em]" style={{ animationDelay: "0.55s" }}>
            <b className="num font-semibold text-ink">{eur(perte)} par an</b> d&apos;interventions faites mais jamais facturées, de garanties jamais réclamées
            et de contrats jamais renouvelés. Trouvés en recoupant {nbFichiers} exports Paris et Lyon avec 15 entretiens.
          </p>
          <div className="rise flex flex-wrap justify-center gap-3" style={{ animationDelay: "0.7s" }}>
            <a href={`#${une?.id ?? "leaks"}`} className="btn btn-primary">Lancer l&apos;agent du lundi <span aria-hidden>→</span></a>
            <Link href="/demo" className="btn btn-ghost">Démo guidée, 3 minutes</Link>
          </div>
          <div className="rise grid justify-items-center gap-0.5 text-sm text-muted" style={{ animationDelay: "0.75s" }}>
            <span>Données synthétiques du Kaoly Hackathon · exports du {dateFr(b.export_date)}</span>
            <ModeleIA chaine={MODELS} />
          </div>
        </div>

        <div className="mx-auto mt-8 w-[min(100%-1.5rem,88rem)]">
          <div className="rise relative isolate h-[30rem] overflow-hidden rounded-[28px] shadow-[inset_0_0_0_1px_rgb(27_36_48/0.06)] md:h-[clamp(25rem,41vw,37rem)]" style={{ animationDelay: "0.6s" }} role="img" aria-label="Le tableau de bord de la Présidente et le téléphone du technicien, avec les vraies données">
            <Scene mood="dawn" seed={11} light={0.28} />
            <div className="absolute bottom-[2em] left-1/2 -translate-x-[80%] text-[8px] md:bottom-[-3em] md:-translate-x-[58%] md:text-[clamp(7px,1.02vw,15px)]">
              <Tableau b={b} perte={perte} pct={pct} />
            </div>
            {visite && (
              <div className="absolute bottom-[-6em] left-1/2 -translate-x-[35%] text-[13px] md:left-[calc(50%+min(18.5vw,280px))] md:-translate-x-0 md:bottom-[-7em] md:text-[clamp(11px,1.08vw,16px)]">
                <TelephoneTech job={visite.job} prenom={visite.tech.prenom} nbVisites={visite.tech.days[visite.job.date]?.length ?? 1} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Trois gestes */}
      <section className="section">
        <div className="wrap">
          <div className="section-head center">
            <h2 className="h2 max-w-[16em]">Trois gestes, et l&apos;argent ne fuit plus</h2>
            <p className="lead max-w-[34em]">Pas de nouvel ERP : on se branche sur Sage, EBP et Sellsy tels qu&apos;ils sont.</p>
          </div>
          <Etapes job={visite?.job} leak={une} />
        </div>
      </section>

      {/* Ce qu'on croit / ce que disent les données */}
      {une?.said && (
        <section className="pb-[var(--section)]">
          <div className="wrap">
            <div className="card-m mx-auto max-w-5xl overflow-hidden">
              <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr]">
                <div>
                  <span className="chip">Ce qu&apos;on nous a dit — {une.said.who}</span>
                  <blockquote className="display mt-4 text-[clamp(1.6rem,1.1rem+1.6vw,2.4rem)] leading-[1.12]">« {une.said.quote} »</blockquote>
                  <span className="chip mt-7 text-leak">Ce que disent les données</span>
                  <p className="mt-3 text-xl font-semibold leading-snug tracking-[-0.015em]">{premiere(une.data_says)}</p>
                  {suite(une.data_says) && <p className="mt-2 text-sm leading-relaxed text-muted">{suite(une.data_says)}</p>}
                </div>
                <div className="panel-tint self-start p-5 sm:p-6">
                  <div className="text-sm text-muted">Pertes récurrentes identifiées</div>
                  <div className="num mt-1 text-5xl font-semibold tracking-[-0.03em] text-ink">{eur(perte)}</div>
                  <div className="text-sm text-muted">par an, sans embauche ni licenciement</div>
                  <div className="mt-5 flex justify-between text-xs text-muted"><span>Objectif du plan de sauvegarde</span><span className="num">{eur(target)} / an</span></div>
                  <div className="mt-1.5 h-2.5 w-full rounded-full bg-white"><div className="h-2.5 rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
                  <div className="mt-1 text-xs"><span className="num font-semibold">{pct} %</span> de l&apos;effort demandé par Maître Dorval</div>
                  <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white pt-4 text-sm">
                    {cats.cash && (<div><dt className="text-muted">Échu à encaisser</dt><dd className="num text-lg font-semibold">{keur(cats.cash.now_eur)}</dd><dd className="text-xs text-muted">une fois</dd></div>)}
                    {cats.capacite && (<div><dt className="text-muted">Temps rendu</dt><dd className="num text-lg font-semibold">{keur(cats.capacite.annual_eur)}</dd><dd className="text-xs text-muted">/ an, pas du cash</dd></div>)}
                    {cats.risque && (<div><dt className="text-muted">Facturé à tort</dt><dd className="num text-lg font-semibold text-warn">{keur(cats.risque.annual_eur)}</dd><dd className="text-xs text-muted">/ an, litiges</dd></div>)}
                  </dl>
                  {cats.croissance && (
                    <p className="mt-4 border-t border-white pt-3 text-sm text-muted">
                      Et à côté : <span className="num font-semibold text-ok">{keur(cats.croissance.annual_eur)}</span> / an de potentiel de CA (contrats, F-gas) — du CA, pas de la marge.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {autres.length > 0 && (
              <div className="mx-auto mt-6 grid max-w-5xl gap-4 md:grid-cols-3">
                {autres.map((l) => (
                  <a key={l.id} href={`#${l.id}`} className="card block p-5 no-underline transition-shadow hover:shadow-[var(--shadow-m)]">
                    <p className="text-[1.05rem] font-medium leading-snug tracking-[-0.01em]">« {l.said!.quote} »</p>
                    <p className="mono mt-1 text-muted">— {l.said!.who}</p>
                    <p className="mt-3 text-sm leading-snug text-muted"><span className="font-semibold text-ink">Les données : </span>{premiere(l.data_says)}</p>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="wrap grid gap-6 pb-[var(--section)]">
        <Confiance compact />
        <CerveauUnifie compact />
      </section>

      <section id="leaks" className="bg-surface py-[var(--section)]">
        <div className="wrap">
          <div className="section-head center">
            <h2 className="h2 max-w-[16em]">Les {b.leaks.length} fuites, ligne par ligne</h2>
            <p className="lead max-w-[34em]">Chaque montant renvoie aux lignes des exports. Sur chacune, l&apos;agent prépare le document ; un salarié valide et envoie.</p>
          </div>
          <div className="space-y-16">
            {[...ORDER, ...[...new Set(b.leaks.map((l) => l.category ?? "perte"))].filter((k) => !ORDER.includes(k))]
              .filter((k) => b.leaks.some((l) => (l.category ?? "perte") === k)).map((k) => (
                <div key={k}>
                  <div className="mb-6">
                    <h3 className="text-[1.75rem] font-medium leading-tight tracking-[-0.025em]">{SECTION[k]?.title ?? cats[k]?.label}</h3>
                    <p className="mt-1 text-muted">{SECTION[k]?.sub}</p>
                  </div>
                  <div className="space-y-6">
                    {b.leaks.filter((l) => (l.category ?? "perte") === k).map((l) => <LeakCard key={l.id} leak={l} rank={++rank} info={cats[k]} />)}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* L'offre, en bref */}
      <section className="section">
        <div className="wrap">
          <div className="section-head center">
            <h2 className="h2 max-w-[16em]">Payé sur ce qui est encaissé</h2>
            <p className="lead max-w-[34em]">Aucun frais d&apos;installation, un mois en mode ombre, puis un pourcentage de ce qui rentre vraiment.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["0 €", "d'installation", "On se branche sur les exports existants."],
              ["30 jours", "en mode ombre", "L'outil tourne à côté de vous, sans rien envoyer."],
              ["15 %", "du HT encaissé, 6 mois", "10 % sur les relances, puis 1 200 €/mois."],
            ].map(([v, l, d]) => (
              <div key={l} className="card p-6">
                <div className="num text-4xl font-semibold tracking-[-0.03em]">{v}</div>
                <div className="mt-1 font-medium">{l}</div>
                <p className="mt-2 text-sm text-muted">{d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center"><Link href="/offre" className="btn btn-dark">Voir l&apos;offre et le ROI →</Link></div>
        </div>
      </section>

      <CtaFinal />
    </main>
  );
}

/* ——— Maquettes nourries par les vraies données ——— */

function Tableau({ b, perte, pct }: { b: Brain; perte: number; pct: number }) {
  const pertes = b.leaks.filter((l) => (l.category ?? "perte") === "perte").sort((x, y) => y.annual_eur - x.annual_eur).slice(0, 7);
  const max = Math.max(...pertes.map((l) => l.annual_eur), 1);
  const fo = b.leaks.find((l) => l.id === "factures_oubliees");
  const lignes = fo ? [...fo.items].sort((x, y) => y.eur - x.eur).slice(0, 4) : [];
  const cats = b.categories ?? {};
  const nav = ["Lundi matin", "Tournée", "Clients", "Offre", "Sources"];
  return (
    <Fenetre url="frima · Brévane Froid & Cuisine">
      <div className="grid grid-cols-[12.5em_1fr]" style={{ height: "33em" }}>
        <aside className="grid content-start gap-[1em] bg-[#121a26] px-[0.75em] py-[1em] text-[0.9em] text-[#a9b4c2]">
          <div className="flex items-center gap-[0.6em]">
            <Tuile size={28} className="!size-[2.2em]" />
            <span><strong className="block text-white">Brévane</strong><small>Présidente</small></span>
          </div>
          <span className="flex items-center gap-[0.5em] rounded-[0.55em] bg-accent px-[0.75em] py-[0.55em] font-semibold text-white">▶ Agent du lundi</span>
          <ul className="grid gap-[0.15em]">
            {nav.map((n, i) => <li key={n} className={`rounded-[0.55em] px-[0.75em] py-[0.55em] ${i === 0 ? "bg-[#161f2d] text-white shadow-[inset_0_0_0_1px_#2a3646]" : ""}`}>{n}</li>)}
          </ul>
        </aside>
        <div className="grid content-start gap-[1.1em] px-[1.8em] py-[1.5em]">
          <div>
            <p className="text-[1.45em] font-semibold tracking-[-0.02em]">Bonjour Madame la Présidente</p>
            <p className="text-[0.95em] text-muted">Voici ce que les exports de la semaine disent de Brévane.</p>
          </div>
          <div className="grid grid-cols-4 gap-[0.8em]">
            {[
              ["Pertes récurrentes / an", eur(perte)],
              ["Objectif du tribunal", `${pct} %`],
              ["Échu à encaisser", cats.cash ? keur(cats.cash.now_eur) : "—"],
              ["Facturé à tort / an", cats.risque ? keur(cats.risque.annual_eur) : "—"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[0.7em] bg-white px-[0.9em] py-[0.75em] shadow-[0_0_0_1px_#e3e8ee]">
                <div className="text-[0.72em] text-muted">{k}</div>
                <div className="num mt-[0.2em] text-[1.35em] font-semibold tracking-[-0.02em]">{v}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[1.5fr_1fr] gap-[0.8em]">
            <div className="rounded-[0.7em] bg-white p-[1em] shadow-[0_0_0_1px_#e3e8ee]">
              <div className="text-[0.8em] font-semibold">Pertes par fuite, € / an</div>
              <div className="mt-[0.8em] flex h-[10em] items-end gap-[0.6em]">
                {pertes.map((l) => (
                  <div key={l.id} className="flex flex-1 flex-col items-center gap-[0.3em]">
                    <div className="w-full rounded-t-[0.3em] bg-accent" style={{ height: `${Math.max(4, (l.annual_eur / max) * 9)}em` }} />
                    <span className="num text-[0.6em] text-muted">{keur(l.annual_eur)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[0.7em] bg-white p-[1em] text-[0.78em] shadow-[0_0_0_1px_#e3e8ee]">
              <div className="font-semibold">À facturer cette semaine</div>
              <ul className="mt-[0.5em] grid gap-[0.55em]">
                {lignes.map((l, i) => (
                  <li key={i} className="flex justify-between gap-[0.6em] border-t border-[#eef1f4] pt-[0.45em]">
                    <span className="truncate">{joliLabel(l.label).split(" — ")[0]}</span><span className="num shrink-0 font-semibold">{e2(l.eur)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Fenetre>
  );
}

function TelephoneTech({ job, prenom, nbVisites }: { job: Job; prenom: string; nbVisites: number }) {
  const alerte = job.brief?.alertes?.find((a) => a.niveau === "rouge" || a.niveau === "orange");
  const charger = (job.brief?.a_charger ?? []).slice(0, 3);
  return (
    <Telephone heure="7:42">
      <div className="h-full px-[0.75em] pt-[0.4em]">
        <p className="mx-[0.1em] mb-[0.35em] mt-[3.6em] text-[1.6em] font-bold tracking-[-0.02em]">Bonjour {prenom}</p>
        <div className="rounded-[1em] bg-white p-[0.8em] text-[0.82em] shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
          <div className="flex justify-between text-[0.85em] text-muted"><span className="num">{job.creneau.replace("-", "–")}</span><span className="rounded-full bg-[#fde8e4] px-[0.5em] font-semibold text-leak">{job.priorite}</span></div>
          <p className="mt-[0.2em] font-semibold leading-tight">{job.client.nom}</p>
          <p className="text-[0.85em] text-muted">{job.equip.type} {job.equip.marque} · {job.contrat.formule}</p>
          {alerte && <p className="mt-[0.5em] rounded-[0.6em] bg-[#fbecd6] p-[0.5em] text-[0.88em] leading-snug">⚠️ {alerte.texte}</p>}
          {charger.length > 0 && (
            <>
              <p className="mt-[0.6em] text-[0.75em] font-semibold uppercase tracking-wide text-muted">À charger au magasin</p>
              <ul className="mt-[0.2em] grid gap-[0.2em] text-[0.85em]">
                {charger.map((p) => <li key={p.ref} className="flex justify-between gap-[0.4em]"><span className="font-mono text-[0.9em]">{p.ref}</span><span className="text-muted">{p.qte_magasin} en stock</span></li>)}
              </ul>
            </>
          )}
        </div>
      </div>
      <div className="absolute inset-x-[0.55em] top-[0.2em] z-20 rounded-[1.1em] bg-white/85 p-[0.7em] text-[0.78em] shadow-[0_8px_20px_-8px_rgb(0_0_0/0.3)] backdrop-blur">
        <div className="flex items-center justify-between text-[0.85em] text-muted"><span className="flex items-center gap-[0.4em]"><Tuile size={14} ombre={false} className="!size-[1.4em]" /> frima</span><span>maintenant</span></div>
        <p className="mt-[0.2em] font-semibold">Ta journée du {job.date.slice(8)}/{job.date.slice(5, 7)}</p>
        <p className="leading-snug">{nbVisites} visite{nbVisites > 1 ? "s" : ""} · {alerte ? "1 point à voir sur place" : "rien à signaler"}</p>
      </div>
    </Telephone>
  );
}

function Etapes({ job, leak }: { job?: Job; leak?: Leak }) {
  const facture = job ? calculerFacture(job, { duree_min: 70, pieces: job.pieces_probables[0] ? [{ ref: job.pieces_probables[0].ref, quantite: 1 }] : [] }, catalogueByRef, new Date(`${job.date}T12:00:00Z`)) : null;
  const top = leak ? [...leak.items].sort((x, y) => y.eur - x.eur).slice(0, 3) : [];
  const p = job?.pieces_probables[0];
  const cartes = [
    {
      n: "01", titre: "Le technicien dicte", texte: "Au camion, à voix haute. Le bon d'intervention se remplit tout seul ; une pièce n'est facturée que si sa référence est dite.",
      mock: (
        <div className="w-[15rem] rounded-[14px] bg-white p-3 text-left text-[13px] shadow-[var(--shadow-m)]">
          <p className="rounded-[12px] rounded-bl-[4px] bg-tint px-3 py-2 leading-snug">« {p ? `${p.libelle.trim().split(" ").slice(0, 3).join(" ")} HS, changée, ${p.ref}. Une heure dix.` : "Essais ok, une heure dix."} »</p>
          <div className="mt-3 flex items-center justify-between"><span className="mono text-muted">{job?.planif_id}</span><span className="grid size-9 place-items-center rounded-full bg-accent text-white">🎤</span></div>
        </div>
      ),
    },
    {
      n: "02", titre: "Le moteur calcule", texte: "Grille 2026, contrat du client, catalogue : la facture est prête avant que le camion reparte. Aucun montant calculé par l'IA.",
      mock: facture && (
        <div className="w-[15rem] rounded-[14px] bg-white p-3 text-left text-[12px] shadow-[var(--shadow-m)]">
          <div className="mono text-muted">Contrat {facture.formule}</div>
          {facture.lignes.map((l, i) => (
            <div key={i} className="mt-1 flex justify-between gap-2 border-t border-[#eef1f4] pt-1"><span className="truncate">{l.libelle.split(" — ")[0].replace(/\s*\(.*\)/, "")}</span><span className={`num shrink-0 ${l.total_ht === 0 ? "text-muted line-through" : ""}`}>{e2(l.total_ht === 0 ? l.pu_ht * l.quantite : l.total_ht)}</span></div>
          ))}
          <div className="mt-1.5 flex justify-between border-t-2 border-ink pt-1 text-[14px] font-semibold"><span>Total HT</span><span className="num">{e2(facture.total_ht)}</span></div>
        </div>
      ),
    },
    {
      n: "03", titre: "L'agent prépare", texte: "Le lundi, il rédige factures oubliées, avoirs, relances et réclamations garantie. Rien ne part sans un humain.",
      mock: (
        <div className="w-[15rem] rounded-[14px] bg-white p-3 text-left text-[12px] shadow-[var(--shadow-m)]">
          <div className="mono text-muted">Agent du lundi · {top.length} prêts</div>
          {top.map((it, i) => (
            <div key={i} className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#eef1f4] pt-1.5">
              <span className="truncate">{joliLabel(it.label).split(" — ")[0]}</span>
              <span className="shrink-0 rounded-full bg-accent-light px-2 py-0.5 text-[11px] font-semibold text-accent">{e2(it.eur)}</span>
            </div>
          ))}
        </div>
      ),
    },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cartes.map((c) => (
        <article key={c.n} className="card p-2">
          <div className="panel-tint grid h-[13.5rem] place-items-center overflow-hidden" aria-hidden>{c.mock}</div>
          <div className="p-4 pt-5">
            <span className="chip">Étape {c.n}</span>
            <h3 className="mt-3 text-[1.25rem] font-semibold tracking-[-0.012em]">{c.titre}</h3>
            <p className="mt-1.5 leading-relaxed text-muted">{c.texte}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function CtaFinal() {
  return (
    <section className="px-3 pb-3">
      <div
        className="relative isolate mx-auto grid min-h-[clamp(30rem,40vw,35rem)] w-[min(100%,88rem)] overflow-hidden rounded-[28px] text-dark-fg"
        style={{ background: "radial-gradient(circle at 80% 16%, #eef4fa 0 1.1rem, rgb(134 181 232 / 0.25) 1.2rem, transparent 9rem), radial-gradient(40% 50% at 78% 10%, rgb(134 181 232 / 0.14), transparent 70%), linear-gradient(180deg, #0b111c 0%, #111b2d 55%, #152238 100%)" }}
      >
        <div className="absolute inset-x-0 bottom-0 h-[40%] [mask-image:linear-gradient(180deg,transparent_0%,#000_35%)]">
          <Scene mood="night" seed={3} light={0.78} bare />
        </div>
        <div className="relative grid content-start justify-items-center gap-5 px-6 pb-44 pt-14 text-center sm:pt-[4.5rem]">
          <h2 className="h2 max-w-[15em] text-white">Lundi, 8 h. Tout est déjà prêt.</h2>
          <p className="lead max-w-[32em] !text-[#b9c4d2]">Les factures oubliées, les avoirs, les relances et le brief de chaque technicien, préparés pendant la nuit à partir de vos propres exports.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/demo" className="btn btn-primary">Voir la démo guidée</Link>
            <Link href="/tournee" className="btn bg-white/10 text-white hover:bg-white/15">Le téléphone du technicien</Link>
          </div>
          <p className="text-sm text-[#9aa7b8]">Rien n&apos;est envoyé sans validation humaine.</p>
        </div>
      </div>
    </section>
  );
}
