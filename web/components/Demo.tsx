"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Job, LeakItem } from "@/lib/types";
import type { Facture } from "@/lib/billing";
import type { LigneMontant } from "@/lib/montants";
import { anneeUn, HYP_DEFAUT, type Entrees } from "@/lib/offre";
import { csvCompta } from "@/lib/exportCompta";
import { joliLabel } from "@/lib/format";
import { alertesTriees } from "./AvantDePartir";
import Cloture from "./Cloture";
import EcranClient, { type Ecran } from "./EcranClient";
import Ecouter from "./Ecouter";
import { RoiAnneeUn } from "./Simulateur";
import Logo from "./Logo";

type Props = {
  une: { id: string; title: string; said: { who: string; quote: string }; data_says: string; annual_eur: number; draft_kind: string };
  lignes: LeakItem[]; perte: number; objectif: number;
  job: Job; tech: { prenom: string; matricule: string };
  cloture: { resultat: "resolu" | "piece_a_commander" | "client_absent"; pieces: string[]; duree_min: number }; demandeClient: string; offre: Entrees; ecoute: string;
};
type Gain = { cle: string; libelle: string; montant: number };

const e0 = (n: number) => `€${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n)}`;
const e2 = (n: number) => `${n < 0 ? "-" : ""}€${new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(n))}`;
const ETAPES = ["What we believe", "The brief", "3 taps → the invoice", "The customer screen", "The Monday agent", "What it earns"];

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j as T;
}

export default function Demo(p: Props) {
  const [etape, setEtape] = useState(0);
  const [gains, setGains] = useState<Gain[]>([]);
  const gagner = (g: Gain) => setGains((gs) => (gs.some((x) => x.cle === g.cle) ? gs : [...gs, g]));
  const total = gains.reduce((s, g) => s + g.montant, 0);
  const [clo, setClo] = useState<RepRapport | null>(null);
  const recu = (j: RepRapport) => {
    setClo(j);
    if (j.facture.total_ht > 0) gagner({ cle: `facture-${p.job.planif_id}`, libelle: `Invoice prepared ${p.job.planif_id}`, montant: j.facture.total_ht });
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") setEtape((s) => Math.min(ETAPES.length - 1, s + 1));
      if (e.key === "ArrowLeft") setEtape((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-5 pb-28 pt-6">
      <div className="sticky top-0 z-10 -mx-5 flex flex-wrap items-center justify-between gap-3 border-b rule bg-paper/95 px-5 py-3 backdrop-blur">
        <span className="hidden xl:inline-flex"><Logo taille={1.25} /></span>
        <ol className="flex flex-wrap gap-1 text-sm">
          {ETAPES.map((t0, i) => { const t = i === 1 ? `${p.tech.prenom}'s brief` : t0; return (
            <li key={t}><button onClick={() => setEtape(i)} className={`rounded-sm px-2 py-1 ${i === etape ? "bg-ink text-paper" : i < etape ? "text-ink" : "text-muted"}`}>{i + 1}. {t}</button></li>
          ); })}
        </ol>
        <details className="relative">
          <summary className="cursor-pointer list-none text-right">
            <span className="text-xs uppercase tracking-wider text-muted">€ secured during this demo</span>
            <span className="num ml-2 text-3xl font-bold text-accent">{e2(total)}</span>
          </summary>
          <div className="absolute right-0 mt-2 w-96 rounded-sm border rule bg-card p-3 text-sm shadow-lg">
            {gains.length === 0 ? <p className="text-muted">Nothing yet: only engine-computed amounts count.</p> : (
              <ul className="space-y-1">{gains.map((g) => <li key={g.cle} className="flex justify-between gap-3"><span>{g.libelle}</span><span className="num shrink-0">{e2(g.montant)}</span></li>)}</ul>
            )}
            <p className="mt-2 text-xs text-muted">Amounts excl. VAT from the engine, never from the AI.</p>
          </div>
        </details>
      </div>

      <div className="mt-8 min-h-[60vh]">
        {etape === 0 && <Etape1 {...p} />}
        {etape === 1 && <Etape3 {...p} />}
        {etape === 2 && <Etape4 {...p} rep={clo} recu={recu} />}
        {etape === 3 && <EtapeEcran {...p} rep={clo} recu={recu} />}
        {etape === 4 && <Etape2 {...p} gagner={gagner} />}
        {etape === 5 && <Etape6 {...p} gains={gains} total={total} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t rule bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <button onClick={() => setEtape((s) => Math.max(0, s - 1))} disabled={etape === 0} className="rounded-sm border rule px-5 py-3 text-lg disabled:opacity-30">← Previous</button>
          <span className="text-sm text-muted">Step {etape + 1} / {ETAPES.length} · arrow keys</span>
          <button onClick={() => setEtape((s) => Math.min(ETAPES.length - 1, s + 1))} disabled={etape === ETAPES.length - 1} className="btn btn-primary px-6 text-lg disabled:opacity-30">Next →</button>
        </div>
      </div>
    </main>
  );
}

const Titre = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <h1 className="display text-4xl font-semibold leading-tight sm:text-5xl"><span className="text-muted">{n}.</span> {children}</h1>
);

function Etape1({ une, perte, objectif }: Props) {
  const phrase = une.data_says.split(/(?<=[.;:])(?<!i\.e\.)\s/)[0].replace(/,\s*i\.e\.[^)]*\)/, ")");
  const [citation] = une.said.quote.split(/(?<=[.!?])\s/);
  return (
    <section>
      <span className="chip">{une.said.who}</span>
      <blockquote className="display mt-3 text-3xl leading-snug sm:text-4xl">“{citation}”</blockquote>
      <span className="chip mt-8 text-leak">The data</span>
      <p className="display mt-3 text-2xl font-semibold leading-snug sm:text-3xl">{phrase.replace(/[;:]$/, ".")}</p>
      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-xl">Losses found every year</span><span className="num text-4xl font-semibold tracking-[-0.03em]">{e0(perte)} / yr</span></div>
        {objectif > 0 && (
          <>
            <p className="mt-3 text-muted">The safeguard plan requires ≈{e0(objectif)} of extra profit per year.</p>
          </>
        )}
      </div>
    </section>
  );
}

