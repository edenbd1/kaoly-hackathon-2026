import { notFound } from "next/navigation";
import Demo from "@/components/Demo";
import { findJob, getBrain } from "@/lib/data";
import { entreesOffre } from "@/lib/offreData";

export const metadata = { title: "Démo 3 minutes — Brévane 2.0" };

// Visite de démonstration, choisie par un script sur tournee.json : dépannage sous contrat (Essentiel, donc
// main-d'œuvre et pièces réellement facturables), alerte orange au brief, et c'est la prochaine visite
// du client dans clients.json (même rendez-vous côté client).
const PLAN = "PLAN-2026-0143";

export default function DemoPage() {
  const b = getBrain();
  const found = findJob(PLAN);
  if (!found) notFound();
  const une = b.leaks.find((l) => l.id === "factures_oubliees" && l.said) ?? b.leaks.find((l) => l.said)!;
  const lignes = [...une.items].sort((x, y) => y.eur - x.eur).slice(0, 5);
  const { job, tech } = found;
  const p = job.pieces_probables[0];
  const dictee = `Machine à glaçons en panne, plus d'arrivée d'eau. ${p ? `J'ai trouvé ${p.libelle.trim().toLowerCase()} HS, je l'ai changée, référence ${p.ref}.` : ""} Essais ok, elle refait des glaçons. Une heure dix sur place. J'ai vu que la chambre froide doit passer son contrôle d'étanchéité, j'en ai parlé au gérant.`;
  return (
    <Demo
      une={{ id: une.id, title: une.title, said: une.said!, data_says: une.data_says, annual_eur: une.annual_eur, draft_kind: une.draft_kind }}
      lignes={lignes}
      perte={b.categories?.perte?.annual_eur ?? b.totals!.annual_eur}
      objectif={b.objectif_tribunal_eur ?? 0}
      job={job}
      tech={{ prenom: tech.prenom, matricule: tech.matricule }}
      dictee={dictee}
      demandeClient="Bonjour, la machine à glaçons de la réserve ne fait plus de glaçons depuis ce matin et on a le service de midi."
      offre={entreesOffre()}
    />
  );
}
