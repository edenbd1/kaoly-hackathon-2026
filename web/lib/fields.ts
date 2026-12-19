// Libellés français et formats des colonnes des lignes « À traiter en premier ».
import { eur, nb } from "./format";

type Kind = "eur" | "date" | "pct" | "bool" | "code" | "min" | "jours" | "num" | "text" | "site" | "long";
type Spec = { label: string; kind: Kind; hideZero?: boolean; boolText?: [string, string] };

const F: Record<string, Spec> = {
  id: { label: "N° visite", kind: "code" },
  facture: { label: "Facture", kind: "code" },
  intervention: { label: "Intervention", kind: "code" },
  contrat: { label: "Contrat", kind: "code" },
  client: { label: "Client", kind: "code" },
  ref: { label: "Pièce", kind: "code" },
  numero_serie: { label: "N° série", kind: "code" },
  site: { label: "Site", kind: "site" },
  agence: { label: "Site", kind: "site" },
  formule: { label: "Formule", kind: "text" },
  tech: { label: "Tech.", kind: "code" },
  minutes: { label: "Sur site", kind: "min" },
  pieces_eur: { label: "Pièces", kind: "eur", hideZero: true },
  deadline: { label: "Facturer avant le", kind: "date" },
  compte_rendu: { label: "Compte rendu", kind: "long" },
  revisites_12m: { label: "Retours sur 12 mois", kind: "num" },
  idf: { label: "dont Paris", kind: "num" },
  lyon: { label: "dont Lyon", kind: "num" },
  prix_achat: { label: "Prix d'achat", kind: "eur" },
  dans_kit_2019: { label: "Kit 2019", kind: "bool", boolText: ["dans le kit", "absent du kit"] },
  retenu_kit_2027: { label: "Kit 2027", kind: "bool", boolText: ["à ajouter", "non retenu"] },
  nb_equipements: { label: "Machines", kind: "num" },
  echeance: { label: "Échéance", kind: "date" },
  envoyer_avant: { label: "Proposition à envoyer avant", kind: "date" },
  fabricant: { label: "Fabricant", kind: "text" },
  modele: { label: "Modèle", kind: "code" },
  mise_en_service: { label: "Mise en service", kind: "date" },
  date_remplacement: { label: "Pièce changée le", kind: "date" },
  limite: { label: "Réclamer avant le", kind: "date" },
  expiree: { label: "Délai", kind: "bool", boolText: ["dépassé (perdu)", "encore réclamable"] },
  taux_manque_pct: { label: "Appels manqués", kind: "pct" },
  nb_factures: { label: "Factures ouvertes", kind: "num" },
  retard_max_j: { label: "Retard max", kind: "jours" },
  jamais_relancees: { label: "Jamais relancées", kind: "num" },
  chaine: { label: "Chaîne", kind: "bool", boolText: ["oui", "non"] },
  nb_comptes: { label: "Comptes CRM", kind: "num" },
  pannes_12m: { label: "Pannes sur 12 mois", kind: "num" },
  paye_depannages_12m: { label: "Payé en dépannages (12 mois)", kind: "eur" },
  essentiel: { label: "Essentiel", kind: "eur" },
  premium: { label: "Premium", kind: "eur" },
  gagnant_client: { label: "Le client y gagne", kind: "bool", boolText: ["oui", "non"] },
  tco2: { label: "Total", kind: "num" },
  fluides: { label: "Fluides", kind: "text" },
  jamais_controle: { label: "Jamais contrôlées", kind: "num" },
  charge_imputee: { label: "Charges imputées", kind: "num", hideZero: true },
  date: { label: "Date", kind: "date" },
  facture_ht: { label: "Facturé", kind: "eur" },
  attendu_ht: { label: "Dû (grille 2026)", kind: "eur" },
  devis: { label: "Devis", kind: "code" },
  objet: { label: "Objet", kind: "text" },
  demande_le: { label: "Demandé le", kind: "date" },
  attente_jours: { label: "Attente", kind: "jours" },
  du_ttc: { label: "Dû (TTC)", kind: "eur" },
  encours_autorise: { label: "Encours autorisé (EBP)", kind: "eur" },
  factures_ouvertes: { label: "Factures ouvertes", kind: "num" },
  plus_ancienne_echeance: { label: "Plus ancienne échéance", kind: "date" },
  visites_90j: { label: "Dépannés depuis (90 j)", kind: "num" },
  redige_par: { label: "Rédacteur", kind: "text" },
  nom: { label: "Client", kind: "text" },
  payee: { label: "Payée", kind: "bool", boolText: ["oui — à rembourser", "non — à annuler"] },
};

const dmy = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
};

export type Field = { key: string; label: string; value: string; kind: Kind; tone?: "ok" | "warn" };

