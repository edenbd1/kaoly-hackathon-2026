export const eur = (n: number, digits = 0) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n || 0);
export const nb = (n: number) => new Intl.NumberFormat("fr-FR").format(n || 0);
export const keur = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2).replace(".", ",")} M€` : `${Math.round(n / 1000)} k€`);
export const dateFr = (s?: string | null) =>
  s ? new Date(s.length <= 10 ? `${s}T12:00:00` : s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const jourFr = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
