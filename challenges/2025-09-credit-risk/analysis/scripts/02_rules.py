"""What refusing loans would have avoided and cost: two cut-offs, six narrow profiles, and a model as a check."""
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from common import load, profiles, r, share, write

f = load()
y, P = f["default"], profiles(f)
cut = {"grade_cut": f["low_grade"], "share_cut": f["share"].gt(0.30)}


def result(m):
    return {"refused": int(m.sum()), "refused_pct": r(m.mean() * 100), "avoided": int((m & y).sum()), "avoided_pct": r((m & y).sum() / y.sum() * 100), "good_refused": int((m & ~y).sum()),
            "good_pct": r((m & ~y).sum() / (~y).sum() * 100), "left": share(y[~m]), "amount_avoided": int(f.loc[m & y, "amount"].sum()), "amount_good": int(f.loc[m & ~y, "amount"].sum())}


def any_of(masks):
    return pd.Series(np.logical_or.reduce(list(masks)), index=f.index)


rows, seen = [], pd.Series(False, index=f.index)
for k, m in P.items():
    rows.append({"id": k, "loans": int(m.sum()), "defaults": int((m & y).sum()), "new": int((m & ~seen).sum()), "amount": int(f.loc[m, "amount"].sum())})
    seen |= m

# The same loans as a table of combinations: enough for the rule tester, no loan rows (ADR 0004).
keys = pd.DataFrame({**P, **cut})
bits = sum(keys[c].astype(int) * 2**i for i, c in enumerate(keys))
cells = pd.DataFrame({"bits": bits, "n": 1, "bad": y.astype(int), "amount": f["amount"], "amount_bad": f["amount"].where(y, 0)}).groupby("bits").sum().reset_index()

# A model that sees only the columns of the public file, scored on loans it was not trained on.
X = pd.get_dummies(f[["age", "income", "home", "job_years", "purpose", "grade", "amount", "rate", "loan_to_income_ratio", "past", "cb_person_cred_hist_length"]], dtype=float)
score = cross_val_predict(HistGradientBoostingClassifier(max_iter=150, random_state=1), X, y, cv=StratifiedKFold(5, shuffle=True, random_state=1), method="predict_proba")[:, 1]
rank = pd.Series(score, index=f.index).rank(ascending=False, method="first")
model = [{"top": t, **result(rank <= len(f) * t / 100)} for t in (0, 2.5, 5, 7.5, 10, 12.5, 14.5, 17.5, 20, 22.5, 25, 27.5, 30)]

write("rules.json", {
    "order": list(keys), "cells": cells.to_numpy().tolist(), "profiles": rows, "narrow": result(any_of(P.values())), "blunt": result(any_of(cut.values())),
    "grade_only": result(cut["grade_cut"]), "share_only": result(cut["share_cut"]), "model": model, "auc": r(roc_auc_score(y, score), 2),
    "good": int((~y).sum()), "bad": int(y.sum()), "amount_bad": int(f.loc[y, "amount"].sum()), "amount": int(f["amount"].sum()), "total": len(f),
})
