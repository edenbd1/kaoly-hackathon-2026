"""The 'one brain' layer: reconcile what the two companies' tools disagree on.
 - customers that exist twice (Sellsy duplicates; Lyon customers re-created in the Paris CRM) matched by normalised SIRET
 - Lyon paper job sheets signed with ambiguous initials (two technicians share the same 3 letters) resolved with
   the HR roster (who was working that day) and the machine type (refrigeration vs kitchen technician).
Writes meta.json['reconciliation']."""
import json, re, sys, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import *

WEB = Path(__file__).parent.parent / "web" / "data"
KITCHEN = re.compile(r"four|lave|plonge|hotte|friteuse|piano|cuisson|salamandre|vaisselle|grill", re.I)

def main():
    a = csv("crm/clients_idf_sellsy.csv"); b = csv("crm/clients_lyon_ebp.csv", True)
    a["s"] = a.siret.str.replace(r"\D", "", regex=True); b["s"] = b.Siret.str.replace(r"\D", "", regex=True)
    dup_idf = a[(a.s != "") & a.duplicated("s", keep=False)]
    pair = a[["id_client", "s", "raison_sociale", "ville", "date_creation"]].merge(b[["Code", "s", "Nom"]], on="s"); pair = pair[pair.s != ""]
    ct = csv("contrats/contrats_maintenance.csv")
    pair["contrat_cote_lyon"] = pair.Code.isin(ct.client_ref); pair["contrat_cote_paris"] = pair.id_client.isin(ct.client_ref)

    sal = csv("rh/salaries.csv")
    techs = sal[(sal.site == "Vénissieux") & sal.poste.str.contains("Technicien|Chef")]
    amb = techs[techs.duplicated("initiales", keep=False)]
    roster = csv("rh/planning_techniciens.csv"); roster["date"] = pd.to_datetime(roster.date)
    working = set(zip(roster[roster.statut == "travail"].date, roster[roster.statut == "travail"].matricule))
    il = csv("interventions/interventions_lyon.csv", True); il["d"] = il["Date interv"].map(frdate)
    x = il[il.Tech.isin(amb.initiales)].copy()
    res = []
    for r in x.itertuples():
        cands = amb[amb.initiales == r.Tech]
        on = [m for m in cands.matricule if (r.d, m) in working]
        how = "planning RH"
        if len(on) != 1:
            pool = cands[cands.matricule.isin(on)] if on else cands
            kitchen = bool(KITCHEN.search(f"{r.Matériel} {r._9}"))
            fit = pool[pool.poste.str.contains("cuisine") == kitchen]
            on = list(fit.matricule) if len(fit) == 1 else on
            how = "type de machine"
        res.append(on[0] if len(on) == 1 else None)
        if len(on) != 1: how = None
    x["resolu"] = res
    out = dict(
        clients_doublons_paris=int(len(dup_idf)), clients_doublons_paris_siret=int(dup_idf.s.nunique()),
        clients_lyon_recrees_dans_sellsy=int(len(pair)), dont_contrat_cote_lyon=int(pair.contrat_cote_lyon.sum()),
        exemples_doublons=[dict(paris=r.id_client, lyon=r.Code, nom_paris=r.raison_sociale, nom_lyon=r.Nom, siret=r.s, cree_dans_sellsy=r.date_creation)
                           for r in pair.head(8).itertuples()],
        initiales_ambigues=[dict(initiales=i, techniciens=[f"{g.prenom} {g.nom} ({g.matricule}, {g.poste})" for g in amb[amb.initiales == i].itertuples()])
                            for i in sorted(amb.initiales.unique())],
        bons_lyon_ambigus=int(len(x)), bons_lyon_total=int(len(il)), bons_resolus=int(x.resolu.notna().sum()),
        methode="SIRET normalisé (espaces retirés) entre Sellsy et EBP ; initiales ambiguës levées par le planning RH (seul des deux au travail ce jour-là), puis par le métier (technicien cuisine vs frigoriste) d'après le matériel et la panne décrits sur le bon.")
    meta = json.loads((WEB / "meta.json").read_text()); meta["reconciliation"] = out
    (WEB / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))
    print({k: v for k, v in out.items() if not isinstance(v, list)})

if __name__ == "__main__":
    main()
