"""CampusFix AI service.

  /classify  category + priority suggestion for a report (PB-08)
  /similar   how close a new report is to open issues, for duplicate detection (PB-09)
  /moderate  spam and abuse flag for the admin to review (PB-15); rule-based, needs no model

The model and the two classifiers load in the background at start-up; until then /classify and /similar answer
503 and the API falls back to its keyword rules. The AI only suggests: people make every decision.
"""

import csv
import os
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app import moderation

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
    # The API stores the embedding of each new issue, so duplicate checks can reuse it
    with_embedding: bool = False


@app.post("/classify")
def classify(body: ClassifyIn):
    vector = _ready().encode(body.text, normalize_embeddings=True)
    category, confidence = _best(_state["category"], vector)
    priority, priority_confidence = _best(_state["priority"], vector)
    result = {"category": category, "confidence": confidence, "priority": priority, "priority_confidence": priority_confidence}
    if body.with_embedding:
        result["embedding"] = [round(float(x), 6) for x in vector]
    return result


class Candidate(BaseModel):
    id: str
    text: str = Field(max_length=4000)
    # Stored embedding of the candidate, if the API has one; otherwise its text is encoded here
    vector: list[float] | None = None


class SimilarIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    candidates: list[Candidate] = Field(max_length=500)


@app.post("/similar")
def similar(body: SimilarIn):
    """Cosine similarity between the new report and each candidate, highest first."""
    if not body.candidates:
        return {"matches": []}
    model = _ready()
    import numpy as np  # installed with the model (requirements-ml.txt), not in the CI-only requirements

    query = model.encode(body.text, normalize_embeddings=True)
    dim = len(query)
    # Encode only the candidates without a usable stored vector
    missing = [i for i, c in enumerate(body.candidates) if not c.vector or len(c.vector) != dim]
    encoded = dict(zip(missing, model.encode([body.candidates[i].text for i in missing], normalize_embeddings=True))) if missing else {}
    scores = [float(np.dot(encoded[i] if i in encoded else np.asarray(c.vector, dtype=np.float32), query))
              for i, c in enumerate(body.candidates)]
    matches = sorted(({"id": c.id, "score": round(s, 3)} for c, s in zip(body.candidates, scores)),
                     key=lambda m: -m["score"])
    return {"matches": matches}


class ModerateIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


@app.post("/moderate")
def moderate(body: ModerateIn):
    """Flags likely spam or abuse for an admin to review. Works while the model is still loading."""
    return moderation.check(body.text)
