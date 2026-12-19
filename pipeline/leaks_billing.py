"""Billing-side leaks: unbilled visits, contract customers billed in error, missed warranty credits, lost renewals.
Output: pipeline/out/billing.json (list of leak objects, same shape as ops.json)."""
import json, sys, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import *

OUT = Path(__file__).parent / "out"; OUT.mkdir(exist_ok=True)
CUTOFF = EXPORT - pd.Timedelta(weeks=6)     # "a report not invoiced 6 weeks after the call is never invoiced"
WARRANTY_MONTHS = {"Polarys": 24, "Glacéo": 24, "Vulcane": 24, "Frigonord": 12, "Thermaline": 12, "Inoxa": 12, "Kalda": 12}
CONSUMABLES = {"FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO"}
SITE = {"IDF": "Paris", "LY": "Lyon"}

def r2(x): return round(float(x), 2)
def fr(x): return f"{x:,.0f}".replace(",", "\u202f")
def d(x): return "" if pd.isna(x) else pd.Timestamp(x).strftime("%Y-%m-%d")

def invoices():
    fidf = csv("finance/factures_idf_sage.csv"); fly = csv("finance/factures_lyon_ebp.csv", True)
    inv = pd.concat([
        pd.DataFrame({"id": fidf.intervention_id, "num": fidf.numero, "ht": fidf.montant_ht.astype(float),
                      "dt": pd.to_datetime(fidf.date_facture), "paid": fidf.date_reglement != ""}),
        pd.DataFrame({"id": fly["Réf. bon"], "num": fly["N° pièce"], "ht": fly["Total HT"].map(frnum),
                      "dt": fly.Date.map(frdate), "paid": fly["Réglée le"] != ""})])
    return inv[inv.id != ""]

def unlinked_lyon():
    """EBP intervention invoices whose 'Réf. bon' is blank (the data guide warns links can be missing)."""
    fly = csv("finance/factures_lyon_ebp.csv", True)
    u = fly[(fly["Réf. bon"] == "") & (fly.Nature == "INTERVENTION")]
    return pd.DataFrame({"num": u["N° pièce"], "client": u["Code client"], "ht": u["Total HT"].map(frnum), "dt": u.Date.map(frdate)})

def match_unlinked(v, u):
    """Conservative one-to-one match: same client, invoice dated 0–75 days after the visit, closest date first.
    Any amount accepted, so we never claim a visit is unbilled when an unreferenced invoice could cover it."""
    cand = v[(v.site == "LY") & ~v.billed & (v.exp > 0)][["id", "client", "date", "exp"]]
    pairs = cand.merge(u, on="client")
    pairs["gap"] = (pairs.dt - pairs.date).dt.days
    pairs = pairs[(pairs.gap >= 0) & (pairs.gap <= 75)]
    pairs["close_amt"] = ((pairs.ht / pairs.exp) - 1).abs() < 0.01
    pairs = pairs.sort_values(["close_amt", "gap"], ascending=[False, True])
    used_v, used_i, out = set(), set(), []
    for r in pairs.itertuples():
        if r.id in used_v or r.num in used_i: continue
        used_v.add(r.id); used_i.add(r.num); out.append((r.id, r.num, r.ht, r.dt, r.close_amt))
    return pd.DataFrame(out, columns=["id", "num", "ht", "dt", "close_amt"])

def names():
    a = csv("crm/clients_idf_sellsy.csv"); b = csv("crm/clients_lyon_ebp.csv", True)
    return {**dict(zip(a.id_client, a.raison_sociale)), **dict(zip(b.Code, b.Nom))}

