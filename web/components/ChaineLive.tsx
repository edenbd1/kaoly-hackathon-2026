"use client";
import { useState } from "react";
import type { Job } from "@/lib/types";
import type { Facture } from "@/lib/billing";
import { csvCompta } from "@/lib/exportCompta";
import { eur } from "@/lib/format";

type Qui = "client" | "ia" | "code" | "humain";
const CHIP: Record<Qui, [string, string]> = {
  client: ["Customer: describes", "bg-tint text-ink"],
  ia: ["AI: reads and drafts only", "bg-[#fbf0dc] text-warn"],
  code: ["Code: computes", "bg-accent-light text-accent"],
  humain: ["Human: approves", "bg-[#e7f3ec] text-ok"],
};

type Etat = "attente" | "encours" | "ok" | "erreur";
type Pas = { titre: string; qui: Qui; etat: Etat; sortie?: React.ReactNode; ms?: string };

type RepDemande = {
  tri: { priorite: string; resume: string }; visite: { texte: string } | null; delai: { titre: string }; prix: { titre: string };
  pieces_a_charger?: { ref: string; libelle: string }[]; model: string; ms: { tri: number; prix: number; pieces: number };
};
type RepCloture = { rapport: { compte_rendu_propre: string; duree_min: number }; facture: Facture; ms: { facture: number } };

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j as T;
}

const TITRES: [string, Qui][] = [
  ["Customer call", "client"], ["AI triage", "ia"], ["Pricing engine", "code"], ["Parts to load", "code"],
  ["Technician brief", "code"], ["3-tap close-out", "code"], ["Invoice", "code"], ["Sage export", "humain"],
];
const depart = (): Pas[] => TITRES.map(([titre, qui]) => ({ titre, qui, etat: "attente" }));

/** La chaîne complète, en vrais appels : chaque étape s'allume avec sa vraie sortie et sa vraie durée. */
export default function ChaineLive({ job, prenom, demande, cloture }: { job: Job; prenom: string; demande: string; cloture: { resultat: string; pieces: string[]; duree_min: number } }) {
  const [pas, setPas] = useState<Pas[]>(depart);
  const [run, setRun] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [csv, setCsv] = useState<{ nom: string; contenu: string } | null>(null);
  const maj = (i: number, p: Partial<Pas>) => setPas((all) => all.map((x, k) => (k === i ? { ...x, ...p } : x)));

  async function lancer() {
    setRun(true); setTotal(null); setCsv(null); setPas(depart());
    const t0 = performance.now();
    try {
      maj(0, { etat: "ok", sortie: <>“{demande}”</>, ms: "—" });
      [1, 2, 3].forEach((i) => maj(i, { etat: "encours" }));
      const d = await post<RepDemande>("/api/demande", { ref: job.client.ref, texte: demande });
      maj(1, { etat: "ok", sortie: <><b>{d.tri.priorite}</b> · {d.tri.resume} <span className="text-muted">({d.model})</span></>, ms: `${d.ms.tri} ms` });
      maj(2, { etat: "ok", sortie: <>{d.visite?.texte ?? d.delai.titre} · <b>{d.prix.titre}</b></>, ms: `${d.ms.prix} ms` });
      maj(3, { etat: "ok", sortie: d.pieces_a_charger?.length ? d.pieces_a_charger.slice(0, 3).map((p) => p.libelle.trim()).join(", ") : "No parts identified", ms: `${d.ms.pieces} ms` });

      const al = job.brief?.alertes?.find((a) => a.niveau !== "info");
      maj(4, { etat: "ok", sortie: <>{prenom}: {al ? al.texte : "nothing to report"} · {job.brief?.a_charger?.length ?? 0} part(s) at the stores</>, ms: "computed overnight" });

      maj(5, { etat: "encours" });
      const t5 = performance.now();
      const r = await post<RepCloture>("/api/cloture", { planif_id: job.planif_id, ...cloture });
      maj(5, { etat: "ok", sortie: <>Repaired · {cloture.pieces.join(", ") || "no parts"} · {cloture.duree_min} min. No typing, no AI.</>, ms: `${Math.round(performance.now() - t5)} ms round trip` });
      maj(6, { etat: "ok", sortie: <>Total <b className="num">{eur(r.facture.total_ht, 2)} excl. VAT</b> · {r.facture.lignes.length} lines, 2026 rate card</>, ms: `${r.ms.facture} ms` });

      const t1 = performance.now();
      const x = r.facture.total_ht > 0 ? csvCompta(r.facture, job.client.ref, job.planif_id, new Date(`${job.date}T12:00:00Z`)) : null;
      const t2 = performance.now();
      setCsv(x);
      maj(7, { etat: "ok", sortie: x ? <>{x.nom} ready. Nothing is imported without you.</> : "Nothing to invoice, nothing to export.", ms: `${Math.round((t2 - t1) * 10) / 10} ms` });
    } catch (e) {
      setPas((all) => all.map((x) => (x.etat === "encours" ? { ...x, etat: "erreur", sortie: (e as Error).message } : x)));
    }
    setTotal(performance.now() - t0);
    setRun(false);
  }

  function telecharger() {
    if (!csv) return;
    const url = URL.createObjectURL(new Blob([csv.contenu], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: csv.nom }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button onClick={lancer} disabled={run} className="btn btn-primary px-6 py-4 text-xl disabled:opacity-60">{run ? "Chain running…" : "▶ Run the chain"}</button>
        {total !== null && <span className="num text-lg text-muted">End to end: {(total / 1000).toFixed(1)} s</span>}
      </div>
      <ol className="relative mx-auto mt-10 max-w-3xl">
        {pas.map((p, i) => (
          <li key={p.titre} className="relative grid grid-cols-[2.5rem_1fr] gap-x-4 pb-6">
            {i < pas.length - 1 && <span aria-hidden className={`absolute left-[1.2rem] top-10 h-[calc(100%-2.5rem)] w-0.5 ${p.etat === "ok" ? "bg-accent" : "bg-line"}`} />}
            <span className={`grid size-10 place-items-center rounded-full text-sm font-semibold transition-colors ${p.etat === "ok" ? "bg-accent text-white" : p.etat === "encours" ? "animate-pulse bg-accent-light text-accent" : p.etat === "erreur" ? "bg-[#fdecec] text-leak" : "bg-tint text-muted"}`}>
              {p.etat === "ok" ? "✓" : p.etat === "erreur" ? "✕" : i + 1}
            </span>
            <div className={`card p-4 transition-opacity ${p.etat === "attente" ? "opacity-55" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-semibold">{p.titre}</span>
                <span className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHIP[p.qui][1]}`}>{CHIP[p.qui][0]}</span>
                  {p.ms && <span className="num text-sm text-muted">{p.ms}</span>}
                </span>
              </div>
              {p.sortie && <div className={`mt-2 ${p.etat === "erreur" ? "text-leak" : ""}`}>{p.sortie}</div>}
              {i === 7 && csv && <button onClick={telecharger} className="btn btn-ghost mt-3 min-h-0 px-3 py-1.5 text-sm">Download the file</button>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
