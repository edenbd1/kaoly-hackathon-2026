"""'Pièces à charger' model: from the customer's own words (symptom) + machine brand/type/model, rank the parts
most likely needed — so the technician leaves with the right part instead of coming back.
1) Backtest: train on history before 01/09/2026, test on Sep–Nov breakdowns → top-3/top-5 hit rate vs the 2019-kit baseline.
2) Train on all history and export web/data/parts_model.json for the app (/api/demande)."""
import json, re, sys, warnings
from collections import Counter, defaultdict
from pathlib import Path
warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).parent))
from base import *

CUT = pd.Timestamp("2026-09-01")
WEB = Path(__file__).parent.parent / "web" / "data"
STOP = set("le la les de du des un une et ne pas plus il elle on au en est qui que sur dans tout se ça ca par pour avec nous vous elle ils mon ton son ses mes".split())

def toks(s):
    return {w for w in re.findall(r"[a-zàâçéèêëîïôûùüÿœ]+", str(s).lower()) if len(w) > 2 and w not in STOP}

class Model:
    def __init__(self, tr):
        self.tokfam = defaultdict(Counter)
        for r in tr.itertuples():
            for t in toks(r.symptome): self.tokfam[t][r.fam] += 1
        self.btf = tr.groupby(["marque", "eq_type", "fam", "ref"]).quantite.sum()
        self.model = tr.groupby(["modele", "ref"]).quantite.sum()
        self.equip = tr.groupby(["equip", "ref"]).quantite.sum()
        self.overall = tr.groupby("ref").quantite.sum().sort_values(ascending=False)

    def famscore(self, sym):
        sc = Counter()
        for t in toks(sym):
            c = self.tokfam.get(t)
            if c:
                tot = sum(c.values())
                for f, n in c.items(): sc[f] += n / tot
        return sc

    def rank(self, sym, marque, eq_type, modele=None, equip=None):
        fs = self.famscore(sym); sc = Counter()
        for f, w in fs.most_common(3):
            try:
                for ref, q in self.btf.loc[(marque, eq_type, f)].items(): sc[ref] += w * q
            except KeyError: pass
        for src, key, wt in ((self.model, modele, 0.5), (self.equip, equip, 5)):
            try:
                for ref, q in src.loc[key].items(): sc[ref] += wt * q * (1 + fs.get(ref.split("-")[0], 0))
            except KeyError: pass
        return [k for k, _ in sc.most_common()]

def frame():
    v, parts, parc, ct, price = load_all()
    pa = parts.merge(v[["id", "date", "equip", "marque", "eq_type", "type", "symptome"]], on="id")
    pa = pa.merge(parc[["equipement_id", "modele"]].rename(columns={"equipement_id": "equip"}), on="equip", how="left")
    pa["fam"] = pa.ref.str.split("-").str[0]
    return pa, price

def main():
    pa, price = frame()
    m = Model(pa[pa.fitted & (pa.date < CUT)])
    test = pa[(pa.date >= CUT) & (pa.date < EXPORT) & (pa.type == "depannage") & (pa.equip != "")]
    need = test.groupby("id").agg(refs=("ref", lambda s: set(s)), equip=("equip", "first"), modele=("modele", "first"),
                                  marque=("marque", "first"), eq_type=("eq_type", "first"), sym=("symptome", "first"))
    h3 = h5 = b3 = l3 = 0
    for r in need.itertuples():
        rk = m.rank(r.sym, r.marque, r.eq_type, r.modele, r.equip)
        lite = m.rank(r.sym, r.marque, r.eq_type)          # exactly what the app runs (symptom + brand/type only)
        h3 += bool(r.refs & set(rk[:3])); h5 += bool(r.refs & set(rk[:5])); b3 += bool(r.refs & set(m.overall.index[:3])); l3 += bool(r.refs & set(lite[:3]))
    n = len(need)
    res = dict(cut=str(CUT.date()), n_test=n, top3_pct=round(100 * h3 / n, 1), top5_pct=round(100 * h5 / n, 1), baseline_top3_pct=round(100 * b3 / n, 1), app_top3_pct=round(100 * l3 / n, 1),
               method="Appris sur l'historique avant le 01/09/2026 : mots du symptôme décrit par le client → famille de pièce, puis pièces de cette famille pour la marque + type de machine, renforcées par l'historique du modèle et de la machine. Testé sur les dépannages du 01/09 au 30/11/2026 (non vus) : la pièce réellement posée ou commandée est-elle dans le top 3 / top 5 ? Référence : les 3 pièces les plus utilisées toutes machines confondues (logique « kit standard »). app_top3_pct = la version exacte embarquée dans l'appli (symptôme + marque/type seulement, sans l'historique de la machine).")
    meta = json.loads((WEB / "meta.json").read_text()); meta["backtest_pieces"] = res
    (WEB / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))
    # production model on all history, exported compactly for the app
    full = Model(pa[pa.fitted])
    tokfam = {t: {f: round(n / sum(c.values()), 3) for f, n in c.most_common(4)} for t, c in full.tokfam.items() if sum(c.values()) >= 5}
    btf = defaultdict(dict)
    for (mq, et, f), g in full.btf.groupby(level=[0, 1, 2]):
        top = g.droplevel([0, 1, 2]).sort_values(ascending=False).head(4)
        btf[f"{mq}|{et}"][f] = {ref: float(q) for ref, q in top.items()}
    out = dict(backtest=res, tokfam=tokfam, btf=btf, stop=sorted(STOP))
    (WEB / "parts_model.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(res, (WEB / "parts_model.json").stat().st_size // 1024, "KB")

if __name__ == "__main__":
    main()
