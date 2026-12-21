"""Evaluates the AI service's method on data/school_issues.csv with all-MiniLM-L6-v2 embeddings.

1. Category and priority: logistic regression on embeddings, 80/20 split grouped by duplicate_group so
   paraphrases of the same issue never sit on both sides (the same classifiers /classify trains at start-up).
2. Duplicates: cosine similarity between issues at the SAME location, category and priority (the filter the
   API applies before calling /similar), at the 0.66 threshold the API uses, plus the location-only baseline.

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
THRESHOLD = 0.66


def main():
    rows = list(csv.DictReader(DATA.open(encoding="utf-8")))
    model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    emb = model.encode([r["text"] for r in rows], normalize_embeddings=True)

    groups = [r["duplicate_group"] or f"single-{i}" for i, r in enumerate(rows)]
    train, test = next(GroupShuffleSplit(test_size=0.2, random_state=327).split(emb, groups, groups))
    for field, extra in (("category", {}), ("priority", {"class_weight": "balanced"})):
        labels = np.array([r[field] for r in rows])
        clf = LogisticRegression(max_iter=2000, **extra).fit(emb[train], labels[train])
        print(f"{field.capitalize()} accuracy: {(clf.predict(emb[test]) == labels[test]).mean():.2f} on {len(test)} held-out rows")

    grouped = [i for i, r in enumerate(rows) if r["duplicate_group"]]
    place = lambda i: rows[i]["duplicate_group"].split("-", 1)[1]  # noqa: E731
    for label, same in (("same location", ()), ("same location + category + priority", ("category", "priority"))):
        pos, neg = [], []
        for i, j in itertools.combinations(grouped, 2):
            if place(i) != place(j) or any(rows[i][f] != rows[j][f] for f in same):
                continue
            is_dup = rows[i]["duplicate_group"] == rows[j]["duplicate_group"]
            (pos if is_dup else neg).append(float(emb[i] @ emb[j]))
        pos, neg = np.array(pos), np.array(neg)
        tp, fp = (pos >= THRESHOLD).sum(), (neg >= THRESHOLD).sum()
        print(f"Duplicates, {label} @ {THRESHOLD}: precision {tp / max(1, tp + fp):.2f}, recall {tp / len(pos):.2f} "
              f"({len(pos)} duplicate / {len(neg)} other pairs)")


if __name__ == "__main__":
    main()
