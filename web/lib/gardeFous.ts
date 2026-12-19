// Matrice des permissions des agents. Aucun agent n'envoie quoi que ce soit : il prépare un brouillon
// qu'un salarié Brévane relit, modifie et envoie lui-même depuis ses outils habituels.
export const AGENTS: { agent: string; kinds: string[]; documents: string; lit: string }[] = [
  { agent: "Agent facturation", kinds: ["facture", "avoir"], documents: "Factures oubliées ou complémentaires, avoirs pour clients sous contrat facturés à tort", lit: "interventions, factures, contrats" },
  { agent: "Agent recouvrement", kinds: ["relance_paiement"], documents: "Relances de paiement", lit: "factures échues, relances passées" },
  { agent: "Agent garanties", kinds: ["garantie"], documents: "Demandes de prise en garantie fabricant", lit: "pièces posées, parc machines" },
  { agent: "Agent commercial", kinds: ["renouvellement", "proposition_contrat", "proposition_controle_fgas"], documents: "Propositions de renouvellement, de contrat, de contrôle F-gas ; devis en attente", lit: "contrats, parc, historique de pannes" },
  { agent: "Agent magasin", kinds: ["kit_van"], documents: "Note interne : pièces à ajouter au camion", lit: "retours, stock camions, catalogue" },
  { agent: "Agent service client", kinds: ["autre"], documents: "Note interne", lit: "appels Aircall" },
  { agent: "Assistant terrain (dictée)", kinds: ["rapport"], documents: "Bon d'intervention, SMS client, facture pré-calculée", lit: "visite planifiée, contrat, catalogue" },
];

export const agentPour = (kind: string, devis = false) =>
  devis ? "Agent commercial" : AGENTS.find((a) => a.kinds.includes(kind))?.agent ?? "Agent service client";
