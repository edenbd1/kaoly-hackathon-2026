import "server-only";
// Pièces à charger à partir des mots du client (port TypeScript du scoreur de pipeline/backtest_parts.py).
// Déterministe, aucun modèle de langage : mots du symptôme → familles de pièces → pièces de ces familles
// pour la marque + le type de machine, pondérées par l'historique.
import fs from "node:fs";
import path from "node:path";
import { catalogueByRef, getMeta } from "./data";

type Modele = {
  backtest: { n_test: number; top3_pct: number; app_top3_pct?: number; top5_pct: number; baseline_top3_pct: number; method: string; cut?: string };
  tokfam: Record<string, Record<string, number>>;
  btf: Record<string, Record<string, Record<string, number>>>;
  stop: string[];
};
type Stock = Record<string, { gennevilliers: number; venissieux: number }>;

let cache: { m: Modele | null; stock: Stock; stop: Set<string> } | null = null;
function lire<T>(f: string, defaut: T): T {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", f), "utf8")); } catch { return defaut; }
}
function charger() {
  if (!cache) {
    const m = lire<Modele | null>("parts_model.json", null);
    cache = { m, stock: lire<Stock>("stock_magasins.json", {}), stop: new Set(m?.stop ?? []) };
  }
  return cache;
}

export const backtestPieces = () => charger().m?.backtest ?? getMeta().backtest_pieces ?? null;

export function tokens(texte: string, stop: Set<string>) {
  return new Set((texte.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿœ]+/g) ?? []).filter((w) => w.length > 2 && !stop.has(w)));
}

export type PieceACharger = { ref: string; libelle: string; famille: string; stock: number | null; magasin: string };

export function piecesACharger(symptome: string, marque: string | undefined, type: string | undefined, site: string, n = 3): PieceACharger[] {
  const { m, stock, stop } = charger();
  if (!m || !marque || !type) return [];
  const fam = new Map<string, number>();
  for (const t of tokens(symptome, stop)) for (const [f, w] of Object.entries(m.tokfam[t] ?? {})) fam.set(f, (fam.get(f) ?? 0) + w);
  const top = [...fam.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const btf = m.btf[`${marque}|${type}`] ?? {};
  const sc = new Map<string, number>();
  for (const [f, w] of top) for (const [ref, q] of Object.entries(btf[f] ?? {})) sc.set(ref, (sc.get(ref) ?? 0) + w * q);
  const lyon = site === "Lyon" || site === "LY" || site === "Vénissieux";
  return [...sc.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([ref]) => {
    const s = stock[ref];
    return {
      ref, famille: ref.split("-")[0],
      libelle: catalogueByRef.get(ref)?.libelle.trim() ?? ref,
      stock: s ? (lyon ? s.venissieux : s.gennevilliers) : null,
      magasin: lyon ? "Vénissieux" : "Gennevilliers",
    };
  });
}

/** Pourcentage → fraction parlante (« 2 fois sur 3 »). */
export function foisSur(p: number) {
  const r = p / 100;
  const cands: [number, number][] = [[1, 2], [2, 3], [3, 4], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [1, 10]];
  const [a, d] = cands.reduce((best, c) => (Math.abs(c[0] / c[1] - r) < Math.abs(best[0] / best[1] - r) ? c : best));
  return `${a} time${a > 1 ? "s" : ""} out of ${d}`;
}

/** Légende lue dans le backtest (jamais codée en dur). */
export function legendeBacktest() {
  const b = backtestPieces();
  if (!b) return null;
  const nb = new Intl.NumberFormat("en-GB").format(b.n_test);
  const fois = foisSur;
  return `Model tested on ${nb} unseen faults: the right part is among these 3 suggestions ${fois(b.app_top3_pct ?? b.top3_pct)} (standard kit: ${fois(b.baseline_top3_pct)})`;
}
