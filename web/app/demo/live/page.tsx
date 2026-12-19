import { notFound } from "next/navigation";
import Link from "next/link";
import ChaineLive from "@/components/ChaineLive";
import { EnTete } from "@/components/EnTete";
import { findJob } from "@/lib/data";
import { DEMANDE_CLIENT, PLAN_DEMO, clotureDemo } from "@/lib/scenarioDemo";

export const metadata = { title: "La chaîne en direct — frima" };

export default function Live() {
  const found = findJob(PLAN_DEMO);
  if (!found) notFound();
  const { job, tech } = found;
  return (
    <main className="wrap pb-20">
      <EnTete chip="En direct · vrais appels" titre="De l'appel à la facture" sous="Chaque étape s'allume avec sa vraie sortie et sa vraie durée.">
        <Link href="/demo" className="btn btn-ghost">← Démo guidée</Link>
      </EnTete>
      <ChaineLive job={job} prenom={tech.prenom} demande={DEMANDE_CLIENT} cloture={clotureDemo(job)} />
    </main>
  );
}
