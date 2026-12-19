"use client";
import { useSyncExternalStore } from "react";
import { abonner, brut, vider, type Entree } from "@/lib/journal";
import { eur } from "@/lib/format";

export default function JournalAudit() {
  const s = useSyncExternalStore(abonner, brut, () => "[]");
  let liste: Entree[] = [];
  try { liste = JSON.parse(s); } catch { /* journal illisible : on affiche vide */ }
  return (
    <div className="rounded-sm border rule bg-card p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">Agent log (this session, this browser)</h3>
        {liste.length > 0 && <button onClick={vider} className="text-xs text-muted underline">Vider</button>}
      </div>
      <p className="text-xs text-muted">Stored locally for the demo; in production, a timestamped, named server log.</p>
      {liste.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No documents prepared yet. Run an agent from “Monday morning”.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-xs text-muted"><tr><th>Time</th><th>Agent</th><th>Leak</th><th className="text-right">Docs</th><th className="text-right">Montant</th><th>Envoyé</th></tr></thead>
          <tbody>
            {liste.map((e, i) => (
              <tr key={i} className="border-t rule align-top">
                <td className="num py-1.5 pr-2">{new Date(e.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</td>
                <td className="pr-2">{e.agent}<div className="num text-[10px] text-muted">{e.modeles.join(", ")}</div></td>
                <td className="pr-2">{e.fuite}</td>
                <td className="num text-right">{e.documents}{e.erreurs ? <span className="text-leak"> (+{e.erreurs} err.)</span> : ""}</td>
                <td className="num text-right">{e.montant ? eur(e.montant) : "—"}</td>
                <td className="pl-2 text-ok">non — brouillon</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
