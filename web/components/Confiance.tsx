import { getMeta } from "@/lib/data";
import { eur, nb } from "@/lib/format";

const pct = (n?: number) => (n == null ? "—" : `${String(n).replace(".", ",")} %`);
const site = (s?: string) => (s === "IDF" || s === "Gennevilliers" ? "Paris" : s === "LY" || s === "Vénissieux" ? "Lyon" : s ?? "");

/** Barrière de validation : le moteur de facturation confronté aux factures réellement émises. */
export default function Confiance({ compact = false }: { compact?: boolean }) {
  const v = getMeta().validation;
  if (!v) return null;
  const ecarts = [...(v.ecarts ?? [])].sort((a, b) => Math.abs(b.ecart) - Math.abs(a.ecart)).slice(0, compact ? 5 : 15);
  return (
    <section id="confiance" className="rounded-sm border rule bg-card p-5 sm:p-7">
      <div className="text-xs uppercase tracking-wider text-muted">Confiance · peut-on croire ces chiffres ?</div>
      <h2 className="display mt-1 text-2xl font-semibold">Avant d&apos;afficher un euro, le moteur se mesure aux factures réelles</h2>
      <p className="mt-2 leading-relaxed">
        Le moteur recalcule chaque intervention déjà facturée (grille 2026, contrat actif, durée, pièces) et compare au montant de la facture Sage / EBP.
        {v.definition ?? "Une intervention est « exacte » si l'écart est inférieur à 1 %."}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Interventions comparées", nb(v.n)],
          ["Rapport médian", String(v.median).replace(".", ",")],
          ["Exactes à 1 %", pct(v.exact_pct)],
          ["dont Paris", pct(v.exact_idf)],
          ["dont Lyon", pct(v.exact_ly)],
        ].map(([k, val]) => (
          <div key={k} className="rounded-sm border rule bg-paper p-3"><dt className="text-xs text-muted">{k}</dt><dd className="num text-xl font-semibold">{val}</dd></div>
        ))}
      </dl>
      {v.exact_ly != null && v.exact_idf != null && v.exact_ly < v.exact_idf && (
        <p className="mt-3 text-sm text-muted">
          Lyon est moins exact que Paris : bons papier ressaisis, durées arrondies, pièces notées en texte libre. Les chiffres lyonnais sont donc les moins sûrs — c&apos;est dit, pas caché.
        </p>
      )}
      {ecarts.length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold">Les plus gros désaccords (à vérifier à la main)</h3>
          <ul className="mt-2 divide-y divide-[var(--line)] rounded-sm border rule bg-paper text-sm">
            {ecarts.map((x) => (
              <li key={x.id}>
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
                    <span className="num">{x.id}</span>{typeof x.nom === "string" && <span>{x.nom}</span>}
                    <span className="text-muted">{site(x.site)} · {x.type} · {x.formule || "hors contrat"}</span>
                    <span className="num ml-auto">facturé {eur(x.facture_ht, 2)} · attendu {eur(x.attendu_ht, 2)}</span>
                    <span className={`num w-24 text-right font-semibold ${x.ecart < 0 ? "text-leak" : "text-warn"}`}>{x.ecart > 0 ? "+" : ""}{eur(x.ecart, 2)}</span>
                  </summary>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t rule px-3 py-2 text-xs sm:grid-cols-3">
                    {Object.entries(x).filter(([, val]) => val !== null && val !== "" && typeof val !== "object").map(([k, val]) => (
                      <div key={k}><dt className="inline text-muted">{k.replace(/_/g, " ")} </dt><dd className="num inline">{String(val)}</dd></div>
                    ))}
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
