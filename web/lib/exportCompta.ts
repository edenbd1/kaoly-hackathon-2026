// Export de la facture préparée au format d'import des outils existants : Sage 100 (Paris) et EBP (Lyon).
// Colonnes identiques aux exports fournis (finance/factures_idf_sage.csv, finance/factures_lyon_ebp.csv) :
// on se branche sur les outils en place, pas de nouvel ERP.

type Facture = { site: "IDF" | "LY"; total_ht: number; tva: number; total_ttc: number };

const frNum = (n: number) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true }).format(n).replace(/\u202f|\u00a0/g, " ");
const dmy = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

export function csvCompta(f: Facture, clientRef: string, refVisite: string, date = new Date()) {
  // Numéro provisoire : le vrai numéro est attribué par Sage / EBP à l'import.
  const numero = `PROV-${refVisite}`;
  if (f.site === "LY") {
    const head = "N° pièce;Date;Code client;Nature;Réf. bon;Total HT;Total TTC";
    const row = [numero, dmy(date), clientRef, "INTERVENTION", refVisite, frNum(f.total_ht), frNum(f.total_ttc)].join(";");
    return { nom: `ebp-import-${refVisite}.csv`, outil: "EBP (Lyon)", contenu: "\ufeff" + head + "\r\n" + row + "\r\n" };
  }
  const head = "numero,date_facture,client_ref,nature,intervention_id,montant_ht,tva,montant_ttc";
  const row = [numero, date.toISOString().slice(0, 10), clientRef, "intervention", refVisite, f.total_ht.toFixed(2), f.tva.toFixed(2), f.total_ttc.toFixed(2)].join(",");
  return { nom: `sage-import-${refVisite}.csv`, outil: "Sage 100 (Paris)", contenu: head + "\n" + row + "\n" };
}
