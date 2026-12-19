import type { Job, Piece } from "./types";

// Grille tarifaire 2026 (documents/grille_tarifaire_2026.md) + conditions_contrats_2026.md
export const RATES = {
  IDF: { deplacement: 79, heure: 92, controle: 145 },
  LY: { deplacement: 69, heure: 86, controle: 135 },
} as const;

// Consommables non couverts par les garanties fabricant (documents/garanties_fabricants.md)
const CONSOMMABLES = new Set(["FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO"]);

export type Ligne = { libelle: string; quantite: number; pu_ht: number; total_ht: number; note?: string };
export type Facture = {
  site: "IDF" | "LY"; formule: string; lignes: Ligne[]; total_ht: number; tva: number; total_ttc: number;
  regle: string; inconnues: string[];
  garantie: { a_reclamer: boolean; fabricant?: string | null; pieces: { ref: string; avoir_estime_ht: number }[]; date_limite?: string };
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function mainOeuvre(minutes: number, heure: number) {
  const demiHeures = Math.max(2, Math.ceil(Math.max(minutes, 1) / 30));
  return { heures: demiHeures / 2, montant: (demiHeures * heure) / 2 };
}

export function calculerFacture(
  job: Job,
  rapport: { duree_min: number; pieces: { ref: string; quantite: number }[]; client_absent?: boolean },
  catalogue: Map<string, Piece>,
  today = new Date(),
): Facture {
  const site = job.agence === "Vénissieux" ? "LY" : "IDF";
  const R = RATES[site];
  const raw = job.contrat?.formule || "";
  const f = ["Essentiel", "Confort", "Premium"].includes(raw) ? raw : "";
  const formule = f || "Hors contrat";
  const lignes: Ligne[] = [];
  const inconnues: string[] = [];
  const add = (libelle: string, quantite: number, pu: number, facturable: boolean, note?: string) =>
    lignes.push({ libelle, quantite, pu_ht: r2(pu), total_ht: facturable ? r2(quantite * pu) : 0, note: facturable ? note : note ?? `inclus ${formule}` });

  const t = job.type;
  if (rapport.client_absent) {
    add("Déplacement (client absent)", 1, R.deplacement, !f, f ? "client sous contrat : rien à facturer" : undefined);
  } else if (t === "controle_etancheite") {
    add("Contrôle d'étanchéité réglementaire (forfait)", 1, R.controle, !f);
  } else if (t === "preventive" || t === "installation") {
    add("Visite préventive contractuelle", 1, 0, false);
  } else {
    const isRetour = t === "revisite";
    if (isRetour) add("Déplacement (retour)", 1, R.deplacement, false, "jamais refacturé sur un retour");
    else add("Déplacement", 1, R.deplacement, !f);
    const mo = mainOeuvre(rapport.duree_min || 0, R.heure);
    const moFact = isRetour ? !f : !f || f === "Essentiel";
    add(`Main-d'œuvre (${mo.heures.toString().replace(".", ",")} h, demi-heure entamée)`, mo.heures, R.heure, moFact);
    for (const p of rapport.pieces) {
      const c = catalogue.get(p.ref);
      if (!c) { inconnues.push(p.ref); continue; }
      add(`${c.ref} — ${c.libelle.trim()}`, p.quantite || 1, c.prix_vente_ht, f !== "Premium");
    }
  }
  const total_ht = r2(lignes.reduce((s, l) => s + l.total_ht, 0));
  const tva = r2(total_ht * 0.2);

  const gpieces = job.garantie?.sous_garantie
    ? rapport.pieces
        .filter((p) => catalogue.has(p.ref) && !CONSOMMABLES.has(p.ref.split("-")[0]))
        .map((p) => ({ ref: p.ref, avoir_estime_ht: r2((catalogue.get(p.ref)!.prix_achat_ht) * (p.quantite || 1) + 65) }))
    : [];
  const limite = new Date(today.getTime() + 60 * 86400000).toISOString().slice(0, 10);

  const regle = rapport.client_absent
    ? f ? "Client sous contrat absent : rien à facturer." : "Client hors contrat absent : déplacement facturé."
    : job.contrat?.regle_facturation || "";
  return {
    site, formule, lignes, total_ht, tva, total_ttc: r2(total_ht + tva), regle, inconnues,
    garantie: { a_reclamer: gpieces.length > 0, fabricant: job.garantie?.fabricant, pieces: gpieces, date_limite: gpieces.length ? limite : undefined },
  };
}
