import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { alertesTriees } from "@/components/AvantDePartir";
import { getTech, tournee } from "@/lib/data";
import { jourFr } from "@/lib/format";
import PartagerWhatsApp from "@/components/PartagerWhatsApp";
import { briefJournee } from "@/lib/partage";
import Ecouter from "@/components/Ecouter";
import { texteJournee, texteVisite } from "@/lib/lecture";

export function generateStaticParams() {
  return tournee.techs.map((t) => ({ matricule: t.matricule }));
}

type P = { params: Promise<{ matricule: string }>; searchParams: Promise<{ jour?: string }> };

export default function TechPage(props: P) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-6 text-muted">Chargement de la journée…</main>}>
      <Journee {...props} />
    </Suspense>
  );
}

async function Journee({ params, searchParams }: P) {
  const { matricule } = await params;
  const { jour } = await searchParams;
  const tech = getTech(matricule);
  if (!tech) notFound();
  const jours = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"];
  const actif = jour && jours.includes(jour) ? jour : jours.find((d) => tech.days[d]?.length) ?? jours[0];
  const jobs = [...(tech.days[actif] ?? [])].sort((a, b) => a.creneau.localeCompare(b.creneau));
  const statut = tech.statut_jours?.[actif];

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <Link href="/tournee" className="text-muted">← Changer de technicien</Link>
      <h1 className="display mt-2 text-4xl">Bonjour {tech.prenom}</h1>
      <p className="text-muted">{tech.poste} · {tech.site === "Vénissieux" ? "Lyon" : "Paris"}</p>

      <nav className="mt-5 grid grid-cols-5 gap-1">
        {jours.map((d) => {
          const n = tech.days[d]?.length ?? 0;
          return (
            <Link key={d} href={`/tournee/${matricule}?jour=${d}`} scroll={false}
              className={`rounded-[14px] border py-2 text-center ${d === actif ? "border-accent bg-accent text-white" : "border-line bg-card"}`}>
              <div className="text-xs capitalize">{new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short" })}</div>
              <div className="num text-lg font-semibold">{d.slice(8)}</div>
              <div className="text-[10px]">{n ? `${n} visite${n > 1 ? "s" : ""}` : "—"}</div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold capitalize">{jourFr(actif)}</h2>
        {jobs.length > 0 && <div className="no-print"><PartagerWhatsApp texte={briefJournee(tech.prenom, actif, jobs)} label="Envoyer la journée" compact /></div>}
      </div>
      {statut && statut !== "travail" && <p className="text-warn">Planning RH : {statut}</p>}
      {jobs.length > 0 && <div className="no-print mt-3"><Ecouter texte={texteJournee(tech.prenom, jourFr(actif), jobs)} /></div>}
      {jobs.length ? (
        <ul className="card mt-3 divide-y divide-[var(--line)] overflow-hidden">
          {jobs.map((j) => {
            const al = alertesTriees(j.brief)[0];
            return (
              <li key={j.planif_id} className="flex items-center gap-1 pr-3">
                <Link href={`/tournee/${matricule}/${j.planif_id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 pr-1 hover:bg-tint">
                  <span className="num w-12 shrink-0 font-semibold">{j.creneau.slice(0, 5)}</span>
                  <span className="line-clamp-2 min-w-0 flex-1 font-medium leading-snug">{j.client.nom}</span>
                  {j.priorite === "P1" && <span className="shrink-0 rounded-full bg-[#fdecec] px-2.5 py-0.5 text-xs font-semibold text-leak">Urgent</span>}
                  {al && al.niveau !== "info" && <span className="shrink-0" title={al.texte} aria-label="Alerte">{al.niveau === "rouge" ? "⛔" : "⚠️"}</span>}
                  <span aria-hidden className="shrink-0 text-muted">›</span>
                </Link>
                <Ecouter petit texte={texteVisite(j)} />
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-3 text-muted">Aucune visite prévue ce jour.</p>}
    </main>
  );
}
