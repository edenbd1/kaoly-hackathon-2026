"use client";
import { useState } from "react";
import type { Category, Leak, LeakItem } from "@/lib/types";
import { eur, joliLabel, nb } from "@/lib/format";
import { extraFields, itemFields } from "@/lib/fields";
import { noterModele } from "@/lib/dernierModele";
import AgentLundi from "./AgentLundi";
import { ajouter } from "@/lib/journal";
import { agentPour } from "@/lib/gardeFous";
import Brouillon from "./Brouillon";
import type { LigneMontant } from "@/lib/montants";

const CAT: Record<string, { tag: string; color: string; unit: (l: Leak) => [number, string]; nowLabel: string }> = {
  perte: { tag: "Perte récurrente", color: "text-leak", unit: (l) => [l.annual_eur, "par an"], nowLabel: "récupérable tout de suite" },
  cash: { tag: "Trésorerie (une fois)", color: "text-cold", unit: (l) => [l.now_eur, "échus à encaisser"], nowLabel: "" },
  croissance: { tag: "Ventes à proposer", color: "text-ok", unit: (l) => [l.annual_eur, "de ventes à proposer / an"], nowLabel: "signable maintenant" },
  risque: { tag: "Litiges qu'on crée", color: "text-warn", unit: (l) => [l.annual_eur, "facturés à tort / an"], nowLabel: "à rembourser maintenant" },
  capacite: { tag: "Temps rendu aux équipes", color: "text-cold", unit: (l) => [l.annual_eur, "d'équivalent temps / an — pas du cash"], nowLabel: "" },
};

/** Catégorie inconnue : on reste prudent (montant ponctuel si one_shot, sinon « par an »). */
function catInconnue(key: string, info?: Category) {
  return {
    tag: info?.label ?? key, color: "text-ink", nowLabel: "",
    unit: (l: Leak): [number, string] => (info?.one_shot ? [l.now_eur, "une fois"] : [l.annual_eur, "par an"]),
  };
}


