// Matrice des permissions des agents. Aucun agent n'envoie quoi que ce soit : il prépare un brouillon
// qu'un salarié Brévane relit, modifie et envoie lui-même depuis ses outils habituels.
export const AGENTS: { agent: string; kinds: string[]; documents: string; lit: string }[] = [
  { agent: "Billing agent", kinds: ["facture", "avoir"], documents: "Forgotten or additional invoices, credit notes for contract customers billed in error", lit: "jobs, invoices, contracts" },
  { agent: "Collections agent", kinds: ["relance_paiement"], documents: "Payment reminders", lit: "overdue invoices, past reminders" },
  { agent: "Warranty agent", kinds: ["garantie"], documents: "Manufacturer warranty claims", lit: "parts fitted, installed equipment" },
  { agent: "Sales agent", kinds: ["renouvellement", "proposition_contrat", "proposition_controle_fgas"], documents: "Renewal, contract and F-gas inspection proposals; pending quotes", lit: "contracts, equipment, fault history" },
  { agent: "Stores agent", kinds: ["kit_van"], documents: "Internal note: parts to add to the van", lit: "returns, van stock, catalogue" },
  { agent: "Customer service agent", kinds: ["autre"], documents: "Internal note", lit: "Aircall calls" },
  { agent: "Field close-out (no AI)", kinds: ["rapport"], documents: "Job sheet, customer SMS, calculated invoice", lit: "scheduled visit, contract, catalogue" },
];

export const agentPour = (kind: string, devis = false) =>
  devis ? "Sales agent" : AGENTS.find((a) => a.kinds.includes(kind))?.agent ?? "Customer service agent";
