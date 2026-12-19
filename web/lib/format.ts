export const eur = (n: number, digits = 0) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n || 0);
export const nb = (n: number) => new Intl.NumberFormat("fr-FR").format(n || 0);
export const keur = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2).replace(".", ",")} M€` : `${Math.round(n / 1000)} k€`);
export const dateFr = (s?: string | null) =>
  s ? new Date(s.length <= 10 ? `${s}T12:00:00` : s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const jourFr = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Libellé de ligne lisible : dates ISO → jj/mm/aaaa, types d'intervention en français. */
const TYPES: Record<string, string> = { depannage: "dépannage", revisite: "retour", preventive: "préventive", controle_etancheite: "contrôle d'étanchéité" };
export const joliLabel = (s?: string) =>
  (s ?? "")
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "$3/$2/$1")
    .replace(/\b(depannage|revisite|preventive|controle_etancheite)\b/g, (m) => TYPES[m] ?? m);
