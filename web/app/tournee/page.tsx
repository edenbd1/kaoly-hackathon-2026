import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import { tournee } from "@/lib/data";

export const metadata = { title: "My round — frima" };

export default function TourneeIndex() {
  const sites = ["Gennevilliers", "Vénissieux"];
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <EnTete chip="On the technician's phone · week of 1–5 December 2026" titre="Who are you?"
        sous="One screen per customer: bill or not, warranty, parts in the van. Close the job in 3 taps, no typing. Paris and Lyon, same tool — no more paper job sheets." />
      {tournee.brief_stats && (
        <section className="mt-6 rounded-sm border-2 border-ink bg-card p-4">
          <div className="text-xs uppercase tracking-wider text-muted">For dispatch · week of 1–5 December</div>
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-base sm:grid-cols-2">
            {[
              ["retours_inutiles", "return visits probably unnecessary"],
              ["piece_deja_en_stock", "awaited parts already in stock at the warehouse"],
              ["autres_machines", "other machines to check at customers already visited"],
              ["clients_impayes", "visits to customers who owe us money"],
              ["contrats_echus", "customers with expired contracts to renew on site"],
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
              {site === "Vénissieux" ? "Lyon — Vénissieux" : "Paris — Gennevilliers"} · {techs.length} technicians
            </h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {techs.map((t) => {
                const n = Object.values(t.days).reduce((s, d) => s + d.length, 0);
                return (
                  <li key={t.matricule}>
                    <Link href={`/tournee/${t.matricule}`} className="flex min-h-16 items-center justify-between rounded-sm border rule bg-card px-4 py-3 text-lg hover:border-ink">
                      <span><span className="font-semibold">{t.prenom}</span> {t.nom}</span>
                      <span className="num text-sm text-muted">{n} visit{n > 1 ? "s" : ""}</span>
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
