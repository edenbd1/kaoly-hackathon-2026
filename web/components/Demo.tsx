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
import { RoiAnneeUn } from "./Simulateur";
import Logo from "./Logo";

type Props = {
  une: { id: string; title: string; said: { who: string; quote: string }; data_says: string; annual_eur: number; draft_kind: string };
  lignes: LeakItem[]; perte: number; objectif: number;
  job: Job; tech: { prenom: string; matricule: string };
  dictee: string; demandeClient: string; offre: Entrees;
};
type Gain = { cle: string; libelle: string; montant: number };

const e0 = (n: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n)} €`;
const e2 = (n: number) => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} €`;
const ETAPES = ["Ce qu'on croit", "L'agent du lundi", "Le brief du technicien", "La dictée → la facture", "Le client", "Ce que ça rapporte"];

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
  return j as T;
}

export default function Demo(p: Props) {
  const [etape, setEtape] = useState(0);
  const [gains, setGains] = useState<Gain[]>([]);
  const gagner = (g: Gain) => setGains((gs) => (gs.some((x) => x.cle === g.cle) ? gs : [...gs, g]));
  const total = gains.reduce((s, g) => s + g.montant, 0);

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
          {ETAPES.map((t, i) => (
            <li key={t}><button onClick={() => setEtape(i)} className={`rounded-sm px-2 py-1 ${i === etape ? "bg-ink text-paper" : i < etape ? "text-ink" : "text-muted"}`}>{i + 1}. {t}</button></li>
          ))}
        </ol>
        <details className="relative">
          <summary className="cursor-pointer list-none text-right">
            <span className="text-xs uppercase tracking-wider text-muted">€ sécurisés pendant cette démo</span>
            <span className="num ml-2 text-3xl font-bold text-accent">{e2(total)}</span>
          </summary>
          <div className="absolute right-0 mt-2 w-96 rounded-sm border rule bg-card p-3 text-sm shadow-lg">
            {gains.length === 0 ? <p className="text-muted">Rien encore : seuls les montants du moteur comptent.</p> : (
              <ul className="space-y-1">{gains.map((g) => <li key={g.cle} className="flex justify-between gap-3"><span>{g.libelle}</span><span className="num shrink-0">{e2(g.montant)}</span></li>)}</ul>
            )}
            <p className="mt-2 text-xs text-muted">Montants HT du moteur, jamais de l&apos;IA.</p>
          </div>
        </details>
      </div>

      <div className="mt-8 min-h-[60vh]">
        {etape === 0 && <Etape1 {...p} />}
        {etape === 1 && <Etape2 {...p} gagner={gagner} />}
        {etape === 2 && <Etape3 {...p} />}
        {etape === 3 && <Etape4 {...p} gagner={gagner} />}
        {etape === 4 && <Etape5 {...p} />}
        {etape === 5 && <Etape6 {...p} gains={gains} total={total} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t rule bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <button onClick={() => setEtape((s) => Math.max(0, s - 1))} disabled={etape === 0} className="rounded-sm border rule px-5 py-3 text-lg disabled:opacity-30">← Précédent</button>
          <span className="text-sm text-muted">Étape {etape + 1} / {ETAPES.length} · flèches du clavier</span>
          <button onClick={() => setEtape((s) => Math.min(ETAPES.length - 1, s + 1))} disabled={etape === ETAPES.length - 1} className="btn btn-primary px-6 text-lg disabled:opacity-30">Suivant →</button>
        </div>
      </div>
    </main>
  );
}

const Titre = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <h1 className="display text-4xl font-semibold leading-tight sm:text-5xl"><span className="text-muted">{n}.</span> {children}</h1>
);

