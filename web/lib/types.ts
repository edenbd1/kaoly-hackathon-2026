export type Piece = { ref: string; libelle: string; famille: string; marque: string; prix_achat_ht: number; prix_vente_ht: number };

export type Job = {
  planif_id: string; date: string; creneau: string; statut: string; type: string; priorite: string; agence: string;
  client: { ref: string; nom: string; adresse?: string; ville?: string };
  equip: { id: string; type?: string | null; marque?: string | null; modele?: string | null; localisation?: string | null; age_ans?: number | null; fluide?: string | null; charge_kg?: number | null; tco2?: number | null; dernier_controle?: string | null; controle_du?: boolean; controle_rappel?: string | null };
  contrat: { id?: string | null; formule?: string | null; regle_facturation: string };
  garantie: { sous_garantie: boolean; jusqu_au?: string | null; fabricant?: string | null; rappel?: string | null };
  pieces_probables: { ref: string; libelle: string; prix_vente_ht?: number; dans_van: number }[];
  historique: { date: string; type: string; resultat: string; compte_rendu: string; tech?: string; symptome?: string }[];
  piece_attendue?: string | null; intervention_origine?: string | null; notes?: string | null;
  brief?: Brief;
};

export type Brief = {
  alertes?: { niveau: "rouge" | "orange" | "info" | string; texte: string }[];
  a_charger?: { ref: string; libelle: string; source: string; qte_magasin?: number }[];
  autres_machines?: { id: string; type?: string; raison?: string }[];
  impayes_client_eur?: number;
  contrat_echu?: boolean;
};

export type Tech = { matricule: string; prenom: string; nom: string; initiales?: string; site: string; poste?: string; statut_jours?: Record<string, string>; days: Record<string, Job[]> };
export type Tournee = { export_date: string; genere_le: string; sources: string[]; alertes: unknown[]; techs: Tech[]; brief_stats?: Record<string, number> };

export type LeakItem = { label: string; eur: number; [k: string]: unknown };
export type Leak = {
  id: string; title: string; owner: string; annual_eur: number; now_eur: number; count: number;
  said?: { who: string; quote: string }; data_says: string; method: string; action_label: string; draft_kind: string;
  category?: string; items: LeakItem[]; extra?: Record<string, unknown>; sources?: string[];
};
export type Category = { label: string; annual_eur: number; now_eur: number; one_shot?: boolean };
export type Meta = { row_counts?: Record<string, number>; validation?: { n: number; median: number; exact_pct: number; exact_idf?: number; exact_ly?: number; definition?: string; ecarts?: Ecart[] } };
export type Ecart = { id: string; site?: string; client?: string; type?: string; formule?: string; facture_ht: number; attendu_ht: number; ecart: number; [k: string]: unknown };
export type Brain = { generated_at?: string; export_date?: string; objectif_tribunal_eur?: number; categories?: Record<string, Category>; totals?: { annual_eur: number; recoverable_now_eur: number }; leaks: Leak[]; [k: string]: unknown };
