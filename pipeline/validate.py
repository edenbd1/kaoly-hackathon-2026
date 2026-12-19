"""Validation gate: the billing model must reproduce what Sage/EBP actually invoiced before any leak is trusted.
Exit code 1 if the model drifts. Run: python3 pipeline/validate.py"""
import sys, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import load_all, expected_bill
from leaks_billing import invoices

v, *_ = load_all()
v["exp"] = v.apply(expected_bill, axis=1)
ib = invoices().groupby("id").ht.sum()
b = v.join(ib, on="id"); b = b[b.ht.notna() & (b.exp > 0)]
ratio = b.ht / b.exp
exact = ((ratio - 1).abs() < 0.01).mean()
within10 = ((ratio - 1).abs() <= 0.10).mean()
print(f"visits invoiced: {len(b):,} | median billed/expected: {ratio.median():.3f} | exact to 1%: {exact:.1%}")
print(f"within 10%: {within10:.1%}")
for site, g in b.groupby("site"):
    r = g.ht / g.exp
    print(f"  {site}: n={len(g):,} median={r.median():.3f} exact={((r - 1).abs() < 0.01).mean():.1%}")
import json
from leaks_billing import names
nm = names()
b["ecart"] = b.ht - b.exp
top = b.reindex(b.ecart.abs().sort_values(ascending=False).index).head(25)
ecarts = [dict(id=r.id, site="Paris" if r.site == "IDF" else "Lyon", client=r.client, nom=nm.get(r.client, ""), type=r.type, formule=r.formule or "hors contrat",
               facture_ht=round(float(r.ht), 2), attendu_ht=round(float(r.exp), 2), ecart=round(float(r.ecart), 2)) for r in top.itertuples()]
(Path(__file__).parent / "out").mkdir(exist_ok=True)
(Path(__file__).parent / "out" / "ecarts.json").write_text(json.dumps(ecarts, ensure_ascii=False))
ok = 0.98 <= ratio.median() <= 1.02 and exact >= 0.6
print("GATE", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
