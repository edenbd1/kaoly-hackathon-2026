"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import type { Facture } from "@/lib/billing";
import { eur } from "@/lib/format";
import { csvCompta } from "@/lib/exportCompta";

type Rapport = {
  resultat: string; client_absent: boolean; code_panne: string; pieces: { ref: string; description: string; quantite: number; confirmee: boolean }[]; piece_a_commander: string;
  duree_min: number; compte_rendu_propre: string; garantie_a_reclamer: boolean; devis_a_faire: boolean; message_client: string;
};
type Rep = { rapport: Rapport; facture: Facture; model: string; job: { planif_id: string; client: { ref: string; nom: string } } };

const RES: Record<string, string> = { resolu: "Résolu ✅", piece_a_commander: "Pièce à commander 📦", non_resolu: "Non résolu ⚠️", devis_a_faire: "Devis à faire 📝" };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any;

export default function Dictee({ planifId, exemple }: { planifId: string; exemple: string }) {
  const [texte, setTexte] = useState("");
  const [ecoute, setEcoute] = useState(false);
  const detecte = useSyncExternalStore(
    () => () => {},
    () => { const w = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR }; return !!(w.SpeechRecognition || w.webkitSpeechRecognition); },
    () => true,
  );
  const [bloque, setBloque] = useState(false);
  const supporte = detecte && !bloque;
  const [etat, setEtat] = useState<"idle" | "envoi" | "ok" | "erreur">("idle");
  const [rep, setRep] = useState<Rep | null>(null);
  const [err, setErr] = useState("");
  const recRef = useRef<SR>(null);
  const baseRef = useRef("");


  function micro() {
    if (ecoute) { recRef.current?.stop(); return; }
    const w = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR };
    const C = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!C) { setBloque(true); return; }
    const rec = new C();
    rec.lang = "fr-FR"; rec.continuous = true; rec.interimResults = true;
    baseRef.current = texte ? texte.trimEnd() + " " : "";
    rec.onresult = (e: SR) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      setTexte(baseRef.current + t);
    };
    rec.onend = () => setEcoute(false);
    rec.onerror = (e: SR) => { setEcoute(false); if (e.error !== "no-speech" && e.error !== "aborted") setErr(`Micro : ${e.error}`); };
    recRef.current = rec; rec.start(); setEcoute(true); setErr("");
  }

  async function envoyer() {
    if (!texte.trim()) return;
    recRef.current?.stop();
    setEtat("envoi"); setErr(""); setRep(null);
    try {
      const r = await fetch("/api/rapport", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ planif_id: planifId, note: texte }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
      setRep(j); setEtat("ok");
    } catch (e) { setErr((e as Error).message); setEtat("erreur"); }
  }

  return (
    <section className="mt-6">
      <button onClick={micro} disabled={!supporte}
        className={`flex w-full items-center justify-center gap-3 rounded-sm py-6 text-2xl font-bold ${ecoute ? "animate-pulse bg-leak text-white" : "bg-ink text-paper"} disabled:opacity-40`}>
        <span aria-hidden>🎤</span>{ecoute ? "J'écoute… (toucher pour arrêter)" : "Dicter mon compte rendu"}
      </button>
      {!supporte && <p className="mt-2 text-sm text-muted">Dictée vocale indisponible sur ce navigateur (Chrome / Safari la proposent) : écrivez ou utilisez le micro du clavier.</p>}

      <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={5}
        placeholder="Parlez comme au téléphone avec le bureau : ce que vous avez trouvé, ce que vous avez changé, combien de temps."
        className="mt-3 w-full rounded-sm border rule bg-card p-3 text-lg leading-snug outline-none focus:border-ink" />
      <div className="mt-1 flex justify-between text-sm">
        <button onClick={() => setTexte(exemple)} className="text-muted underline">Remplir avec un exemple de dictée</button>
        {texte && <button onClick={() => setTexte("")} className="text-muted underline">Effacer</button>}
      </div>

      <button onClick={envoyer} disabled={!texte.trim() || etat === "envoi"}
        className="mt-3 w-full rounded-sm bg-ok py-5 text-xl font-bold text-white disabled:opacity-40">
        {etat === "envoi" ? "Le bureau prépare le bon…" : "Envoyer au bureau"}
      </button>
      {err && <p className="mt-3 rounded-sm border border-leak p-3 text-leak">{err}</p>}

      {rep && <Resultat rep={rep} />}
    </section>
  );
}

