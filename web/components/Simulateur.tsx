"use client";
import { useState } from "react";
import { anneeUn, semestreUn, type Entrees, type Hyp } from "@/lib/offre";
import { eur } from "@/lib/format";

function Curseurs({ h, set }: { h: Hyp; set: (h: Hyp) => void }) {
  return (
    <div className="no-print grid gap-4 rounded-sm border rule bg-paper p-4 sm:grid-cols-2">
      <label className="block text-sm">
        <span className="flex justify-between"><span>Hypothèse : part des fuites récurrentes récupérée</span><b className="num">{Math.round(h.recup * 100)} %</b></span>
        <input type="range" min={10} max={100} step={5} value={h.recup * 100} onChange={(e) => set({ ...h, recup: Number(e.target.value) / 100 })} className="mt-2 w-full accent-[var(--ink)]" />
      </label>
      <label className="block text-sm">
        <span className="flex justify-between"><span>Hypothèse : part des relances outillées qui finit payée</span><b className="num">{Math.round(h.partEchu * 100)} %</b></span>
        <input type="range" min={0} max={80} step={5} value={h.partEchu * 100} onChange={(e) => set({ ...h, partEchu: Number(e.target.value) / 100 })} className="mt-2 w-full accent-[var(--ink)]" />
      </label>
    </div>
  );
}

const HYP_DEFAUT: Hyp = { recup: 0.5, partEchu: 0.25 };

export function RoiAnneeUn({ e }: { e: Entrees }) {
  const [h, set] = useState(HYP_DEFAUT);
  const a = anneeUn(e, h);
  return (
    <div className="space-y-4">
      <Curseurs h={h} set={set} />
      <p className="hidden text-sm print:block">Hypothèses : {Math.round(h.recup * 100)} % des fuites récurrentes récupérées, {Math.round(h.partEchu * 100)} % des relances outillées payées.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-sm border-2 border-ink bg-card p-5">
          <div className="text-xs uppercase tracking-wider text-muted">Compte de résultat · récurrent</div>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Pertes récurrentes récupérées (HT)</dt><dd className="num">{eur(a.recurrent)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Honoraires associés (15 % puis forfait)</dt><dd className="num">− {eur(a.feeRec)}</dd></div>
          </dl>
          <div className="mt-3 border-t rule pt-2">
            <div className="text-sm text-muted">Résultat récurrent gagné (an 1)</div>
            <div className="num text-3xl font-semibold text-ok">{eur(a.resultatNet)}</div>
            <div className="text-xs text-muted">
              {a.multiple.toFixed(1).replace(".", ",")} € gardés par € d&apos;honoraires · rentable dès le mois {a.payback || "—"} (aucun investissement)
            </div>
          </div>
        </div>
        <div className="rounded-sm border rule bg-card p-5">
          <div className="text-xs uppercase tracking-wider text-muted">Trésorerie · une fois, pas un gain annuel</div>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Échu encaissé grâce aux relances (TTC)</dt><dd className="num">{eur(a.echuTTC)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Honoraires (10 % du HT encaissé)</dt><dd className="num">− {eur(a.feeEchu)}</dd></div>
          </dl>
          <div className="mt-3 border-t rule pt-2">
            <div className="text-sm text-muted">Trésorerie encaissée une fois</div>
            <div className="num text-3xl font-semibold text-cold">{eur(a.tresorerieNette)}</div>
            <div className="text-xs text-muted">Base : {e.echuBaseLibelle} ({eur(e.echuBase)} TTC sur {eur(e.echu)} d&apos;échu). Ces créances existent déjà : c&apos;est de la trésorerie, pas du résultat.</div>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted">Honoraires HT, calculés sur le HT encaissé (TTC ÷ 1,2). Total année 1 : {eur(a.fee)}.</p>
      <details className="rounded-sm border rule bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Détail mois par mois</summary>
        <table className="mt-3 w-full">
          <thead className="text-left text-xs text-muted"><tr><th className="py-1">Mois</th><th className="text-right">Récurrent HT</th><th className="text-right">Honoraires récurrent</th><th className="text-right">Relances TTC</th><th className="text-right">Honoraires relances</th></tr></thead>
          <tbody className="num">
            {a.lignes.map((l) => (
              <tr key={l.mois} className="border-t rule"><td className="py-1 font-sans">{l.mois}</td><td className="whitespace-nowrap text-right">{eur(l.recurrent)}</td><td className="whitespace-nowrap text-right">{eur(l.feeRec)}</td><td className="whitespace-nowrap text-right">{eur(l.echuTTC)}</td><td className="whitespace-nowrap text-right">{eur(l.feeEchu)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export function TresorerieS1({ e }: { e: Entrees }) {
  const [h, set] = useState(HYP_DEFAUT);
  const s = semestreUn(e, h);
  return (
    <div className="space-y-4">
      <Curseurs h={h} set={set} />
      <p className="hidden text-sm print:block">Hypothèses : {Math.round(h.recup * 100)} % des fuites récupérées, {Math.round(h.partEchu * 100)} % des relances outillées payées.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr><th className="py-2">Source de trésorerie (TTC)</th>{s.mois.map((m) => <th key={m} className="text-right">{m}</th>)}<th className="text-right">Semestre</th></tr>
          </thead>
          <tbody>
            {s.sources.map((x) => (
              <tr key={x.libelle} className="border-t rule align-top">
                <td className="py-2 pr-3">{x.libelle}<div className="text-xs text-muted">{x.hyp}</div></td>
                {x.v.map((v, i) => <td key={i} className="num whitespace-nowrap py-2 text-right">{v ? eur(v) : "—"}</td>)}
                <td className="num whitespace-nowrap py-2 text-right font-semibold">{eur(x.v.reduce((a, b) => a + b, 0))}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-ink"><td className="py-2 font-semibold">Encaissements bruts</td>{s.brut.map((v, i) => <td key={i} className="num whitespace-nowrap text-right">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right font-semibold">{eur(s.brut.reduce((a, b) => a + b, 0))}</td></tr>
            <tr className="border-t rule text-muted"><td className="py-2">Honoraires Kaoly HT (0 € en janvier, puis 15 % du HT encaissé, 10 % sur les relances)</td>{s.fee.map((v, i) => <td key={i} className="num whitespace-nowrap text-right">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right">{eur(s.fee.reduce((a, b) => a + b, 0))}</td></tr>
            <tr className="border-t-2 border-ink text-base font-bold"><td className="py-2">Trésorerie nette générée</td>{s.net.map((v, i) => <td key={i} className="num whitespace-nowrap text-right text-ok">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right text-ok">{eur(s.totalNet)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
