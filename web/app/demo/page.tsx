import { notFound } from "next/navigation";
import Demo from "@/components/Demo";
import { findJob, getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";
import { texteJournee } from "@/lib/lecture";
import { jourFr } from "@/lib/format";
import { DEMANDE_CLIENT, PLAN_DEMO, clotureDemo } from "@/lib/scenarioDemo";

export const metadata = { title: "3-minute demo — frima" };


export default function DemoPage() {
  const b = getBrain();
  const found = findJob(PLAN_DEMO);
  if (!found) notFound();
  const une = b.leaks.find((l) => l.id === "factures_oubliees" && l.said) ?? b.leaks.find((l) => l.said)!;
  const lignes = [...une.items].sort((x, y) => y.eur - x.eur).slice(0, 5);
  const { job, tech } = found;
  const cloture = clotureDemo(job);
  const jour = Object.keys(tech.days).find((d) => tech.days[d]?.some((j) => j.planif_id === job.planif_id)) ?? "";
  const jobsJour = [...(tech.days[jour] ?? [])].sort((a, z) => a.creneau.localeCompare(z.creneau));
  const ecoute = texteJournee(tech.prenom, jour ? jourFr(jour) : "", jobsJour);
  return (
    <Demo
      une={{ id: une.id, title: une.title, said: une.said!, data_says: une.data_says, annual_eur: une.annual_eur, draft_kind: une.draft_kind }}
      lignes={lignes}
      perte={b.categories?.perte?.annual_eur ?? b.totals!.annual_eur}
      objectif={b.objectif_tribunal_eur ?? 0}
      job={job}
      tech={{ prenom: tech.prenom, matricule: tech.matricule }}
      cloture={cloture}
      demandeClient={DEMANDE_CLIENT}
      offre={entreesOffre()}
      ecoute={ecoute}
    />
  );
}
