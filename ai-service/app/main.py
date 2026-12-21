"""CampusFix AI service.

  /classify  category + priority suggestion for a report (PB-08)
  /similar   how close a new report is to open issues, for duplicate detection (PB-09)

The model and the two classifiers load in the background at start-up; until then the endpoints answer 503
and the API falls back to its keyword rules. The AI only suggests: people make every decision.
"""

import csv
import os
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

MODEL_NAME = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
# Set LOAD_MODEL=0 to start without the model (CI, or a machine that has not downloaded it yet).
LOAD_MODEL = os.getenv("LOAD_MODEL", "1") == "1"
DATASET = Path(__file__).resolve().parent.parent / "data" / "school_issues.csv"

_state = {"model": None, "category": None, "priority": None, "error": None}


def _load_model():
    try:
        from sentence_transformers import SentenceTransformer
        from sklearn.linear_model import LogisticRegression

        model = SentenceTransformer(MODEL_NAME)
        rows = list(csv.DictReader(DATASET.open(encoding="utf-8")))
        emb = model.encode([r["text"] for r in rows], normalize_embeddings=True)
        _state["category"] = LogisticRegression(max_iter=2000).fit(emb, [r["category"] for r in rows])
        # Balanced weights: urgent safety issues are rarer than normal ones but matter most
        _state["priority"] = LogisticRegression(max_iter=2000, class_weight="balanced").fit(emb, [r["priority"] for r in rows])
        _state["model"] = model
    except Exception as exc:  # the API must stay up even if the model cannot load
        _state["error"] = str(exc)


@asynccontextmanager
async def lifespan(app):
    if LOAD_MODEL:
        # Load in the background so the service answers /health immediately.
        threading.Thread(target=_load_model, daemon=True).start()
    yield


app = FastAPI(title="CampusFix AI service", version="0.2.0", lifespan=lifespan)


@app.get("/health")
def health():
    model = _state["model"]
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "model_loaded": model is not None,
        "embedding_dim": model.get_sentence_embedding_dimension() if model else None,
        "model_error": _state["error"],
    }


def _ready():
    if _state["model"] is None:
        raise HTTPException(status_code=503, detail="Model is still loading")
    return _state["model"]


def _best(clf, vector):
    probs = clf.predict_proba([vector])[0]
    i = probs.argmax()
    return str(clf.classes_[i]), round(float(probs[i]), 3)


class ClassifyIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


@app.post("/classify")
def classify(body: ClassifyIn):
    vector = _ready().encode(body.text, normalize_embeddings=True)
    category, confidence = _best(_state["category"], vector)
    priority, priority_confidence = _best(_state["priority"], vector)
    return {"category": category, "confidence": confidence, "priority": priority, "priority_confidence": priority_confidence}


class Candidate(BaseModel):
    id: str
    text: str = Field(max_length=4000)


class SimilarIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    candidates: list[Candidate] = Field(max_length=500)


@app.post("/similar")
def similar(body: SimilarIn):
    """Cosine similarity between the new report and each candidate, highest first."""
    if not body.candidates:
        return {"matches": []}
    model = _ready()
    query = model.encode(body.text, normalize_embeddings=True)
    others = model.encode([c.text for c in body.candidates], normalize_embeddings=True)
    scores = others @ query
    matches = sorted(({"id": c.id, "score": round(float(s), 3)} for c, s in zip(body.candidates, scores)),
                     key=lambda m: -m["score"])
    return {"matches": matches}
