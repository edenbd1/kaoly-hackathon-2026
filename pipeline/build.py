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

CATEGORY = {"factures_oubliees": "perte", "renouvellements": "perte", "kit_van": "capacite", "garanties": "perte", "appels_eta": "capacite",
            "recouvrement": "cash", "fgas": "croissance", "contrats_a_vendre": "croissance", "facture_a_tort": "risque",
            "sous_facturation": "perte", "devis_lents": "croissance", "encours_depasse": "risque"}
LABEL = {"perte": "Argent déjà gagné qui fuit chaque année", "cash": "Trésorerie bloquée (une fois)",
         "croissance": "Potentiel de chiffre d'affaires que Brévane 1.0 ne demande jamais (CA, pas marge)",
         "risque": "Litiges créés par nos propres erreurs",
         "capacite": "Temps rendu aux équipes (valorisé au coût horaire — pas du cash tant qu'il n'est pas refacturé)"}
ONE_SHOT = {"cash"}

def write_meta():
    """Row counts of every raw file + validation gate stats, so the UI never hardcodes them."""
    import re
    sys.path.insert(0, str(HERE)); from load import csv, jsonl, D
    schema = json.loads((D / "SCHEMA.json").read_text())
    counts = {}
    for f in sorted(D.rglob("*")):
        rel = f.relative_to(D).as_posix()
        if f.suffix == ".csv": counts[rel] = len(csv(rel, lyon="lyon" in rel and "planif" not in rel))
        elif f.suffix == ".jsonl": counts[rel] = sum(1 for _ in f.open(encoding="utf-8"))
    out = subprocess.run([sys.executable, str(HERE / "validate.py")], capture_output=True, text=True).stdout
    m = re.search(r"visits invoiced: ([\d,]+) \| median billed/expected: ([\d.]+) \| exact to 1%: ([\d.]+)%", out)
    sites = dict(re.findall(r"(IDF|LY): n=[\d,]+ median=[\d.]+ exact=([\d.]+)%", out))
    meta = dict(row_counts=counts, validation=dict(n=int(m[1].replace(",", "")), median=float(m[2]), exact_pct=float(m[3]),
                exact_idf=float(sites["IDF"]), exact_ly=float(sites["LY"])))
    w10 = re.search(r"within 10%: ([\d.]+)%", out)
    meta["validation"]["within10_pct"] = float(w10[1]) if w10 else None
    meta["validation"]["definition"] = "facture réelle = montant recalculé (grille 2026 + contrat actif) à 1 % près"
    meta["validation"]["ecarts"] = json.loads((OUT / "ecarts.json").read_text())
    (WEB / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))

def main():
    subprocess.run([sys.executable, str(HERE / "validate.py")], check=True)  # gate: model must match real invoices
    for m in ("leaks_billing.py", "leaks_ops.py", "leaks_devis.py"):
        subprocess.run([sys.executable, str(HERE / m)], check=True, stdout=subprocess.DEVNULL)
    leaks = json.loads((OUT / "billing.json").read_text()) + json.loads((OUT / "ops.json").read_text()) + json.loads((OUT / "devis.json").read_text())
    for l in leaks: l["category"] = CATEGORY.get(l["id"], "perte")
    # Factures complémentaires : Lyon (bons papier) et désaccords moteur/facture → à vérifier avant facturation.
    ecart_ids = {e["id"] for e in json.loads((OUT / "ecarts.json").read_text())} if (OUT / "ecarts.json").exists() else set()
    for l in leaks:
        if l["id"] == "sous_facturation":
            for it in l["items"]:
                if it.get("site") == "Lyon" or it.get("id") in ecart_ids: it["a_verifier"] = True
    leaks.sort(key=lambda l: (list(LABEL).index(l["category"]), -l["annual_eur"]))
    cats = {c: dict(label=LABEL[c], one_shot=c in ONE_SHOT, annual_eur=round(sum(l["annual_eur"] for l in leaks if l["category"] == c)),
                    now_eur=round(sum(l["now_eur"] for l in leaks if l["category"] == c))) for c in LABEL}
    brain = dict(generated_at=datetime.now().isoformat(timespec="seconds"), export_date="2026-12-01",
                 objectif_tribunal_eur=1_000_000, categories=cats,
                 totals=dict(annual_eur=cats["perte"]["annual_eur"]),
                 leaks=leaks)
    WEB.mkdir(parents=True, exist_ok=True)
    write_meta()
    (WEB / "brain.json").write_text(json.dumps(brain, ensure_ascii=False, default=str))
    for m in ("tournee.py", "brief.py", "clients.py", "backtest_parts.py", "reconcile.py"):
        subprocess.run([sys.executable, str(HERE / m)], check=True, stdout=subprocess.DEVNULL)
    for c, v in cats.items(): print(f"{c:11} {v['annual_eur']:>12,} /an   {v['now_eur']:>12,} maintenant")

if __name__ == "__main__":
    main()
