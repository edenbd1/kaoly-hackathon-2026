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
    recent = u[u.date >= cut - pd.Timedelta(days=60)].sort_values("manque", ascending=False)
    sous = dict(
        id="sous_facturation", title="Factures émises… mais sans les pièces posées", owner="Assistante d'exploitation (Lyon) · Facturation",
        annual_eur=r2(u.manque.sum() / years), now_eur=r2(recent.manque.sum()), count=int(len(u)),
        said=dict(who="DAF (note aux comptes 2024-2026)", quote="Les causes que je vois : interventions facturées en retard ou pas du tout à Lyon, revisites, intérim au plateau, et un encours qui grossit. Je n'ai pas de chiffre pour chacune."),
        data_says=(f"Le chiffre : {len(u)} factures sont en dessous de la grille ({fr(u.manque.sum())} € HT manquants sur 24 mois, {int((u.site=='LY').sum())} à Lyon). "
                   f"Dans {int(u.pieces_oubliees.sum())} cas, l'écart est exactement le prix des pièces notées sur le bon : la pièce a été posée, jamais facturée."),
        method="Factures rattachées à une intervention (Sage/EBP) comparées au montant recalculé (grille 2026 + contrat actif + pièces de pieces_utilisees.csv ou lues dans le compte rendu d'un dépannage résolu). Écart > 1 % en défaveur de Brévane. now_eur = écarts des 3 derniers mois, encore rattrapables par facture complémentaire.",
        action_label="Préparer la facture complémentaire", draft_kind="facture",
        items=[dict(label=f"{nm.get(r.client, r.client)} — facture {r.num}", eur=r2(r.manque), id=r.id, facture=r.num, site="Paris" if r.site == "IDF" else "Lyon",
                    client=r.client, formule=r.formule or "hors contrat", facture_ht=r2(r.ht), attendu_ht=r2(r.exp), pieces_eur=r2(r.parts_eur),
                    date=d(r.date), compte_rendu=r.obs) for r in recent.head(40).itertuples()])

    dv = csv("commerce/devis.csv"); dv["dd"] = pd.to_datetime(dv.date_demande); dv["de"] = pd.to_datetime(dv.date_envoi.replace("", None))
    dv["m"] = dv.montant_ht.astype(float); dv["delai"] = (dv.de - dv.dd).dt.days
    done = dv[dv.statut.isin(["accepte", "refuse", "sans_reponse"])].copy()
    done["bucket"] = pd.cut(done.delai, [-1, 2, 5, 10, 20, 9999], labels=["≤ 2 j", "3-5 j", "6-10 j", "11-20 j", "> 20 j"])
    acc = done.groupby("bucket").apply(lambda g: (g.statut == "accepte").mean())
    base_rate = acc["3-5 j"]
    slow = done[done.delai > 5]
    uplift = sum(g.m.sum() * max(0, base_rate - acc[k]) for k, g in slow.groupby("bucket") if len(g))
    todo = dv[dv.statut == "a_envoyer"].sort_values("dd")
    adv = csv("rh/salaries.csv").set_index("matricule")
    devis = dict(
        id="devis_lents", title="Devis envoyés trop tard : le client signe ailleurs", owner="Administration des ventes (3 assistantes)",
        annual_eur=r2(uplift / 2), now_eur=r2(todo.m.sum()), count=int(len(slow) + len(todo)),
        said=dict(who="Commercial terrain", quote="Nos devis partent en 48 heures. Enfin, c'était le cas."),
        data_says=(f"Délai médian d'envoi : {done.delai.median():.0f} jours. Taux d'acceptation {acc['≤ 2 j']:.0%} quand le devis part sous 48 h, "
                   f"{acc['> 20 j']:.0%} au-delà de 20 jours. {len(todo)} devis ({fr(todo.m.sum())} € HT) ne sont toujours pas partis, le plus ancien demandé le {todo.dd.min():%d/%m/%Y}."),
        method=(f"commerce/devis.csv, 24 mois. annual_eur = CA supplémentaire si les devis envoyés en plus de 5 jours avaient le taux d'acceptation observé à 3-5 jours "
                f"({base_rate:.0%}) — hypothèse prudente, corrélation et non causalité ; du chiffre d'affaires, pas de la marge. now_eur = devis au statut « a_envoyer »."),
        action_label="Rédiger le devis maintenant", draft_kind="autre",
        items=[dict(label=f"{r.devis_id} — {r.objet} ({nm.get(r.client_ref, r.client_ref)})", eur=r2(r.m), devis=r.devis_id, agence=r.agence, client=r.client_ref,
                    objet=r.objet, demande_le=d(r.dd), attente_jours=int((EXPORT - r.dd).days),
                    redige_par=(adv.loc[r.redige_par, "prenom"] + " " + adv.loc[r.redige_par, "nom"]) if r.redige_par in adv.index else r.redige_par)
               for r in todo.head(40).itertuples()],
        extra={"acceptation_" + str(k).replace(" ", ""): round(float(x) * 100, 1) for k, x in acc.items()} | {"delai_median_j": float(done.delai.median())})
    (OUT / "devis.json").write_text(json.dumps([sous, devis], ensure_ascii=False, default=str))
    for l in (sous, devis): print(l["id"], l["annual_eur"], l["now_eur"], "\n  ", l["data_says"])

if __name__ == "__main__":
    main()
