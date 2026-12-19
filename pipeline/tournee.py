"""Technician round sheet (Dec 1-5, 2026) for the mobile app: one card per scheduled job,
enriched with contract billing rule, warranty, F-gas obligation, likely parts vs van stock and history."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from base import *

OUT = Path(__file__).resolve().parent.parent / "web" / "data"
WARRANTY_MONTHS = {"Polarys": 24, "Glacéo": 24, "Vulcane": 24, "Frigonord": 12, "Thermaline": 12, "Inoxa": 12, "Kalda": 12}
CONSUMABLES = {"FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO"}
GWP = {"R404A": 3922, "R134a": 1430, "R452A": 2140, "R449A": 1397, "R290": 3, "R744": 1}

RULES = {
    "": "Client hors contrat : facture le déplacement, la main-d'œuvre (par demi-heure, 1 h minimum) et les pièces.",
    "Essentiel": "Client Essentiel : déplacement inclus — facture la main-d'œuvre et les pièces.",
    "Confort": "Client Confort : ne facture ni déplacement ni main-d'œuvre, seulement les pièces.",
    "Premium": "Client Premium : tout est inclus — ne facture rien.",
}
RULES_REVISITE = {
    "": "Retour : le déplacement n'est jamais refacturé — facture la main-d'œuvre et les pièces.",
    "Essentiel": "Retour client Essentiel : ne facture que les pièces.",
    "Confort": "Retour client Confort : ne facture que les pièces.",
    "Premium": "Retour client Premium : tout est inclus — ne facture rien.",
}


def f(x):
    try: return float(str(x).replace(",", "."))
    except: return None


def main():
    v, parts, parc, ct, price = load_all()
    plan = csv("interventions/interventions_planifiees.csv")
    sal = csv("rh/salaries.csv").set_index("matricule")
    roster = csv("rh/planning_techniciens.csv")
    roster = roster[roster.date >= "2026-12-01"].set_index(["date", "matricule"])
    van = csv("stock/stock_vehicules.csv")
    van["quantite"] = van.quantite.astype(int)
    vanq = van.groupby(["technicien", "ref"]).quantite.sum()
    cidf = csv("crm/clients_idf_sellsy.csv").drop_duplicates("id_client").set_index("id_client")
    cly = csv("crm/clients_lyon_ebp.csv", True).drop_duplicates("Code").set_index("Code")
    parcx = parc.set_index("equipement_id")
    ctl = ct.set_index("contrat_id")
    ct_by_client = ct.groupby("client_ref")

    # historical part usage by model and by brand+type (fitted parts only)
    pf = parts[parts.fitted].merge(v[["id", "equip", "marque", "eq_type"]], on="id")
    pf = pf.merge(parc[["equipement_id", "modele"]].rename(columns={"equipement_id": "equip"}), on="equip", how="left")
    by_model = pf.groupby(["modele", "ref"]).quantite.sum()
    by_bt = pf.groupby(["marque", "eq_type", "ref"]).quantite.sum()
    by_equip = pf.groupby(["equip", "ref"]).quantite.sum()

    vh = v.sort_values("date", ascending=False)
    hist_eq = {k: g.head(5) for k, g in vh[vh.equip != ""].groupby("equip")}
    hist_cl = {k: g.head(5) for k, g in vh.groupby("client")}

    def contract_for(eq_ct, client, d):
        cands = []
        if eq_ct and eq_ct in ctl.index: cands.append(ctl.loc[eq_ct])
        if not cands and client in ct_by_client.groups:
            cands = [r for _, r in ct_by_client.get_group(client).iterrows()]
        for c in cands:
            if c.d0 <= d and (pd.isna(c.d1) or d <= c.d1):
                return c.name, c.formule
        return "", ""

    def part(ref, tech):
        if ref not in price.index: return None
        return {"ref": ref, "libelle": price.loc[ref, "libelle"], "prix_vente_ht": round(float(price.loc[ref, "prix_vente_ht"]), 2),
                "dans_van": int(vanq.get((tech, ref), 0))}

    techs, alertes = {}, []
    for _, j in plan.sort_values(["date_prevue", "creneau_prevu"]).iterrows():
        d = pd.Timestamp(j.date_prevue)
        tech = j.technicien
        # client
        if j.client_ref in cidf.index:
            c = cidf.loc[j.client_ref]; client = {"ref": j.client_ref, "nom": j.client_nom or c.raison_sociale, "adresse": c.adresse, "ville": f"{c.code_postal} {c.ville}"}
        elif j.client_ref in cly.index:
            c = cly.loc[j.client_ref]; client = {"ref": j.client_ref, "nom": j.client_nom or c.Nom, "adresse": c["Adresse 1"], "ville": f"{c.CP} {c.Ville}"}
        else:
            client = {"ref": j.client_ref, "nom": j.client_nom, "adresse": "", "ville": ""}
        # equipment + F-gas
        equip, eq_ct, war = {"id": j.equipement_id}, "", {"sous_garantie": False, "jusqu_au": None, "fabricant": None, "rappel": None}
        modele = marque = etype = None
        if j.equipement_id in parcx.index:
            e = parcx.loc[j.equipement_id]; eq_ct = e.contrat_id; modele, marque, etype = e.modele, e.marque, e.type
            mes = pd.to_datetime(e.date_mise_en_service, errors="coerce")
            charge = f(e.charge_kg)
            tco2 = round(charge * GWP.get(e.fluide, 0) / 1000, 1) if charge is not None and e.fluide in GWP else None
            last = pd.to_datetime(e.dernier_controle_etancheite, errors="coerce")
            period = 6 if (tco2 or 0) >= 50 else 12
            due = bool(tco2 is not None and tco2 >= 5 and (pd.isna(last) or last + pd.DateOffset(months=period) <= d))
            equip.update({"type": e.type, "marque": e.marque, "modele": e.modele, "localisation": e.localisation,
                          "age_ans": round((d - mes).days / 365.25, 1) if pd.notna(mes) else None,
                          "fluide": e.fluide or None, "charge_kg": charge, "tco2": tco2,
                          "dernier_controle": None if pd.isna(last) else last.strftime("%Y-%m-%d"),
                          "controle_du": due,
                          "controle_rappel": (f"Contrôle d'étanchéité obligatoire tous les {period} mois ({tco2} t CO2 éq.) — fais-le pendant la visite."
                                              if due else None)})
            m = WARRANTY_MONTHS.get(e.marque)
            if m and pd.notna(mes):
                until = mes + pd.DateOffset(months=m)
                if d <= until:
                    war = {"sous_garantie": True, "jusqu_au": until.strftime("%Y-%m-%d"), "fabricant": e.marque,
                           "rappel": f"Sous garantie {e.marque} jusqu'au {until.strftime('%d/%m/%Y')} : garde l'ancienne pièce, réclamation sous 60 jours (hors consommables)."}
        ctid, formule = contract_for(eq_ct, j.client_ref, d)
        rule = (RULES_REVISITE if j.type == "revisite" else RULES)[formule]
        if j.type == "preventive": rule = "Visite préventive incluse dans le contrat — ne facture rien."
        # likely parts
        scores = {}
        if j.piece_attendue: scores[j.piece_attendue] = 1e9
        if j.equipement_id:
            for (eq, ref), q in by_equip[by_equip.index.get_level_values(0) == j.equipement_id].items(): scores[ref] = scores.get(ref, 0) + 100 * q
        if modele is not None and modele in by_model.index.get_level_values(0):
            for ref, q in by_model.loc[modele].items(): scores[ref] = scores.get(ref, 0) + 10 * q
        if marque is not None and (marque, etype) in by_bt.index.droplevel(2):
            for ref, q in by_bt.loc[(marque, etype)].items(): scores[ref] = scores.get(ref, 0) + q
        likely = [p for p in (part(r, tech) for r, _ in sorted(scores.items(), key=lambda x: -x[1])[:5]) if p]
        if war["sous_garantie"]:
            for p in likely:
                p["garantie"] = p["ref"].split("-")[0] not in CONSUMABLES
        # history
        h = hist_eq.get(j.equipement_id)
        if h is None or h.empty: h = hist_cl.get(j.client_ref, pd.DataFrame())
        historique = [{"date": r.date.strftime("%Y-%m-%d") if pd.notna(r.date) else None, "type": r.type, "resultat": r.resultat,
                       "compte_rendu": r.obs, "tech": r.tech, "symptome": r.symptome} for _, r in h.iterrows()]
        job = {"planif_id": j.planif_id, "date": j.date_prevue, "creneau": j.creneau_prevu, "statut": j.statut, "type": j.type,
               "priorite": j.priorite, "agence": j.agence, "client": client, "equip": equip,
               "contrat": {"id": ctid or None, "formule": formule or "Hors contrat", "regle_facturation": rule},
               "garantie": war, "pieces_probables": likely, "historique": historique,
               "piece_attendue": j.piece_attendue or None, "intervention_origine": j.intervention_origine or None, "notes": j.notes_dispatch}
        if tech not in techs:
            s = sal.loc[tech] if tech in sal.index else None
            techs[tech] = {"matricule": tech, "prenom": s.prenom if s is not None else "", "nom": s.nom if s is not None else "",
                           "initiales": s.initiales if s is not None else "", "site": s.site if s is not None else j.agence,
                           "poste": s.poste if s is not None else "", "statut_jours": {}, "days": {}}
        techs[tech]["days"].setdefault(j.date_prevue, []).append(job)
        st = roster.statut.get((j.date_prevue, tech))
        techs[tech]["statut_jours"][j.date_prevue] = st
        if st and st != "travail":
            alertes.append({"type": "tech_absent", "date": j.date_prevue, "creneau": j.creneau_prevu, "matricule": tech,
                            "nom": f"{techs[tech]['prenom']} {techs[tech]['nom']}", "statut_planning": st, "planif_id": j.planif_id,
                            "client": client["nom"], "priorite": j.priorite,
                            "message": f"{techs[tech]['prenom']} {techs[tech]['nom']} est en {st} le {j.date_prevue} mais a une visite {j.priorite} planifiée ({client['nom']}, {j.creneau_prevu})."})

    out = {"export_date": "2026-12-01", "genere_le": pd.Timestamp.now().strftime("%Y-%m-%d %H:%M"),
           "sources": ["interventions/interventions_planifiees.csv", "rh/planning_techniciens.csv", "rh/salaries.csv", "parc/parc_equipements.csv",
                       "contrats/contrats_maintenance.csv", "stock/stock_vehicules.csv", "stock/catalogue_pieces.csv",
                       "interventions/interventions_idf.csv", "interventions/interventions_lyon.csv", "interventions/pieces_utilisees.csv"],
           "alertes": alertes, "techs": sorted(techs.values(), key=lambda t: (t["site"], t["nom"]))}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "tournee.json").write_text(json.dumps(out, ensure_ascii=False, default=lambda x: None if pd.isna(x) else str(x)))
    cat = csv("stock/catalogue_pieces.csv")
    (OUT / "catalogue.json").write_text(json.dumps(
        [{"ref": r.ref, "libelle": r.libelle, "famille": r.famille, "marque": r.marque,
          "prix_achat_ht": float(r.prix_achat_ht), "prix_vente_ht": float(r.prix_vente_ht)} for r in cat.itertuples()], ensure_ascii=False))
    print(f"{len(techs)} techs, {len(plan)} jobs, {len(alertes)} alertes")


if __name__ == "__main__":
    main()
