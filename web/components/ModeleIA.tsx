"use client";
import { useSyncExternalStore } from "react";
import { abonner, lireModele } from "@/lib/dernierModele";

export default function ModeleIA({ chaine }: { chaine: string[] }) {
  const dernier = useSyncExternalStore(abonner, lireModele, () => null);
  return (
    <p className="text-xs text-muted" title={`Chaîne de modèles (Vercel AI Gateway) : ${chaine.join(" → ")}`}>
      IA : {dernier ? <>dernier appel traité par <span className="num text-ink">{dernier}</span></> : <>aucun appel encore</>}
      {" "}· {chaine.length} modèles en relais via Vercel AI Gateway
    </p>
  );
}
