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
        id="sous_facturation", title="Invoices issued… but without the parts fitted", owner="Operations assistant (Lyon) · Billing",
        annual_eur=r2(pu.manque.sum() / years), now_eur=r2(recent[recent.pieces_oubliees].manque.sum()), count=int(len(pu)),
        said=dict(who="CFO (note to the 2024-2026 accounts)", quote="The causes I see: service calls invoiced late or not at all in Lyon, repeat visits, temp staff at the service desk, and growing receivables. I do not have a figure for each."),
        data_says=(f"The figure: {len(pu)} invoices ({int((pu.site=='LY').sum())} in Lyon) leave out exactly the price of the parts noted on the paper work order — fitted, never billed: "
                   f"€{fr(pu.manque.sum())} excl. VAT over 24 months. (The {len(u) - len(pu)} other gaps below the rate card, and the {len(over)} above it, stay within the engine's margin of error: not counted.)"),
        method="Invoices linked to a job (Sage/EBP) compared with the recomputed amount (2026 rate card + active contract + parts from pieces_utilisees.csv or read from the report of a resolved repair). Gap > 1% against Brévane. Only cases where the gap = price of the noted parts are counted. now_eur = those cases within the 6-week window of the closing rule (conditions_contrats_2026.md), so still billable.",
        action_label="Prepare the supplementary invoice", draft_kind="facture",
        items=[dict(label=f"{nm.get(r.client, r.client)} — invoice {r.num}", eur=r2(r.manque), id=r.id, facture=r.num, site="Paris" if r.site == "IDF" else "Lyon",
                    client=r.client, formule=r.formule or "hors contrat", facture_ht=r2(r.ht), attendu_ht=r2(r.exp), pieces_eur=r2(r.parts_eur),
                    date=d(r.date), compte_rendu=r.obs) for r in recent[recent.pieces_oubliees].head(40).itertuples()] + [dict(label=f"{nm.get(r.client, r.client)} — invoice {r.num} (past deadline)", eur=r2(r.manque), id=r.id, facture=r.num, site="Paris" if r.site == "IDF" else "Lyon",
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
        id="devis_lents", title="Quotes sent too late: the customer signs elsewhere (ceiling)", owner="Sales administration (3 assistants)",
        annual_eur=r2(uplift / 2), now_eur=r2(todo.m.sum() * overall_rate), count=int(len(slow) + len(todo)),
        said=dict(who="Field sales rep", quote="Our quotes go out in 48 hours. Well, that used to be the case."),
        data_says=(f"Median time to send: {done.delai.median():.0f} days. Acceptance rate {acc['≤ 2 j']:.0%} when the quote goes out within 48 h, "
                   f"{acc['> 20 j']:.0%} beyond 20 days. {len(todo)} quotes (€{fr(todo.m.sum())} excl. VAT) still haven't gone out, the oldest requested on {todo.dd.min():%Y-%m-%d}."),
        method=(f"commerce/devis.csv, 24 months. annual_eur = extra revenue if quotes sent after more than 5 days had the (€-weighted) acceptance rate of quotes "
                f"sent within 5 days, computed quote type by quote type (families ≥ 100 quotes; installations are both slower and less often accepted) — this is a ceiling: correlation, not causation; "
                f"revenue, not margin. now_eur = expected revenue of the {len(todo)} \"a_envoyer\" quotes (€{fr(todo.m.sum())} excl. VAT face value × {overall_rate:.0%} average €-weighted acceptance)."),
        action_label="Write the quote now", draft_kind="autre",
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
        id="encours_depasse", title="Customers over their credit limit… still being serviced", owner="Collections officer · Lyon scheduler",
        annual_eur=0, now_eur=r2(y.dep.sum()), count=int(len(y)),
        said=dict(who="CFO", quote="The chains aren't financing us, we are financing them."),
        data_says=(f"{len(y)} Lyon customers owe more than the credit limit Brévane granted them in EBP: €{fr(y.du.sum())} incl. VAT owed against €{fr(y.lim.sum())} authorised "
                   f"(€{fr(y.dep.sum())} over). {int((y.visites_90j > 0).sum())} of them were still serviced in the last 90 days, without anyone noticing."),
        method="crm/clients_lyon_ebp.csv (Encours autorisé, French format) vs factures_lyon_ebp.csv unpaid at 2026-12-01 (incl. VAT). Lyon visits in the last 90 days. The amount overlaps the Collections card: do not add them up. (Sellsy, on the Paris side, has no credit-limit field.)",
        action_label="Warn before the next visit", draft_kind="relance_paiement",
        items=[dict(label=f"{r.Nom} — owes €{fr(r.du)} vs €{fr(r.lim)} authorised", eur=r2(r.dep), client=r.Index, encours_autorise=r2(r.lim), du_ttc=r2(r.du),
                    factures_ouvertes=int(r.n), plus_ancienne_echeance=d(r.oldest), visites_90j=int(r.visites_90j)) for r in y.head(40).itertuples()])
    (OUT / "devis.json").write_text(json.dumps([sous, devis, encours], ensure_ascii=False, default=str))
    for l in (sous, devis, encours): print(l["id"], l["annual_eur"], l["now_eur"], "\n  ", l["data_says"])

if __name__ == "__main__":
    main()
