"use client";
import { useEffect, useRef, useState } from "react";
import type { Leak } from "@/lib/types";
import { eur, joliLabel } from "@/lib/format";
import { minutesPour } from "@/lib/temps";
import { noterModele } from "@/lib/dernierModele";
import Brouillon from "./Brouillon";
import Link from "next/link";
import { ajouter } from "@/lib/journal";
import { agentPour } from "@/lib/gardeFous";
import { actionnables } from "@/lib/actionnables";
import type { LigneMontant } from "@/lib/montants";

const CONCURRENCE = 3;
const maintenant = () => performance.now();

type Etat = { statut: "attente" | "encours" | "pret" | "erreur"; texte?: string; erreur?: string; modele?: string; ms?: number; note?: string; montants?: LigneMontant[] };
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

export { actionnables };

export default function AgentLundi({ leak }: { leak: Leak }) {
  const lignes = actionnables(leak.items);
  const [etats, setEtats] = useState<Etat[] | null>(null);
  const [fini, setFini] = useState(false);
  const [ouvert, setOuvert] = useState<number | null>(null);
  const [duree, setDuree] = useState(0);
  const enCours = useRef(false);
  const temps = minutesPour(leak.draft_kind);


  const maj = (i: number, e: Etat) => setEtats((prev) => (prev ? prev.map((x, j) => (j === i ? e : x)) : prev));

  async function lancer() {
    if (enCours.current) return;
    enCours.current = true;
    setFini(false); setOuvert(null);
    setEtats(lignes.map(() => ({ statut: "attente" })));
    const t0 = maintenant();
    let suivant = 0;
    const bilan = { ok: 0, err: 0, montant: 0, modeles: new Set<string>() };
    async function travailleur() {
      while (suivant < lignes.length) {
        const i = suivant++;
        const debut = maintenant();
        maj(i, { statut: "encours" });
        for (let essai = 0; ; essai++) {
          try {
            const r = await fetch("/api/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ leak_id: leak.id, item: lignes[i] }) });
            const j = await r.json();
            if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
            noterModele(j.model);
            maj(i, { statut: "pret", texte: j.draft, modele: j.model, montants: j.montants, ms: maintenant() - debut });
            bilan.ok++; bilan.montant += Number(lignes[i].eur) || 0; if (j.model) bilan.modeles.add(j.model);
            break;
          } catch (e) {
            const msg = (e as Error).message;
            // Limite de débit du Gateway (free tier) : une seule nouvelle tentative, affichée comme telle.
            if (essai === 0 && /rate limit|limite/i.test(msg)) {
              maj(i, { statut: "encours", note: "limite de débit IA — nouvel essai dans 20 s" });
              await attendre(20_000);
              continue;
            }
            maj(i, { statut: "erreur", erreur: msg, ms: maintenant() - debut });
            bilan.err++;
            break;
          }
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCE, lignes.length) }, travailleur));
    setDuree(maintenant() - t0);
    ajouter({ agent: agentPour(leak.draft_kind, leak.items.some((x) => !!x.devis)), fuite: leak.title, documents: bilan.ok, erreurs: bilan.err, montant: bilan.montant, modeles: [...bilan.modeles] });
    setFini(true);
    enCours.current = false;
  }

  const lancerRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    lancerRef.current = lancer;
  });
  useEffect(() => {
    // « Préparer tout » (page Lundi) : lance cet agent quand son tour arrive, puis rend la main.
    const ecoute = (ev: Event) => {
      const d = (ev as CustomEvent<{ id: string; fin: () => void }>).detail;
      if (d.id === leak.id) lancerRef.current().finally(d.fin);
    };
    window.addEventListener("frima:lancer", ecoute);
    return () => window.removeEventListener("frima:lancer", ecoute);
  }, [leak.id]);

  if (!lignes.length) return null;

  const prets = (etats ?? []).map((e, i) => ({ e, it: lignes[i] })).filter((x) => x.e.statut === "pret");
  const erreurs = (etats ?? []).filter((e) => e.statut === "erreur").length;
  const faits = (etats ?? []).filter((e) => e.statut === "pret" || e.statut === "erreur").length;
  const montant = prets.reduce((s, x) => s + (Number(x.it.eur) || 0), 0);
  const minutes = prets.length * temps.minutes;
  const tout = () =>
    prets.map((x) => `=== ${joliLabel(x.it.label) || "Ligne"} (${eur(Number(x.it.eur) || 0)}) ===\n${x.e.texte}`).join("\n\n");

  function telecharger() {
    const url = URL.createObjectURL(new Blob([tout()], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `brevane-${leak.id}-${new Date().toISOString().slice(0, 10)}.txt` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const libStatut = (e: Etat) =>
    e.statut === "attente" ? "en attente" : e.statut === "encours" ? (e.note ? "nouvel essai…" : "rédaction…") : e.statut === "pret" ? `prêt · ${((e.ms ?? 0) / 1000).toFixed(1)} s` : "erreur";

  return (
    <div className="px-5 pb-5 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={lancer} disabled={!!etats && !fini} className="btn btn-primary">
          {etats && !fini ? `Préparation… ${faits}/${lignes.length}` : fini ? "Documents prêts ✓" : `Préparer les ${lignes.length} documents`}
        </button>
        <span className="text-sm text-muted">
          Rien ne part sans vous · <Link href="/sources#garde-fous" className="underline">garde-fous</Link>
        </span>
      </div>

      {etats && (
        <div className="mt-4">
          <div className="h-1.5 w-full rounded-full bg-paper ring-1 ring-[var(--line)]">
            <div className="h-1.5 rounded-full bg-accent transition-all" style={{ width: `${(faits / lignes.length) * 100}%` }} />
          </div>
          <ol className="mt-3 divide-y divide-[var(--line)] rounded-sm border rule bg-paper text-sm">
            {etats.map((e, i) => (
              <li key={i}>
                <button onClick={() => setOuvert(ouvert === i ? null : i)} disabled={e.statut !== "pret" && e.statut !== "erreur"}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left">
                  <span className={`w-4 ${e.statut === "pret" ? "text-ok" : e.statut === "erreur" ? "text-leak" : "text-muted"}`}>
                    {e.statut === "pret" ? "✓" : e.statut === "erreur" ? "✕" : e.statut === "encours" ? "…" : "·"}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{lignes[i].a_verifier === true && <span className="mr-2 rounded-full bg-[#fbf0dc] px-2 py-0.5 text-xs font-semibold text-warn">à vérifier avant facturation</span>}{lignes[i].label || "Ligne sans nom"}{e.note && <span className="ml-2 text-xs text-warn">{e.note}</span>}</span>
                  <span className="num text-xs">{lignes[i].eur ? eur(Number(lignes[i].eur)) : ""}</span>
                  <span className={`w-24 text-right text-xs ${e.statut === "erreur" ? "text-leak" : "text-muted"}`}>{libStatut(e)}</span>
                </button>
                {ouvert === i && (
                  <div className="border-t rule bg-card px-3 py-3">
                    {e.erreur && <p className="text-leak">{e.erreur}</p>}
                    {e.texte && <Brouillon texte={e.texte} montants={e.montants} modele={e.modele} />}
                  </div>
                )}
              </li>
            ))}
          </ol>

          {fini && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="font-semibold">
                {prets.length} document{prets.length > 1 ? "s" : ""} prêt{prets.length > 1 ? "s" : ""}
                {montant > 0 && <> · <span className="num">{eur(montant)}</span> concernés</>}
                {" "}· temps humain économisé ≈ <span className="num">{minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : `${minutes} min`}</span>
                <span className="font-normal text-muted"> (agent : {(duree / 1000).toFixed(0)} s{erreurs ? ` · ${erreurs} erreur${erreurs > 1 ? "s" : ""}` : ""})</span>
              </p>
              {prets.length > 0 && (
                <span className="flex gap-2">
                  <button onClick={() => navigator.clipboard.writeText(tout())} className="rounded-sm border rule px-3 py-1 text-sm hover:bg-card">Tout copier</button>
                  <button onClick={telecharger} className="rounded-sm border rule px-3 py-1 text-sm hover:bg-card">Télécharger .txt</button>
                </span>
              )}
            </div>
          )}
          <p className="mt-2 text-xs text-muted">Brouillons — montants calculés par le moteur, texte rédigé par IA, à valider par un humain avant envoi. L&apos;agent ne contacte personne.</p>
        </div>
      )}
    </div>
  );
}
