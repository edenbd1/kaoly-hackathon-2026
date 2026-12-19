// Texte lu à voix haute (speechSynthesis du navigateur, aucun serveur) : uniquement des données de tournee.json.
import type { Job } from "@/lib/types";
import { bandeauFacture } from "@/lib/terrain";

const h = (c: string) => { const [H, M] = c.slice(0, 5).split(":"); const hh = String(Number(H)); return M === "00" ? `${hh} o'clock` : `${hh}:${M}`; };

export function texteVisite(j: Job, n?: number) {
  const p: string[] = [];
  p.push(`${n ? `Visit ${n}, ` : ""}${h(j.creneau)}, ${j.client.nom}, ${(j.client.ville ?? "").replace(/^\d+\s*/, "")}.`);
  p.push(`${j.equip.type ?? "Machine"} ${j.equip.marque ?? ""}.`);
  if (j.priorite === "P1") p.push("This one is urgent.");
  for (const a of (j.brief?.alertes ?? []).filter((x) => x.niveau === "rouge" || x.niveau === "orange")) p.push(`${a.niveau === "rouge" ? "Warning" : "Note"}: ${a.texte}`);
  const ch = j.brief?.a_charger ?? [];
  if (ch.length) p.push(`Pick up before leaving: ${ch.slice(0, 3).map((x) => `${x.libelle.trim()}, ${x.source}`).join(" ; ")}.`);
  p.push(`Billing: ${bandeauFacture(j).titre}.`);
  return p.join(" ");
}

export function texteJournee(prenom: string, jourFr: string, jobs: Job[]) {
  if (!jobs.length) return `Hello ${prenom}. No visits planned ${jourFr}.`;
  return [`Hello ${prenom}. ${jourFr}, you have ${jobs.length} visit${jobs.length > 1 ? "s" : ""}.`, ...jobs.map((j, i) => texteVisite(j, i + 1))].join(" ");
}