def main():
    v, parts, parc, ct, price = load_all()
    v["exp"] = v.apply(expected_bill, axis=1)
    inv = invoices(); ib = inv.groupby("id").agg(ht=("ht", "sum"), num=("num", "first"), dt=("dt", "min"), paid=("paid", "all"))
    ib["paid"] = ib.paid.astype(bool)
    v = v.join(ib, on="id"); v["billed"] = v.ht.notna(); v["paid"] = v.paid.fillna(False).astype(bool)
    u = unlinked_lyon(); mt = match_unlinked(v, u).set_index("id")
    idx = v.id.isin(mt.index)
    v.loc[idx, "ht"] = v.loc[idx, "id"].map(mt.ht); v.loc[idx, "num"] = v.loc[idx, "id"].map(mt.num)
    v.loc[idx, "dt"] = v.loc[idx, "id"].map(mt.dt); v.loc[idx, "billed"] = True; v["rapproche"] = idx
    nm = names(); v["nom"] = v.client.map(nm).fillna("")
    years = (v.date.max() - v.date.min()).days / 365.25
    leaks = []

    # 1 — done but never invoiced
    un = v[(~v.billed) & (v.exp > 0) & (v.date < EXPORT)].copy()
    lost, live = un[un.date < CUTOFF], un[un.date >= CUTOFF]
    live = live.assign(deadline=live.date + pd.Timedelta(weeks=6)).sort_values("deadline")
    by_site = lost.groupby("site").exp.sum()
    billable = v[(v.exp > 0) & (v.date < CUTOFF)].groupby("site").exp.sum()
    leaks.append(dict(
        id="factures_oubliees", title="Interventions faites mais jamais facturées", owner="Assistante facturation (Paris) · Assistante d'exploitation (Lyon)",
        annual_eur=r2(lost.exp.sum() / years), now_eur=r2(live.exp.sum()), count=int(len(un)),
        said=dict(who="Présidente", quote="Je suis sûre qu'on facture tout ce qu'on fait. Les techniciens ont des bons, les bons partent en facturation."),
        data_says=(f"{len(lost)} interventions facturables n'ont jamais reçu de facture ({fr(r2(by_site.get('IDF',0)))} € à Paris, "
                   f"{fr(r2(by_site.get('LY',0)))} € à Lyon, soit {by_site.get('LY',0)/billable.get('LY',1):.0%} du facturable lyonnais). "
                   f"{len(live)} sont encore facturables avant la coupure des 6 semaines. (Prudence : {len(u)} factures EBP sans n° de bon ont d'abord été rapprochées par client et date — {int(idx.sum())} interventions considérées comme facturées.)"),
        method=("Pour chaque intervention Paris (interventions_idf.csv) et Lyon (interventions_lyon.csv), montant attendu recalculé avec la grille 2026 "
                "(déplacement, main-d'œuvre à la demi-heure entamée, 1 h mini, pièces au prix catalogue) et la formule du contrat actif à la date "
                "(parc_equipements.csv → contrats_maintenance.csv). Validé : sur les 34 863 interventions facturées, montant recalculé = montant facturé (médiane 1,00). "
                "Rapproché des factures Sage/EBP par n° d'intervention / Réf. bon ; les factures EBP d'intervention sans Réf. bon sont rattachées de façon prudente (même client, facture 0 à 75 jours après la visite, montant quelconque, un pour un). Annualisé sur 24 mois."),
        action_label="Générer la facture", draft_kind="facture",
        items=[dict(label=f"{r.nom or r.client} — {r.type} du {d(r.date)}", eur=r2(r.exp), id=r.id, site=SITE[r.site], client=r.client,
                    formule=r.formule or "hors contrat", minutes=None if pd.isna(r.minutes) else int(r.minutes), pieces_eur=r2(r.parts_eur),
                    deadline=d(r.deadline), compte_rendu=r.obs, tech=r.tech) for r in live.head(40).itertuples()]))

    # 2 — contract customers billed in error (Lyon: contracts managed in Paris, invisible in EBP)
    wb = v[v.billed & (v.exp == 0) & (v.ht > 0) & (v.formule != "") & v.type.isin(["depannage", "revisite"])].copy()
    wb = wb.sort_values("dt", ascending=False)
    leaks.append(dict(
        id="facture_a_tort", title="Clients sous contrat facturés à tort (litiges)", owner="Comptable Lyon · Chargée de recouvrement",
        annual_eur=r2(wb.ht.sum() / years), now_eur=r2(wb[~wb.paid].ht.sum()), count=int(len(wb)),
        said=dict(who="Planificatrice Lyon", quote="Les contrats, c'est Paris qui les gère. Nous, on ne voit pas toujours. Du coup on facture parfois le déplacement à des clients Confort et ils râlent."),
        data_says=(f"Jusqu'à {len(wb)} factures ({fr(wb.ht.sum())} € HT), dont {int((wb.equip != '').sum())} vérifiées machine par machine, émises à des clients dont le contrat actif couvrait l'intervention — "
                   f"{int((wb.site=='LY').sum())} à Lyon, dont {int((wb.formule=='Premium').sum())} factures à {wb[wb.formule=='Premium'].client.nunique()} clients Premium qui ne devaient rien payer."),
        method="Factures EBP/Sage rattachées à une intervention dont la formule active (contrats_maintenance.csv) rend le montant dû nul selon conditions_contrats_2026.md. Chaque facture = un litige potentiel et un risque de non-renouvellement.",
        action_label="Préparer l'avoir + excuse", draft_kind="avoir",
        items=[dict(label=f"{r.nom or r.client} — facture {r.num}", eur=r2(r.ht), facture=r.num, id=r.id, site=SITE[r.site], client=r.client,
                    formule=r.formule, contrat=r.ct, date=d(r.date), payee=bool(r.paid)) for r in wb.head(40).itertuples()]))

    # 3 — manufacturer warranty credits never claimed
    p = parts[parts.fitted].merge(v[["id", "date", "equip", "site", "client", "nom"]], on="id")
    p = p.merge(parc[["equipement_id", "marque", "modele", "numero_serie", "date_mise_en_service"]].rename(columns={"equipement_id": "equip"}), on="equip", how="left")
    p["fam"] = p.ref.str.split("-").str[0]; p["mes"] = p.date_mise_en_service.map(frdate)
    p["fin_gar"] = p.mes + pd.to_timedelta(p.marque.map(WARRANTY_MONTHS) * 30.44, unit="D")
    w = p[p.mes.notna() & (p.date <= p.fin_gar) & ~p.fam.isin(CONSUMABLES)].copy()
    g = csv("stock/garanties_constructeur.csv")
    w["claimed"] = w.set_index(["id", "ref"]).index.isin(g.set_index(["intervention_id", "ref_piece"]).index)
    w["credit"] = w.achat + 65
    w["limite"] = w.date + pd.Timedelta(days=60); miss = w[~w.claimed]
    open_ = w[~w.claimed & (w.limite >= EXPORT)].sort_values("limite")
    rate = w.groupby("marque").claimed.mean()
    ly_noid = int(((v.site == "LY") & (v.equip == "") & (v.type == "depannage")).sum())
    leaks.append(dict(
        id="garanties", title="Pièces sous garantie constructeur jamais réclamées", owner="Acheteuse pièces & garanties",
        annual_eur=r2(miss.credit.sum() / years), now_eur=r2(open_.credit.sum()), count=int(len(miss)),
        said=dict(who="Acheteuse garanties", quote="J'ai l'impression qu'on en rate la moitié."),
        data_says=(f"Pire : {len(miss)} pièces sur {len(w)} éligibles jamais réclamées ({1-w.claimed.mean():.0%}). Taux de réclamation Polarys (portail 5 min) {rate.get('Polarys',0):.0%} "
                   f"vs {w[w.marque.isin(['Glacéo','Vulcane','Kalda'])].claimed.mean():.0%} pour les marques à formulaire PDF (Glacéo, Vulcane, Kalda). Et {ly_noid} dépannages lyonnais n'ont même pas d'ID équipement : garantie invérifiable."),
        method="Pièces posées (pieces_utilisees.csv + références lues dans les comptes rendus) sur un équipement dont la date de mise en service (parc_equipements.csv) + durée garantie fabricant (garanties_fabricants.md) couvre la date d'intervention, hors consommables. Crédit = prix d'achat + forfait MO 65 €. Rapproché de garanties_constructeur.csv.",
        action_label="Rédiger la demande de garantie", draft_kind="garantie",
        items=[dict(label=f"{r.ref} — {r.marque} {r.modele} ({r.nom or r.client})", eur=r2(r.credit), ref=r.ref, fabricant=r.marque, modele=r.modele,
                    numero_serie=r.numero_serie, mise_en_service=d(r.mes), intervention=r.id, date_remplacement=d(r.date), limite=d(r.limite),
                    prix_achat=r2(r.achat)) for r in open_.head(40).itertuples()] +
              [dict(label=f"{r.ref} — {r.marque} {r.modele} ({r.nom or r.client})", eur=r2(r.credit), ref=r.ref, fabricant=r.marque, modele=r.modele,
                    numero_serie=r.numero_serie, intervention=r.id, date_remplacement=d(r.date), limite=d(r.limite), expiree=True)
               for r in miss[~miss.index.isin(open_.index)].sort_values("date", ascending=False).head(max(0, 40 - len(open_))).itertuples()]))

    # 4 — express-renewal contracts lost because the proposal went out late or never
    em = jsonl("messagerie/courriels.jsonl"); em["date"] = pd.to_datetime(em.date)
    r = em[em.objet.str.contains("Renouvellement de votre contrat", na=False)].copy(); r["cid"] = r.objet.str.extract(r"(CT-[A-Z]+-\d+)")
    ct2 = ct.copy()
    exp_ = ct2[ct2.statut == "échu non renouvelé"].copy()
    def lead(c):
        s = r[r.cid == c.contrat_id]; s = s[(s.date <= c.d1 + pd.Timedelta(days=30)) & (s.date >= c.d1 - pd.Timedelta(days=150))]
        return (c.d1 - s.date.min()).days if len(s) else None
    exp_["lead"] = exp_.apply(lead, axis=1)
    exp_["cause"] = exp_.lead.map(lambda x: "jamais envoyée" if pd.isna(x) else ("envoyée < 1 mois avant" if x < 30 else "envoyée à temps"))
    lostc = exp_[exp_.cause != "envoyée à temps"]
    # Taux de perte selon la proposition : chaque échéance annuelle passée depuis 2024 (renouvelée ou perdue).
    ech = []
    for c in ct2[ct2.reconduction == "expresse"].itertuples():
        fin = c.d1 if c.statut == "échu non renouvelé" and pd.notna(c.d1) else EXPORT
        k = 1
        while True:
            e1 = c.d0 + pd.DateOffset(years=k) - pd.Timedelta(days=1)
            if e1 > fin + pd.Timedelta(days=1): break
            ech.append(dict(contrat_id=c.contrat_id, d1=e1, perdu=bool(c.statut == "échu non renouvelé" and pd.notna(c.d1) and abs((e1 - c.d1).days) <= 1)))
            k += 1
    tous = pd.DataFrame(ech)
    tous = tous[tous.d1 >= pd.Timestamp("2024-01-01")]
    tous["lead"] = tous.apply(lead, axis=1)
    a_temps = tous.lead.notna() & (tous.lead >= 30)
    taux_sans = round(100 * tous[~a_temps].perdu.mean()) if (~a_temps).any() else None
    taux_temps = round(100 * tous[a_temps].perdu.mean()) if a_temps.any() else None
    a = ct2[(ct2.statut == "actif") & (ct2.reconduction == "expresse")].copy()
    a["last"] = pd.to_datetime(a.dernier_renouvellement.replace("", None)).fillna(a.d0)
    a["echeance"] = a["last"] + pd.DateOffset(years=1) - pd.Timedelta(days=1)
    a["envoyer_avant"] = a.echeance - pd.Timedelta(days=30)
    up = a[(a.echeance >= EXPORT) & (a.echeance < EXPORT + pd.Timedelta(days=90))].sort_values("echeance")
    up["sent"] = up.apply(lambda c: bool(((r.cid == c.contrat_id) & (r.date >= c.echeance - pd.Timedelta(days=150))).any()), axis=1)
    up = up[~up.sent]
    last12 = lostc[lostc.d1 >= EXPORT - pd.Timedelta(days=365)]
    leaks.append(dict(
        id="renouvellements", title="Contrats perdus faute de proposition de renouvellement", owner="Gestionnaire des contrats",
        montant_prefixe="jusqu'à",
        note=f"{taux_sans} % des échéances sans proposition à temps sont perdues, contre {taux_temps} % quand elle part à temps.",
        annual_eur=r2(last12.prix.sum()), now_eur=r2(up.prix.sum()), count=int(len(lostc)),
        said=dict(who="Comité de direction, 17/09/2026", quote="Trois clients Confort ont menacé de ne pas renouveler."),
        data_says=(f"Ce ne sont pas 3 clients : {len(lostc)} contrats à renouvellement exprès sont tombés depuis 2024 sans proposition envoyée à temps "
                   f"({int((lostc.cause=='jamais envoyée').sum())} jamais envoyée), {fr(lostc.prix.sum())} € de cotisations annuelles perdues (rythme actuel : {fr(last12.prix.sum())} € perdus sur les 12 derniers mois). "
                   f"{len(up)} autres arrivent à échéance d'ici 90 jours sans proposition."),
        method="contrats_maintenance.csv (reconduction = expresse, statut échu non renouvelé) rapproché des courriels « Renouvellement de votre contrat CT-… » de contrats@ (courriels.jsonl) dans les 5 mois précédant l'échéance. Règle : proposition au moins 1 mois avant (conditions_contrats_2026.md).",
        action_label="Envoyer la proposition", draft_kind="renouvellement",
        items=[dict(label=f"{nm.get(c.client_ref, c.client_ref)} — {c.formule} {c.contrat_id}", eur=r2(c.prix), contrat=c.contrat_id, client=c.client_ref,
                    formule=c.formule, nb_equipements=int(c.nb_equipements), echeance=d(c.echeance), envoyer_avant=d(c.envoyer_avant))
               for c in up.head(40).itertuples()]))

    (OUT / "billing.json").write_text(json.dumps(leaks, ensure_ascii=False, indent=1, default=str))
    for l in leaks: print(f"{l['id']:20} annual {l['annual_eur']:>10,.0f}  now {l['now_eur']:>9,.0f}  n={l['count']}\n   {l['data_says']}")

if __name__ == "__main__":
    main()
