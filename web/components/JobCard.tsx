import Link from "next/link";
import type { Job } from "@/lib/types";
import { bandeauFacture, STATUT_FR, TYPE_FR } from "@/lib/terrain";
import { AvantDePartirCourt } from "./AvantDePartir";

const TONE = { rien: "bg-[#e7f3ec] text-ok", partiel: "bg-[#fbf0dc] text-warn", tout: "bg-[#fdecec] text-leak" };

export function Bandeau({ job, big = false }: { job: Job; big?: boolean }) {
  const b = bandeauFacture(job);
  return (
    <div className={`${TONE[b.tone]} rounded-sm px-4 ${big ? "py-4" : "py-2.5"}`}>
      <div className={`${big ? "text-2xl" : "text-lg"} font-bold leading-tight`}>{b.titre}</div>
      {big && <div className="mt-1 text-base opacity-95">{b.detail}</div>}
    </div>
  );
}

export function Alertes({ job }: { job: Job }) {
  const manquantes = job.pieces_probables.filter((p) => !p.dans_van);
  return (
    <ul className="space-y-1.5 text-base">
      {job.piece_attendue && <li>{job.statut === "en_attente_piece" ? "⏳" : "📦"} Pièce attendue : <span className="num font-semibold">{job.piece_attendue}</span>{job.statut === "en_attente_piece" ? " — pas encore livrée" : " — reçue"}</li>}
      {job.garantie.sous_garantie && (
        <li className="font-semibold text-cold">🛡️ Sous garantie {job.garantie.fabricant} jusqu&apos;au {job.garantie.jusqu_au?.split("-").reverse().join("/")} — garde l&apos;ancienne pièce</li>
      )}
      {job.equip.controle_du && <li className="font-semibold text-warn">🧪 Contrôle d&apos;étanchéité à faire ({job.equip.fluide}, {job.equip.tco2} t CO₂e)</li>}
      {manquantes.length > 0 && !job.piece_attendue && (
        <li className="text-muted">🚐 {manquantes.length} pièce{manquantes.length > 1 ? "s" : ""} probable{manquantes.length > 1 ? "s" : ""} pas dans le camion</li>
      )}
    </ul>
  );
}

export default function JobCard({ job, matricule }: { job: Job; matricule: string }) {
  return (
    <Link href={`/tournee/${matricule}/${job.planif_id}`} className="block overflow-hidden rounded-sm border rule bg-card hover:border-ink">
      <div className="flex items-baseline justify-between gap-2 px-4 pt-4">
        <span className="num text-xl font-semibold">{job.creneau.replace("-", " – ")}</span>
        <span className="text-sm text-muted">
          {job.priorite === "P1" && <span className="mr-2 rounded-full bg-[#fdecec] px-2.5 py-0.5 text-xs font-semibold text-leak">Urgent</span>}
          {STATUT_FR[job.statut] ?? job.statut}
        </span>
      </div>
      <div className="px-4 pb-3 pt-1">
        <div className="text-xl font-semibold leading-snug">{job.client.nom}</div>
        <div className="text-muted">{job.client.adresse}, {job.client.ville}</div>
        <div className="mt-1">{TYPE_FR[job.type] ?? job.type} · {job.equip.type ?? "machine"} {job.equip.marque ?? ""}</div>
      </div>
      <AvantDePartirCourt brief={job.brief} />
      <div className="mt-3"><Bandeau job={job} /></div>
      <div className="px-4 py-3"><Alertes job={job} /></div>
    </Link>
  );
}
