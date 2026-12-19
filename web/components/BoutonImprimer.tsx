"use client";
export default function BoutonImprimer({ label = "Imprimer / PDF" }: { label?: string }) {
  return <button onClick={() => window.print()} className="no-print btn btn-ghost">{label}</button>;
}
