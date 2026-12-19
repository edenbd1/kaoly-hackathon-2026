"""'Avant de partir' brief for every scheduled job (Dec 1-5), appended to web/data/tournee.json:
 - return visit already done and resolved (useless trip)          → rouge
 - awaited part already in the local warehouse (job stuck for nothing) → orange
 - other machines at the same customer overdue for F-gas leak check → orange (sell / comply on the same trip)
 - customer has overdue unpaid invoices / expired contract          → info (tell the office, propose renewal)
 - parts to load: likely parts not in the van but in the local warehouse."""
import json, sys, warnings
import numpy as np
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import *
from leaks_billing import invoices

WEB = Path(__file__).parent.parent / "web" / "data"
GWP = {"R404A": 3922, "R134a": 1430, "R452A": 2140, "R449A": 1397, "R290": 3, "R744": 1}

def overdue_by_client():
    fidf = csv("finance/factures_idf_sage.csv"); fly = csv("finance/factures_lyon_ebp.csv", True)
    f = pd.concat([pd.DataFrame({"client": fidf.client_ref, "ttc": fidf.montant_ttc.astype(float), "due": pd.to_datetime(fidf.date_echeance),
                                 "pay": pd.to_datetime(fidf.date_reglement.replace("", None))}),
                   pd.DataFrame({"client": fly["Code client"], "ttc": fly["Total TTC"].map(frnum), "due": fly["Echéance"].map(frdate),
                                 "pay": fly["Réglée le"].map(frdate)})])
    o = f[(f.due < EXPORT) & (f.pay.isna() | (f.pay > EXPORT))]
    return o.groupby("client").ttc.agg(["sum", "count"])

def main():
    v, parts, parc, ct, price = load_all()
    plan = csv("interventions/interventions_planifiees.csv").set_index("planif_id")
    sm = csv("stock/stock_magasins.csv").set_index("ref")
    od = overdue_by_client()
    ct["d1"] = pd.to_datetime(ct.date_fin.replace("", None))
    expired = ct[ct.statut == "échu non renouvelé"].groupby("client_ref").apply(lambda g: g.sort_values("d1").iloc[-1])
    active_clients = set(ct[ct.statut == "actif"].client_ref)
    parc["t"] = parc.charge_kg.map(frnum) * parc.fluide.map(GWP) / 1000
    parc["last"] = parc.dernier_controle_etancheite.map(frdate)
    parc["due"] = (parc.t >= 5) & (parc["last"].isna() | ((EXPORT - parc["last"]).dt.days > np.where(parc.t >= 50, 183, 365)))
    revisits = v[v.type == "revisite"]

    T = json.loads((WEB / "tournee.json").read_text())
    stats = dict(retours_inutiles_paris_certain=0, retours_inutiles_lyon_probable=0, retours_inutiles=0, piece_deja_en_stock=0, autres_machines=0, interventions_client_impaye=0, contrats_echus=0)
    for tech in T["techs"]:
        for day, jobs in tech["days"].items():
            for job in jobs:
                p = plan.loc[job["planif_id"]]; alertes = []
                local = "stock_gennevilliers" if p.agence == "Gennevilliers" else "stock_venissieux"
                mag = "magasin Gennevilliers" if p.agence == "Gennevilliers" else "magasin Vénissieux"
                # 1. return visit already done
                if p.type == "revisite" and p.intervention_origine:
                    done = revisits[(revisits.origine == p.intervention_origine) & (revisits.resultat == "resolu")]
                    if done.empty and p.intervention_origine.startswith("LY") and p.piece_attendue:
                        o = v[v.id == p.intervention_origine]
                        if len(o):
                            done = revisits[(revisits.client == p.client_ref) & (revisits.date > o.date.iloc[0]) & (revisits.resultat == "resolu")
                                            & revisits.obs.str.contains(p.piece_attendue, regex=False)]
                    if len(done):
                        d = done.iloc[0]
                        alertes.append(dict(niveau="rouge", texte=f"Retour déjà fait le {d.date:%d/%m} ({d.id}, résolu{', pièce ' + p.piece_attendue + ' posée' if p.piece_attendue and p.piece_attendue in str(d.obs) else ''}). Appelle le bureau avant de partir : ce déplacement est sans doute inutile."))
                        stats["retours_inutiles"] += 1
                        stats["retours_inutiles_lyon_probable" if p.intervention_origine.startswith("LY") else "retours_inutiles_paris_certain"] += 1
                # 2. awaited part already in local stock
                if p.statut == "en_attente_piece" and p.piece_attendue in sm.index and int(sm.loc[p.piece_attendue, local] or 0) > 0:
                    alertes.append(dict(niveau="orange", texte=f"Pièce {p.piece_attendue} attendue… mais {sm.loc[p.piece_attendue, local]} en stock au {mag}. Passe la prendre, le client attend pour rien."))
                    stats["piece_deja_en_stock"] += 1
                # 3. other machines at this customer due for a leak check
                others = parc[(parc.client_ref == p.client_ref) & (parc.equipement_id != p.equipement_id) & parc.due]
                autres = [dict(id=r.equipement_id, type=r.type, raison=f"contrôle F-gas en retard ({r.fluide}, {r.t:.0f} t CO2e)") for r in others.head(5).itertuples()]
                if autres:
                    alertes.append(dict(niveau="orange", texte=f"{len(others)} autre(s) machine(s) chez ce client doivent passer le contrôle d'étanchéité. Propose-le sur place."))
                    stats["autres_machines"] += 1
                # 4. money & contract context
                imp = float(od.loc[p.client_ref, "sum"]) if p.client_ref in od.index else 0.0
                if imp > 0:
                    alertes.append(dict(niveau="info", texte=f"Client avec {od.loc[p.client_ref, 'count']} facture(s) impayée(s) échue(s) ({imp:,.0f} € TTC). Le bureau est prévenu — reste courtois, ne parle pas d'argent.".replace(",", " ")))
                    stats["interventions_client_impaye"] += 1
                echu = p.client_ref in expired.index and p.client_ref not in active_clients
                if echu:
                    e = expired.loc[p.client_ref]
                    alertes.append(dict(niveau="info", texte=f"Son contrat {e.formule} ({e.contrat_id}) a expiré le {e.d1:%d/%m/%Y} sans renouvellement. Propose de le reprendre."))
                    stats["contrats_echus"] += 1
                # 5. parts to load
                a_charger = []
                for pp in job.get("pieces_probables", [])[:6]:
                    ref = pp["ref"]
                    if pp.get("dans_van", 0) == 0 and ref in sm.index and int(sm.loc[ref, local] or 0) > 0:
                        a_charger.append(dict(ref=ref, libelle=pp.get("libelle", ""), source=mag, qte_magasin=int(sm.loc[ref, local])))
                order = {"rouge": 0, "orange": 1, "info": 2}
                job["brief"] = dict(alertes=sorted(alertes, key=lambda a: order[a["niveau"]]), a_charger=a_charger[:4], autres_machines=autres,
                                    impayes_client_eur=round(imp, 2), contrat_echu=bool(echu))
    T["brief_stats"] = stats
    (WEB / "tournee.json").write_text(json.dumps(T, ensure_ascii=False, default=str))
    print(stats)

if __name__ == "__main__":
    main()
