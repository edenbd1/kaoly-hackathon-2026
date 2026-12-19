"use client";
import { useEffect, useRef, useState } from "react";
import PartagerWhatsApp from "./PartagerWhatsApp";

type Resume = { ref: string; nom: string; ville: string; site: string; contrat: string | null };
type Rep = {
  tri: { machine_id: string; priorite: string; resume: string; questions_a_poser: string[]; conseil_en_attendant: string };
  machine: { id: string; type?: string; marque?: string; modele?: string } | null;
  prix: { titre: string; detail: string };
  delai: { titre: string; garanti: boolean };
  visite: { texte: string; statut: string } | null;
  offre: { pannes: number; paye: number; nb: number; formules: { formule: string; prix: number; inclus: string }[] } | null;
  ticket: Record<string, string>;
  pieces_a_charger?: { ref: string; libelle: string; stock: number | null; magasin: string }[];
  pieces_legende?: string | null;
  model: string;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any;

const e0 = (n: number) => `€${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n)}`;
const PRIO: Record<string, string> = { P1: "Emergency", P2: "Disruptive fault", P3: "To schedule" };

export default function DemandeClient({ exemples }: { exemples: Resume[] }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Resume[]>([]);
  const [client, setClient] = useState<Resume | null>(null);
  const [texte, setTexte] = useState("");
  const [ecoute, setEcoute] = useState(false);
  const [etat, setEtat] = useState<"idle" | "envoi" | "ok">("idle");
  const [rep, setRep] = useState<Rep | null>(null);
  const [err, setErr] = useState("");
  const [confirme, setConfirme] = useState(false);
  const [repondues, setRepondues] = useState<Record<string, string>>({});
  const recRef = useRef<SR>(null);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q)}`, { signal: ctl.signal }).then((r) => r.json()).then(setRes).catch(() => {});
    }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  function micro() {
    if (ecoute) { recRef.current?.stop(); return; }
    const w = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR };
    const C = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!C) { setErr("Voice dictation is not available in this browser: please type your message."); return; }
    const rec = new C(); rec.lang = "en-GB"; rec.continuous = true; rec.interimResults = true;
    const base = texte ? texte.trimEnd() + " " : "";
    rec.onresult = (e: SR) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; setTexte(base + t); };
    rec.onend = () => setEcoute(false);
    recRef.current = rec; rec.start(); setEcoute(true);
  }

  async function envoyer(t = texte, affiner = false) {
    if (!client || !t.trim()) return;
    recRef.current?.stop();
    setEtat("envoi"); setErr(""); setConfirme(false);
    if (!affiner) { setRep(null); setRepondues({}); }
    try {
      const r = await fetch("/api/demande", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ref: client.ref, texte: t }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
      setRep(j); setEtat("ok");
    } catch (e) { setErr((e as Error).message); setEtat(affiner ? "ok" : "idle"); }
  }

  /** Réponse rapide à une question du tri : ajoutée à la demande, puis nouveau tri (vrai appel). */
  function repondre(question: string, reponse: string) {
    const t = `${texte.trimEnd()}\n${question} ${reponse}.`;
    setTexte(t);
    setRepondues((r) => ({ ...r, [question]: reponse }));
    envoyer(t, true);
  }

  if (!client) {
    const liste = q.trim().length >= 2 ? res : exemples;
    return (
      <section className="mt-6">
        <label className="text-lg font-semibold" htmlFor="q">Who are you?</label>
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Your business name or town"
          className="mt-2 w-full rounded-sm border-2 border-ink bg-card p-4 text-xl outline-none" />
        <p className="mt-1 text-sm text-muted">{q.trim().length >= 2 ? `${res.length} result${res.length !== 1 ? "s" : ""}` : "For example:"}</p>
        <ul className="mt-2 space-y-2">
          {liste.map((c) => (
            <li key={c.ref}>
              <button onClick={() => setClient(c)} className="flex min-h-16 w-full items-center justify-between rounded-sm border rule bg-card px-4 py-3 text-left hover:border-ink">
                <span><span className="text-lg font-semibold">{c.nom}</span><br /><span className="text-muted">{c.ville}</span></span>
                <span className="text-sm text-muted">{c.contrat ? `${c.contrat} contract` : "no contract"}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between gap-3 rounded-sm bg-card p-4">
        <div><div className="text-xl font-semibold">{client.nom}</div><div className="text-muted">{client.ville}</div></div>
        <button onClick={() => { setClient(null); setRep(null); setTexte(""); setEtat("idle"); }} className="text-sm text-muted underline">Not me</button>
      </div>

      {!rep && (
        <>
          <button onClick={micro} className={`mt-6 flex w-full items-center justify-center gap-3 rounded-[20px] py-5 text-xl font-bold shadow-[var(--shadow-m)] ${ecoute ? "animate-pulse bg-leak text-white" : "bg-accent text-white"}`}>
            🎤 {ecoute ? "Listening… (tap to stop)" : "Describe my breakdown"}
          </button>
          <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={3} placeholder="Or type here: the cold room is not cooling any more…"
            className="mt-3 w-full rounded-sm border rule bg-card p-3 text-lg outline-none focus:border-ink" />
          <button onClick={() => setTexte("Hello, our refrigerated display case stopped cooling this morning and all the weekend pastries are inside.")} className="text-sm text-muted underline">
            Fill in an example
          </button>
          <button onClick={() => envoyer()} disabled={!texte.trim() || etat === "envoi"} className="btn btn-primary mt-3 w-full py-4 text-lg disabled:opacity-40">
            {etat === "envoi" ? "Analysing your request…" : "See what happens next"}
          </button>
        </>
      )}
      {err && <p className="mt-3 rounded-sm border border-leak p-3 text-leak">{err}</p>}

      {rep && (
        <div className="mt-6 space-y-4">
          {rep.tri.questions_a_poser.length > 0 && (
            <div className="card p-4">
              <div className="text-sm text-muted">One tap to clarify</div>
              <ul className="mt-2 space-y-3">
                {rep.tri.questions_a_poser.slice(0, 3).map((q) => (
                  <li key={q}>
                    <p className="font-medium leading-snug">{q}</p>
                    <div className="mt-1.5 flex gap-2">
                      {["Yes", "No"].map((a) => (
                        <button key={a} onClick={() => repondre(q, a)} disabled={etat === "envoi" || !!repondues[q]}
                          className={`btn min-h-0 px-4 py-1.5 text-sm ${repondues[q] === a ? "btn-primary" : "btn-ghost"} disabled:opacity-60`}>{a}</button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {etat === "envoi" && <p className="mt-2 text-sm text-muted">Updating your request…</p>}
              {Object.keys(repondues).length > 0 && <p className="mt-2 text-sm text-muted">Already clarified: {Object.entries(repondues).map(([q, r]) => `${q} ${r}`).join(" · ")}</p>}
            </div>
          )}
          <div className="card-m divide-y divide-[var(--line)] overflow-hidden">
            <div className="p-5">
              <div className="text-sm text-muted">Who comes, and when</div>
              <div className="mt-1 text-xl font-semibold leading-snug">{rep.visite ? `🗓️ ${rep.visite.texte}` : rep.delai.titre}</div>
              {rep.tri.priorite === "P1" && <span className="mt-2 inline-block rounded-full bg-[#fdecec] px-2.5 py-0.5 text-xs font-semibold text-leak">{PRIO.P1 ?? "Urgent"}</span>}
            </div>
            <div className="p-5">
              <div className="text-sm text-muted">What you will pay</div>
              <div className="mt-1 text-xl font-semibold">{rep.prix.titre}</div>
            </div>
            {(rep.tri.conseil_en_attendant || !!rep.pieces_a_charger?.length) && (
              <div className="p-5">
                <div className="text-sm text-muted">To prepare</div>
                {rep.tri.conseil_en_attendant && <p className="mt-1">💡 {rep.tri.conseil_en_attendant}</p>}
                {!!rep.pieces_a_charger?.length && <p className="mt-1 text-sm">📦 The technician will bring: {rep.pieces_a_charger.slice(0, 3).map((x) => x.libelle.trim()).join(", ")}.</p>}
              </div>
            )}
          </div>

          {!confirme ? (
            <>
              <button onClick={() => setConfirme(true)} className="btn btn-primary w-full py-4 text-lg">Confirm my request</button>
              <p className="text-center text-sm text-muted">Nothing is sent until you confirm.</p>
            </>
          ) : (
            <div className="card p-4">
              <div className="font-semibold">Request ready ✓</div>
              <p className="text-sm text-muted">Demo: nothing is sent.</p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-muted">View the created ticket</summary>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                  {Object.entries(rep.ticket).map(([k, v]) => (<div key={k} className="contents"><dt className="num text-muted">{k}</dt><dd className="num break-words">{v || "—"}</dd></div>))}
                </dl>
              </details>
            </div>
          )}
          <PartagerWhatsApp label="Send me this summary" texte={recap(client, rep)} />

          <details className="card p-4">
            <summary className="cursor-pointer font-medium">See details</summary>
            <div className="mt-3 space-y-3 text-sm">
              <p><b>{PRIO[rep.tri.priorite] ?? rep.tri.priorite}</b> · {rep.tri.resume}</p>
              {rep.visite && <p className="text-muted">{rep.visite.statut}</p>}
              <p className="text-muted">Lead time: {rep.delai.titre}</p>
              <p className="text-muted">{rep.prix.detail}</p>
              {rep.machine && <p className="text-muted">Machine: {rep.machine.type} {rep.machine.marque} <span className="num">{rep.machine.id}</span></p>}
              {!!rep.pieces_a_charger?.length && (
                <ul className="space-y-1">
                  {rep.pieces_a_charger.map((p) => (
                    <li key={p.ref} className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                      <span>{p.libelle} <span className="num text-xs text-muted">{p.ref}</span></span>
                      <span className={`num text-xs sm:shrink-0 ${p.stock ? "text-ok" : "text-warn"}`}>{p.stock == null ? "stock unknown" : p.stock ? `${p.stock} in stock at ${p.magasin}` : `out of stock at ${p.magasin}`}</span>
                    </li>
                  ))}
                </ul>
              )}
              {rep.pieces_legende && <p className="text-xs text-muted">{rep.pieces_legende}.</p>}
              <p className="text-xs text-muted">Triaged by {rep.model}. Price, lead time and appointment: contract and 2026 rate card, no AI.</p>
            </div>
          </details>

          {rep.offre && (
            <details className="card p-4">
              <summary className="cursor-pointer font-medium">{rep.offre.pannes} breakdowns in 12 months: would a contract cost less?</summary>
              <p className="mt-2 text-sm">Paid in repairs over 12 months: <b className="num">{e0(rep.offre.paye)}</b> excl. VAT.</p>
              <ul className="mt-2 divide-y divide-[var(--line)] text-sm">
                {rep.offre.formules.map((o) => (
                  <li key={o.formule} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span><b>{o.formule}</b> <span className="text-muted">— {o.inclus}</span></span>
                    <span className="num shrink-0 font-semibold">{e0(o.prix)}/yr excl. VAT</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-muted">Nothing is subscribed automatically.</p>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function recap(c: Resume, r: Rep) {
  return [
    `Brévane Froid & Cuisine — repair request`,
    `${c.nom} (${c.ville})`,
    `${PRIO[r.tri.priorite] ?? r.tri.priorite}: ${r.tri.resume}`,
    r.visite ? `${r.visite.texte} ${r.visite.statut}` : "",
    `Lead time: ${r.delai.titre}`,
    `What you will pay: ${r.prix.titre}`,
    r.tri.conseil_en_attendant ? `Meanwhile: ${r.tri.conseil_en_attendant}` : "",
  ].filter(Boolean).join("\n");
}
