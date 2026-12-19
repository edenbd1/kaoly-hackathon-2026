"use client";
import { useEffect, useRef, useState } from "react";
import { DUREES, RESULTATS, type ResultatCloture } from "@/lib/cloture";
import { Resultat, type Rep } from "./Dictee";
import EcranClient, { type Ecran } from "./EcranClient";

type Sugg = { ref: string; libelle: string };
type Auto = { resultat: ResultatCloture; pieces: string[]; duree_min: number };
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Clôturer en 3 touches : aucun texte, aucune voix, aucune IA. La facture vient du moteur. */
export default function Cloture({ planifId, suggestions, auto, onFacture, compact = false }: {
  planifId: string; suggestions: Sugg[]; auto?: Auto; onFacture?: (rep: Rep) => void; compact?: boolean;
}) {
  const [resultat, setResultat] = useState<ResultatCloture | null>(null);
  const [pieces, setPieces] = useState<string[]>([]);
  const [autres, setAutres] = useState<Sugg[]>([]);
  const [duree, setDuree] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Sugg[]>([]);
  const [etat, setEtat] = useState<"idle" | "envoi">("idle");
  const [rep, setRep] = useState<(Rep & { ecran?: Ecran }) | null>(null);
  const [ecranOuvert, setEcranOuvert] = useState(false);
  const [err, setErr] = useState("");
  const joue = useRef(false);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(() => { fetch(`/api/pieces?q=${encodeURIComponent(q)}`, { signal: ctl.signal }).then((r) => r.json()).then(setRes).catch(() => {}); }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  async function valider(e = { resultat, pieces, duree_min: duree }) {
    if (!e.resultat) return;
    setEtat("envoi"); setErr("");
    try {
      const r = await fetch("/api/cloture", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ planif_id: planifId, ...e, duree_min: e.duree_min ?? 0 }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
      setRep(j); onFacture?.(j);
      if (!compact && !e.resultat?.startsWith("client_absent")) setEcranOuvert(true);
    } catch (x) { setErr((x as Error).message); }
    setEtat("idle");
  }

  // Démo : les 3 touches se jouent toutes seules, puis « Valider » (vrai appel au moteur).
  useEffect(() => {
    if (!auto || joue.current) return;
    joue.current = true;
    (async () => {
      await attendre(600); setResultat(auto.resultat);
      for (const p of auto.pieces) { await attendre(700); setPieces((x) => [...x, p]); }
      await attendre(700); setDuree(auto.duree_min);
      await attendre(800); await valider(auto);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  const absent = resultat === "client_absent";
  const toggle = (ref: string) => setPieces((x) => (x.includes(ref) ? x.filter((r) => r !== ref) : [...x, ref]));
  const tuile = (actif: boolean) => `rounded-[16px] border-2 p-3 text-left font-semibold transition-colors ${actif ? "border-accent bg-accent-subtle text-ink" : "border-line bg-card text-ink hover:border-[var(--line-strong)]"}`;
  const tout = [...suggestions, ...autres.filter((a) => !suggestions.some((s) => s.ref === a.ref))];

  return (
    <section className={compact ? "" : "card-m mt-6 p-5"}>
      {!compact && <h2 className="text-xl font-semibold">Clôturer l&apos;intervention</h2>}

      <h3 className="mt-4 text-sm text-muted">1 · Résultat</h3>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {RESULTATS.map((r) => (
          <button key={r.id} onClick={() => setResultat(r.id)} className={`${tuile(resultat === r.id)} grid min-h-24 place-items-center text-center`}>
            <span className="text-2xl" aria-hidden>{r.icone}</span><span className="text-sm leading-tight">{r.label}</span>
          </button>
        ))}
      </div>

      {!absent && (
        <>
          <h3 className="mt-5 text-sm text-muted">2 · Pièces posées</h3>
          <div className="mt-2 grid gap-2">
            {tout.map((p) => (
              <button key={p.ref} onClick={() => toggle(p.ref)} className={`${tuile(pieces.includes(p.ref))} flex items-center gap-3`}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${pieces.includes(p.ref) ? "border-accent bg-accent text-white" : "border-line"}`}>{pieces.includes(p.ref) ? "✓" : ""}</span>
                <span className="min-w-0"><span className="block leading-snug">{p.libelle}</span><span className="num text-xs font-normal text-muted">{p.ref}</span></span>
              </button>
            ))}
          </div>
          {!compact && (
            <details className="mt-2">
              <summary className="cursor-pointer text-sm text-muted">+ Autre pièce</summary>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher : compresseur, VENT-POL…" className="mt-2 w-full rounded-[12px] border rule bg-card p-3" />
              {q.trim().length >= 2 && (
                <ul className="mt-1 divide-y divide-[var(--line)] rounded-[12px] border rule bg-card text-sm">
                  {res.map((p) => (
                    <li key={p.ref}><button onClick={() => { setAutres((a) => (a.some((x) => x.ref === p.ref) ? a : [...a, p])); setPieces((x) => (x.includes(p.ref) ? x : [...x, p.ref])); setQ(""); }} className="w-full px-3 py-2 text-left hover:bg-tint">{p.libelle} <span className="num text-xs text-muted">{p.ref}</span></button></li>
                  ))}
                  {res.length === 0 && <li className="px-3 py-2 text-muted">Aucune pièce trouvée.</li>}
                </ul>
              )}
            </details>
          )}

          <h3 className="mt-5 text-sm text-muted">3 · Temps sur place</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {DUREES.map((m) => (
              <button key={m} onClick={() => setDuree(m)} className={`${tuile(duree === m)} min-w-[4.5rem] px-4 py-3 text-center`}>{m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}`}</button>
            ))}
            <button onClick={() => setDuree((d) => (d ?? 0) + 30)} className={`${tuile(!!duree && !DUREES.includes(duree))} min-w-[4.5rem] px-4 py-3 text-center`}>
              {duree && !DUREES.includes(duree) ? `${Math.floor(duree / 60)} h${duree % 60 ? ` ${duree % 60}` : ""}` : "+"}
            </button>
          </div>
        </>
      )}

      <button onClick={() => valider()} disabled={!resultat || (!absent && !duree) || etat === "envoi"}
        className="mt-6 w-full rounded-[20px] bg-accent py-5 text-2xl font-bold text-white shadow-[var(--shadow-m)] disabled:opacity-40">
        {etat === "envoi" ? "Calcul…" : "Valider"}
      </button>
      {err && <p className="mt-3 rounded-sm border border-leak p-3 text-leak">{err}</p>}
      {rep && !compact && rep.ecran && (
        <button onClick={() => setEcranOuvert(true)} className="btn btn-ghost mt-4 w-full py-4 text-lg">📱 Montrer l&apos;écran au client</button>
      )}
      {rep && !compact && <Resultat rep={rep} />}
      {rep?.ecran && ecranOuvert && <EcranClient facture={rep.facture} ecran={rep.ecran} client={rep.job.client.nom} onFermer={() => setEcranOuvert(false)} />}
    </section>
  );
}
