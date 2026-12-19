import PartagerWhatsApp from "./PartagerWhatsApp";
import type { LigneMontant } from "@/lib/montants";

const f2 = (n: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

/** Affiche un brouillon : montants du moteur (code) séparés du texte rédigé par l'IA. */
export default function Brouillon({ texte, montants, modele }: { texte: string; montants?: LigneMontant[]; modele?: string }) {
  return (
    <div>
      {montants && montants.length > 0 && (
        <table className="mb-3 w-full max-w-md text-sm">
          <caption className="mb-1 text-left text-xs uppercase tracking-wider text-muted">Montants du moteur</caption>
          <tbody>
            {montants.map((m, i) => (
              <tr key={i} className="border-t rule">
                <td className="py-1 pr-3">{m.libelle}</td>
                <td className="num whitespace-nowrap py-1 text-right">{f2(m.montant)} €{m.unite === "TVA" ? "" : ` ${m.unite}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{texte}</pre>
      <PartagerWhatsApp label="Partager" texte={(montants?.length ? montants.map((m) => `${m.libelle} : ${f2(m.montant)} €${m.unite === "TVA" ? "" : ` ${m.unite}`}`).join("\n") + "\n\n" : "") + texte} />
      <p className="mt-2 text-xs text-muted">
        Brouillon — montants calculés par le moteur, texte rédigé par IA{modele ? ` (${modele})` : ""}, à valider par un humain.
      </p>
    </div>
  );
}
