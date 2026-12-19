"""Customer directory for the /client self-service page: who they are, their machines, their contract,
their next scheduled visit (Dec 1-5) and what they paid for repairs in the last 12 months."""
import json, sys, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import *
from leaks_billing import invoices

WEB = Path(__file__).parent.parent / "web" / "data"

def main():
    v, parts, parc, ct, price = load_all()
    a = csv("crm/clients_idf_sellsy.csv"); b = csv("crm/clients_lyon_ebp.csv", True)
    cl = pd.concat([pd.DataFrame({"ref": a.id_client, "nom": a.raison_sociale, "ville": a.ville, "site": "Paris"}),
                    pd.DataFrame({"ref": b.Code, "nom": b.Nom, "ville": b.Ville, "site": "Lyon"})])
    cl = cl[cl.nom.str.strip() != ""].drop_duplicates("ref")
    act = ct[ct.statut == "actif"].sort_values("d0").groupby("client_ref").last()
    plan = csv("interventions/interventions_planifiees.csv").sort_values(["date_prevue", "creneau_prevu"])
    sal = csv("rh/salaries.csv").set_index("matricule")
    nxt = plan.groupby("client_ref").first()
    year = v[(v.date >= EXPORT - pd.Timedelta(days=365)) & (v.date < EXPORT)]
    pannes = year[year.type == "depannage"].groupby("client").size()
    inv = invoices().merge(v[["id", "client"]], on="id")
    inv = inv[inv.dt >= EXPORT - pd.Timedelta(days=365)]
    paid = inv.groupby("client").ht.sum()
    eq = parc.groupby("client_ref").apply(lambda g: [dict(id=r.equipement_id, type=r.type, marque=r.marque, modele=r.modele) for r in g.itertuples()])
    out = []
    for r in cl.itertuples():
        if r.ref not in eq.index: continue
        c = act.loc[r.ref] if r.ref in act.index else None
        n = nxt.loc[r.ref] if r.ref in nxt.index else None
        out.append(dict(ref=r.ref, nom=r.nom, ville=r.ville, site=r.site,
                        contrat=None if c is None else dict(id=c.contrat_id, formule=c.formule),
                        machines=eq[r.ref],
                        prochaine_visite=None if n is None else dict(planif_id=n.name if False else plan[plan.client_ref == r.ref].planif_id.iloc[0],
                            date=n.date_prevue, creneau=n.creneau_prevu, statut=n.statut,
                            tech_prenom=sal.loc[n.technicien, "prenom"] if n.technicien in sal.index else None),
                        pannes_12m=int(pannes.get(r.ref, 0)), paye_12m_ht=round(float(paid.get(r.ref, 0)), 2)))
    (WEB / "clients.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(len(out), "clients;", sum(1 for o in out if o["prochaine_visite"]), "with a scheduled visit;", (WEB / "clients.json").stat().st_size // 1024, "KB")

if __name__ == "__main__":
    main()
