"use client";
import { useState } from "react";
import { anneeUn, semestreUn, HYP_DEFAUT, BASE_HONORAIRES, type Entrees, type Hyp } from "@/lib/offre";
import { eur } from "@/lib/format";

function Curseurs({ h, set }: { h: Hyp; set: (h: Hyp) => void }) {
  return (
    <div className="no-print grid gap-4 rounded-sm border rule bg-paper p-4 sm:grid-cols-2">
      <label className="block text-sm">
        <span className="flex justify-between"><span>Assumption: share of recurring leaks recovered</span><b className="num">{Math.round(h.recup * 100)}%</b></span>
        <input type="range" min={10} max={100} step={5} value={h.recup * 100} onChange={(e) => set({ ...h, recup: Number(e.target.value) / 100 })} className="mt-2 w-full accent-[var(--ink)]" />
      </label>
      <label className="block text-sm">
        <span className="flex justify-between"><span>Assumption: share of tool-assisted reminders that get paid</span><b className="num">{Math.round(h.partEchu * 100)}%</b></span>
        <input type="range" min={0} max={80} step={5} value={h.partEchu * 100} onChange={(e) => set({ ...h, partEchu: Number(e.target.value) / 100 })} className="mt-2 w-full accent-[var(--ink)]" />
      </label>
    </div>
  );
}


export function RoiAnneeUn({ e }: { e: Entrees }) {
  const [h, set] = useState(HYP_DEFAUT);
  const a = anneeUn(e, h);
  return (
    <div className="space-y-4">
      <Curseurs h={h} set={set} />
      <p className="hidden text-sm print:block">Assumptions: {Math.round(h.recup * 100)}% of recurring leaks recovered, {Math.round(h.partEchu * 100)}% of tool-assisted reminders paid.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-sm border-2 border-ink bg-card p-5">
          <div className="text-xs uppercase tracking-wider text-muted">Profit &amp; loss · recurring</div>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Recurring losses recovered (excl. VAT)</dt><dd className="num">{eur(a.recurrent)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Related fees (15%, then flat fee)</dt><dd className="num">− {eur(a.feeRec)}</dd></div>
          </dl>
          <div className="mt-3 border-t rule pt-2">
            <div className="text-sm text-muted">Recurring profit gained (year 1)</div>
            <div className="num text-3xl font-semibold text-ok">{eur(a.resultatNet)}</div>
            <div className="text-xs text-muted">
              €{a.multiple.toFixed(1)} kept per €1 of fees · profitable from month {a.payback || "—"} (no investment)
            </div>
          </div>
        </div>
        <div className="rounded-sm border rule bg-card p-5">
          <div className="text-xs uppercase tracking-wider text-muted">Cash · one-off, not an annual gain</div>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Overdue collected through reminders (incl. VAT)</dt><dd className="num">{eur(a.echuTTC)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Fees (10% of collected amount excl. VAT)</dt><dd className="num">− {eur(a.feeEchu)}</dd></div>
          </dl>
          <div className="mt-3 border-t rule pt-2">
            <div className="text-sm text-muted">One-off cash collected</div>
            <div className="num text-3xl font-semibold text-cold">{eur(a.tresorerieNette)}</div>
            <div className="text-xs text-muted">Base: {e.echuBaseLibelle} ({eur(e.echuBase)} incl. VAT out of {eur(e.echu)} overdue). These receivables already exist: this is cash, not profit.</div>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted">Fees excl. VAT, calculated on the amount collected excl. VAT (incl. VAT ÷ 1.2). Year 1 total: {eur(a.fee)}.</p>
      <details className="rounded-sm border rule bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Month-by-month breakdown</summary>
        <table className="mt-3 w-full">
          <thead className="text-left text-xs text-muted"><tr><th className="py-1">Month</th><th className="text-right">Recurring excl. VAT</th><th className="text-right">Recurring fees</th><th className="text-right">Reminders incl. VAT</th><th className="text-right">Reminder fees</th></tr></thead>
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
      <p className="hidden text-sm print:block">Assumptions: {Math.round(h.recup * 100)}% of leaks recovered, {Math.round(h.partEchu * 100)}% of tool-assisted reminders paid.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr><th className="py-2">Cash source (incl. VAT)</th>{s.mois.map((m) => <th key={m} className="text-right">{m}</th>)}<th className="text-right">Half-year</th></tr>
          </thead>
          <tbody>
            {s.sources.map((x) => (
              <tr key={x.libelle} className="border-t rule align-top">
                <td className="py-2 pr-3">{x.libelle}<div className="text-xs text-muted">{x.hyp}</div></td>
                {x.v.map((v, i) => <td key={i} className="num whitespace-nowrap py-2 text-right">{v ? eur(v) : "—"}</td>)}
                <td className="num whitespace-nowrap py-2 text-right font-semibold">{eur(x.v.reduce((a, b) => a + b, 0))}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-ink"><td className="py-2 font-semibold">Gross receipts</td>{s.brut.map((v, i) => <td key={i} className="num whitespace-nowrap text-right">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right font-semibold">{eur(s.brut.reduce((a, b) => a + b, 0))}</td></tr>
            <tr className="border-t rule text-muted"><td className="py-2">frima fees excl. VAT<div className="text-xs">Same calculation as the proposal: {BASE_HONORAIRES}</div></td>{s.fee.map((v, i) => <td key={i} className="num whitespace-nowrap text-right">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right">{eur(s.fee.reduce((a, b) => a + b, 0))}</td></tr>
            <tr className="border-t-2 border-ink text-base font-bold"><td className="py-2">Net cash generated</td>{s.net.map((v, i) => <td key={i} className="num whitespace-nowrap text-right text-ok">{eur(v)}</td>)}<td className="num whitespace-nowrap text-right text-ok">{eur(s.totalNet)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
