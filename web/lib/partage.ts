// Partage sans API : un lien wa.me pré-rempli. Pas de numéro, l'utilisateur choisit le destinataire dans WhatsApp.
import type { Job } from "./types";

export const lienWhatsApp = (texte: string) => `https://wa.me/?text=${encodeURIComponent(texte)}`;

const dm = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

/** Message du dispatch au technicien : sa journée, alertes d'abord, puis ce qu'il prend au magasin. */
export function briefJournee(prenom: string, jour: string, jobs: Job[]) {
  if (!jobs.length) return `${prenom}, nothing planned for you on ${dm(jour)}.`;
  const l = [`${prenom}, your day on ${dm(jour)}: ${jobs.length} visit${jobs.length > 1 ? "s" : ""}.`, ""];
  const magasin = new Map<string, string>();
  for (const j of jobs) {
    l.push(`• ${j.creneau.replace("-", "–")} ${j.client.nom}${j.client.ville ? ` (${j.client.ville})` : ""} — ${j.equip.type ?? "machine"}${j.contrat.formule ? `, ${j.contrat.formule}` : ", no contract"}`);
    for (const a of (j.brief?.alertes ?? []).filter((a) => a.niveau === "rouge" || a.niveau === "orange"))
      l.push(`   ${a.niveau === "rouge" ? "🔴" : "🟠"} ${a.texte}`);
    for (const p of j.brief?.a_charger ?? []) if (p.source?.toLowerCase().includes("magasin")) magasin.set(p.ref, `${p.ref} ${p.libelle}`);
  }
  if (magasin.size) l.push("", "Parts to pick up at the store:", ...[...magasin.values()].map((p) => `• ${p}`));
  l.push("", "Details for each visit in the Brévane app.");
  return l.join("\n");
}
