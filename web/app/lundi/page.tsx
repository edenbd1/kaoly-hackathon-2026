import LeakCard from "@/components/LeakCard";
import PreparerTout from "@/components/PreparerTout";
import { actionnables } from "@/lib/actionnables";
import { EnTete } from "@/components/EnTete";
import { getBrain } from "@/lib/data";
import { dateFr } from "@/lib/format";

export const metadata = { title: "Monday morning — frima" };

const ORDER = ["perte", "risque", "cash", "capacite", "croissance"];
const TITRES: Record<string, string> = {
  perte: "Money already earned, never collected",
  risque: "Disputes we create",
  cash: "Overdue invoices to chase",
  capacite: "Time given back to teams",
  croissance: "Sales never offered",
};
const cat = (c?: string) => c ?? "perte";

export default function Lundi() {
  const b = getBrain();
  const cats = b.categories ?? {};
  const top = b.leaks.filter((l) => cat(l.category) === "perte").sort((x, y) => y.annual_eur - x.annual_eur).slice(0, 4);
  const autres = b.leaks.filter((l) => !top.includes(l));
  const cles = [...ORDER, ...[...new Set(autres.map((l) => cat(l.category)))].filter((k) => !ORDER.includes(k))]
    .filter((k) => autres.some((l) => cat(l.category) === k));
  const total = cats.perte?.annual_eur ?? top.reduce((s, l) => s + l.annual_eur, 0);
  const documents = b.leaks.reduce((s, l) => s + actionnables(l.items).length, 0);
  return (
    <main className="wrap pb-20">
      <EnTete chip={<>Monday agent · exports of {dateFr(b.export_date)}</>} titre="What is leaking this week"
        sous="One click prepares the documents. A human approves and sends." />
      <PreparerTout ids={[...top, ...autres].map((l) => l.id)} documents={documents} total={total} />
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-4 text-center text-[1.4rem] font-medium tracking-[-0.02em]">{TITRES.perte}</h2>
        <div className="space-y-4">{top.map((l) => <LeakCard key={l.id} leak={l} info={cats.perte} />)}</div>

        {autres.length > 0 && (
          <details className="group mt-10">
            <summary className="btn btn-ghost mx-auto flex w-fit cursor-pointer list-none">
              <span className="group-open:hidden">See the {autres.length} other leaks</span>
              <span className="hidden group-open:inline">Hide the {autres.length} other leaks</span>
            </summary>
            <div className="mt-8 space-y-12">
              {cles.map((k) => (
                <section key={k}>
                  <h2 className="mb-4 text-center text-[1.4rem] font-medium tracking-[-0.02em]">{k === "perte" ? "Other recurring leaks" : TITRES[k] ?? cats[k]?.label ?? k}</h2>
                  <div className="space-y-4">
                    {autres.filter((l) => cat(l.category) === k).map((l) => <LeakCard key={l.id} leak={l} info={cats[k]} />)}
                  </div>
                </section>
              ))}
            </div>
          </details>
        )}
      </div>
    </main>
  );
}
