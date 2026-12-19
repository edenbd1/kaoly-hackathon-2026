import DemandeClient from "@/components/DemandeClient";
import { Tuile } from "@/components/Logo";
import { parRef } from "@/lib/clients";

export const metadata = { title: "Une panne ? — Brévane Froid & Cuisine" };

// Exemples de démonstration tirés des données : une boulangerie sans contrat (7 pannes en 12 mois),
// puis deux clients sous contrat avec un rendez-vous déjà planifié (aucune boulangerie n'en a un dans les données).
const EXEMPLES = ["CLI-11076", "CLI-10348", "CLI-10533"];

export default function ClientPage() {
  const exemples = EXEMPLES.map(parRef).filter((c) => !!c).map((c) => ({ ref: c!.ref, nom: c!.nom, ville: c!.ville, site: c!.site, contrat: c!.contrat?.formule ?? null }));
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <div className="grid justify-items-center gap-4 text-center">
        <Tuile size={52} className="rise" />
        <span className="chip">Samedi, 7 h · votre froid est en panne</span>
        <h1 className="display text-[clamp(2.1rem,1.5rem+2.4vw,3rem)] leading-[1.02]">Dites-nous ce qui se passe. On vous dit tout de suite quand, et combien.</h1>
        <p className="lead">Sans compte, sans mot de passe. Brévane Froid &amp; Cuisine, Paris et Lyon.</p>
      </div>
      <DemandeClient exemples={exemples} />
    </main>
  );
}