type Ligne = { etat: "attente" | "en_cours" | "ok" | "erreur"; montants?: LigneMontant[]; texte?: string; err?: string; model?: string; ms?: number };

function Etape2({ une, lignes, gagner }: Props & { gagner: (g: Gain) => void }) {
  const [rows, setRows] = useState<Ligne[]>(lignes.map(() => ({ etat: "attente" })));
  const [lance, setLance] = useState(false);
  const [ouvert, setOuvert] = useState<number | null>(null);
  const maj = (i: number, l: Ligne) => setRows((r) => r.map((x, k) => (k === i ? l : x)));

  async function lancer() {
    setLance(true);
    let next = 0;
    const une1 = async (i: number, essai = 0): Promise<void> => {
      maj(i, { etat: "en_cours" });
      const t0 = Date.now();
      try {
        const j = await post<{ draft: string; montants: LigneMontant[]; model: string }>("/api/draft", { leak_id: une.id, item: lignes[i] });
        maj(i, { etat: "ok", texte: j.draft, montants: j.montants, model: j.model, ms: Date.now() - t0 });
        // Le moteur fournit soit une ligne « Total HT », soit des lignes HT à additionner (jamais les deux comptés).
        const totalHT = j.montants.find((m) => m.unite === "HT" && /^total/i.test(m.libelle));
        const ht = totalHT ? totalHT.montant : j.montants.filter((m) => m.unite === "HT").reduce((s, m) => s + m.montant, 0);
        if (ht > 0) gagner({ cle: `draft-${i}`, libelle: `Forgotten invoice ${String(lignes[i].id ?? i + 1)}`, montant: Math.round(ht * 100) / 100 });
      } catch (e) {
        const m = (e as Error).message;
        if (essai === 0 && /rate|limit|429|too many/i.test(m)) { maj(i, { etat: "en_cours", err: "rate limit: retrying in 20 s" }); await new Promise((r) => setTimeout(r, 20000)); return une1(i, 1); }
        maj(i, { etat: "erreur", err: m });
      }
    };
    const worker = async () => { while (next < lignes.length) await une1(next++); };
    await Promise.all([worker(), worker(), worker()]);
  }

  return (
    <section>
      <Titre n={5}>The Monday agent prepares the forgotten invoices</Titre>
      <p className="mt-3 text-xl text-muted">The 5 largest. Nothing goes out without a human.</p>
      {!lance && <button onClick={lancer} className="btn btn-primary mt-6 px-6 py-4 text-2xl">▶ Run the agent on 5 rows</button>}
      <ul className="mt-6 divide-y divide-[var(--line)] border-y rule">
        {lignes.map((l, i) => {
          const r = rows[i];
          return (
            <li key={i} className="py-3">
              <button onClick={() => r.texte && setOuvert(ouvert === i ? null : i)} className="flex w-full items-baseline justify-between gap-4 text-left text-lg">
                <span>{joliLabel(l.label)}</span>
                <span className="flex shrink-0 items-baseline gap-3">
                  <span className="num font-semibold">{e2(l.eur)} excl. VAT</span>
                  <span className={`text-sm ${r.etat === "ok" ? "text-ok" : r.etat === "erreur" ? "text-leak" : "text-muted"}`}>
                    {r.etat === "attente" ? "waiting" : r.etat === "en_cours" ? (r.err ?? "drafting…") : r.etat === "ok" ? `✓ ready (${(r.ms! / 1000).toFixed(1)} s)` : `✗ ${r.err}`}
                  </span>
                </span>
              </button>
              {ouvert === i && r.texte && (
                <div className="mt-2 rounded-sm bg-card p-3 text-sm">
                  {r.montants?.map((m, k) => <div key={k} className="flex justify-between"><span>{m.libelle}</span><span className="num">{e2(m.montant)} {m.unite === "HT" ? "excl. VAT" : m.unite === "TTC" ? "incl. VAT" : "VAT"}</span></div>)}
                  <pre className="mt-2 whitespace-pre-wrap font-sans">{r.texte}</pre>
                  <p className="mt-1 text-xs text-muted">Drafted by {r.model} — draft to approve.</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Etape3({ job, tech, ecoute }: Props) {
  const alerte = alertesTriees(job.brief).find((a) => a.niveau !== "info");
  const charger = (job.brief?.a_charger ?? []).slice(0, 3);
  return (
    <section>
      <Titre n={2}>{tech.prenom}&apos;s brief, before heading out</Titre>
      <p className="mt-3 text-xl text-muted"><span className="num">{job.creneau.slice(0, 5)}</span> · {job.client.nom}, {job.equip.type} {job.equip.marque}.</p>
      <div className="mt-6"><Ecouter texte={ecoute} audio="/voice/maxime-day.mp3" /></div>
      {alerte && <p className={`mt-6 rounded-[14px] border px-4 py-3 text-xl font-semibold leading-snug ${alerte.niveau === "rouge" ? "border-[#f3c4bd] bg-[#fdecec]" : "border-[#efd5a8] bg-[#fbf0dc]"}`}>{alerte.niveau === "rouge" ? "⛔" : "⚠️"} {alerte.texte}</p>}
      {charger.length > 0 && (
        <div className="card mt-4 p-5 text-lg">
          <div className="font-semibold">📦 To load</div>
          <ul className="mt-1">{charger.map((p) => <li key={p.ref}>{p.libelle.trim()}</li>)}</ul>
        </div>
      )}
      <p className="mt-4"><Link href={`/tournee/${tech.matricule}/${job.planif_id}`} className="underline">Open the technician sheet →</Link></p>
    </section>
  );
}

type RepRapport = { ecran?: Ecran; rapport: { compte_rendu_propre: string; duree_min: number; pieces: { ref: string; confirmee: boolean; quantite: number }[] }; facture: Facture; model: string };

function Etape4({ job, cloture, rep, recu }: Props & { rep: RepRapport | null; recu: (j: RepRapport) => void }) {
  const suggestions = job.pieces_probables.slice(0, 3).map((p) => ({ ref: p.ref, libelle: p.libelle.trim() }));
  const x = rep && rep.facture.total_ht > 0 ? csvCompta(rep.facture, job.client.ref, job.planif_id) : null;
  function telecharger() {
    if (!x) return;
    const url = URL.createObjectURL(new Blob([x.contenu], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: x.nom }).click();
    URL.revokeObjectURL(url);
  }
  return (
    <section>
      <Titre n={3}>3 taps. The invoice is ready before they are back in the van.</Titre>
      <p className="mt-3 text-xl text-muted">No typing, no voice, no AI: the engine computes.</p>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.1fr] md:items-start">
        <div className="card p-4"><Cloture planifId={job.planif_id} suggestions={suggestions} auto={cloture} onFacture={(j) => recu(j as unknown as RepRapport)} compact /></div>
      {rep && (
          <div className="card-m p-5">
            <div className="text-sm uppercase tracking-wider text-muted">Invoice · {rep.facture.formule} · {rep.facture.site === "LY" ? "Lyon" : "IDF"} 2026 rate card</div>
            <table className="mt-2 w-full text-lg">
              <tbody>
                {rep.facture.lignes.map((l, i) => (
                  <tr key={i} className="border-t rule"><td className="py-1 pr-2">{l.libelle}</td><td className={`num whitespace-nowrap text-right ${l.total_ht === 0 ? "text-muted line-through" : ""}`}>{e2(l.total_ht === 0 ? l.pu_ht * l.quantite : l.total_ht)}</td></tr>
                ))}
                <tr className="border-t-2 border-[var(--line-strong)] text-2xl font-bold"><td className="py-2">Total excl. VAT</td><td className="num whitespace-nowrap text-right">{e2(rep.facture.total_ht)}</td></tr>
              </tbody>
            </table>
            {x && <button onClick={telecharger} className="btn btn-ghost mt-3">Export to {x.outil}</button>}
          </div>
        )}
      </div>
    </section>
  );
}

type RepDemande = {
  tri: { priorite: string; resume: string }; visite: { texte: string; statut: string } | null;
  delai: { titre: string }; prix: { titre: string; detail: string };
  pieces_a_charger?: { ref: string; libelle: string; stock: number | null; magasin: string }[]; pieces_legende?: string | null; model: string;
};

function Etape5({ job, demandeClient }: Props) {
  const [texte, setTexte] = useState(demandeClient);
  const [rep, setRep] = useState<RepDemande | null>(null);
  const [err, setErr] = useState("");
  const [run, setRun] = useState(false);
  async function go() {
    setRun(true); setErr("");
    try { setRep(await post<RepDemande>("/api/demande", { ref: job.client.ref, texte })); } catch (e) { setErr((e as Error).message); }
    setRun(false);
  }
  return (
    <section>
      <Titre n={5}>Meanwhile, on the customer side</Titre>
      <p className="mt-3 text-xl text-muted">The customer writes from their phone, no account.</p>
      <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={2} className="mt-4 w-full rounded-sm border rule bg-card p-4 text-xl" />
      <button onClick={go} disabled={run} className="btn btn-primary mt-3 px-6 py-4 text-2xl disabled:opacity-50">{run ? "Analysing…" : "See what the customer gets"}</button>
      {err && <p className="mt-3 text-xl text-leak">{err}</p>}
      {rep && (
        <div className="mt-6 space-y-4">
          <div className="card-m divide-y divide-[var(--line)]">
            <div className="p-5"><div className="text-sm text-muted">Who comes, and when</div><div className="mt-1 text-2xl font-semibold">{rep.visite ? `🗓️ ${rep.visite.texte}` : rep.delai.titre}</div></div>
            <div className="p-5"><div className="text-sm text-muted">What they will pay</div><div className="mt-1 text-2xl font-semibold">{rep.prix.titre}</div></div>
          </div>
          {!!rep.pieces_a_charger?.length && (
            <details className="card p-4 text-lg"><summary className="cursor-pointer text-base font-medium">See details</summary>
              <div className="text-sm uppercase text-muted">The technician leaves with</div>
              {rep.pieces_a_charger.map((x) => <div key={x.ref}>{x.libelle} <span className="num text-sm text-muted">{x.ref} · {x.stock == null ? "stock ?" : `${x.stock} at ${x.magasin}`}</span></div>)}
              {rep.pieces_legende && <p className="mt-1 text-sm text-muted">{rep.pieces_legende}.</p>}
              <p className="mt-1 text-sm text-muted">Triage {rep.tri.priorite} by {rep.model}. Lead time, price and parts: computed by code.</p>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function EtapeEcran({ job, cloture, rep, recu }: Props & { rep: RepRapport | null; recu: (j: RepRapport) => void }) {
  const [ouvert, setOuvert] = useState(true);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (rep) return;
    post<RepRapport>("/api/cloture", { planif_id: job.planif_id, ...cloture }).then(recu, (e) => setErr((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section>
      <Titre n={4}>The customer sees the price before signing</Titre>
      <p className="mt-3 text-xl text-muted">The same screen the technician turns towards the customer, straight after the 3 taps.</p>
      {err && <p className="mt-4 text-xl text-leak">{err}</p>}
      {!rep && !err && <p className="mt-6 text-xl text-muted">Closing the job…</p>}
      {rep?.ecran && <button onClick={() => setOuvert(true)} className="btn btn-primary mt-6 px-6 py-4 text-2xl">📱 Show the customer screen</button>}
      {rep?.ecran && ouvert && <EcranClient facture={rep.facture} ecran={rep.ecran} client={job.client.nom} onFermer={() => setOuvert(false)} />}
    </section>
  );
}

function Etape6({ offre, gains, total }: Props & { gains: Gain[]; total: number }) {
  return (
    <section>
      <Titre n={6}>What it earns</Titre>
      <p className="mt-3 text-xl text-muted">During this demo, {gains.length} document{gains.length !== 1 ? "s" : ""} ready to invoice.</p>
      <div className="card-m mt-6 grid gap-6 p-8 text-center sm:grid-cols-2">
        <div><div className="text-sm text-muted">Prepared during the demo</div><div className="num mt-1 text-[2.6rem] font-semibold leading-none tracking-[-0.035em]">{e2(total)}</div><div className="mt-1 text-muted">excl. VAT</div></div>
        <div><div className="text-sm text-muted">Year 1 profit</div><div className="num mt-1 text-[2.6rem] font-semibold leading-none tracking-[-0.035em] text-accent">+{e0(anneeUn(offre, HYP_DEFAUT).resultatNet)}</div><div className="mt-1 text-muted">after fees</div></div>
      </div>
      <details className="card mt-4 p-5"><summary className="cursor-pointer font-medium">See the calculation details</summary><div className="mt-4"><RoiAnneeUn e={offre} /></div></details>
      <p className="mt-4 flex flex-wrap gap-6"><Link href="/sources#tests" className="text-lg underline">Live trap tests →</Link><Link href="/demo/live" className="text-lg underline">The whole chain, live →</Link><Link href="/offre" className="text-lg underline">The full offer →</Link></p>
    </section>
  );
}
