"use client";
import { useState } from "react";
import type { Facture } from "@/lib/billing";
import { eur } from "@/lib/format";
import { lienWhatsApp } from "@/lib/partage";
import { ajouter } from "@/lib/journal";
import Signature from "./Signature";

export type Ecran = {
  formule: string; hors_contrat_ht: number | null;
  confort: { ht: number; prix_annuel_ht: number; nb_machines: number } | null;
  paye_12m_ht: number | null; pannes_12m: number | null;
  fgas: { id: string; type: string; raison: string }[];
};

/** Écran à tourner vers le client : total, 3 lignes, et ce qu'un contrat changerait (même moteur). */
export default function EcranClient({ facture, ecran, client, onFermer }: { facture: Facture; ecran: Ecran; client: string; onFermer: () => void }) {
  const [signe, setSigne] = useState(false);
  const [toast, setToast] = useState("");
  const lignes = facture.lignes.slice(0, 3);
  const economie = ecran.hors_contrat_ht != null ? Math.max(0, ecran.hors_contrat_ht - facture.total_ht) : 0;
  const recap = [
    `Hello, here is the summary of our visit to ${client}.`,
    ...facture.lignes.map((l) => `• ${l.libelle} : ${l.total_ht ? eur(l.total_ht, 2) + " excl. VAT" : "included"}`),
    `Total: ${eur(facture.total_ht, 2)} excl. VAT (${eur(facture.total_ttc, 2)} incl. VAT).`,
    ecran.confort ? `With the Confort contract (${eur(ecran.confort.prix_annuel_ht)} excl. VAT/year for ${ecran.confort.nb_machines} machine${ecran.confort.nb_machines > 1 ? "s" : ""}), this visit would have cost ${eur(ecran.confort.ht, 2)} excl. VAT.` : "",
    "Brévane Froid & Cuisine",
  ].filter(Boolean).join("\n");

  function rappel() {
    ajouter({ agent: "Field close-out (no AI)", fuite: `Confort contract callback — ${client}`, documents: 1, erreurs: 0, montant: ecran.confort?.prix_annuel_ht ?? 0, modeles: [] });
    setToast("Noted: the callback is logged in the agent journal (Sources page). Nothing has been signed up.");
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-surface">
      <div className="mx-auto max-w-lg px-5 pb-10 pt-6">
        <button onClick={onFermer} className="text-muted">← Back to technician</button>
        <p className="mt-6 text-center text-muted">{client}</p>
        <div className="num mt-1 text-center text-[clamp(3.2rem,12vw,4.5rem)] font-semibold leading-none tracking-[-0.04em]">{eur(facture.total_ttc, 2)}</div>
        <p className="mt-2 text-center text-muted">incl. VAT · <span className="num">{eur(facture.total_ht, 2)}</span> excl. VAT</p>

        <ul className="card mt-6 divide-y divide-[var(--line)] text-lg">
          {lignes.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 px-4 py-3">
              <span className="min-w-0">{l.libelle.includes(" — ") ? l.libelle.split(" — ")[1] : l.libelle.replace(/ \(.*\)/, "")}</span>
              <span className="num shrink-0">{l.total_ht ? eur(l.total_ht, 2) : <span className="text-ok">included</span>}</span>
            </li>
          ))}
        </ul>

        {ecran.formule && economie > 0 && (
          <p className="mt-4 rounded-[16px] bg-[#e7f3ec] p-4 text-lg font-semibold text-ok">Covered by your {ecran.formule} contract: {eur(economie, 2)} saved today.</p>
        )}
        {ecran.confort && ecran.confort.ht < facture.total_ht && (
          <div className="mt-4 rounded-[16px] bg-[#e7f3ec] p-4">
            <p className="text-lg font-semibold text-ok">With the Confort contract, this visit would have cost you {eur(ecran.confort.ht, 2)} instead of {eur(facture.total_ht, 2)} excl. VAT.</p>
            <p className="mt-1 text-sm text-ink">Confort: {eur(ecran.confort.prix_annuel_ht)} excl. VAT / year for {ecran.confort.nb_machines} machine{ecran.confort.nb_machines > 1 ? "s" : ""}.{ecran.paye_12m_ht ? ` You paid ${eur(ecran.paye_12m_ht)} excl. VAT in repairs over 12 months.` : ""}</p>
          </div>
        )}
        {ecran.fgas.map((m) => (
          <p key={m.id} className="mt-4 rounded-[16px] bg-[#fbf0dc] p-4 font-semibold">⚠️ {m.type} : mandatory leak check overdue. Shall we do it now?</p>
        ))}

        <div className="mt-6"><Signature onChange={(png) => setSigne(!!png)} /></div>
        <p className="mt-1 text-sm text-muted">{signe ? "Signed ✓" : "Customer signature"}</p>

        <a href={lienWhatsApp(recap)} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full py-4 text-lg">Send to customer on WhatsApp</a>
        {ecran.confort && <button onClick={rappel} className="btn btn-ghost mt-3 w-full py-4 text-lg">Customer wants a contract → callback</button>}
        {toast && <p role="status" className="mt-3 rounded-[12px] bg-ink p-3 text-center text-sm text-white">{toast}</p>}
      </div>
    </div>
  );
}
