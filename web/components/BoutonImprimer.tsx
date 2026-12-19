"use client";
export default function BoutonImprimer({ label = "Imprimer / PDF" }: { label?: string }) {
  return <button onClick={() => window.print()} className="no-print rounded-sm border rule px-3 py-1.5 text-sm hover:bg-card">{label}</button>;
}