function Etape1({ une, perte, objectif }: Props) {
  const [phrase] = une.data_says.split(/(?<=[.;:])\s/);
  const [citation] = une.said.quote.split(/(?<=[.!?])\s/);
  return (
    <section>
      <span className="chip">{une.said.who}</span>
      <blockquote className="display mt-3 text-3xl leading-snug sm:text-4xl">«&nbsp;{citation}&nbsp;»</blockquote>
      <span className="chip mt-8 text-leak">Les données</span>
      <p className="display mt-3 text-2xl font-semibold leading-snug sm:text-3xl">{phrase.replace(/[;:]$/, ".")}</p>
      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-xl">Ce qui fuit chaque année</span><span className="num text-4xl font-semibold tracking-[-0.03em]">{e0(perte)} / an</span></div>
        {objectif > 0 && (
          <>
            <div className="mt-3 h-6 w-full rounded-sm bg-tint"><div className="h-6 rounded-sm bg-accent" style={{ width: `${Math.min(100, (perte / objectif) * 100)}%` }} /></div>
            <p className="mt-2 text-muted">{Math.round((perte / objectif) * 100)} % de l&apos;objectif du tribunal.</p>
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
        if (ht > 0) gagner({ cle: `draft-${i}`, libelle: `Facture oubliée ${String(lignes[i].id ?? i + 1)}`, montant: Math.round(ht * 100) / 100 });
      } catch (e) {
        const m = (e as Error).message;
        if (essai === 0 && /rate|limit|429|too many/i.test(m)) { maj(i, { etat: "en_cours", err: "limite de débit : nouvel essai dans 20 s" }); await new Promise((r) => setTimeout(r, 20000)); return une1(i, 1); }
        maj(i, { etat: "erreur", err: m });
      }
    };
    const worker = async () => { while (next < lignes.length) await une1(next++); };
    await Promise.all([worker(), worker(), worker()]);
  }

  return (
    <section>
      <Titre n={2}>L&apos;agent du lundi prépare les factures oubliées</Titre>
      <p className="mt-3 text-xl text-muted">Les 5 plus grosses. Rien ne part sans un humain.</p>
      {!lance && <button onClick={lancer} className="btn btn-primary mt-6 px-6 py-4 text-2xl">▶ Lancer l&apos;agent sur 5 lignes</button>}
      <ul className="mt-6 divide-y divide-[var(--line)] border-y rule">
        {lignes.map((l, i) => {
          const r = rows[i];
          return (
            <li key={i} className="py-3">
              <button onClick={() => r.texte && setOuvert(ouvert === i ? null : i)} className="flex w-full items-baseline justify-between gap-4 text-left text-lg">
                <span>{joliLabel(l.label)}</span>
                <span className="flex shrink-0 items-baseline gap-3">
                  <span className="num font-semibold">{e2(l.eur)} HT</span>
                  <span className={`text-sm ${r.etat === "ok" ? "text-ok" : r.etat === "erreur" ? "text-leak" : "text-muted"}`}>
                    {r.etat === "attente" ? "en attente" : r.etat === "en_cours" ? (r.err ?? "rédaction…") : r.etat === "ok" ? `✓ prêt (${(r.ms! / 1000).toFixed(1)} s)` : `✗ ${r.err}`}
                  </span>
                </span>
              </button>
              {ouvert === i && r.texte && (
                <div className="mt-2 rounded-sm bg-card p-3 text-sm">
                  {r.montants?.map((m, k) => <div key={k} className="flex justify-between"><span>{m.libelle}</span><span className="num">{e2(m.montant)} {m.unite}</span></div>)}
                  <pre className="mt-2 whitespace-pre-wrap font-sans">{r.texte}</pre>
                  <p className="mt-1 text-xs text-muted">Rédigé par {r.model} — brouillon à valider.</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Etape3({ job, tech }: Props) {
  const alerte = alertesTriees(job.brief).find((a) => a.niveau !== "info");
  const charger = (job.brief?.a_charger ?? []).slice(0, 3);
  return (
    <section>
      <Titre n={3}>Le brief de {tech.prenom}, avant de partir</Titre>
      <p className="mt-3 text-xl text-muted"><span className="num">{job.creneau.slice(0, 5)}</span> · {job.client.nom}, {job.equip.type} {job.equip.marque}.</p>
      {alerte && <p className={`mt-6 rounded-[14px] border px-4 py-3 text-xl font-semibold leading-snug ${alerte.niveau === "rouge" ? "border-[#f3c4bd] bg-[#fdecec]" : "border-[#efd5a8] bg-[#fbf0dc]"}`}>{alerte.niveau === "rouge" ? "⛔" : "⚠️"} {alerte.texte}</p>}
      {charger.length > 0 && (
        <div className="card mt-4 p-5 text-lg">
          <div className="font-semibold">📦 À charger</div>
          <ul className="mt-1">{charger.map((p) => <li key={p.ref}>{p.libelle.trim()}</li>)}</ul>
        </div>
      )}
      <p className="mt-4"><Link href={`/tournee/${tech.matricule}/${job.planif_id}`} className="underline">Ouvrir la fiche technicien →</Link></p>
    </section>
  );
}

type RepRapport = { rapport: { compte_rendu_propre: string; duree_min: number; pieces: { ref: string; confirmee: boolean; quantite: number }[] }; facture: Facture; model: string };

function Etape4({ job, dictee, gagner }: Props & { gagner: (g: Gain) => void }) {
  const [note, setNote] = useState(dictee);
  const [etat, setEtat] = useState<"idle" | "run">("idle");
  const [rep, setRep] = useState<RepRapport | null>(null);
  const [err, setErr] = useState("");
  async function go() {
    setEtat("run"); setErr("");
    try {
      const j = await post<RepRapport>("/api/rapport", { planif_id: job.planif_id, note });
      setRep(j);
      if (j.facture.total_ht > 0) gagner({ cle: `facture-${job.planif_id}`, libelle: `Facture préparée ${job.planif_id}`, montant: j.facture.total_ht });
    } catch (e) { setErr((e as Error).message); }
    setEtat("idle");
  }
  const x = rep && rep.facture.total_ht > 0 ? csvCompta(rep.facture, job.client.ref, job.planif_id) : null;
  function telecharger() {
    if (!x) return;
    const url = URL.createObjectURL(new Blob([x.contenu], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: x.nom }).click();
    URL.revokeObjectURL(url);
  }
  return (
    <section>
      <Titre n={4}>Il dicte. La facture est prête avant qu&apos;il remonte dans le camion.</Titre>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} className="mt-6 w-full rounded-sm border rule bg-card p-4 text-xl leading-relaxed" />
      <button onClick={go} disabled={etat === "run"} className="btn btn-primary mt-3 px-6 py-4 text-2xl disabled:opacity-50">{etat === "run" ? "Analyse de la dictée…" : "🎤 Envoyer la dictée"}</button>
      {err && <p className="mt-3 text-xl text-leak">{err}</p>}
      {rep && (
        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.1fr] md:items-start">
          <details className="card p-4 md:order-2">
            <summary className="cursor-pointer font-medium">Voir le compte rendu</summary>
            <p className="mt-2 text-lg">{rep.rapport.compte_rendu_propre}</p>
            <p className="mt-2 text-sm text-muted">Structuré par {rep.model} · {rep.rapport.duree_min} min · pièces : {rep.rapport.pieces.map((p) => `${p.ref || "réf. ?"}${p.confirmee ? "" : " (à confirmer, non facturée)"}`).join(", ") || "aucune"}</p>
          </details>
          <div className="card-m p-5 md:order-1">
            <div className="text-sm uppercase tracking-wider text-muted">Facture · {rep.facture.formule} · grille {rep.facture.site === "LY" ? "Lyon" : "IDF"} 2026</div>
            <table className="mt-2 w-full text-lg">
              <tbody>
                {rep.facture.lignes.map((l, i) => (
                  <tr key={i} className="border-t rule"><td className="py-1 pr-2">{l.libelle}</td><td className={`num whitespace-nowrap text-right ${l.total_ht === 0 ? "text-muted line-through" : ""}`}>{e2(l.total_ht === 0 ? l.pu_ht * l.quantite : l.total_ht)}</td></tr>
                ))}
                <tr className="border-t-2 border-[var(--line-strong)] text-2xl font-bold"><td className="py-2">Total HT</td><td className="num whitespace-nowrap text-right">{e2(rep.facture.total_ht)}</td></tr>
              </tbody>
            </table>
            {x && <button onClick={telecharger} className="btn btn-ghost mt-3">Exporter vers {x.outil}</button>}
          </div>
        </div>
      )}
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
      <Titre n={5}>Pendant ce temps, côté client</Titre>
      <p className="mt-3 text-xl text-muted">Le client écrit depuis son téléphone, sans compte.</p>
      <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={2} className="mt-4 w-full rounded-sm border rule bg-card p-4 text-xl" />
      <button onClick={go} disabled={run} className="btn btn-primary mt-3 px-6 py-4 text-2xl disabled:opacity-50">{run ? "Analyse…" : "Voir ce que le client reçoit"}</button>
      {err && <p className="mt-3 text-xl text-leak">{err}</p>}
      {rep && (
        <div className="mt-6 space-y-4">
          <div className="card-m divide-y divide-[var(--line)]">
            <div className="p-5"><div className="text-sm text-muted">Qui passe, quand</div><div className="mt-1 text-2xl font-semibold">{rep.visite ? `🗓️ ${rep.visite.texte}` : rep.delai.titre}</div></div>
            <div className="p-5"><div className="text-sm text-muted">Ce qu&apos;il paiera</div><div className="mt-1 text-2xl font-semibold">{rep.prix.titre}</div></div>
          </div>
          {!!rep.pieces_a_charger?.length && (
            <details className="card p-4 text-lg"><summary className="cursor-pointer text-base font-medium">Voir le détail</summary>
              <div className="text-sm uppercase text-muted">Le technicien part avec</div>
              {rep.pieces_a_charger.map((x) => <div key={x.ref}>{x.libelle} <span className="num text-sm text-muted">{x.ref} · {x.stock == null ? "stock ?" : `${x.stock} à ${x.magasin}`}</span></div>)}
              {rep.pieces_legende && <p className="mt-1 text-sm text-muted">{rep.pieces_legende}.</p>}
              <p className="mt-1 text-sm text-muted">Tri {rep.tri.priorite} par {rep.model}. Délai, prix et pièces : calculés par le code.</p>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function Etape6({ offre, gains, total }: Props & { gains: Gain[]; total: number }) {
  return (
    <section>
      <Titre n={6}>Ce que ça rapporte</Titre>
      <p className="mt-3 text-xl text-muted">En 3 minutes, {gains.length} document{gains.length > 1 ? "s" : ""} prêt{gains.length > 1 ? "s" : ""} à facturer.</p>
      <div className="card-m mt-6 grid gap-6 p-8 text-center sm:grid-cols-2">
        <div><div className="text-sm text-muted">Préparé pendant la démo</div><div className="num mt-1 text-[2.6rem] font-semibold leading-none tracking-[-0.035em]">{e2(total)}</div><div className="mt-1 text-muted">HT</div></div>
        <div><div className="text-sm text-muted">Résultat en année 1</div><div className="num mt-1 text-[2.6rem] font-semibold leading-none tracking-[-0.035em] text-accent">+{e0(anneeUn(offre, HYP_DEFAUT).resultatNet)}</div><div className="mt-1 text-muted">honoraires déduits</div></div>
      </div>
      <details className="card mt-4 p-5"><summary className="cursor-pointer font-medium">Voir le détail du calcul</summary><div className="mt-4"><RoiAnneeUn e={offre} /></div></details>
      <p className="mt-4"><Link href="/offre" className="text-lg underline">L&apos;offre complète →</Link></p>
    </section>
  );
}
