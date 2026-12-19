// Temps humain par document, repris des entretiens Kaoly (data/context-en/entretiens/).
// Ce sont les chiffres déclarés par les salariés (non chronométrés), utilisés pour estimer
// le temps économisé quand l'agent prépare le document à leur place.
export const MINUTES_PAR_DOCUMENT: Record<string, { minutes: number; source: string }> = {
  // 10_acheteuse_garanties : « remplir une réclamation Glacéo / Vulcane (PDF) — 20 min par réclamation »
  garantie: { minutes: 20, source: "Acheteuse garanties : 20 min par réclamation PDF" },
  // 13_adv_devis : « rédiger un devis de remplacement simple — 30 min »
  renouvellement: { minutes: 30, source: "ADV devis : 30 min par proposition" },
  // 12_commercial_terrain : « préparer un devis avec l'ADV — 30 min »
  proposition_contrat: { minutes: 30, source: "Commercial terrain : 30 min par devis" },
  proposition_controle_fgas: { minutes: 30, source: "ADV devis : 30 min par proposition" },
  // 11_chargee_recouvrement : « relancer par e-mail, une facture à la fois — 3 h par jour » → ~5 min par relance
  relance_paiement: { minutes: 5, source: "Chargée de recouvrement : 3 h/jour de relances une par une (≈ 5 min chacune)" },
  // Aucun entretien ne chiffre l'émission d'une facture (l'assistante facturation n'a pas été interrogée) : estimation.
  facture: { minutes: 4, source: "Estimation (aucun chiffre dans les entretiens)" },
  // 11_chargee_recouvrement : « traiter un litige "je suis sous contrat" — 30 min par litige »
  avoir: { minutes: 30, source: "Chargée de recouvrement : 30 min par litige" },
  // Pas de chiffre dans les entretiens : estimation prudente, signalée comme telle.
  kit_van: { minutes: 10, source: "Estimation (aucun chiffre dans les entretiens)" },
  autre: { minutes: 5, source: "Estimation (aucun chiffre dans les entretiens)" },
};

export const minutesPour = (kind: string) => MINUTES_PAR_DOCUMENT[kind] ?? MINUTES_PAR_DOCUMENT.autre;
