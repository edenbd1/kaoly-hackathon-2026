// Partage sans API : un lien wa.me pré-rempli. Pas de numéro, l'utilisateur choisit le destinataire dans WhatsApp.
import type { Job } from "./types";

export const lienWhatsApp = (texte: string) => `https://wa.me/?text=${encodeURIComponent(texte)}`;

const dm = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

/** Message du dispatch au technicien : sa journée, alertes d'abord, puis ce qu'il prend au magasin. */
export function briefJournee(prenom: string, jour: string, jobs: Job[]) {
  if (!jobs.length) return `${prenom}, rien de prévu pour toi le ${dm(jour)}.`;
  const l = [`${prenom}, ta journée du ${dm(jour)} : ${jobs.length} visite${jobs.length > 1 ? "s" : ""}.`, ""];
  const magasin = new Map<string, string>();
  for (const j of jobs) {
    l.push(`• ${j.creneau.replace("-", "–")} ${j.client.nom}${j.client.ville ? ` (${j.client.ville})` : ""} — ${j.equip.type ?? "machine"}${j.contrat.formule ? `, ${j.contrat.formule}` : ", hors contrat"}`);
    for (const a of (j.brief?.alertes ?? []).filter((a) => a.niveau === "rouge" || a.niveau === "orange"))
      l.push(`   ${a.niveau === "rouge" ? "🔴" : "🟠"} ${a.texte}`);
    for (const p of j.brief?.a_charger ?? []) if (p.source?.toLowerCase().includes("magasin")) magasin.set(p.ref, `${p.ref} ${p.libelle}`);
  }
  if (magasin.size) l.push("", "Pièces à prendre au magasin :", ...[...magasin.values()].map((p) => `• ${p}`));
  l.push("", "Détail et dictée du rapport dans l'appli Brévane.");
  return l.join("\n");
}
