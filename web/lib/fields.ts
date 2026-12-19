// Libellés français et formats des colonnes des lignes « À traiter en premier ».
import { eur, nb } from "./format";

type Kind = "eur" | "date" | "pct" | "bool" | "code" | "min" | "jours" | "num" | "text" | "site" | "long";
type Spec = { label: string; kind: Kind; hideZero?: boolean; boolText?: [string, string] };

const F: Record<string, Spec> = {
  id: { label: "Visit no.", kind: "code" },
  facture: { label: "Invoice", kind: "code" },
  intervention: { label: "Intervention", kind: "code" },
  contrat: { label: "Contract", kind: "code" },
  client: { label: "Customer", kind: "code" },
  ref: { label: "Part", kind: "code" },
  numero_serie: { label: "Serial no.", kind: "code" },
  site: { label: "Site", kind: "site" },
  agence: { label: "Site", kind: "site" },
  formule: { label: "Plan", kind: "text" },
  tech: { label: "Tech.", kind: "code" },
  minutes: { label: "On site", kind: "min" },
  pieces_eur: { label: "Parts", kind: "eur", hideZero: true },
  deadline: { label: "Invoice before", kind: "date" },
  compte_rendu: { label: "Report", kind: "long" },
  revisites_12m: { label: "Return visits in 12 months", kind: "num" },
  idf: { label: "of which Paris", kind: "num" },
  lyon: { label: "of which Lyon", kind: "num" },
  prix_achat: { label: "Purchase price", kind: "eur" },
  dans_kit_2019: { label: "Kit 2019", kind: "bool", boolText: ["in the kit", "not in the kit"] },
  retenu_kit_2027: { label: "Kit 2027", kind: "bool", boolText: ["to add", "not kept"] },
  nb_equipements: { label: "Machines", kind: "num" },
  echeance: { label: "Due date", kind: "date" },
  envoyer_avant: { label: "Send proposal before", kind: "date" },
  fabricant: { label: "Manufacturer", kind: "text" },
  modele: { label: "Model", kind: "code" },
  mise_en_service: { label: "Commissioned", kind: "date" },
  date_remplacement: { label: "Part replaced on", kind: "date" },
  limite: { label: "Claim before", kind: "date" },
  expiree: { label: "Deadline", kind: "bool", boolText: ["passed (lost)", "still claimable"] },
  taux_manque_pct: { label: "Missed calls", kind: "pct" },
  nb_factures: { label: "Open invoices", kind: "num" },
  retard_max_j: { label: "Max delay", kind: "jours" },
  jamais_relancees: { label: "Never chased", kind: "num" },
  chaine: { label: "Chain", kind: "bool", boolText: ["yes", "no"] },
  nb_comptes: { label: "CRM accounts", kind: "num" },
  pannes_12m: { label: "Breakdowns in 12 months", kind: "num" },
  paye_depannages_12m: { label: "Paid in call-outs (12 months)", kind: "eur" },
  essentiel: { label: "Essentiel", kind: "eur" },
  premium: { label: "Premium", kind: "eur" },
  gagnant_client: { label: "Customer saves", kind: "bool", boolText: ["yes", "no"] },
  tco2: { label: "Total", kind: "num" },
  fluides: { label: "Refrigerants", kind: "text" },
  jamais_controle: { label: "Never checked", kind: "num" },
  charge_imputee: { label: "Charges recorded", kind: "num", hideZero: true },
  date: { label: "Date", kind: "date" },
  facture_ht: { label: "Invoiced", kind: "eur" },
  attendu_ht: { label: "Due (2026 rates)", kind: "eur" },
  devis: { label: "Quote", kind: "code" },
  objet: { label: "Subject", kind: "text" },
  demande_le: { label: "Requested on", kind: "date" },
  attente_jours: { label: "Wait", kind: "jours" },
  du_ttc: { label: "Due (incl. VAT)", kind: "eur" },
  encours_autorise: { label: "Authorised credit (EBP)", kind: "eur" },
  factures_ouvertes: { label: "Open invoices", kind: "num" },
  plus_ancienne_echeance: { label: "Oldest due date", kind: "date" },
  visites_90j: { label: "Serviced since (90 d)", kind: "num" },
  redige_par: { label: "Writer", kind: "text" },
  nom: { label: "Customer", kind: "text" },
  payee: { label: "Paid", kind: "bool", boolText: ["yes — to refund", "no — to cancel"] },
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
      case "jours": value = `${nb(Number(v))} d`; break;
      case "num": value = typeof v === "number" ? (Number.isInteger(v) ? nb(v) : v.toLocaleString("en-GB", { maximumFractionDigits: 1 })) : String(v); if (k === "tco2") value += " t CO₂e"; break;
      case "site": value = v === "IDF" || v === "Gennevilliers" ? "Paris" : v === "LY" || v === "Vénissieux" ? "Lyon" : String(v); break;
      case "bool": {
        const b = v === true || v === "True" || v === "true";
        value = (s.boolText ?? ["yes", "no"])[b ? 0 : 1];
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
  ftf_idf_pct: ["First-time fix — Paris", "pct"],
  ftf_lyon_pct: ["First-time fix — Lyon", "pct"],
  revisite_ratio_idf_pct: ["Return visits / breakdowns — Paris", "pct"],
  revisite_ratio_lyon_pct: ["Return visits / breakdowns — Lyon", "pct"],
  cout_revisite_eur: ["Cost of a return visit", "eur"],
  taux_horaire_charge: ["Loaded hourly cost", "eur"],
  taux_manque_sav_pct: ["Missed service calls", "pct"],
  taux_manque_lundi_8_10_pct: ["Missed Monday 8–10 am", "pct"],
  part_suivi_intervention_pct: ["\"When is he coming?\" calls", "pct"],
  motif_non_saisi_pct: ["Call reason not logged", "pct"],
  heures_absorbables_an: ["Hours absorbable / yr", "num"],
  etp_liberes: ["Positions freed (FTE)", "num"],
  dso_jours: ["DSO", "jours"],
  delai_paiement_median_j: ["Median payment delay", "jours"],
  encours_ouvert_ttc: ["Open balance incl. VAT", "eurk"],
  echu_ttc: ["Overdue incl. VAT", "eurk"],
  petites_jamais_relancees_n: ["Small invoices never chased", "num"],
  petites_jamais_relancees_eur: ["… for a total of", "eurk"],
  prospects: ["Customers to approach", "num"],
  gagnants_client: ["Where the customer saves", "num"],
  confort_moyen_eur: ["Average Confort contract", "eur"],
  paye_moyen_eur: ["Paid in call-outs (avg.)", "eur"],
  soumises_hors_contrat: ["Machines subject, no contract", "num"],
  en_retard_hors_contrat: ["… overdue for a check", "num"],
  soumises_sous_contrat: ["Subject, under contract", "num"],
  en_retard_sous_contrat: ["… overdue (our fault)", "num"],
  jamais_controlees: ["Never checked", "num"],
  charges_imputees: ["Lyon charges recorded", "num"],
  lyon_charge_manquante_pct: ["Missing charges in Lyon", "pct"],
  jamais_relancees_n: ["Overdue invoices never chased", "num"],
  jamais_relancees_eur: ["… for a total of", "eurk"],
  chaines_echu_eur: ["Overdue at chains", "eurk"],
  echu_idf_eur: ["Overdue Paris", "eurk"],
  echu_lyon_eur: ["Overdue Lyon", "eurk"],
  kit_2027_cout_eur: ["2027 kit cost (62 vans)", "eur"],
  kit_2027_revisites_evitees_12m: ["Return visits avoided / yr", "num"],
  kit_2027_gain_annuel_eur: ["Annual gain of the 2027 kit", "eur"],
  nb_camions: ["Vans", "num"],
  stock_kit_dormant_eur: ["Dormant 2019 kit stock", "eur"],
  part_hors_kit_pct: ["Missing parts outside 2019 kit", "pct"],
  attente_moyenne_s: ["Average phone wait", "sec"],
  notes_eta_12m: ["\"When is the tech coming\" notes (12 mo)", "num"],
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
        : typeof v === "number" ? n.toLocaleString("en-GB", { maximumFractionDigits: 1 }) : String(v);
      return { key: k, label, value };
    });
}
