"use client";
import { useState } from "react";

type R = { id: string; titre: string; source: string; attendu: string; obtenu: string; ok: boolean; a: string; ms: number };

const heure = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function TestsPieges() {
  const [etat, setEtat] = useState<"idle" | "run" | "ok">("idle");
  const [res, setRes] = useState<{ debut: string; fin: string; resultats: R[] } | null>(null);
  const [err, setErr] = useState("");

  async function lancer() {
    setEtat("run"); setErr("");
    try {
      const r = await fetch("/api/tests", { method: "POST", cache: "no-store" });
      if (!r.ok) throw new Error(`Erreur ${r.status}`);
      setRes(await r.json()); setEtat("ok");
    } catch (e) { setErr((e as Error).message); setEtat("idle"); }
  }

  const ko = res?.resultats.filter((r) => !r.ok).length ?? 0;
  return (
    <div className="mt-4">
      <button onClick={lancer} disabled={etat === "run"} className="rounded-sm bg-ink px-4 py-2 font-semibold text-paper disabled:opacity-50">
        {etat === "run" ? "Exécution…" : res ? "Relancer les tests" : "Lancer les tests pièges"}
      </button>
      {err && <p className="mt-2 text-leak">{err}</p>}
      {res && (
        <>
          <p className={`mt-3 font-semibold ${ko ? "text-leak" : "text-ok"}`}>
            {res.resultats.length - ko}/{res.resultats.length} PASS{ko ? ` · ${ko} FAIL` : ""} — exécutés sur le serveur le {new Date(res.debut).toLocaleDateString("fr-FR")} à {heure(res.debut)}
          </p>
          <ul className="mt-2 divide-y divide-[var(--line)] border-y rule text-sm">
            {res.resultats.map((r) => (
              <li key={r.id} className="grid grid-cols-[3.5rem_1fr] gap-2 py-2">
                <span className={`num h-fit rounded-sm px-1.5 py-0.5 text-center text-xs font-semibold ${r.ok ? "bg-[#e7f3ec] text-ok" : "bg-[#fdecec] text-leak"}`}>{r.ok ? "PASS" : "FAIL"}</span>
                <div>
                  <div className="font-semibold">{r.titre}</div>
                  <div className="text-xs text-muted">{r.source}</div>
                  <div className="num mt-0.5 break-all text-xs">attendu {r.attendu} · obtenu {r.obtenu}</div>
                  <div className="num text-[11px] text-muted">{heure(r.a)} · {r.ms} ms</div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
