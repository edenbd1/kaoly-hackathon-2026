import Link from "next/link";
import { tournee } from "@/lib/data";

export const metadata = { title: "Ma tournée — Brévane 2.0" };

export default function TourneeIndex() {
  const sites = ["Gennevilliers", "Vénissieux"];
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <p className="text-sm uppercase tracking-wider text-muted">Sur le téléphone du technicien · semaine du 1er au 5 décembre 2026</p>
      <h1 className="display mt-2 text-4xl font-semibold leading-tight">C&apos;est qui ?</h1>
      <p className="mt-3 text-lg text-muted">
        Un seul écran par client : facturer ou pas, garantie, pièces dans le camion. Et on dicte le compte rendu au lieu de l&apos;écrire.
        Paris et Lyon, même outil — fini les bons papier.
      </p>
      {tournee.brief_stats && (
        <section className="mt-6 rounded-sm border-2 border-ink bg-card p-4">
          <div className="text-xs uppercase tracking-wider text-muted">Pour le dispatch · semaine du 1er au 5 décembre</div>
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-base sm:grid-cols-2">
            {[
              ["retours_inutiles", "retours sans doute inutiles"],
              ["piece_deja_en_stock", "pièces attendues déjà en stock au magasin"],
              ["autres_machines", "autres machines à voir chez des clients déjà visités"],
              ["clients_impayes", "visites chez des clients qui nous doivent de l'argent"],
              ["contrats_echus", "clients au contrat échu à renouveler sur place"],
            ].filter(([k]) => tournee.brief_stats![k] != null).map(([k, txt]) => (
              <li key={k}><b className="num">{tournee.brief_stats![k]}</b> {txt}</li>
            ))}
          </ul>
        </section>
      )}
      {sites.map((site) => {
        const techs = tournee.techs.filter((t) => t.site === site).sort((a, b) => a.prenom.localeCompare(b.prenom));
        return (
          <section key={site} className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
              {site === "Vénissieux" ? "Lyon — Vénissieux" : "Paris — Gennevilliers"} · {techs.length} techniciens
            </h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {techs.map((t) => {
                const n = Object.values(t.days).reduce((s, d) => s + d.length, 0);
                return (
                  <li key={t.matricule}>
                    <Link href={`/tournee/${t.matricule}`} className="flex min-h-16 items-center justify-between rounded-sm border rule bg-card px-4 py-3 text-lg hover:border-ink">
                      <span><span className="font-semibold">{t.prenom}</span> {t.nom}</span>
                      <span className="num text-sm text-muted">{n} visite{n > 1 ? "s" : ""}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