function Resultat({ rep }: { rep: Rep }) {
  const { rapport: r, facture: f } = rep;
  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-sm border rule bg-card p-4">
        <div className="text-xs uppercase tracking-wider text-muted">Bon d&apos;intervention</div>
        <div className="mt-1 text-2xl font-bold">{r.client_absent ? "Client absent" : RES[r.resultat] ?? r.resultat}</div>
        <p className="mt-2 text-lg leading-snug">{r.compte_rendu_propre}</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-muted">Temps sur site</dt><dd className="num font-semibold">{r.duree_min} min</dd></div>
          <div><dt className="text-muted">Code panne</dt><dd className="num font-semibold">{r.code_panne || "—"}</dd></div>
          <div className="col-span-2">
            <dt className="text-muted">Pièces posées</dt>
            <dd>
              {r.pieces.length === 0 && <span className="font-semibold">aucune</span>}
              <ul className="space-y-1">
                {r.pieces.map((p, i) => (
                  <li key={i}>
                    <span className="num font-semibold">{p.quantite}× {p.ref ? (p.confirmee ? p.ref : `${p.ref} (suggérée)`) : "réf. ?"}</span> <span className="text-muted">{p.description}</span>
                    {!p.confirmee && <span className="ml-2 rounded-sm bg-warn px-1.5 py-0.5 text-xs font-bold text-white">à confirmer — non facturée</span>}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          {r.piece_a_commander && <div className="col-span-2"><dt className="text-muted">À commander</dt><dd className="num font-semibold text-warn">{r.piece_a_commander} → magasin prévenu, retour à planifier</dd></div>}
          {r.devis_a_faire && <div className="col-span-2 font-semibold text-cold">📝 Demande de devis transmise à l&apos;ADV</div>}
        </dl>
      </div>

      <div className="rounded-sm border rule bg-card p-4">
        <div className="flex items-baseline justify-between">
          <div className="text-xs uppercase tracking-wider text-muted">Facture préparée · {f.formule} · grille {f.site === "LY" ? "Lyon" : "IDF"} 2026</div>
        </div>
        <p className="mt-1 text-sm">{f.regle}</p>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {f.lignes.map((l, i) => (
              <tr key={i} className="border-t rule">
                <td className="py-1.5 pr-2">{l.libelle}{l.note && <div className="text-xs text-muted">{l.note}</div>}</td>
                <td className={`num py-1.5 text-right ${l.total_ht === 0 ? "text-muted line-through" : ""}`}>{eur(l.total_ht === 0 ? l.pu_ht * l.quantite : l.total_ht, 2)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-ink font-bold">
              <td className="py-2">Total HT</td><td className="num py-2 text-right text-xl">{eur(f.total_ht, 2)}</td>
            </tr>
            <tr className="text-muted"><td>TTC (TVA 20 %)</td><td className="num text-right">{eur(f.total_ttc, 2)}</td></tr>
          </tbody>
        </table>
        {r.pieces.some((p) => !p.confirmee) && (
          <p className="mt-2 text-sm text-warn">
            Pièce(s) sans référence confirmée : non facturée(s). Dites la référence ou confirmez-la au magasin pour l&apos;ajouter.
          </p>
        )}
        {f.inconnues.length > 0 && <p className="mt-2 text-sm text-warn">Référence(s) inconnue(s) du catalogue, à vérifier : {f.inconnues.join(", ")}</p>}
        <ExportCompta rep={rep} />
        <p className="mt-2 text-xs text-muted">Calcul fait par le serveur avec la grille 2026 et le contrat — pas par l&apos;IA. Facturable le jour même (Lyon : aujourd&apos;hui 15 jours en médiane).</p>
      </div>

      {f.garantie.a_reclamer && (
        <div className="rounded-sm border-2 border-cold bg-card p-4">
          <div className="text-lg font-bold text-cold">🛡️ Garantie {f.garantie.fabricant} à réclamer avant le {f.garantie.date_limite?.split("-").reverse().join("/")}</div>
          <ul className="num mt-1 text-sm">{f.garantie.pieces.map((p) => <li key={p.ref}>{p.ref} — avoir estimé {eur(p.avoir_estime_ht, 2)}</li>)}</ul>
          <p className="mt-1 text-sm">Garde l&apos;ancienne pièce dans le camion : la demande part chez l&apos;acheteuse automatiquement.</p>
        </div>
      )}

      <div className="rounded-sm border rule bg-card p-4">
        <div className="text-xs uppercase tracking-wider text-muted">SMS au client</div>
        <p className="mt-1 text-lg">{r.message_client}</p>
        <button onClick={() => navigator.clipboard.writeText(r.message_client)} className="mt-2 rounded-sm border rule px-3 py-1 text-sm">Copier</button>
      </div>
      <p className="text-xs text-muted">Compte rendu structuré par {rep.model} via Vercel AI Gateway.</p>
    </div>
  );
}

function ExportCompta({ rep }: { rep: Rep }) {
  const f = rep.facture;
  if (!f.total_ht) return <p className="mt-3 text-sm text-muted">Rien à facturer : aucune écriture à exporter.</p>;
  const x = csvCompta(f, rep.job.client.ref, rep.job.planif_id);
  function telecharger() {
    const url = URL.createObjectURL(new Blob([x.contenu], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: x.nom });
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="mt-3 rounded-sm border rule bg-paper p-3">
      <button onClick={telecharger} className="rounded-sm bg-ink px-3 py-2 text-sm font-semibold text-paper">Exporter vers {x.outil}</button>
      <pre className="num mt-2 overflow-x-auto whitespace-pre text-[11px] text-muted">{x.contenu.replace("\ufeff", "")}</pre>
      <p className="text-xs text-muted">Fichier au format d&apos;import de l&apos;outil comptable existant ; numéro provisoire, le numéro définitif est attribué par {f.site === "LY" ? "EBP" : "Sage"}.</p>
    </div>
  );
}
