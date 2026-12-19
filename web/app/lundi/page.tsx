import LeakCard from "@/components/LeakCard";
import { EnTete } from "@/components/EnTete";
import { getBrain } from "@/lib/data";
import { dateFr } from "@/lib/format";

export const metadata = { title: "Lundi matin — frima" };

const ORDER = ["perte", "risque", "cash", "capacite", "croissance"];
const TITRES: Record<string, string> = {
  perte: "Argent déjà gagné, jamais encaissé",
  risque: "Litiges qu'on crée",
  cash: "Impayés à relancer",
  capacite: "Temps rendu aux équipes",
  croissance: "Ventes jamais proposées",
};

export default function Lundi() {
  const b = getBrain();
  const cats = b.categories ?? {};
  const cles = [...ORDER, ...[...new Set(b.leaks.map((l) => l.category ?? "perte"))].filter((k) => !ORDER.includes(k))]
    .filter((k) => b.leaks.some((l) => (l.category ?? "perte") === k));
  return (
    <main className="wrap pb-20">
      <EnTete chip={<>Agent du lundi · exports du {dateFr(b.export_date)}</>} titre="Ce qui fuit cette semaine"
        sous="Un clic prépare les documents. Un humain valide et envoie." />
      <div className="mx-auto max-w-4xl space-y-12">
        {cles.map((k) => (
          <section key={k}>
            <h2 className="mb-4 text-center text-[1.4rem] font-medium tracking-[-0.02em]">{TITRES[k] ?? cats[k]?.label ?? k}</h2>
            <div className="space-y-4">
              {b.leaks.filter((l) => (l.category ?? "perte") === k).map((l) => <LeakCard key={l.id} leak={l} info={cats[k]} />)}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
