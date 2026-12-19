import { notFound } from "next/navigation";
import Link from "next/link";
import ChaineLive from "@/components/ChaineLive";
import { EnTete } from "@/components/EnTete";
import { findJob } from "@/lib/data";
import { DEMANDE_CLIENT, PLAN_DEMO, clotureDemo } from "@/lib/scenarioDemo";

export const metadata = { title: "The live chain — frima" };

export default function Live() {
  const found = findJob(PLAN_DEMO);
  if (!found) notFound();
  const { job, tech } = found;
  return (
    <main className="wrap pb-20">
      <EnTete chip="Live · real calls" titre="From call to invoice" sous="Each step lights up with its real output and real duration.">
        <Link href="/demo" className="btn btn-ghost">← Guided demo</Link>
      </EnTete>
      <ChaineLive job={job} prenom={tech.prenom} demande={DEMANDE_CLIENT} cloture={clotureDemo(job)} />
    </main>
  );
}
