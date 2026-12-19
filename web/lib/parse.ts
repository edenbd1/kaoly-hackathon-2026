// Lecture des formats bruts (jumeau TypeScript de pipeline/load.py : frnum, frdate).
// Montants Lyon/EBP « 1 140,00 » (espaces fines possibles), dates mélangées jj/mm/aaaa, jj/mm/aa, ISO.

export function frnum(s: string | null | undefined): number | null {
  if (s == null || String(s).trim() === "") return null;
  const t = String(s).replace(/[\u202f\u00a0 ]/g, "").replace(",", ".");
  const n = Number(t);
  return t !== "" && Number.isFinite(n) ? n : null;
}

/** Renvoie la date ISO (aaaa-mm-jj) ou null. Les années à 2 chiffres sont lues 20aa (comme pandas %y pour 00-68). */
export function frdate(s: string | null | undefined): string | null {
  if (s == null) return null;
  const t = String(s).trim();
  let m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})(?:\s+\d{1,2}:\d{2})?$/);
  if (m) {
    const y = m[3].length === 2 ? (Number(m[3]) <= 68 ? 2000 : 1900) + Number(m[3]) : Number(m[3]);
    return valide(y, Number(m[2]), Number(m[1]));
  }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?$/);
  if (m) return valide(Number(m[1]), Number(m[2]), Number(m[3]));
  return null;
}

function valide(y: number, mo: number, d: number) {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}
