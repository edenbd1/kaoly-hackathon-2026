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
        <h3 className="font-semibold">Journal des agents (cette session, ce navigateur)</h3>
        {liste.length > 0 && <button onClick={vider} className="text-xs text-muted underline">Vider</button>}
      </div>
      <p className="text-xs text-muted">Stocké localement pour la démonstration ; en production, journal serveur horodaté et nominatif.</p>
      {liste.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Aucun document préparé pour l&apos;instant. Lancez un agent depuis « Lundi matin ».</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-xs text-muted"><tr><th>Heure</th><th>Agent</th><th>Fuite</th><th className="text-right">Docs</th><th className="text-right">Montant</th><th>Envoyé</th></tr></thead>
          <tbody>
            {liste.map((e, i) => (
              <tr key={i} className="border-t rule align-top">
                <td className="num py-1.5 pr-2">{new Date(e.t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</td>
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
