import DemandeClient from "@/components/DemandeClient";
import { parRef } from "@/lib/clients";

export const metadata = { title: "Une panne ? — Brévane Froid & Cuisine" };

// Exemples de démonstration tirés des données : une boulangerie sans contrat (7 pannes en 12 mois),
// puis deux clients sous contrat avec un rendez-vous déjà planifié (aucune boulangerie n'en a un dans les données).
const EXEMPLES = ["CLI-11076", "CLI-10348", "CLI-10533"];

export default function ClientPage() {
  const exemples = EXEMPLES.map(parRef).filter((c) => !!c).map((c) => ({ ref: c!.ref, nom: c!.nom, ville: c!.ville, site: c!.site, contrat: c!.contrat?.formule ?? null }));
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <p className="text-sm uppercase tracking-wider text-muted">Samedi, 7 h · votre froid est en panne</p>
      <h1 className="display mt-2 text-4xl font-semibold leading-tight">Dites-nous ce qui se passe. On vous dit tout de suite quand, et combien.</h1>
      <p className="mt-3 text-muted">Sans compte, sans mot de passe. Brévane Froid &amp; Cuisine, Paris et Lyon.</p>
      <DemandeClient exemples={exemples} />
    </main>
  );
}
