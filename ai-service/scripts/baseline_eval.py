"""Sprint 1 baseline on data/school_issues.csv with all-MiniLM-L6-v2 embeddings.

1. Category: logistic regression on embeddings, 80/20 split grouped by duplicate_group so paraphrases of
   the same issue never sit on both sides.
2. Duplicates: cosine similarity between issues reported for the SAME location (the API only compares open
   issues at one location), sweeping the threshold for the best F1.

Run from ai-service/:  python scripts/baseline_eval.py
"""

import csv
import itertools
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupShuffleSplit

DATA = Path(__file__).resolve().parent.parent / "data" / "school_issues.csv"


def main():
    rows = list(csv.DictReader(DATA.open(encoding="utf-8")))
    model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    emb = model.encode([r["text"] for r in rows], normalize_embeddings=True)

    labels = np.array([r["category"] for r in rows])
    groups = [r["duplicate_group"] or f"single-{i}" for i, r in enumerate(rows)]
    train, test = next(GroupShuffleSplit(test_size=0.2, random_state=327).split(emb, labels, groups))
    clf = LogisticRegression(max_iter=2000).fit(emb[train], labels[train])
    acc = (clf.predict(emb[test]) == labels[test]).mean()
    print(f"Category accuracy: {acc:.2f} on {len(test)} held-out rows")

    grouped = [i for i, r in enumerate(rows) if r["duplicate_group"]]
    place = lambda i: rows[i]["duplicate_group"].split("-", 1)[1]  # noqa: E731
    pos, neg = [], []
    for i, j in itertools.combinations(grouped, 2):
        if place(i) != place(j):
            continue
        same = rows[i]["duplicate_group"] == rows[j]["duplicate_group"]
        (pos if same else neg).append(float(emb[i] @ emb[j]))
    pos, neg = np.array(pos), np.array(neg)

    best = None
    for t in np.arange(0.40, 0.95, 0.01):
        tp, fp = (pos >= t).sum(), (neg >= t).sum()
        p, r = tp / max(1, tp + fp), tp / len(pos)
        f1 = 2 * p * r / (p + r + 1e-9)
        if best is None or f1 > best[0]:
            best = (f1, t, p, r)
    f1, t, p, r = best
    print(f"Duplicates (same location): {len(pos)} duplicate / {len(neg)} non-duplicate pairs")
    print(f"Best threshold {t:.2f}: precision {p:.2f}, recall {r:.2f}, F1 {f1:.2f}")


if __name__ == "__main__":
    main()
