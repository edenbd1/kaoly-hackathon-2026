import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import JobCard from "@/components/JobCard";
import { getTech, tournee } from "@/lib/data";
import { jourFr } from "@/lib/format";
import PartagerWhatsApp from "@/components/PartagerWhatsApp";
import { briefJournee } from "@/lib/partage";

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
      <h1 className="display mt-2 text-4xl font-semibold">Bonjour {tech.prenom}</h1>
      <p className="text-muted">{tech.poste} · {tech.site === "Vénissieux" ? "Lyon" : "Paris"}</p>

      <nav className="mt-5 grid grid-cols-5 gap-1">
        {jours.map((d) => {
          const n = tech.days[d]?.length ?? 0;
          return (
            <Link key={d} href={`/tournee/${matricule}?jour=${d}`} scroll={false}
              className={`rounded-sm border rule py-2 text-center ${d === actif ? "bg-ink text-paper" : "bg-card"}`}>
              <div className="text-xs capitalize">{new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short" })}</div>
              <div className="num text-lg font-semibold">{d.slice(8)}</div>
              <div className="text-[10px]">{n ? `${n} visite${n > 1 ? "s" : ""}` : "—"}</div>
            </Link>
          );
        })}
      </nav>

      <h2 className="mt-6 text-lg font-semibold capitalize">{jourFr(actif)}</h2>
      {statut && statut !== "travail" && <p className="text-warn">Planning RH : {statut}</p>}
      {jobs.length > 0 && (
        <div className="no-print mt-3 rounded-sm border rule bg-card p-3">
          <div className="text-sm font-semibold">Dispatch : envoyer sa journée à {tech.prenom}</div>
          <PartagerWhatsApp texte={briefJournee(tech.prenom, actif, jobs)} label={`Envoyer le brief du ${actif.slice(8)}/${actif.slice(5, 7)}`} />
        </div>
      )}
      <div className="mt-3 space-y-4">
        {jobs.length ? jobs.map((j) => <JobCard key={j.planif_id} job={j} matricule={matricule} />) : <p className="text-muted">Aucune visite prévue ce jour.</p>}
      </div>
    </main>
  );
}
