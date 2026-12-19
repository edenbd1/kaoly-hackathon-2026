// Texte lu à voix haute (speechSynthesis du navigateur, aucun serveur) : uniquement des données de tournee.json.
import type { Job } from "@/lib/types";
import { bandeauFacture } from "@/lib/terrain";

const h = (c: string) => c.slice(0, 5).replace(/^0/, "").replace(":", " heures ").replace(/ heures 00$/, " heures");

export function texteVisite(j: Job, n?: number) {
  const p: string[] = [];
  p.push(`${n ? `Visite ${n}, ` : ""}${h(j.creneau)}, ${j.client.nom}, ${(j.client.ville ?? "").replace(/^\d+\s*/, "")}.`);
  p.push(`${j.equip.type ?? "Machine"} ${j.equip.marque ?? ""}.`);
  if (j.priorite === "P1") p.push("C'est urgent.");
  for (const a of (j.brief?.alertes ?? []).filter((x) => x.niveau === "rouge" || x.niveau === "orange")) p.push(`${a.niveau === "rouge" ? "Attention" : "À noter"} : ${a.texte}`);
  const ch = j.brief?.a_charger ?? [];
  if (ch.length) p.push(`À prendre avant de partir : ${ch.slice(0, 3).map((x) => `${x.libelle.trim()}, ${x.source}`).join(" ; ")}.`);
  p.push(`Facturation : ${bandeauFacture(j).titre}.`);
  return p.join(" ");
}

export function texteJournee(prenom: string, jourFr: string, jobs: Job[]) {
  if (!jobs.length) return `Bonjour ${prenom}. Aucune visite prévue ${jourFr}.`;
  return [`Bonjour ${prenom}. ${jourFr}, tu as ${jobs.length} visite${jobs.length > 1 ? "s" : ""}.`, ...jobs.map((j, i) => texteVisite(j, i + 1))].join(" ");
}
