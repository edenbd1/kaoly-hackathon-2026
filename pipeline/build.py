"""Run every leak module and merge into web/data/brain.json for the CEO 'Lundi matin' board.
Leaks are grouped so we never add apples and oranges:
  perte     — money already earned and lost every year (P&L)
  cash      — one-shot cash trapped in receivables
  croissance— new revenue Brévane 1.0 never asked for
  risque    — liabilities / disputes"""
import json, subprocess, sys
from datetime import datetime
from pathlib import Path
HERE = Path(__file__).parent; OUT = HERE / "out"; WEB = HERE.parent / "web" / "data"

CATEGORY = {"factures_oubliees": "perte", "renouvellements": "perte", "kit_van": "perte", "garanties": "perte", "appels_eta": "perte",
            "recouvrement": "cash", "fgas": "croissance", "contrats_a_vendre": "croissance", "facture_a_tort": "risque"}
LABEL = {"perte": "Argent déjà gagné qui fuit chaque année", "cash": "Trésorerie bloquée (une fois)",
         "croissance": "Revenus que Brévane 1.0 ne demande jamais", "risque": "Litiges créés par nos propres erreurs"}

def main():
    subprocess.run([sys.executable, str(HERE / "validate.py")], check=True)  # gate: model must match real invoices
    for m in ("leaks_billing.py", "leaks_ops.py"):
        subprocess.run([sys.executable, str(HERE / m)], check=True, stdout=subprocess.DEVNULL)
    leaks = json.loads((OUT / "billing.json").read_text()) + json.loads((OUT / "ops.json").read_text())
    for l in leaks: l["category"] = CATEGORY.get(l["id"], "perte")
    leaks.sort(key=lambda l: (list(LABEL).index(l["category"]), -l["annual_eur"]))
    cats = {c: dict(label=LABEL[c], annual_eur=round(sum(l["annual_eur"] for l in leaks if l["category"] == c)),
                    now_eur=round(sum(l["now_eur"] for l in leaks if l["category"] == c))) for c in LABEL}
    brain = dict(generated_at=datetime.now().isoformat(timespec="seconds"), export_date="2026-12-01",
                 objectif_tribunal_eur=1_000_000, categories=cats,
                 totals=dict(annual_eur=cats["perte"]["annual_eur"], recoverable_now_eur=cats["perte"]["now_eur"] + cats["cash"]["now_eur"]),
                 leaks=leaks)
    WEB.mkdir(parents=True, exist_ok=True)
    (WEB / "brain.json").write_text(json.dumps(brain, ensure_ascii=False, default=str))
    for c, v in cats.items(): print(f"{c:11} {v['annual_eur']:>12,} /an   {v['now_eur']:>12,} maintenant")

if __name__ == "__main__":
    main()
