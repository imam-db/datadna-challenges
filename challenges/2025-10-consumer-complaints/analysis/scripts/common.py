"""Shared loading for the October 2025 consumer complaints analysis. Run scripts from challenges/2025-10-consumer-complaints/."""
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

XLSX = Path("data/complaints.xlsx")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)
CACHE = Path("data/complaints.csv")
COMPANIES = Path("data/companies.csv")

# Complaints are published once the company answers, or after 15 days, so the last weeks of the file are incomplete.
LAST_MONTH = "2023-07"
# Answers still open have no "timely" mark; by June 2023 enough are open to hide late ones.
LAST_ANSWERED = "2023-05"
FRAUD = {"Account opened as a result of fraud": "account", "Card opened as result of identity theft or fraud": "card", "Sent card you never applied for": "card"}


def load():
    if not CACHE.exists():
        book = pd.read_excel(XLSX, sheet_name=None)
        book["Complaints (Fact)"].to_csv(CACHE, index=False)
        book["Company"].to_csv(COMPANIES, index=False)
    f = pd.read_csv(CACHE)
    assert f.shape == (62_516, 19) and f["Complaint ID"].is_unique
    f = f.rename(columns={"Company_ID_1081": "company", "Response_Time_Days": "days"})
    f.columns = [c.lower().replace("?", "").replace("-", "_").replace(" ", "_") for c in f]
    for c in ("date_submitted", "date_received"):
        f[c] = pd.to_datetime(f[c], unit="D", origin="1899-12-30")
    f["year"] = f["date_submitted"].dt.year
    f["month"] = f["date_submitted"].dt.strftime("%Y-%m")
    f["received"] = f["date_received"].dt.strftime("%Y-%m")
    f["fraud"] = f["sub_issue"].map(FRAUD)
    f["closed"] = f["company_response_to_consumer"].ne("In progress")
    f["money"] = f["company_response_to_consumer"].eq("Closed with monetary relief")
    f["fixed"] = f["company_response_to_consumer"].eq("Closed with non-monetary relief")
    f["late"] = f["timely_response"].eq("No")
    return f


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2, default=float, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {OUT / name}")


def r(x, n=1):
    return round(float(x), n)


def share(x):
    """A share in % with its 95% Wilson interval."""
    n, k, z = len(x), int(np.sum(x)), 1.96
    p, d = k / n, 1 + z * z / n
    mid, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return {"n": n, "k": k, "pct": r(p * 100), "ci": [r((mid - half) * 100), r((mid + half) * 100)]}


def ratio(k1, n1, k0, n0):
    """k1 per n1 over k0 per n0, with a 95% interval (log scale, counts as Poisson)."""
    x, se = (k1 / n1) / (k0 / n0), math.sqrt(1 / k1 + 1 / k0)
    return {"times": r(x), "ci": [r(x * math.exp(-1.96 * se)), r(x * math.exp(1.96 * se))]}


def months(first, last):
    return [str(p) for p in pd.period_range(first, last, freq="M")]
