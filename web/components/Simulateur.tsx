"use client";
import { useState } from "react";
import { anneeUn, semestreUn, TARIF, type Entrees, type Hyp } from "@/lib/offre";
import { eur } from "@/lib/format";

function Curseurs({ h, set }: { h: Hyp; set: (h: Hyp) => void }) {
  return (
    <div className="no-print grid gap-4 rounded-sm border rule bg-paper p-4 sm:grid-cols-2">
      <label className="block text-sm">
        <span className="flex justify-between"><span>Hypothèse : part des fuites récurrentes récupérée</span><b className="num">{Math.round(h.recup * 100)} %</b></span>
        <input type="range" min={10} max={100} step={5} value={h.recup * 100} onChange={(e) => set({ ...h, recup: Number(e.target.value) / 100 })} className="mt-2 w-full accent-[var(--ink)]" />
      </label>
      <label className="block text-sm">
        <span className="flex justify-between"><span>Hypothèse : part de l&apos;échu encaissée grâce aux relances</span><b className="num">{Math.round(h.partEchu * 100)} %</b></span>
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
      <p className="hidden text-sm print:block">Hypothèses : {Math.round(h.recup * 100)} % des fuites récurrentes récupérées, {Math.round(h.partEchu * 100)} % de l&apos;échu encaissé.</p>
      <dl className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-sm border rule bg-card p-4"><dt className="text-sm text-muted">Encaissé grâce à l&apos;outil, année 1</dt><dd className="num text-2xl font-semibold">{eur(a.encaisse)}</dd><dd className="text-xs text-muted">dont {eur(a.recurrent)} récurrents (résultat) et {eur(a.echu)} d&apos;échu (trésorerie, une fois)</dd></div>
        <div className="rounded-sm border rule bg-card p-4"><dt className="text-sm text-muted">Honoraires Kaoly, année 1</dt><dd className="num text-2xl font-semibold">{eur(a.fee)}</dd><dd className="text-xs text-muted">0 € le 1er mois, 15 % pendant 6 mois, puis {eur(TARIF.forfaitMensuel)}/mois</dd></div>
        <div className="rounded-sm border rule bg-card p-4"><dt className="text-sm text-muted">Gain net pour Brévane</dt><dd className="num text-2xl font-semibold text-ok">{eur(a.net)}</dd><dd className="text-xs text-muted">soit {a.multiple.toFixed(1).replace(".", ",")} € gardés par € d&apos;honoraires</dd></div>
        <div className="rounded-sm border rule bg-card p-4"><dt className="text-sm text-muted">Retour sur investissement</dt><dd className="num text-2xl font-semibold">{a.payback ? `mois ${a.payback}` : "—"}</dd><dd className="text-xs text-muted">aucun investissement : on n&apos;est payé que sur ce qui est encaissé</dd></div>
      </dl>
      <details className="rounded-sm border rule bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Détail mois par mois</summary>
        <table className="mt-3 w-full">
          <thead className="text-left text-xs text-muted"><tr><th className="py-1">Mois</th><th className="text-right">Récurrent</th><th className="text-right">Échu</th><th className="text-right">Honoraires</th><th className="text-right">Net Brévane</th></tr></thead>
          <tbody className="num">
            {a.lignes.map((l) => (
              <tr key={l.mois} className="border-t rule"><td className="py-1 font-sans">{l.mois}</td><td className="text-right">{eur(l.recurrent)}</td><td className="text-right">{eur(l.echu)}</td><td className="text-right">{eur(l.fee)}</td><td className="text-right">{eur(l.net)}</td></tr>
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
      <p className="hidden text-sm print:block">Hypothèses : {Math.round(h.recup * 100)} % des fuites récupérées, {Math.round(h.partEchu * 100)} % de l&apos;échu encaissé.</p>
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
            <tr className="border-t rule text-muted"><td className="py-2">Honoraires Kaoly (0 € en janvier, puis 15 %)</td>{s.fee.map((v, i) => <td key={i} className="num whitespace-nowrap text-right">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right">{eur(s.fee.reduce((a, b) => a + b, 0))}</td></tr>
            <tr className="border-t-2 border-ink text-base font-bold"><td className="py-2">Trésorerie nette générée</td>{s.net.map((v, i) => <td key={i} className="num whitespace-nowrap text-right text-ok">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right text-ok">{eur(s.totalNet)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
