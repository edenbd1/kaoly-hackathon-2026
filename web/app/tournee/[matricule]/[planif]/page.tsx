import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Dictee from "@/components/Dictee";
import AvantDePartir, { alertesTriees } from "@/components/AvantDePartir";
import { Alertes, Bandeau } from "@/components/JobCard";
import { findJob, tournee } from "@/lib/data";
import { dateFr } from "@/lib/format";
import { RESULTAT_FR, TYPE_FR } from "@/lib/terrain";
import type { Job } from "@/lib/types";

export function generateStaticParams() {
  return tournee.techs.flatMap((t) => Object.values(t.days).flat().map((j) => ({ matricule: t.matricule, planif: j.planif_id })));
}

function exemple(job: Job): string {
  const p = job.piece_attendue
    ? job.pieces_probables.find((x) => x.ref === job.piece_attendue) ?? { ref: job.piece_attendue, libelle: "la pièce" }
    : job.pieces_probables[0];
  const lib = p?.libelle?.trim().toLowerCase() ?? "la pièce";
  if (job.type === "preventive") return "Bon la préventive c'est fait, nettoyage du condenseur, contrôle des pressions et des températures, joint de porte un peu fatigué mais ça tient. Tout est ok, j'ai mis trois quarts d'heure.";
  if (job.type === "revisite") return `Alors c'est bon j'ai posé ${lib}, la ${p?.ref ?? ""}, essais ok ça redescend bien en température. J'ai mis une heure dix sur place. Le gérant est content.`;
  return `Arrivé sur place la machine ne refroidit plus, j'ai trouvé ${lib} HS, je l'avais dans le camion donc je l'ai changé, ${p?.ref ?? ""}. Recharge de fluide 1 kilo aussi. Essais ok, 1h20 sur place.`;
}

type P = { params: Promise<{ matricule: string; planif: string }> };

export default function JobPage(props: P) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-6 text-muted">Chargement de la visite…</main>}>
      <Visite {...props} />
    </Suspense>
  );
}

async function Visite({ params }: P) {
  const { matricule, planif } = await params;
  const found = findJob(planif);
  if (!found || found.tech.matricule !== matricule) notFound();
  const { job } = found;
  const e = job.equip;
  const alerte = alertesTriees(job.brief)[0];
  const charger = (job.brief?.a_charger ?? []).slice(0, 3);

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <Link href={`/tournee/${matricule}?jour=${job.date}`} className="text-muted no-underline hover:text-ink">← Ma journée</Link>
      <header className="mt-4 grid justify-items-center gap-2 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="chip">{dateFr(job.date)} · {job.creneau}</span>
        {job.priorite === "P1" && <span className="rounded-full bg-[#fdecec] px-2.5 py-0.5 text-xs font-semibold text-leak">Urgent</span>}
      </div>
      <h1 className="display text-[2.2rem] leading-[1.05]">{job.client.nom}</h1>
      <a className="text-cold" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${job.client.adresse}, ${job.client.ville}`)}`} target="_blank" rel="noreferrer">
        📍 {job.client.adresse}, {job.client.ville}
      </a>
      <p className="break-words text-lg">{e.type ?? "Machine"} {e.marque} <span className="num text-sm text-muted">{e.modele}</span></p>
      </header>

      {alerte && <p className={`mt-6 rounded-[14px] border px-4 py-3 text-lg font-semibold leading-snug ${alerte.niveau === "rouge" ? "border-[#f3c4bd] bg-[#fdecec]" : alerte.niveau === "orange" ? "border-[#efd5a8] bg-[#fbf0dc]" : "border-line bg-card"}`}>{alerte.niveau === "rouge" ? "⛔" : alerte.niveau === "orange" ? "⚠️" : "ℹ️"} {alerte.texte}</p>}

      {charger.length > 0 && (
        <section className="card mt-4 p-4">
          <h2 className="font-semibold">📦 À charger</h2>
          <ul className="mt-2 space-y-1.5">
            {charger.map((p) => (
              <li key={p.ref} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate">{p.libelle.trim()}</span>
                <span className="num hidden shrink-0 text-sm text-muted sm:inline">{p.ref}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Dictee planifId={job.planif_id} exemple={exemple(job)} />

      <details className="card mt-6 p-4">
        <summary className="cursor-pointer font-medium">Voir le détail</summary>
        <div className="mt-2">
          <p className="text-sm text-muted">{TYPE_FR[job.type] ?? job.type} · {e.id}{e.localisation ? ` · ${e.localisation}` : ""}{e.age_ans ? ` · ${e.age_ans} ans` : ""}{e.fluide ? ` · ${e.fluide}` : ""}{e.charge_kg ? ` ${e.charge_kg} kg` : ""}</p>
          <AvantDePartir brief={job.brief} />
          <div className="mt-4"><Bandeau job={job} big /></div>
          <div className="mt-4"><Alertes job={job} /></div>
          {job.garantie.rappel && <p className="mt-2 text-sm text-cold">{job.garantie.rappel}</p>}
          {e.controle_rappel && <p className="mt-1 text-sm text-warn">{e.controle_rappel}</p>}
          {job.notes && <p className="mt-3 rounded-sm bg-card p-3 text-sm">💬 Dispatch : {job.notes}</p>}

          {job.pieces_probables.length > 0 && (
            <section className="mt-5">
              <div className="mb-3 mt-6 grid justify-items-center gap-1 text-center"><h2 className="text-xl font-semibold tracking-[-0.015em]">Pièces probables</h2><p className="text-sm text-muted">Pannes passées de cette machine, de ce modèle et de cette marque.</p></div>
              <ul className="mt-2 divide-y divide-[var(--line)] rounded-sm border rule bg-card">
                {job.pieces_probables.map((p) => (
                  <li key={p.ref} className="flex items-center justify-between gap-2 px-3 py-2">
                    <span><span className="num text-sm">{p.ref}</span><br /><span className="text-sm text-muted">{p.libelle}</span></span>
                    {p.ref === job.piece_attendue
                      ? job.statut === "en_attente_piece"
                        ? <span className="shrink-0 text-right text-sm font-semibold text-warn">⏳ pas encore<br />livrée</span>
                        : <span className="shrink-0 text-right text-sm font-semibold text-cold">📦 reçue,<br />à prendre au magasin</span>
                      : <span className={`shrink-0 text-right text-sm font-semibold ${p.dans_van ? "text-ok" : "text-leak"}`}>{p.dans_van ? `✔ ${p.dans_van} au camion` : "✘ pas au camion"}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {job.historique.length > 0 && (
            <details className="mt-5 rounded-sm border rule bg-card p-3">
              <summary className="cursor-pointer font-semibold">Dernières visites ({job.historique.length})</summary>
              <ul className="mt-2 space-y-2 text-sm">
                {job.historique.map((h, i) => (
                  <li key={i}><span className="num">{dateFr(h.date)}</span> · {TYPE_FR[h.type] ?? h.type} · <b>{RESULTAT_FR[h.resultat] ?? h.resultat}</b><br /><span className="text-muted">{h.compte_rendu}</span></li>
                ))}
              </ul>
            </details>
          )}

        </div>
      </details>
    </main>
  );
}
