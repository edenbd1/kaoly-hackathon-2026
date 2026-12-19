// Modèle économique de l'offre Kaoly × Brévane. Fonctions pures, toutes les hypothèses sont des paramètres
// affichés à l'écran. Les montants d'entrée viennent de brain.json (pipeline), jamais saisis à la main.

export const TARIF = {
  installation: 0,
  moisOmbre: 1, // 30 jours gratuits en mode « ombre » : brouillons seulement, on mesure les € récupérés
  successFee: 0.15, // 15 % des montants effectivement encaissés grâce à l'outil
  moisSuccessFee: 6,
  forfaitMensuel: 1200, // ensuite, résiliable chaque mois
} as const;

export type Entrees = {
  perteAnnuelle: number; // catégorie « perte » : factures oubliées + renouvellements + garanties (€/an)
  echu: number; // catégorie « cash » : factures échues non encaissées (une fois, TTC)
  facturesOublieesAn: number; facturesOublieesNow: number;
  garantiesAn: number; garantiesNow: number;
  renouvellementsAn: number; renouvellementsNow: number;
  delaiPaiementJ: number;
};

export type Hyp = { recup: number; partEchu: number };

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function honoraires(mois: number, encaisse: number) {
  if (mois <= TARIF.moisOmbre) return 0;
  if (mois <= TARIF.moisOmbre + TARIF.moisSuccessFee) return encaisse * TARIF.successFee;
  return TARIF.forfaitMensuel;
}

/** Année 1 (démarrage janvier 2027), mois par mois. */
export function anneeUn(e: Entrees, h: Hyp) {
  const lignes = MOIS.map((nom, i) => {
    const m = i + 1;
    const recurrent = (h.recup * e.perteAnnuelle) / 12;
    const echu = m <= 6 ? (h.partEchu * e.echu) / 6 : 0;
    const encaisse = recurrent + echu;
    const fee = honoraires(m, encaisse);
    return { mois: `${nom} 2027`, recurrent, echu, encaisse, fee, net: encaisse - fee };
  });
  const tot = (k: "recurrent" | "echu" | "encaisse" | "fee" | "net") => lignes.reduce((s, l) => s + l[k], 0);
  let cumul = 0;
  const payback = lignes.findIndex((l) => (cumul += l.net) > 0) + 1;
  return {
    lignes,
    recurrent: tot("recurrent"), echu: tot("echu"), encaisse: tot("encaisse"), fee: tot("fee"), net: tot("net"),
    payback, multiple: tot("fee") > 0 ? tot("net") / tot("fee") : Infinity,
  };
}

/** Vue administrateur : trésorerie du 1er semestre 2027 (exigence du tribunal), TTC, par source. */
export function semestreUn(e: Entrees, h: Hyp) {
  const lag = Math.max(1, Math.round(e.delaiPaiementJ / 30)); // délai de paiement médian observé → mois de décalage
  const z = () => Array(6).fill(0) as number[];
  const put = (arr: number[], m: number, v: number) => { if (m >= 0 && m < 6) arr[m] += v; };
  const TTC = 1.2;

  const rattrapage = z(); put(rattrapage, lag, h.recup * e.facturesOublieesNow * TTC);
  const courant = z(); for (let m = 0; m < 6; m++) put(courant, m + lag, (h.recup * e.facturesOublieesAn * TTC) / 12);
  const relances = z(); for (let m = 0; m < 6; m++) put(relances, m, (h.partEchu * e.echu) / 6);
  const garanties = z(); put(garanties, 1, h.recup * e.garantiesNow); for (let m = 1; m < 6; m++) put(garanties, m, (h.recup * e.garantiesAn) / 12);
  const renouv = z(); for (let m = 0; m < 3; m++) put(renouv, m + lag, (h.recup * e.renouvellementsNow * TTC) / 3);
  for (let m = 3; m < 6; m++) put(renouv, m + lag, (h.recup * e.renouvellementsAn * TTC) / 12);

  const sources = [
    { libelle: "Factures oubliées encore facturables (rattrapage)", hyp: `facturées en janvier, payées à M+${lag} (délai médian ${e.delaiPaiementJ} j)`, v: rattrapage },
    { libelle: "Interventions facturées le jour même au lieu d'être perdues", hyp: `flux mensuel, payé à M+${lag}`, v: courant },
    { libelle: "Relances de l'échu (jamais relancé aujourd'hui)", hyp: "part de l'échu encaissée, étalée sur 6 mois", v: relances },
    { libelle: "Avoirs garantie fabricant", hyp: "réclamés sous 60 jours, avoir reçu à M+1 (moins à payer aux fournisseurs)", v: garanties },
    { libelle: "Contrats renouvelés à temps", hyp: `facturés à la signature, payés à M+${lag}`, v: renouv },
  ];
  const brut = z().map((_, m) => sources.reduce((s, x) => s + x.v[m], 0));
  const fee = brut.map((b, m) => -honoraires(m + 1, b));
  const net = brut.map((b, m) => b + fee[m]);
  return { mois: MOIS.slice(0, 6).map((m) => `${m} 2027`), sources, brut, fee, net, totalNet: net.reduce((s, x) => s + x, 0), lag };
}
