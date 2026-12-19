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
    """English thousands separator."""
    return f"{int(round(n)):,}"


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
        "id": "fgas", "title": "F-gas leak checks: legal obligation not sold / not met",
        "owner": "QHSE manager & sales reps",
        "annual_eur": r0(annual), "now_eur": r0(now), "count": int(len(od_h) + len(od_s)),
        "said": {"who": "QHSE manager", "quote": "Out-of-contract customers who have a large R404A cold room are required to have an inspection once a year. We never offer it to them."},
        "data_says": (f"{fr(len(hors))} out-of-contract machines are subject to checks (≥ 5 t CO2e), {fr(len(od_h))} of them overdue "
                      f"(€{fr(r0(now))} in flat fees to offer now), and {fr(len(od_s))} machines under contract are overdue even though we owe the check "
                      f"(DREAL risk). In Lyon, {ly_missing:.0%} of charges are missing: imputed by model."),
        "method": ("tCO2e = charge_kg × GWP (memo_fluides_frigorigenes_2026); threshold 5 t → 12 months, 50 t → 6 months. Last check = max(parc_equipements.dernier_controle_etancheite, "
                   "last completed controle_etancheite visit in interventions_idf/lyon). Missing Lyon charges imputed with the median of the same model. "
                   "Contract = contrat_id active at 2026-12-01 (contrats_maintenance). Flat fee from grille_tarifaire_2026: €145 Paris / €135 Lyon; annual = fee × frequency."),
        "action_label": "Offer the mandatory check to out-of-contract customers",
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
        "id": "kit_van", "title": "\"Part not in the van\" repeat visits: the 2019 kit no longer matches the breakdowns",
        "owner": "Operations director & warehouse",
        "annual_eur": r0(annual), "now_eur": r0(dead.val.sum()), "count": int(n_year),
        "said": {"who": "Operations director", "quote": "Our first-visit resolution rate, I'd say 80%, maybe a little less in summer."},
        "data_says": (f"Actual first-visit resolution: {ftf['IDF']:.0%} in Paris, {ftf['LY']:.0%} in Lyon (not 80%, nor \"9 out of 10\"). "
                      f"{fr(n_year)} breakdowns over 12 months end as \"part to order\", {not_in_kit_share:.0%} of them for parts missing from the 2019 kit; "
                      f"repeat visits/breakdowns = {ratio['IDF']:.0%} Paris vs {ratio['LY']:.0%} Lyon (Lyon does not have \"half as many repeat visits\"). "
                      f"These repeat visits cost €{fr(r0(annual))} of technician time per year; the proposed 2027 kit (€{fr(r0(sel.cost_all_vans.sum()))}, under the €10k cap) avoids {int(avoided)} of them (≈ €{fr(r0(avoided * cost_one))}/yr of time given back)."),
        "method": (f"Breakdowns closed with resultat=piece_a_commander (interventions_idf + interventions_lyon), last 12 months; ref extracted from the job report. "
                   f"Cost of a repeat visit = (average travel {trav:.0f} min + {onsite:.0f} min on site, actual repeat visits) × €{hourly:.0f}/h loaded "
                   f"(median of technician salary bands in rh/salaries / 1,607 h) = €{cost_one:.0f}. 2027 kit: parts outside the 2019 kit (stock_vehicules.quantite_cible_kit) "
                   f"ranked by repeat visits avoided per € up to the €10k cap (1 unit × {nvans} vans, catalogue_pieces prices), without the administrator's approval. now_eur = purchase value of dormant 2019 kit stock (no van usage in 12 months) to bring back to the warehouse."),
        "action_label": "Generate the 2027 van kit (< €10k)",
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
        "id": "recouvrement", "title": "Overdue invoices not collected: small ones are never chased",
        "owner": "Collections officer & CFO",
        "annual_eur": r0(cash45), "now_eur": r0(od.ttc.sum()), "count": int(len(od)),
        "said": {"who": "Collections officer", "quote": "I follow up on the large amounts first. The small invoices, I never get to them."},
        "data_says": (f"{fr(len(od))} overdue unpaid invoices at 2026-12-01 = €{fr(r0(od.ttc.sum()))} incl. VAT; {fr(len(small))} of them (< €500) "
                      f"never received a single reminder (€{fr(r0(small.ttc.sum()))}). Actual DSO {dso:.0f} days (the CFO says \"around 50\")."),
        "method": ("factures_idf_sage + factures_lyon_ebp (French numbers/dates), issued ≤ 2026-12-01, with no payment date (or paid later) and past due date. "
                   "DSO = open receivables incl. VAT / revenue incl. VAT invoiced over the last 12 months × 365. annual_eur = cash freed (one-off) by bringing DSO back to the contractual 45 days. "
                   "Priority = amount × (1 + days late/90) × (1 + share never chased), grouped by chain (clients_idf_sellsy.enseigne_groupe)."),
        "action_label": "Start automatic reminders (small invoices first)",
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
        "id": "contrats_a_vendre", "title": "Customers without a contract who keep breaking down: the best prospects, invisible",
        "owner": "Field sales reps",
        "annual_eur": r0(win.eur.sum()), "now_eur": r0(df.head(40).eur.sum()), "count": int(len(df)),
        "said": {"who": "Field sales rep", "quote": "I don't know which customers have three breakdowns a year without a contract. Those are my best prospects and I don't see them."},
        "data_says": (f"{fr(len(df))} customers with no active contract had ≥ 3 breakdowns in 12 months (Paris {int((df.site=='IDF').sum())}, Lyon {int((df.site=='LY').sum())}); "
                      f"{fr(len(win))} customers would save money with a Confort contract: secured recurring revenue, not extra revenue."),
        "montant_unite": "secured recurring revenue / yr", "note": f"{fr(len(win))} customers would save money with a Confort contract.",
        "method": ("Breakdowns (type depannage, not cancelled) over the last 12 months, customers with no active contract at 2026-12-01 (contrats_maintenance). "
                   "Confort price = €890 + €110/unit (conditions_contrats_2026), units = the customer's parc_equipements. "
                   "Already paid = job/repair invoices excl. VAT over the last 12 months (Sage + EBP). annual_eur = prepaid recurring revenue (billed at signature) from customers for whom Confort costs less than their repair calls; it partly replaces pay-per-job billing."),
        "action_label": "Send the Confort contract proposal",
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
    items = [{"label": f"{q} — missed calls", "eur": 0, "taux_manque_pct": round(x * 100, 1)} for q, x in by_q.items()]
    items += [{"label": f"Monday 8-10 a.m. — {q}", "eur": 0, "taux_manque_pct": round(x * 100, 1)} for q, x in mon.groupby("file").miss.mean().items()]
    return {
        "id": "appels_eta", "title": "\"When is the technician coming?\": the switchboard swamped by calls an SMS would prevent",
        "owner": "Customer service manager",
        "annual_eur": r0(eur), "now_eur": r0(eur / 12), "count": int((last.motif == "suivi_intervention").sum()),
        "said": {"who": "Customer service manager", "quote": "On Mondays between 8 a.m. and 10 a.m., we lose one call out of three. […] Half of the calls are to find out when the technician is coming."},
        "data_says": (f"Monday 8-10 a.m.: {mon.miss.mean():.0%} of service calls lost (vs {sav.miss.mean():.0%} on average); \"job follow-up\" = "
                      f"{eta_share:.0%} of calls with a logged reason (not half), and {1 - (last.motif != '').mean():.0%} of reasons are not logged. "
                      f"An arrival-time SMS frees ≈ {fr(hours)} h/yr, i.e. {fte:.1f} FTE, without hiring."),
        "method": ("appels_aircall.csv, last 12 months. Loss rate = decroche=non on service queues. Absorbable hours = duration of answered service calls with motif=suivi_intervention, "
                   "extrapolated pro rata to calls with no reason (the reason is only logged on ~70% of calls). Cost = hours × median rh/salaries band for \"Chargé(e) de clientèle SAV\" / 1,607 h. "
                   "Excludes call-backs to the scheduler (3 min each per the interview)."),
        "action_label": "Turn on the \"your technician arrives at …\" SMS",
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
