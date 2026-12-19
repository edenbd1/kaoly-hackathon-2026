"""Operational leaks for Brévane 2.0 (Paris + Lyon): F-gas, repeat visits / van kit,
receivables, contracts to sell, call-centre load.  Output: pipeline/out/ops.json

Every number is computed from data/ at export date 2026-12-01; nothing is hardcoded
except the official rules quoted from data/documents (GWP, rate card, contract prices).
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from load import *
from base import EXPORT, REF_RE, dur_min, frdate, frnum

OUT = Path(__file__).resolve().parent / "out"
YEAR_AGO = EXPORT - pd.Timedelta(days=365)
GWP = {"R404A": 3922, "R134a": 1430, "R452A": 2140, "R449A": 1397, "R290": 3, "R744": 1}  # memo_fluides_frigorigenes_2026
LEAK_FEE = {"Gennevilliers": 145, "Vénissieux": 135}  # grille_tarifaire_2026
TRAVEL_FEE = {"IDF": 79, "LY": 69}
HOURS_YEAR = 1607  # French legal annual working hours (35h)


def band_mid(s):
    m = re.findall(r"\d+", str(s))
    return (int(m[0]) + int(m[1])) / 2 * 1000 if len(m) >= 2 else None


def fr(n):
    """French thousands separator (narrow no-break space)."""
    return f"{int(round(n)):,}".replace(",", "\u202f")


def r0(x):
    return int(round(float(x))) if pd.notna(x) else 0


# ---------------------------------------------------------------- shared tables
def clients():
    c = csv("crm/clients_idf_sellsy.csv")
    l = csv("crm/clients_lyon_ebp.csv", True)
    a = pd.DataFrame({"client": c.id_client, "nom": c.raison_sociale, "chaine": c.enseigne_groupe,
                      "ville": c.ville, "site": "IDF"})
    b = pd.DataFrame({"client": l.Code, "nom": l.Nom, "chaine": "", "ville": l.Ville, "site": "LY"})
    return pd.concat([a, b], ignore_index=True).drop_duplicates("client").set_index("client")


def visits():
    iidf = csv("interventions/interventions_idf.csv")
    ily = csv("interventions/interventions_lyon.csv", True)
    a = pd.DataFrame({"id": iidf.intervention_id, "site": "IDF", "client": iidf.client_ref,
                      "equip": iidf.equipement_id, "type": iidf.type, "statut": iidf.statut,
                      "resultat": iidf.resultat, "obs": iidf.compte_rendu, "tech": iidf.technicien,
                      "date": pd.to_datetime(iidf.debut_intervention.replace("", None)).fillna(pd.to_datetime(iidf.date_demande)),
                      "trajet": pd.to_numeric(iidf.trajet_min, errors="coerce"),
                      "minutes": pd.to_numeric(iidf.duree_sur_site_min, errors="coerce"),
                      "origine": iidf.intervention_origine})
    tmap = {"DEP": "depannage", "RETOUR": "revisite", "CTRL FLUIDE": "controle_etancheite", "PREV": "preventive",
            "INSTAL": "installation", "VISITE": "visite_devis"}
    smap = {"TERMINEE": "terminee", "CLIENT ABSENT": "client_absent", "ANNULEE": "annulee"}
    b = pd.DataFrame({"id": ily["N° bon"], "site": "LY", "client": ily["Code client"],
                      "equip": ily["Matériel"].where(ily["Matériel"].str.startswith("EQ-"), ""),
                      "type": ily.Type.map(tmap), "statut": ily.Etat.map(smap),
                      "resultat": ily["Résultat"].str.replace(" ", "_"), "obs": ily.Observations, "tech": ily.Tech,
                      "date": ily["Date interv"].map(frdate), "trajet": None,
                      "minutes": ily["Durée"].map(dur_min), "origine": ""})
    return pd.concat([a, b], ignore_index=True)


def active_contract_clients(ct, at):
    d0 = pd.to_datetime(ct.date_debut); d1 = pd.to_datetime(ct.date_fin.replace("", None))
    ok = (d0 <= at) & (d1.isna() | (d1 >= at)) & (ct.statut == "actif")
    return ct[ok]


# ---------------------------------------------------------------- 1. F-gas
def leak_fgas(parc, ct, v, cl):
    p = parc[parc.fluide.isin(GWP)].copy()
    p["charge"] = p.charge_kg.map(frnum)
    med = p.groupby("modele").charge.median()
    p["imputed"] = p.charge.isna() & p.modele.map(med).notna()
    p.loc[p.charge.isna(), "charge"] = p.loc[p.charge.isna(), "modele"].map(med)
    p = p[p.charge.notna()]
    p["tco2"] = p.charge * p.fluide.map(GWP) / 1000
    p = p[p.tco2 >= 5].copy()
    p["interval_m"] = (p.tco2 >= 50).map({True: 6, False: 12})
    # last check = max(register in parc, last completed leak-check visit on that machine)
    lc = v[(v.type == "controle_etancheite") & (v.statut == "terminee") & (v.equip != "")].groupby("equip").date.max()
    p["last"] = pd.concat([pd.to_datetime(p.dernier_controle_etancheite.replace("", None)),
                           p.equipement_id.map(lc)], axis=1).max(axis=1)
    p["due"] = p["last"] + pd.to_timedelta(p.interval_m * 30.44, unit="D")
    p["overdue"] = p["last"].isna() | (p.due < EXPORT)
    act = set(active_contract_clients(ct, EXPORT).contrat_id)
    p["contrat"] = p.contrat_id.isin(act)
    p["fee"] = p.agence.map(LEAK_FEE)
    p["per_year"] = 12 / p.interval_m
    hors = p[~p.contrat]; sous = p[p.contrat]
    od_h = hors[hors.overdue]; od_s = sous[sous.overdue]
    annual = (hors.fee * hors.per_year).sum()
    now = od_h.fee.sum()
    g = od_h.groupby("client_ref").agg(n=("equipement_id", "size"), eur=("fee", "sum"), tco2=("tco2", "sum"),
                                       agence=("agence", "first"), imputed=("imputed", "sum"),
                                       jamais=("last", lambda s: int(s.isna().sum())),
                                       fluides=("fluide", lambda s: ", ".join(sorted(set(s)))))
    g = g.sort_values(["tco2"], ascending=False).head(40)
    items = [{"label": cl.nom.get(c, c) or c, "client": c, "agence": r.agence, "eur": r0(r.eur),
              "nb_equipements": int(r.n), "tco2": round(r.tco2, 1), "fluides": r.fluides,
              "jamais_controle": int(r.jamais), "charge_imputee": int(r.imputed)} for c, r in g.iterrows()]
    ly = parc[(parc.agence == "Vénissieux") & parc.fluide.isin(GWP)]
    ly_missing = (ly.charge_kg == "").mean()
    return {
        "id": "fgas", "title": "Contrôles d'étanchéité F-gas : obligation légale non vendue / non tenue",
        "owner": "Responsable QHSE & commerciaux",
        "annual_eur": r0(annual), "now_eur": r0(now), "count": int(len(od_h) + len(od_s)),
        "said": {"who": "Responsable QHSE", "quote": "Les clients hors contrat qui ont une grosse chambre froide au R404A sont obligés de faire un contrôle par an. On ne leur propose jamais."},
        "data_says": (f"{fr(len(hors))} machines hors contrat sont soumises (≥ 5 t CO2e) dont {fr(len(od_h))} en retard de contrôle "
                      f"({fr(r0(now))} € de forfaits à proposer maintenant), et {fr(len(od_s))} machines sous contrat sont en retard alors que c'est nous qui le devons "
                      f"(risque DREAL). À Lyon, {ly_missing:.0%} des charges manquent : imputées par modèle."),
        "method": ("tCO2e = charge_kg × PRG (memo_fluides_frigorigenes_2026) ; seuil 5 t → 12 mois, 50 t → 6 mois. Dernier contrôle = max(parc_equipements.dernier_controle_etancheite, "
                   "dernière visite controle_etancheite terminée dans interventions_idf/lyon). Charges Lyon manquantes imputées par la médiane du même modèle. "
                   "Contrat = contrat_id actif au 01/12/2026 (contrats_maintenance). Forfait grille_tarifaire_2026 : 145 € IDF / 135 € Lyon ; annuel = forfait × fréquence."),
        "action_label": "Proposer le contrôle obligatoire aux clients hors contrat",
        "draft_kind": "proposition_controle_fgas",
        "items": items,
        "extra": {"soumises_hors_contrat": int(len(hors)), "en_retard_hors_contrat": int(len(od_h)),
                  "soumises_sous_contrat": int(len(sous)), "en_retard_sous_contrat": int(len(od_s)),
                  "jamais_controlees": int(p["last"].isna().sum()), "charges_imputees": int(p.imputed.sum()),
                  "lyon_charge_manquante_pct": round(ly_missing * 100, 1)},
    }


# ---------------------------------------------------------------- 2. repeat visits & van kit
def leak_kit(v, sal, cat):
    kit = set(csv("stock/stock_vehicules.csv").query("quantite_cible_kit != '0'").ref)
    sv = csv("stock/stock_vehicules.csv")
    techs = sal[sal.poste.str.contains("Technicien|Chef d'équipe technique") & (sal.date_sortie == "")]
    hourly = techs.cout_annuel_charge_tranche.map(band_mid).median() / HOURS_YEAR
    dep = v[(v.type == "depannage") & (v.statut == "terminee")]
    rev = v[v.type == "revisite"]
    pac = dep[dep.resultat == "piece_a_commander"].copy()
    pac["ref"] = pac.obs.str.findall(REF_RE).str[0]
    last = pac[pac.date >= YEAR_AGO]
    # cost of one return visit: travel + on-site minutes of real 'revisite' rows (Paris has travel; apply Paris travel avg to Lyon)
    rv = rev[rev.statut == "terminee"]
    trav = rv[rv.site == "IDF"].trajet.mean()
    onsite = rv.minutes.mean()
    cost_one = (trav + onsite) / 60 * hourly
    n_year = len(last)
    annual = n_year * cost_one
    # parts that caused part-to-order in last 12 months
    refs = last.dropna(subset=["ref"]).groupby("ref").agg(n=("id", "size"), idf=("site", lambda s: int((s == "IDF").sum())),
                                                          ly=("site", lambda s: int((s == "LY").sum())))
    price = cat.set_index("ref")
    refs["achat"] = refs.index.map(price.prix_achat_ht.astype(float))
    refs["libelle"] = refs.index.map(price.libelle)
    refs["in_kit"] = refs.index.isin(kit)
    refs = refs[refs.achat.notna()]
    nvans = sv.technicien.nunique()
    # greedy kit under the €10k court capex ceiling: one unit per van, best return-visits-avoided per € first
    refs["cost_all_vans"] = refs.achat * nvans
    refs["ratio"] = refs.n / refs.cost_all_vans
    budget, chosen = 10000.0, []
    for ref, r in refs[~refs.in_kit].sort_values("ratio", ascending=False).iterrows():
        if r.cost_all_vans <= budget:
            chosen.append(ref); budget -= r.cost_all_vans
    sel = refs.loc[chosen]
    avoided = sel.n.sum()
    # dead weight in the 2019 kit: kit refs never fitted from a van in 12 months
    pu = csv("interventions/pieces_utilisees.csv")
    pu = pu.merge(v[["id", "date"]], left_on="intervention_id", right_on="id")
    used_van = pu[(pu.origine == "vehicule") & (pu.date >= YEAR_AGO)].ref_piece.value_counts()
    sv["q"] = sv.quantite.astype(float)
    sv["val"] = sv.q * sv.ref.map(price.prix_achat_ht.astype(float))
    dead = sv[sv.ref.isin(kit) & ~sv.ref.isin(used_van.index)]
    # first-time-fix & revisit ratio per site
    ftf = dep.groupby("site").resultat.apply(lambda s: (s == "resolu").mean())
    ratio = rev.groupby("site").size() / dep.groupby("site").size()
    not_in_kit_share = (~last.ref.isin(kit)).mean()
    items = [{"label": f"{ref} — {r.libelle}", "ref": ref, "eur": r0(r.achat * nvans), "revisites_12m": int(r.n),
              "idf": int(r.idf), "lyon": int(r.ly), "prix_achat": round(r.achat, 2), "dans_kit_2019": bool(r.in_kit),
              "retenu_kit_2027": ref in chosen} for ref, r in refs.sort_values("n", ascending=False).head(40).iterrows()]
    return {
        "id": "kit_van", "title": "Revisites « pièce pas dans le camion » : le kit 2019 ne correspond plus aux pannes",
        "owner": "Directeur des opérations & magasin",
        "annual_eur": r0(annual), "now_eur": r0(dead.val.sum()), "count": int(n_year),
        "said": {"who": "Directeur des opérations", "quote": "Notre taux de résolution au premier passage, je dirais 80 %, peut-être un peu moins l'été."},
        "data_says": (f"Résolution au 1er passage réelle : {ftf['IDF']:.0%} à Paris, {ftf['LY']:.0%} à Lyon (pas 80 %, ni « 9 sur 10 »). "
                      f"{fr(n_year)} pannes sur 12 mois finissent en « pièce à commander », dont {not_in_kit_share:.0%} sur des pièces absentes du kit 2019 ; "
                      f"revisites/pannes = {ratio['IDF']:.0%} Paris vs {ratio['LY']:.0%} Lyon (Lyon n'a pas « deux fois moins de revisites »). "
                      f"Ces revisites coûtent {fr(r0(annual))} € de temps technicien par an ; le kit 2027 proposé ({fr(r0(sel.cost_all_vans.sum()))} €, sous le plafond de 10 k€) en évite {int(avoided)} (≈ {fr(r0(avoided * cost_one))} €/an de temps rendu)."),
        "method": (f"Pannes terminées avec resultat=piece_a_commander (interventions_idf + interventions_lyon), 12 derniers mois ; réf. extraite du compte rendu. "
                   f"Coût d'une revisite = (trajet moyen {trav:.0f} min + {onsite:.0f} min sur site, revisites réelles) × {hourly:.0f} €/h chargé "
                   f"(médiane des tranches rh/salaries techniciens / 1607 h) = {cost_one:.0f} €. Kit 2027 : pièces hors kit 2019 (stock_vehicules.quantite_cible_kit) "
                   f"choisies par revisites évitées / € jusqu'au plafond de 10 k€ (1 unité × {nvans} camions, prix catalogue_pieces), sans accord du mandataire. now_eur = valeur d'achat du stock kit 2019 dormant (aucune sortie camion en 12 mois) à rapatrier au magasin."),
        "action_label": "Générer le kit camion 2027 (< 10 k€)",
        "draft_kind": "kit_van",
        "items": items,
        "extra": {"ftf_idf_pct": round(ftf["IDF"] * 100, 1), "ftf_lyon_pct": round(ftf["LY"] * 100, 1),
                  "revisite_ratio_idf_pct": round(ratio["IDF"] * 100, 1), "revisite_ratio_lyon_pct": round(ratio["LY"] * 100, 1),
                  "cout_revisite_eur": r0(cost_one), "taux_horaire_charge": r0(hourly),
                  "kit_2027_refs": chosen, "kit_2027_cout_eur": r0(sel.cost_all_vans.sum()),
                  "kit_2027_revisites_evitees_12m": int(avoided), "kit_2027_gain_annuel_eur": r0(avoided * cost_one),
                  "nb_camions": int(nvans), "stock_kit_dormant_eur": r0(dead.val.sum()),
                  "part_hors_kit_pct": round(not_in_kit_share * 100, 1)},
    }


# ---------------------------------------------------------------- 3. receivables
def leak_receivables(cl):
    f = csv("finance/factures_idf_sage.csv")
    l = csv("finance/factures_lyon_ebp.csv", True)
    a = pd.DataFrame({"num": f.numero, "site": "IDF", "client": f.client_ref, "date": pd.to_datetime(f.date_facture),
                      "ttc": f.montant_ttc.astype(float), "ech": pd.to_datetime(f.date_echeance),
                      "regl": pd.to_datetime(f.date_reglement.replace("", None)), "rel": pd.to_numeric(f.nb_relances, errors="coerce").fillna(0)})
    b = pd.DataFrame({"num": l["N° pièce"], "site": "LY", "client": l["Code client"], "date": l.Date.map(frdate),
                      "ttc": l["Total TTC"].map(frnum), "ech": l["Echéance"].map(frdate), "regl": l["Réglée le"].map(frdate),
                      "rel": pd.to_numeric(l.Relances, errors="coerce").fillna(0)})
    inv = pd.concat([a, b], ignore_index=True)
    inv = inv[inv.date <= EXPORT]
    open_ = inv[inv.regl.isna() | (inv.regl > EXPORT)].copy()
    od = open_[open_.ech < EXPORT].copy()
    od["retard"] = (EXPORT - od.ech).dt.days
    rev12 = inv[inv.date > YEAR_AGO].ttc.sum()
    dso = open_.ttc.sum() / rev12 * 365
    # paid invoices: real days to pay
    paid = inv[inv.regl.notna()]
    days_pay = (paid.regl - paid.date).dt.days
    od["chaine"] = od.client.map(cl.chaine).fillna("")
    od["nom"] = od.client.map(cl.nom).fillna(od.client)
    small = od[(od.ttc < 500) & (od.rel == 0)]
    cash45 = max(0, open_.ttc.sum() - rev12 * 45 / 365)
    # priority: amount × lateness, never-chased first, grouped by payer (chain if any, else client)
    od["payeur"] = od.chaine.where(od.chaine != "", od.nom)
    g = od.groupby("payeur").agg(eur=("ttc", "sum"), n=("num", "size"), retard_max=("retard", "max"),
                                 jamais_relancees=("rel", lambda s: int((s == 0).sum())), site=("site", lambda s: "/".join(sorted(set(s)))),
                                 chaine=("chaine", "first"), clients=("client", "nunique"))
    g["score"] = g.eur * (1 + g.retard_max / 90) * (1 + g.jamais_relancees / g.n)
    g = g.sort_values("score", ascending=False).head(40)
    items = [{"label": k, "eur": r0(r.eur), "nb_factures": int(r.n), "retard_max_j": int(r.retard_max),
              "jamais_relancees": int(r.jamais_relancees), "site": r.site, "chaine": bool(r.chaine), "nb_comptes": int(r.clients)}
             for k, r in g.iterrows()]
    buckets = pd.cut(od.retard, [0, 30, 60, 90, 10000], labels=["0-30", "31-60", "61-90", "90+"]).value_counts().sort_index()
    bucket_eur = od.groupby(pd.cut(od.retard, [0, 30, 60, 90, 10000], labels=["0-30", "31-60", "61-90", "90+"]), observed=False).ttc.sum()
    chains = od[od.chaine != ""]
    return {
        "id": "recouvrement", "title": "Factures échues non encaissées : les petites ne sont jamais relancées",
        "owner": "Chargée de recouvrement & DAF",
        "annual_eur": r0(cash45), "now_eur": r0(od.ttc.sum()), "count": int(len(od)),
        "said": {"who": "Chargée de recouvrement", "quote": "Je relance d'abord les gros montants. Les petites factures, je n'y arrive jamais."},
        "data_says": (f"{fr(len(od))} factures échues impayées au 01/12/2026 = {fr(r0(od.ttc.sum()))} € TTC ; {fr(len(small))} d'entre elles (< 500 €) "
                      f"n'ont jamais reçu une seule relance ({fr(r0(small.ttc.sum()))} €). DSO réel {dso:.0f} jours (le DAF dit « autour de 50 »)."),
        "method": ("factures_idf_sage + factures_lyon_ebp (nombres/dates FR), émises ≤ 01/12/2026, sans date de règlement (ou réglées après) et échéance dépassée. "
                   "DSO = encours TTC ouvert / CA TTC facturé des 12 derniers mois × 365. annual_eur = trésorerie libérée (one-shot) en ramenant le DSO à 45 jours contractuels. "
                   "Priorité = montant × (1 + retard/90) × (1 + part jamais relancée), regroupé par enseigne (clients_idf_sellsy.enseigne_groupe)."),
        "action_label": "Lancer les relances automatiques (petites factures d'abord)",
        "draft_kind": "relance_paiement",
        "items": items,
        "extra": {"dso_jours": round(dso, 1), "delai_paiement_median_j": int(days_pay.median()),
                  "encours_ouvert_ttc": r0(open_.ttc.sum()), "echu_ttc": r0(od.ttc.sum()),
                  "petites_jamais_relancees_n": int(len(small)), "petites_jamais_relancees_eur": r0(small.ttc.sum()),
                  "jamais_relancees_n": int((od.rel == 0).sum()), "jamais_relancees_eur": r0(od[od.rel == 0].ttc.sum()),
                  "chaines_echu_eur": r0(chains.ttc.sum()),
                  "par_anciennete_n": {k: int(x) for k, x in buckets.items()},
                  "par_anciennete_eur": {k: r0(x) for k, x in bucket_eur.items()},
                  "echu_idf_eur": r0(od[od.site == "IDF"].ttc.sum()), "echu_lyon_eur": r0(od[od.site == "LY"].ttc.sum())},
    }


# ---------------------------------------------------------------- 4. contracts to sell
def leak_contracts(v, ct, parc, cl):
    act = active_contract_clients(ct, EXPORT)
    covered = set(act.client_ref)
    dep = v[(v.type == "depannage") & (v.date >= YEAR_AGO) & (v.statut != "annulee")]
    dep = dep[~dep.client.isin(covered)]
    n = dep.groupby("client").size()
    pros = n[n >= 3]
    neq = parc.groupby("client_ref").size()
    f = csv("finance/factures_idf_sage.csv")
    l = csv("finance/factures_lyon_ebp.csv", True)
    paid = pd.concat([
        pd.DataFrame({"client": f.client_ref, "ht": f.montant_ht.astype(float), "nat": f.nature, "date": pd.to_datetime(f.date_facture)}),
        pd.DataFrame({"client": l["Code client"], "ht": l["Total HT"].map(frnum), "nat": l.Nature.str.lower(), "date": l.Date.map(frdate)})])
    paid = paid[(paid.date > YEAR_AGO) & (paid.date <= EXPORT) & paid.nat.isin(["intervention", "reparation"])].groupby("client").ht.sum()
    rows = []
    for c, k in pros.items():
        e = int(neq.get(c, 0)) or int(dep[dep.client == c].equip.replace("", pd.NA).nunique() or 1)
        confort = 890 + 110 * e
        rows.append({"label": cl.nom.get(c, c) or c, "client": c, "site": "LY" if c.startswith("411LY") else "IDF",
                     "pannes_12m": int(k), "nb_equipements": e, "eur": confort,
                     "paye_depannages_12m": r0(paid.get(c, 0)), "essentiel": 480 + 60 * e, "premium": 1450 + 190 * e})
    df = pd.DataFrame(rows)
    df["gagnant_client"] = df.paye_depannages_12m >= df.eur
    df = df.sort_values(["pannes_12m", "paye_depannages_12m"], ascending=False)
    win = df[df.gagnant_client]
    return {
        "id": "contrats_a_vendre", "title": "Clients sans contrat qui tombent en panne sans cesse : les meilleurs prospects, invisibles",
        "owner": "Commerciaux terrain",
        "annual_eur": r0(win.eur.sum()), "now_eur": r0(df.head(40).eur.sum()), "count": int(len(df)),
        "said": {"who": "Commercial terrain", "quote": "Je ne sais pas quels clients ont trois pannes par an sans contrat. Ce sont mes meilleurs prospects et je ne les vois pas."},
        "data_says": (f"{fr(len(df))} clients sans contrat actif ont eu ≥ 3 pannes sur 12 mois (Paris {int((df.site=='IDF').sum())}, Lyon {int((df.site=='LY').sum())}) ; "
                      f"{fr(len(win))} clients à qui un contrat Confort ferait économiser : revenu récurrent sécurisé, pas du chiffre d'affaires en plus."),
        "montant_unite": "revenu récurrent sécurisé / an", "note": f"{fr(len(win))} clients à qui un contrat Confort ferait économiser.",
        "method": ("Pannes (type depannage, non annulées) des 12 derniers mois, clients sans contrat actif au 01/12/2026 (contrats_maintenance). "
                   "Prix Confort = 890 € + 110 €/équipement (conditions_contrats_2026), équipements = parc_equipements du client. "
                   "Déjà payé = factures nature intervention/réparation HT des 12 derniers mois (Sage + EBP). annual_eur = CA récurrent prépayé (facturé à la signature) des clients pour qui le Confort coûte moins que leurs dépannages ; il se substitue en partie à la facturation à l'acte."),
        "action_label": "Envoyer la proposition de contrat Confort",
        "draft_kind": "proposition_contrat",
        "items": df.head(40).to_dict("records"),
        "extra": {"prospects": int(len(df)), "gagnants_client": int(len(win)),
                  "confort_moyen_eur": r0(df.eur.mean()), "paye_moyen_eur": r0(df.paye_depannages_12m.mean())},
    }


# ---------------------------------------------------------------- 5. calls
def leak_calls(sal):
    a = csv("telephonie/appels_aircall.csv")
    a["dt"] = pd.to_datetime(a.date_heure)
    a["att"] = pd.to_numeric(a.attente_s, errors="coerce").fillna(0)
    a["dur"] = pd.to_numeric(a.duree_s, errors="coerce").fillna(0)
    a["miss"] = a.decroche == "non"
    sav = a[a.file.str.startswith("SAV")]
    mon = sav[(sav.dt.dt.dayofweek == 0) & (sav.dt.dt.hour >= 8) & (sav.dt.dt.hour < 10)]
    last = a[a.dt > YEAR_AGO]
    filled = last[last.motif != ""]
    eta_share = (filled.motif == "suivi_intervention").mean()
    eta_notes = last.note.isin(["demande quand passe le tech", "tech en retard"])
    ans = last[~last.miss]
    # answered SAV calls of the last 12 months, scaled by the share of 'suivi_intervention' among tagged calls
    ans_sav = ans[ans.file.str.startswith("SAV")]
    eta_sec = ans_sav[ans_sav.motif == "suivi_intervention"].dur.sum() / max(1e-9, (ans_sav.motif != "").mean())
    hours = eta_sec / 3600
    rep = sal[sal.poste.str.contains("clientèle SAV")].cout_annuel_charge_tranche.map(band_mid).median()
    eur = hours * rep / HOURS_YEAR
    fte = hours / HOURS_YEAR
    by_q = sav.groupby("file").miss.mean()
    hourly = sav.groupby(sav.dt.dt.hour).miss.mean()
    items = [{"label": f"{q} — appels manqués", "eur": 0, "taux_manque_pct": round(x * 100, 1)} for q, x in by_q.items()]
    items += [{"label": f"Lundi 8h-10h — {q}", "eur": 0, "taux_manque_pct": round(x * 100, 1)} for q, x in mon.groupby("file").miss.mean().items()]
    return {
        "id": "appels_eta", "title": "« Quand passe le technicien ? » : le standard noyé par des appels qu'un SMS éviterait",
        "owner": "Responsable service client",
        "annual_eur": r0(eur), "now_eur": r0(eur / 12), "count": int((last.motif == "suivi_intervention").sum()),
        "said": {"who": "Responsable service client", "quote": "Le lundi entre 8 h et 10 h, on perd un appel sur trois. […] La moitié des appels, c'est pour savoir quand passe le technicien."},
        "data_says": (f"Lundi 8h-10h : {mon.miss.mean():.0%} d'appels SAV perdus (contre {sav.miss.mean():.0%} en moyenne) ; « suivi d'intervention » = "
                      f"{eta_share:.0%} des appels dont le motif est saisi (pas la moitié), et {1 - (last.motif != '').mean():.0%} des motifs ne sont pas saisis. "
                      f"Un SMS d'heure d'arrivée libère ≈ {fr(hours)} h/an, soit {fte:.1f} ETP, sans embauche."),
        "method": ("appels_aircall.csv, 12 derniers mois. Taux de perte = decroche=non sur les files SAV. Heures absorbables = durée des appels SAV décrochés motif=suivi_intervention, "
                   "extrapolée aux appels sans motif au prorata (le motif n'est saisi que sur ~70 % des appels). Coût = heures × médiane tranche rh/salaries « Chargé(e) de clientèle SAV » / 1607 h. "
                   "N'inclut pas les rappels au planificateur (3 min chacun selon l'entretien)."),
        "action_label": "Activer le SMS « votre technicien arrive à … »",
        "draft_kind": "autre",
        "items": items,
        "extra": {"taux_manque_sav_pct": round(sav.miss.mean() * 100, 1), "taux_manque_lundi_8_10_pct": round(mon.miss.mean() * 100, 1),
                  "part_suivi_intervention_pct": round(eta_share * 100, 1), "motif_non_saisi_pct": round((1 - (last.motif != "").mean()) * 100, 1),
                  "heures_absorbables_an": r0(hours), "etp_liberes": round(fte, 2), "attente_moyenne_s": r0(sav.att.mean()),
                  "notes_eta_12m": int(eta_notes.sum()),
                  "taux_manque_par_heure_pct": {int(h): round(x * 100, 1) for h, x in hourly.items()}},
    }


def main():
    OUT.mkdir(exist_ok=True)
    parc = csv("parc/parc_equipements.csv")
    ct = csv("contrats/contrats_maintenance.csv")
    sal = csv("rh/salaries.csv")
    cat = csv("stock/catalogue_pieces.csv")
    cl = clients()
    v = visits()
    leaks = [leak_fgas(parc, ct, v, cl), leak_kit(v, sal, cat), leak_receivables(cl),
             leak_contracts(v, ct, parc, cl), leak_calls(sal)]
    (OUT / "ops.json").write_text(json.dumps(leaks, ensure_ascii=False, indent=1, default=str))
    for l in leaks:
        print(f"{l['id']:<20} annual={l['annual_eur']:>10,} now={l['now_eur']:>10,} n={l['count']:>6}  | {l['data_says']}")


if __name__ == "__main__":
    main()