export default function LeakCard({ leak, info }: { leak: Leak; rank?: number; info?: Category }) {
  const key = leak.category ?? "perte";
  const c = CAT[key] ?? catInconnue(key, info);
  // Un montant « stock » (annual_eur = 0, now_eur > 0) ne s'affiche jamais comme « 0 € / an ».
  const [big, unite0] = leak.annual_eur === 0 && leak.now_eur > 0 && !info?.one_shot && key !== "cash" ? [leak.now_eur, "en jeu aujourd'hui — un stock, pas par an"] as [number, string] : c.unit(leak);
  const unit = leak.montant_unite ?? unite0;
  const [shown, setShown] = useState(8);
  const [open, setOpen] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, { loading?: boolean; text?: string; error?: string; model?: string; montants?: LigneMontant[] }>>({});

  async function prepare(i: number, item: LeakItem) {
    setOpen(i);
    if (drafts[i]?.text) return;
    setDrafts((d) => ({ ...d, [i]: { loading: true } }));
    try {
      const r = await fetch("/api/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ leak_id: leak.id, item }) });
      const j = await r.json();
      if (r.ok) {
        noterModele(j.model);
        ajouter({ agent: agentPour(leak.draft_kind, leak.items.some((x) => !!x.devis)), fuite: leak.title, documents: 1, erreurs: 0, montant: Number(item.eur) || 0, modeles: j.model ? [j.model] : [] });
      }
      setDrafts((d) => ({ ...d, [i]: r.ok ? { text: j.draft, model: j.model, montants: j.montants } : { error: j.error || `Erreur ${r.status}` } }));
    } catch (e) {
      setDrafts((d) => ({ ...d, [i]: { error: (e as Error).message } }));
    }
  }

  const extra = extraFields(leak.extra);

  return (
    <article id={leak.id} className="card scroll-mt-24 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 p-5 sm:p-6">
        <div className="min-w-0 flex-1">
          <span className={`text-xs font-semibold ${c.color}`}>{c.tag}</span>
          <h3 className="mt-1 text-[1.3rem] font-semibold leading-snug tracking-[-0.015em]">{leak.title}</h3>
          {leak.note && <p className="mt-1 text-sm text-muted">{leak.note}</p>}
        </div>
        <div className="text-right">
          {leak.montant_prefixe && <div className="text-sm text-muted">{leak.montant_prefixe}</div>}
          <div className={`num text-[1.75rem] font-semibold leading-none tracking-[-0.02em] ${c.color}`}>{eur(big)}</div>
          <div className="mt-1 text-sm text-muted">{unit}</div>
        </div>
      </div>

      <AgentLundi leak={leak} />

      <details className="group border-t rule">
        <summary className="cursor-pointer list-none px-5 py-3 text-sm text-muted hover:text-ink sm:px-6">
          <span className="group-open:hidden">Voir le détail ▾</span><span className="hidden group-open:inline">Masquer le détail ▴</span>
        </summary>
      <div className="grid border-t rule md:grid-cols-2">
        {leak.said && (
          <div className="border-b rule p-5 sm:p-6 md:border-b-0 md:border-r">
            <div className="text-xs uppercase tracking-wider text-muted">Ce qu&apos;on nous a dit — {leak.said.who}</div>
            <p className="mt-2 text-lg leading-snug">« {leak.said.quote} »</p>
          </div>
        )}
        <div className={`p-5 sm:p-6 ${leak.said ? "" : "md:col-span-2"}`}>
          <div className="text-xs uppercase tracking-wider text-muted">Ce que disent les données</div>
          <p className="mt-2 leading-relaxed">{leak.data_says}</p>
          {c.nowLabel && leak.now_eur > 0 && <p className="mt-2 text-sm"><span className="num font-semibold">{eur(leak.now_eur)}</span> {c.nowLabel}</p>}
          {extra.length > 0 && (
            <dl className="mt-4 flex flex-wrap gap-2">
              {extra.map((x) => (
                <div key={x.key} className="rounded-sm border rule px-2 py-1 text-xs">
                  <dt className="inline text-muted">{x.label} </dt>
                  <dd className="num inline font-semibold">{x.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-3 text-xs text-muted">{leak.owner} · <a href="/sources#methodes" className="underline">méthode</a></p>
        </div>
      </div>


      {leak.items.length > 0 && (
        <div className="border-t rule">
          <div className="flex items-center justify-between px-5 pt-4 sm:px-7">
            <h4 className="font-semibold">À traiter en premier</h4>
            <span className="text-xs text-muted">{leak.items.length} premières lignes sur {nb(leak.count)}</span>
          </div>
          <ul className="divide-y divide-[var(--line)] px-5 pb-2 sm:px-7">
            {leak.items.slice(0, shown).map((it, i) => {
              const all = itemFields(it);
              const fields = all.filter((f) => f.kind !== "long");
              const longs = all.filter((f) => f.kind === "long");
              const d = drafts[i];
              return (
                <li key={i} className="py-3">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{joliLabel(it.label) || <span className="italic text-muted">Client sans nom dans le CRM</span>}{it.a_verifier === true && <span className="ml-2 rounded-full bg-[#fbf0dc] px-2 py-0.5 text-xs font-semibold text-warn">à vérifier avant facturation</span>}</div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                        {fields.map((f) => (
                          <span key={f.key} className="max-w-full break-words">
                            <span>{f.label}</span>{" "}
                            <span className={`${f.kind === "code" ? "num text-[11px]" : "num"} ${f.tone === "ok" ? "font-semibold text-ok" : f.tone === "warn" ? "font-semibold text-warn" : "text-ink"}`}>{f.value}</span>
                          </span>
                        ))}
                      </div>
                      {longs.map((f) => (
                        <p key={f.key} className="mt-1 text-sm italic text-muted">« {f.value} »</p>
                      ))}
                    </div>
                    <div className="num w-24 text-right font-semibold">{it.eur ? eur(it.eur) : ""}</div>
                    <button
                      onClick={() => (open === i && d?.text ? setOpen(null) : prepare(i, it))}
                      className="btn btn-ghost min-h-0 px-3 py-1.5 text-sm"
                    >
                      {open === i && d?.text ? "Fermer" : leak.action_label.length < 28 ? leak.action_label : "Préparer"}
                    </button>
                  </div>
                  {open === i && d && (
                    <div className="mt-3 rounded-sm border rule bg-paper p-4">
                      {d.loading && <p className="text-sm text-muted">Rédaction en cours à partir de cette ligne…</p>}
                      {d.error && <p className="text-sm text-leak">{d.error}</p>}
                      {d.text && (
                        <>
                          <Brouillon texte={d.text} montants={d.montants} modele={d.model} />
                          <button onClick={() => navigator.clipboard.writeText(d.text!)} className="mt-3 rounded-sm border rule px-3 py-1 text-xs hover:bg-card">
                            Copier
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {shown < leak.items.length && (
            <button onClick={() => setShown(leak.items.length)} className="w-full border-t rule py-2 text-sm text-muted hover:bg-paper">
              Voir les {leak.items.length - shown} suivantes
            </button>
          )}
        </div>
      )}
      </details>
    </article>
  );
}
