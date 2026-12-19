// Modèle économique de l'offre Kaoly × Brévane. Fonctions pures, toutes les hypothèses sont des paramètres
// affichés à l'écran. Les montants d'entrée viennent de brain.json (pipeline), jamais saisis à la main.

export const TARIF = {
  installation: 0,
  moisOmbre: 1, // 30 jours gratuits en mode « ombre » : brouillons seulement, on mesure les € récupérés
  successFee: 0.15, // 15 % du HT encaissé grâce à l'outil (factures rattrapées, avoirs garantie, contrats renouvelés)
  successFeeRelances: 0.1, // 10 % du HT encaissé sur les relances (créances qui auraient pu finir par être payées)
  moisSuccessFee: 6,
  forfaitMensuel: 1200, // ensuite, résiliable chaque mois
} as const;

export type Entrees = {
  perteAnnuelle: number; // catégorie « perte » : factures oubliées + renouvellements + garanties (€/an)
  echu: number; // catégorie « cash » : factures échues non encaissées (une fois, TTC) — affichage seulement
  echuBase: number; // part de l'échu que l'outil peut plausiblement faire rentrer (TTC) — base des calculs
  echuBaseLibelle: string;
  facturesOublieesAn: number; facturesOublieesNow: number;
  garantiesAn: number; garantiesNow: number;
  renouvellementsAn: number; renouvellementsNow: number;
  delaiPaiementJ: number;
};

export type Hyp = { recup: number; partEchu: number };

/** Base des honoraires, identique partout (offre, note administrateur). */
export const BASE_HONORAIRES = "15 % des pertes récurrentes récupérées (HT) et 10 % des relances payées (HT), du 2e au 7e mois, puis forfait mensuel. Le rattrapage ponctuel n'est pas facturé.";

/** Hypothèses par défaut des curseurs (réglables à l'écran). */
export const HYP_DEFAUT: Hyp = { recup: 0.5, partEchu: 0.25 };

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const HT = (ttc: number) => ttc / 1.2;

/** Honoraires HT d'un mois, à partir du HT encaissé hors relances et du HT encaissé sur relances. */
export function honoraires(mois: number, htAutres: number, htRelances: number) {
  if (mois <= TARIF.moisOmbre) return { autres: 0, relances: 0, forfait: 0 };
  if (mois <= TARIF.moisOmbre + TARIF.moisSuccessFee)
    return { autres: htAutres * TARIF.successFee, relances: htRelances * TARIF.successFeeRelances, forfait: 0 };
  return { autres: 0, relances: 0, forfait: TARIF.forfaitMensuel };
}

/** Année 1 (démarrage janvier 2027), mois par mois. Résultat (récurrent, HT) et trésorerie (relances, une fois) séparés. */
export function anneeUn(e: Entrees, h: Hyp) {
  const lignes = MOIS.map((nom, i) => {
    const m = i + 1;
    const recurrent = (h.recup * e.perteAnnuelle) / 12; // HT, améliore le résultat
    const echuTTC = m <= 6 ? (h.partEchu * e.echuBase) / 6 : 0; // TTC, trésorerie une fois
    const f = honoraires(m, recurrent, HT(echuTTC));
    const feeRec = f.autres + f.forfait; // le forfait est rattaché au récurrent (les relances sont finies à M7)
    const feeEchu = f.relances;
    return { mois: `${nom} 2027`, recurrent, echuTTC, feeRec, feeEchu, fee: feeRec + feeEchu };
  });
  const tot = (k: "recurrent" | "echuTTC" | "feeRec" | "feeEchu" | "fee") => lignes.reduce((s, l) => s + l[k], 0);
  const resultatNet = tot("recurrent") - tot("feeRec");
  let cumul = 0;
  const payback = lignes.findIndex((l) => (cumul += l.recurrent - l.feeRec) > 0) + 1;
  return {
    lignes,
    recurrent: tot("recurrent"), feeRec: tot("feeRec"), resultatNet,
    echuTTC: tot("echuTTC"), feeEchu: tot("feeEchu"), tresorerieNette: tot("echuTTC") - tot("feeEchu"),
    fee: tot("fee"),
    payback, multiple: tot("feeRec") > 0 ? resultatNet / tot("feeRec") : Infinity,
  };
}

/** Vue administrateur : trésorerie du 1er semestre 2027 (demandée par le plan de sauvegarde), TTC, par source. */
export function semestreUn(e: Entrees, h: Hyp) {
  const lag = Math.max(1, Math.round(e.delaiPaiementJ / 30)); // délai de paiement médian observé → mois de décalage
  const z = () => Array(6).fill(0) as number[];
  const put = (arr: number[], m: number, v: number) => { if (m >= 0 && m < 6) arr[m] += v; };
  const TTC = 1.2;

  const rattrapage = z(); put(rattrapage, lag, h.recup * e.facturesOublieesNow * TTC);
  const courant = z(); for (let m = 0; m < 6; m++) put(courant, m + lag, (h.recup * e.facturesOublieesAn * TTC) / 12);
  const relances = z(); for (let m = 0; m < 6; m++) put(relances, m, (h.partEchu * e.echuBase) / 6);
  const garanties = z(); put(garanties, 1, h.recup * e.garantiesNow); for (let m = 1; m < 6; m++) put(garanties, m, (h.recup * e.garantiesAn) / 12);
  const renouv = z(); for (let m = 0; m < 3; m++) put(renouv, m + lag, (h.recup * e.renouvellementsNow * TTC) / 3);
  for (let m = 3; m < 6; m++) put(renouv, m + lag, (h.recup * e.renouvellementsAn * TTC) / 12);

  const sources = [
    { libelle: "Factures oubliées encore facturables (rattrapage)", hyp: `facturées en janvier, payées à M+${lag} (délai médian ${e.delaiPaiementJ} j)`, v: rattrapage, ttc: true, relance: false },
    { libelle: "Interventions facturées le jour même au lieu d'être perdues", hyp: `flux mensuel, payé à M+${lag}`, v: courant, ttc: true, relance: false },
    { libelle: "Relances outillées", hyp: `base : ${e.echuBaseLibelle}, étalée sur 6 mois`, v: relances, ttc: true, relance: true },
    { libelle: "Avoirs garantie fabricant (HT)", hyp: "réclamés sous 60 jours, avoir reçu à M+1 (moins à payer aux fournisseurs)", v: garanties, ttc: false, relance: false },
    { libelle: "Contrats renouvelés à temps", hyp: `facturés à la signature, payés à M+${lag}`, v: renouv, ttc: true, relance: false },
  ];
  const brut = z().map((_, m) => sources.reduce((s, x) => s + x.v[m], 0));
  // Honoraires : exactement ceux de l'offre (anneeUn), mois 1 à 6 — une seule logique de facturation.
  const an1 = anneeUn(e, h);
  const fee = brut.map((_, m) => -an1.lignes[m].fee || 0);
  const net = brut.map((b, m) => b + fee[m]);
  return { mois: MOIS.slice(0, 6).map((m) => `${m} 2027`), sources, brut, fee, net, totalNet: net.reduce((s, x) => s + x, 0), lag };
}
