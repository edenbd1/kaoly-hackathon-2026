import pandas as pd, json, re
from pathlib import Path
D = Path(__file__).resolve().parent.parent / "data"

def frnum(s):
    if pd.isna(s) or str(s).strip()=="": return None
    s=str(s).replace("\u202f","").replace("\xa0","").replace(" ","").replace(",",".")
    try: return float(s)
    except: return None

def frdate(s):
    if pd.isna(s) or str(s).strip()=="": return pd.NaT
    s=str(s).strip()
    for fmt in ("%d/%m/%Y %H:%M","%d/%m/%Y","%d/%m/%y","%Y-%m-%d","%Y-%m-%d %H:%M"):
        try: return pd.to_datetime(s, format=fmt)
        except: pass
    return pd.to_datetime(s, errors="coerce", dayfirst=True)

def csv(p, lyon=False):
    if lyon: return pd.read_csv(D/p, sep=";", encoding="utf-8-sig", dtype=str, keep_default_na=False)
    return pd.read_csv(D/p, dtype=str, keep_default_na=False)

def jsonl(p):
    return pd.read_json(D/p, lines=True, dtype=False)
