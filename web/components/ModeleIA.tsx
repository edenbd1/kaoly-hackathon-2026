"use client";
import { useSyncExternalStore } from "react";
import { abonner, lireModele } from "@/lib/dernierModele";

export default function ModeleIA({ chaine }: { chaine: string[] }) {
  const dernier = useSyncExternalStore(abonner, lireModele, () => null);
  return (
    <p className="text-xs text-muted">
      IA : {dernier ? <>dernier appel traité par <span className="num text-ink">{dernier}</span></> : <>aucun appel encore</>}
      {" "}· chaîne configurée <span className="num">{chaine.join(" → ")}</span> (Vercel AI Gateway)
    </p>
  );
}
