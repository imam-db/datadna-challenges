"""Shared loading for the September 2025 credit risk analysis. Run scripts from challenges/2025-09-credit-risk/."""
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

XLSX = Path("data/credit.xlsx")
CACHE = Path("data/credit.csv")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)

GRADES = list("ABCDEFG")
# Columns the challenge added to a public file of 12 columns; 04_columns.py shows that they are random.
ADDED = {"gender": "Gender", "marital_status": "Marital status", "education_level": "Education", "country": "Country", "city": "City", "employment_type": "Employment type",
         "loan_term_months": "Loan term", "open_accounts": "Open accounts", "credit_utilization_ratio": "Credit utilisation", "past_delinquencies": "Past late payments"}


def load():
    if not CACHE.exists():
        pd.read_excel(XLSX, sheet_name="Credit Risk Data").to_csv(CACHE, index=False)
    f = pd.read_csv(CACHE)
    assert f.shape == (32_581, 29) and f["client_ID"].is_unique
    f = f.rename(columns={"person_income": "income", "person_home_ownership": "home", "person_emp_length": "job_years", "loan_intent": "purpose", "loan_grade": "grade", "loan_amnt": "amount",
                          "loan_int_rate": "rate", "loan_status": "default", "loan_percent_income": "share", "cb_person_default_on_file": "past", "person_age": "age"})
    f["default"] = f["default"].astype(bool)
    f["low_grade"] = f["grade"].isin(list("DEFG"))
    f["rents"] = f["home"].eq("RENT")
    f["owns"] = f["home"].eq("OWN")
    return f


def profiles(f):
    """The loan profiles in which every loan of the file defaulted, in the order the dashboard lists them."""
    return {
        "rent_share": f["rents"] & f["share"].gt(0.30),
        "low_income": f["income"].lt(20_000) & f["share"].gt(0.15),
        "short_job": f["rents"] & f["low_grade"] & ~f["job_years"].gt(2),
        "refinance": ~f["owns"] & f["low_grade"] & f["purpose"].eq("DEBTCONSOLIDATION"),
        "medical": f["home"].eq("MORTGAGE") & f["low_grade"] & f["purpose"].eq("MEDICAL"),
        "improve": f["rents"] & f["income"].lt(35_000) & f["purpose"].eq("HOMEIMPROVEMENT"),
    }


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
    return {"n": n, "k": k, "pct": r(p * 100), "ci": [r(max(mid - half, 0) * 100), r(min(mid + half, 1) * 100)]}
