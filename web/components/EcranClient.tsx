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
    `Bonjour, voici le récapitulatif de notre passage chez ${client}.`,
    ...facture.lignes.map((l) => `• ${l.libelle} : ${l.total_ht ? eur(l.total_ht, 2) + " HT" : "inclus"}`),
    `Total : ${eur(facture.total_ht, 2)} HT (${eur(facture.total_ttc, 2)} TTC).`,
    ecran.confort ? `Avec le contrat Confort (${eur(ecran.confort.prix_annuel_ht)} HT/an pour ${ecran.confort.nb_machines} machine${ecran.confort.nb_machines > 1 ? "s" : ""}), cette visite aurait coûté ${eur(ecran.confort.ht, 2)} HT.` : "",
    "Brévane Froid & Cuisine",
  ].filter(Boolean).join("\n");

  function rappel() {
    ajouter({ agent: "Clôture terrain (sans IA)", fuite: `Rappel contrat Confort — ${client}`, documents: 1, erreurs: 0, montant: ecran.confort?.prix_annuel_ht ?? 0, modeles: [] });
    setToast("Noté : le rappel est inscrit au journal des agents (page Sources). Rien n'est souscrit.");
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-surface">
      <div className="mx-auto max-w-lg px-5 pb-10 pt-6">
        <button onClick={onFermer} className="text-muted">← Retour technicien</button>
        <p className="mt-6 text-center text-muted">{client}</p>
        <div className="num mt-1 text-center text-[clamp(3.2rem,12vw,4.5rem)] font-semibold leading-none tracking-[-0.04em]">{eur(facture.total_ttc, 2)}</div>
        <p className="mt-2 text-center text-muted">TTC · <span className="num">{eur(facture.total_ht, 2)}</span> HT</p>

        <ul className="card mt-6 divide-y divide-[var(--line)] text-lg">
          {lignes.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 px-4 py-3">
              <span className="min-w-0">{l.libelle.includes(" — ") ? l.libelle.split(" — ")[1] : l.libelle.replace(/ \(.*\)/, "")}</span>
              <span className="num shrink-0">{l.total_ht ? eur(l.total_ht, 2) : <span className="text-ok">inclus</span>}</span>
            </li>
          ))}
        </ul>

        {ecran.formule && economie > 0 && (
          <p className="mt-4 rounded-[16px] bg-[#e7f3ec] p-4 text-lg font-semibold text-ok">Couvert par votre contrat {ecran.formule} : {eur(economie, 2)} économisés aujourd&apos;hui.</p>
        )}
        {ecran.confort && ecran.confort.ht < facture.total_ht && (
          <div className="mt-4 rounded-[16px] bg-[#e7f3ec] p-4">
            <p className="text-lg font-semibold text-ok">Avec le contrat Confort, cette visite vous aurait coûté {eur(ecran.confort.ht, 2)} au lieu de {eur(facture.total_ht, 2)} HT.</p>
            <p className="mt-1 text-sm text-ink">Confort : {eur(ecran.confort.prix_annuel_ht)} HT / an pour {ecran.confort.nb_machines} machine{ecran.confort.nb_machines > 1 ? "s" : ""}.{ecran.paye_12m_ht ? ` Vous avez payé ${eur(ecran.paye_12m_ht)} HT de dépannages en 12 mois.` : ""}</p>
          </div>
        )}
        {ecran.fgas.map((m) => (
          <p key={m.id} className="mt-4 rounded-[16px] bg-[#fbf0dc] p-4 font-semibold">⚠️ {m.type} : contrôle d&apos;étanchéité obligatoire en retard. On le fait maintenant ?</p>
        ))}

        <div className="mt-6"><Signature onChange={(png) => setSigne(!!png)} /></div>
        <p className="mt-1 text-sm text-muted">{signe ? "Signé ✓" : "Signature du client"}</p>

        <a href={lienWhatsApp(recap)} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full py-4 text-lg">Envoyer au client sur WhatsApp</a>
        {ecran.confort && <button onClick={rappel} className="btn btn-ghost mt-3 w-full py-4 text-lg">Le client veut un contrat → rappel</button>}
        {toast && <p role="status" className="mt-3 rounded-[12px] bg-ink p-3 text-center text-sm text-white">{toast}</p>}
      </div>
    </div>
  );
}
