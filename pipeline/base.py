"""Unified Paris+Lyon visit table with contract coverage and expected billing per the 2026 rate card."""
import re, math
from load import *

EXPORT = pd.Timestamp("2026-12-01")
RATE = {"IDF": dict(travel=79, hour=92, leak=145), "LY": dict(travel=69, hour=86, leak=135)}
REF_RE = re.compile(r"\b([A-Z]{4,5}-[A-Z]{3}-\d{3})\b")

def dur_min(s):
    s = str(s).strip()
    if not s: return None
    m = re.match(r"(\d+)h(\d+)", s)
    if m: return int(m[1]) * 60 + int(m[2])
    try: return int(float(s))
    except: return None

def labor_eur(mins, hour):
    if not mins or mins <= 0: return hour
    halfs = math.ceil(mins / 30)
    return max(2, halfs) * hour / 2

def load_all():
    cat = csv("stock/catalogue_pieces.csv")
    for c in ("prix_achat_ht", "prix_vente_ht"): cat[c] = cat[c].astype(float)
    price = cat.set_index("ref")
    parc = csv("parc/parc_equipements.csv")
    ct = csv("contrats/contrats_maintenance.csv")
    ct["d0"] = pd.to_datetime(ct.date_debut); ct["d1"] = pd.to_datetime(ct.date_fin.replace("", None))
    ct["prix"] = ct.prix_annuel_ht.astype(float)

    iidf = csv("interventions/interventions_idf.csv")
    ily = csv("interventions/interventions_lyon.csv", True)
    a = pd.DataFrame({
        "id": iidf.intervention_id, "site": "IDF", "date_req": pd.to_datetime(iidf.date_demande),
        "date": pd.to_datetime(iidf.debut_intervention.replace("", None)).fillna(pd.to_datetime(iidf.date_demande)),
        "canal": iidf.canal, "client": iidf.client_ref, "equip": iidf.equipement_id, "type": iidf.type,
        "prio": iidf.priorite, "symptome": iidf.symptome_client, "tech": iidf.technicien,
        "minutes": pd.to_numeric(iidf.duree_sur_site_min, errors="coerce"), "trajet": pd.to_numeric(iidf.trajet_min, errors="coerce"),
        "statut": iidf.statut, "resultat": iidf.resultat, "obs": iidf.compte_rendu, "rapport": iidf.rapport,
        "visit_ct": iidf.contrat_id, "origine": iidf.intervention_origine, "saisi": pd.NaT})
    tmap = {"DEP": "depannage", "RETOUR": "revisite", "CTRL FLUIDE": "controle_etancheite", "PREV": "preventive", "INSTAL": "installation", "VISITE": "visite_devis"}
    smap = {"TERMINEE": "terminee", "CLIENT ABSENT": "client_absent", "ANNULEE": "annulee"}
    b = pd.DataFrame({
        "id": ily["N° bon"], "site": "LY", "date_req": ily["Date demande"].map(frdate), "date": ily["Date interv"].map(frdate),
        "canal": ily.Canal.str.lower(), "client": ily["Code client"], "equip": ily["Matériel"].where(ily["Matériel"].str.startswith("EQ-"), ""),
        "type": ily.Type.map(tmap), "prio": ily.Prio, "symptome": ily["Panne signalée"], "tech": ily.Tech,
        "minutes": ily["Durée"].map(dur_min), "trajet": None, "statut": ily.Etat.map(smap),
        "resultat": ily["Résultat"].str.replace(" ", "_"), "obs": ily.Observations, "rapport": "papier",
        "visit_ct": "", "origine": "", "saisi": ily["Saisi le"].map(frdate)})
    b["materiel_txt"] = ily["Matériel"]
    v = pd.concat([a, b], ignore_index=True)

    # parts: logged parts + refs parsed from free text (Lyon paper sheets rarely log parts)
    pu = csv("interventions/pieces_utilisees.csv"); pu["quantite"] = pu.quantite.astype(float)
    parsed = v[["id", "obs"]].assign(ref=v.obs.str.findall(REF_RE)).explode("ref").dropna(subset=["ref"])
    parsed = parsed[parsed.ref.isin(price.index) & ~parsed.set_index(["id", "ref"]).index.isin(pu.set_index(["intervention_id", "ref_piece"]).index)]
    parts = pd.concat([pu.rename(columns={"intervention_id": "id", "ref_piece": "ref"})[["id", "ref", "quantite", "origine"]],
                       parsed.assign(quantite=1.0, origine="texte")[["id", "ref", "quantite", "origine"]]], ignore_index=True)
    # the "pas dans le véhicule" refs are parts to ORDER, not fitted: only count them when the visit resolved
    parts = parts.merge(v[["id", "resultat"]], on="id")
    parts["fitted"] = (parts.origine != "texte") | (parts.resultat == "resolu")
    parts["vente"] = parts.ref.map(price.prix_vente_ht) * parts.quantite
    parts["achat"] = parts.ref.map(price.prix_achat_ht) * parts.quantite
    pv = parts[parts.fitted].groupby("id").vente.sum()
    v["parts_eur"] = v.id.map(pv).fillna(0)

    # equipment contract (parc) else client-level contract active at visit date
    v = v.merge(parc[["equipement_id", "contrat_id", "marque", "type", "date_mise_en_service", "fluide", "charge_kg"]]
                .rename(columns={"equipement_id": "equip", "contrat_id": "eq_ct", "type": "eq_type"}), on="equip", how="left")
    ctl = ct.set_index("contrat_id")
    by_client = ct.sort_values("d0").groupby("client_ref")
    def cover(r):
        cands = []
        if isinstance(r.eq_ct, str) and r.eq_ct in ctl.index: cands.append(ctl.loc[r.eq_ct])
        if r.visit_ct and r.visit_ct in ctl.index: cands.append(ctl.loc[r.visit_ct])
        if not cands and r.site == "LY" and r.client in by_client.groups:
            cands = [row.rename(row.contrat_id) for _, row in by_client.get_group(r.client).iterrows()]
        for c in cands:
            if pd.notna(r.date) and c.d0 <= r.date and (pd.isna(c.d1) or r.date <= c.d1):
                return c.name, c.formule
        return "", ""
    cov = v.apply(cover, axis=1, result_type="expand"); v["ct"], v["formule"] = cov[0], cov[1]
    return v, parts, parc, ct, price

def expected_bill(r):
    R = RATE[r.site]; f = r.formule; t = r.type
    if r.statut == "annulee": return 0.0
    if r.statut == "client_absent": return 0.0 if f else R["travel"]
    if t in ("preventive", "installation", "visite_devis"): return 0.0
    if t == "controle_etancheite": return 0.0 if f else R["leak"]
    lab = labor_eur(r.minutes, R["hour"]); parts = r.parts_eur
    if t == "depannage":
        if not f: return R["travel"] + lab + parts
        if f == "Essentiel": return lab + parts
        if f == "Confort": return parts
        return 0.0
    if t == "revisite":
        if not f: return lab + parts
        if f == "Premium": return 0.0
        return parts
    return 0.0
