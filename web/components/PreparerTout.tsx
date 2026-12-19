"use client";
import { useState } from "react";
import { eur } from "@/lib/format";

/** Lance les agents de chaque fuite l'un après l'autre (pas de rafale sur le Gateway). Vrais appels, aucun envoi. */
export default function PreparerTout({ ids, documents, total }: { ids: string[]; documents: number; total: number }) {
  const [fait, setFait] = useState<number | null>(null);
  async function go() {
    setFait(0);
    for (let i = 0; i < ids.length; i++) {
      await new Promise<void>((fin) => window.dispatchEvent(new CustomEvent("frima:lancer", { detail: { id: ids[i], fin } })));
      setFait(i + 1);
    }
  }
  const enCours = fait !== null && fait < ids.length;
  return (
    <div className="card-m mx-auto mb-12 flex max-w-4xl flex-wrap items-center justify-between gap-4 p-6">
      <div>
        <div className="text-sm text-muted">Pertes repérées</div>
        <div className="num text-[2rem] font-semibold leading-none tracking-[-0.03em]">{eur(total)} <span className="text-base font-normal text-muted">/ an</span></div>
      </div>
      <button onClick={go} disabled={enCours} className="btn btn-primary disabled:opacity-60">
        {fait === null ? `Préparer tout (${documents} documents)` : enCours ? `Préparation… ${fait}/${ids.length} fuites` : "Tout est prêt ✓"}
      </button>
    </div>
  );
}
