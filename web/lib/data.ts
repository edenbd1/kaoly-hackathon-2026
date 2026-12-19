import "server-only";
import tourneeJson from "@/data/tournee.json";
import catalogueJson from "@/data/catalogue.json";
import brainJson from "@/data/brain.json";
import fs from "node:fs";
import path from "node:path";
import type { Brain, Job, Meta, Piece, Tech, Tournee } from "./types";

export const tournee = tourneeJson as unknown as Tournee;
export const catalogue = catalogueJson as unknown as Piece[];
export const catalogueByRef = new Map(catalogue.map((p) => [p.ref, p]));

export function getBrain(): Brain {
  const b = brainJson as unknown as Brain;
  const leaks = [...(b.leaks ?? [])].sort((a, z) => z.annual_eur - a.annual_eur);
  const totals = b.totals ?? {
    annual_eur: leaks.reduce((s, l) => s + (l.annual_eur || 0), 0),
    recoverable_now_eur: leaks.reduce((s, l) => s + (l.now_eur || 0), 0),
  };
  return { ...b, leaks, totals };
}

export function getTech(matricule: string): Tech | undefined {
  return tournee.techs.find((t) => t.matricule === matricule);
}

export function findJob(planifId: string): { job: Job; tech: Tech } | undefined {
  for (const tech of tournee.techs)
    for (const jobs of Object.values(tech.days))
      for (const job of jobs) if (job.planif_id === planifId) return { job, tech };
  return undefined;
}

/** Comptages et validation écrits par le pipeline (web/data/meta.json) ; vide si absent. */
export function getMeta(): Meta {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "meta.json"), "utf8")) as Meta;
  } catch {
    return {};
  }
}
