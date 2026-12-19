export const eur = (n: number, digits = 0) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n || 0);
export const nb = (n: number) => new Intl.NumberFormat("en-GB").format(n || 0);
export const keur = (n: number) => (Math.abs(n) >= 1e6 ? `€${(n / 1e6).toFixed(2)}M` : `€${Math.round(n / 1000)}k`);
export const dateFr = (s?: string | null) =>
  s ? new Date(s.length <= 10 ? `${s}T12:00:00` : s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const jourFr = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** Libellé de ligne lisible : dates ISO → jj/mm/aaaa, types d'intervention en français. */
const TYPES: Record<string, string> = { depannage: "breakdown", revisite: "return visit", preventive: "preventive", controle_etancheite: "leak check" };
export const joliLabel = (s?: string) =>
  (s ?? "")
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "$3/$2/$1")
    .replace(/\b(depannage|revisite|preventive|controle_etancheite)\b/g, (m) => TYPES[m] ?? m);
