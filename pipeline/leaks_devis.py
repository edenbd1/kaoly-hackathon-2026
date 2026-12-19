"""Two more leaks: invoices below the rate card (parts fitted but left off the invoice) and slow quotes.
Output: pipeline/out/devis.json"""
import json, sys, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import *
from leaks_billing import invoices, names, fr, r2, d

OUT = Path(__file__).parent / "out"

def main():
    v, parts, parc, ct, price = load_all()
    v["exp"] = v.apply(expected_bill, axis=1)
    inv = invoices(); ib = inv.groupby("id").agg(ht=("ht", "sum"), num=("num", "first"), dt=("dt", "min"))
    b = v.join(ib, on="id"); b = b[b.ht.notna() & (b.exp > 0)].copy()
    b["manque"] = b.exp - b.ht
    nm = names(); years = (v.date.max() - v.date.min()).days / 365.25
    u = b[b.manque > 0.01 * b.exp].copy()
    u["pieces_oubliees"] = (u.manque - u.parts_eur).abs() < 1
    cut = EXPORT - pd.Timedelta(weeks=6)
    pu = u[u.pieces_oubliees]
    recent = u[u.date >= cut].sort_values("manque", ascending=False)
    over = b[b.manque < -0.01 * b.exp]
    sous = dict(
        id="sous_facturation", title="Factures émises… mais sans les pièces posées", owner="Assistante d'exploitation (Lyon) · Facturation",
        annual_eur=r2(pu.manque.sum() / years), now_eur=r2(recent[recent.pieces_oubliees].manque.sum()), count=int(len(pu)),
        said=dict(who="DAF (note aux comptes 2024-2026)", quote="Les causes que je vois : interventions facturées en retard ou pas du tout à Lyon, revisites, intérim au plateau, et un encours qui grossit. Je n'ai pas de chiffre pour chacune."),
        data_says=(f"Le chiffre : {len(pu)} factures ({int((pu.site=='LY').sum())} à Lyon) oublient exactement le prix des pièces notées sur le bon papier — posées, jamais facturées : "
                   f"{fr(pu.manque.sum())} € HT sur 24 mois. (Les {len(u) - len(pu)} autres écarts en dessous de la grille, et les {len(over)} au-dessus, restent dans la marge d'erreur du moteur : non comptés.)"),
        method="Factures rattachées à une intervention (Sage/EBP) comparées au montant recalculé (grille 2026 + contrat actif + pièces de pieces_utilisees.csv ou lues dans le compte rendu d'un dépannage résolu). Écart > 1 % en défaveur de Brévane. Ne sont comptés que les cas où l'écart = prix des pièces notées. now_eur = ces cas dans la fenêtre de 6 semaines de la règle de clôture (conditions_contrats_2026.md), donc encore facturables.",
        action_label="Préparer la facture complémentaire", draft_kind="facture",
        items=[dict(label=f"{nm.get(r.client, r.client)} — facture {r.num}", eur=r2(r.manque), id=r.id, facture=r.num, site="Paris" if r.site == "IDF" else "Lyon",
                    client=r.client, formule=r.formule or "hors contrat", facture_ht=r2(r.ht), attendu_ht=r2(r.exp), pieces_eur=r2(r.parts_eur),
                    date=d(r.date), compte_rendu=r.obs) for r in recent[recent.pieces_oubliees].head(40).itertuples()] + [dict(label=f"{nm.get(r.client, r.client)} — facture {r.num} (hors délai)", eur=r2(r.manque), id=r.id, facture=r.num, site="Paris" if r.site == "IDF" else "Lyon",
                    client=r.client, facture_ht=r2(r.ht), attendu_ht=r2(r.exp), pieces_eur=r2(r.parts_eur), date=d(r.date), expiree=True) for r in pu.sort_values("date", ascending=False).head(25).itertuples()])

    dv = csv("commerce/devis.csv"); dv["dd"] = pd.to_datetime(dv.date_demande); dv["de"] = pd.to_datetime(dv.date_envoi.replace("", None))
    dv["m"] = dv.montant_ht.astype(float); dv["delai"] = (dv.de - dv.dd).dt.days
    done = dv[dv.statut.isin(["accepte", "refuse", "sans_reponse"])].copy()
    done["bucket"] = pd.cut(done.delai, [-1, 2, 5, 10, 20, 9999], labels=["≤ 2 j", "3-5 j", "6-10 j", "11-20 j", "> 20 j"])
    acc = done.groupby("bucket").apply(lambda g: (g.statut == "accepte").mean())
    base_rate = acc["3-5 j"]
    slow = done[done.delai > 5]
    # value-weighted acceptance, computed within each quote type (installations are both slower and less accepted)
    def vrate(g): return g.m[g.statut == "accepte"].sum() / g.m.sum() if g.m.sum() else 0
    uplift = 0.0
    for obj, g in done.groupby("objet"):
        if len(g) < 100: continue      # small quote families are too noisy to estimate a rate
        fast, slow_g = g[g.delai <= 5], g[g.delai > 5]
        uplift += slow_g.m.sum() * max(0, vrate(fast) - vrate(slow_g))
    overall_rate = vrate(done)
    todo = dv[dv.statut == "a_envoyer"].sort_values("dd")
    adv = csv("rh/salaries.csv").set_index("matricule")
    devis = dict(
        id="devis_lents", title="Devis envoyés trop tard : le client signe ailleurs (plafond)", owner="Administration des ventes (3 assistantes)",
        annual_eur=r2(uplift / 2), now_eur=r2(todo.m.sum() * overall_rate), count=int(len(slow) + len(todo)),
        said=dict(who="Commercial terrain", quote="Nos devis partent en 48 heures. Enfin, c'était le cas."),
        data_says=(f"Délai médian d'envoi : {done.delai.median():.0f} jours. Taux d'acceptation {acc['≤ 2 j']:.0%} quand le devis part sous 48 h, "
                   f"{acc['> 20 j']:.0%} au-delà de 20 jours. {len(todo)} devis ({fr(todo.m.sum())} € HT) ne sont toujours pas partis, le plus ancien demandé le {todo.dd.min():%d/%m/%Y}."),
        method=(f"commerce/devis.csv, 24 mois. annual_eur = CA supplémentaire si les devis envoyés en plus de 5 jours avaient le taux d'acceptation (pondéré en €) des devis "
                f"envoyés sous 5 jours, calculé type de devis par type de devis (familles ≥ 100 devis ; les installations sont à la fois plus lentes et moins acceptées) — c'est un plafond : corrélation, pas causalité ; "
                f"du chiffre d'affaires, pas de la marge. now_eur = CA attendu des {len(todo)} devis « a_envoyer » ({fr(todo.m.sum())} € HT de valeur faciale × {overall_rate:.0%} d'acceptation moyenne en €)."),
        action_label="Rédiger le devis maintenant", draft_kind="autre",
        items=[dict(label=f"{r.devis_id} — {r.objet} ({nm.get(r.client_ref, r.client_ref)})", eur=r2(r.m), devis=r.devis_id, agence=r.agence, client=r.client_ref,
                    objet=r.objet, demande_le=d(r.dd), attente_jours=int((EXPORT - r.dd).days),
                    redige_par=(adv.loc[r.redige_par, "prenom"] + " " + adv.loc[r.redige_par, "nom"]) if r.redige_par in adv.index else r.redige_par)
               for r in todo.head(40).itertuples()],
        extra={"acceptation_" + str(k).replace(" ", ""): round(float(x) * 100, 1) for k, x in acc.items()} | {"delai_median_j": float(done.delai.median())})
    # credit limit: Lyon EBP holds an authorised outstanding per customer ("Encours autorisé"); nobody checks it before dispatching
    lyc = csv("crm/clients_lyon_ebp.csv", True); lyc["lim"] = lyc["Encours autorisé"].map(frnum)
    fly = csv("finance/factures_lyon_ebp.csv", True)
    f = pd.DataFrame({"c": fly["Code client"], "ttc": fly["Total TTC"].map(frnum), "d": fly.Date.map(frdate), "due": fly["Echéance"].map(frdate), "pay": fly["Réglée le"].map(frdate)})
    o = f[(f.d <= EXPORT) & (f.pay.isna() | (f.pay > EXPORT))].groupby("c").agg(du=("ttc", "sum"), n=("ttc", "size"), oldest=("due", "min"))
    x = lyc.set_index("Code").join(o, how="inner"); x["dep"] = x.du - x.lim
    y = x[(x.dep > 0) & x.lim.notna()].sort_values("dep", ascending=False)
    served = v[(v.site == "LY") & (v.date >= EXPORT - pd.Timedelta(days=90)) & (v.date < EXPORT)].groupby("client").size()
    y["visites_90j"] = y.index.map(served).fillna(0).astype(int)
    encours = dict(
        id="encours_depasse", title="Clients au-delà de leur encours autorisé… toujours dépannés", owner="Chargée de recouvrement · Planificatrice Lyon",
        annual_eur=0, now_eur=r2(y.dep.sum()), count=int(len(y)),
        said=dict(who="DAF", quote="Les chaînes ne nous financent pas, c'est nous qui les finançons."),
        data_says=(f"{len(y)} clients lyonnais doivent plus que l'encours que Brévane leur a accordé dans EBP : {fr(y.du.sum())} € TTC dus pour {fr(y.lim.sum())} € autorisés "
                   f"(dépassement {fr(y.dep.sum())} €). {int((y.visites_90j > 0).sum())} d'entre eux ont encore été dépannés ces 90 derniers jours, sans que personne ne le voie."),
        method="crm/clients_lyon_ebp.csv (Encours autorisé, format français) vs factures_lyon_ebp.csv non réglées au 01/12/2026 (TTC). Visites lyonnaises des 90 derniers jours. Le montant recoupe la carte Recouvrement : à ne pas additionner. (Sellsy, côté Paris, n'a pas de champ encours.)",
        action_label="Prévenir avant la prochaine visite", draft_kind="relance_paiement",
        items=[dict(label=f"{r.Nom} — dû {fr(r.du)} € pour {fr(r.lim)} € autorisés", eur=r2(r.dep), client=r.Index, encours_autorise=r2(r.lim), du_ttc=r2(r.du),
                    factures_ouvertes=int(r.n), plus_ancienne_echeance=d(r.oldest), visites_90j=int(r.visites_90j)) for r in y.head(40).itertuples()])
    (OUT / "devis.json").write_text(json.dumps([sous, devis, encours], ensure_ascii=False, default=str))
    for l in (sous, devis, encours): print(l["id"], l["annual_eur"], l["now_eur"], "\n  ", l["data_says"])

if __name__ == "__main__":
    main()
