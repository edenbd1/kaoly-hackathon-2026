import "server-only";
import fs from "node:fs";
import path from "node:path";

export type Machine = { id: string; type?: string; marque?: string; modele?: string };
export type Client = {
  ref: string; nom: string; ville: string; site: string;
  contrat: { id: string; formule: string } | null;
  machines: Machine[];
  prochaine_visite: { planif_id: string; date: string; creneau: string; tech_prenom: string; statut: string } | null;
  pannes_12m?: number; paye_12m_ht?: number;
};

// 5 000+ clients : chargés une fois côté serveur, jamais envoyés en bloc au navigateur.
let cache: { liste: Client[]; parRef: Map<string, Client>; index: string[] } | null = null;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function charger() {
  if (cache) return cache;
  let liste: Client[] = [];
  try { liste = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "clients.json"), "utf8")); } catch { liste = []; }
  cache = { liste, parRef: new Map(liste.map((c) => [c.ref, c])), index: liste.map((c) => norm(`${c.nom} ${c.ville} ${c.ref}`)) };
  return cache;
}

export function chercher(q: string, n = 8) {
  const { liste, index } = charger();
  const t = norm(q.trim());
  if (t.length < 2) return [];
  const mots = t.split(/\s+/);
  const res: { c: Client; score: number }[] = [];
  for (let i = 0; i < liste.length; i++) {
    if (!mots.every((m) => index[i].includes(m))) continue;
    const nom = norm(liste[i].nom);
    res.push({ c: liste[i], score: nom.startsWith(t) ? 0 : nom.includes(t) ? 1 : 2 });
  }
  return res.sort((a, b) => a.score - b.score || a.c.nom.localeCompare(b.c.nom)).slice(0, n).map((x) => x.c);
}

export const parRef = (ref: string) => charger().parRef.get(ref);