export function itemFields(item: Record<string, unknown>): Field[] {
  const out: Field[] = [];
  for (const [k, v] of Object.entries(item)) {
    if (k === "label" || k === "eur" || k === "a_verifier" || v === null || v === undefined || v === "" || typeof v === "object") continue;
    const s: Spec = F[k] ?? { label: k.replace(/_/g, " "), kind: typeof v === "number" ? "num" : typeof v === "boolean" ? "bool" : "text" };
    if (s.hideZero && (v === 0 || v === "0")) continue;
    let value: string;
    let tone: Field["tone"];
    switch (s.kind) {
      case "eur": value = eur(Number(v), Number.isInteger(Number(v)) ? 0 : 2); break;
      case "date": value = dmy(String(v)); break;
      case "pct": value = `${String(v).replace(".", ",")} %`; break;
      case "min": value = `${v} min`; break;
      case "jours": value = `${nb(Number(v))} j`; break;
      case "num": value = typeof v === "number" ? (Number.isInteger(v) ? nb(v) : v.toLocaleString("fr-FR", { maximumFractionDigits: 1 })) : String(v); if (k === "tco2") value += " t CO₂e"; break;
      case "site": value = v === "IDF" || v === "Gennevilliers" ? "Paris" : v === "LY" || v === "Vénissieux" ? "Lyon" : String(v); break;
      case "bool": {
        const b = v === true || v === "True" || v === "true";
        value = (s.boolText ?? ["oui", "non"])[b ? 0 : 1];
        if (k === "expiree") tone = b ? "warn" : "ok";
        if (k === "retenu_kit_2027" && b) tone = "ok";
        if (k === "gagnant_client" && b) tone = "ok";
        break;
      }
      default: value = String(v);
    }
    out.push({ key: k, label: s.label, value, kind: s.kind, tone });
  }
  return out;
}

// Indicateurs (« extra ») affichés en pastilles sous chaque fuite.
const X: Record<string, [string, Kind | "eurk" | "sec"]> = {
  ftf_idf_pct: ["Résolu au 1er passage — Paris", "pct"],
  ftf_lyon_pct: ["Résolu au 1er passage — Lyon", "pct"],
  revisite_ratio_idf_pct: ["Retours / pannes — Paris", "pct"],
  revisite_ratio_lyon_pct: ["Retours / pannes — Lyon", "pct"],
  cout_revisite_eur: ["Coût d'un retour", "eur"],
  taux_horaire_charge: ["Coût horaire chargé", "eur"],
  taux_manque_sav_pct: ["Appels SAV manqués", "pct"],
  taux_manque_lundi_8_10_pct: ["Manqués lundi 8h-10h", "pct"],
  part_suivi_intervention_pct: ["Appels « il arrive quand ? »", "pct"],
  motif_non_saisi_pct: ["Motif d'appel non saisi", "pct"],
  heures_absorbables_an: ["Heures absorbables / an", "num"],
  etp_liberes: ["Postes libérés (ETP)", "num"],
  dso_jours: ["DSO", "jours"],
  delai_paiement_median_j: ["Délai de paiement médian", "jours"],
  encours_ouvert_ttc: ["Encours ouvert TTC", "eurk"],
  echu_ttc: ["Échu TTC", "eurk"],
  petites_jamais_relancees_n: ["Petites factures jamais relancées", "num"],
  petites_jamais_relancees_eur: ["… pour un total de", "eurk"],
  prospects: ["Clients à démarcher", "num"],
  gagnants_client: ["Dont le client y gagne", "num"],
  confort_moyen_eur: ["Contrat Confort moyen", "eur"],
  paye_moyen_eur: ["Payé en dépannages (moy.)", "eur"],
  soumises_hors_contrat: ["Machines soumises hors contrat", "num"],
  en_retard_hors_contrat: ["… en retard de contrôle", "num"],
  soumises_sous_contrat: ["Soumises sous contrat", "num"],
  en_retard_sous_contrat: ["… en retard (c'est nous)", "num"],
  jamais_controlees: ["Jamais contrôlées", "num"],
  charges_imputees: ["Charges Lyon imputées", "num"],
  lyon_charge_manquante_pct: ["Charges manquantes à Lyon", "pct"],
  jamais_relancees_n: ["Factures échues jamais relancées", "num"],
  jamais_relancees_eur: ["… pour un total de", "eurk"],
  chaines_echu_eur: ["Échu chez les chaînes", "eurk"],
  echu_idf_eur: ["Échu Paris", "eurk"],
  echu_lyon_eur: ["Échu Lyon", "eurk"],
  kit_2027_cout_eur: ["Coût du kit 2027 (62 camions)", "eur"],
  kit_2027_revisites_evitees_12m: ["Retours évités / an", "num"],
  kit_2027_gain_annuel_eur: ["Gain annuel du kit 2027", "eur"],
  nb_camions: ["Camions", "num"],
  stock_kit_dormant_eur: ["Stock kit 2019 dormant", "eur"],
  part_hors_kit_pct: ["Pièces manquantes hors kit 2019", "pct"],
  attente_moyenne_s: ["Attente moyenne au téléphone", "sec"],
  notes_eta_12m: ["Notes « quand arrive le tech » (12 mois)", "num"],
};

export function extraFields(extra: Record<string, unknown> | undefined): { key: string; label: string; value: string }[] {
  return Object.entries(extra ?? {})
    .filter(([, v]) => typeof v === "number" || typeof v === "string")
    .map(([k, v]) => {
      const [label, kind] = X[k] ?? [k.replace(/_/g, " "), "num"];
      const n = Number(v);
      const value =
        kind === "pct" ? `${String(v).replace(".", ",")} %`
        : kind === "eur" ? eur(n)
        : kind === "eurk" ? (n >= 1e6 ? `${(n / 1e6).toFixed(2).replace(".", ",")} M€` : `${nb(Math.round(n / 1000))} k€`)
        : kind === "jours" ? `${nb(n)} j`
        : kind === "sec" ? `${nb(n)} s`
        : typeof v === "number" ? n.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : String(v);
      return { key: k, label, value };
    });
}
