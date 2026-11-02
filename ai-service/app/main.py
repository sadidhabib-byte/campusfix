"""CampusFix AI service.

Sprint 1: health check and model loading. Later sprints add:
  /classify  category + priority suggestion (Sprint 2-3)
  /similar   duplicate detection (Sprint 3)
  /moderate  inappropriate-content flagging (Sprint 4)
"""

import os
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI

MODEL_NAME = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
# Set LOAD_MODEL=0 to start without the model (CI, or a machine that has not downloaded it yet).
LOAD_MODEL = os.getenv("LOAD_MODEL", "1") == "1"

_state = {"model": None, "error": None}


def _load_model():
    try:
        from sentence_transformers import SentenceTransformer

        _state["model"] = SentenceTransformer(MODEL_NAME)
    except Exception as exc:  # the API must stay up even if the model cannot load
        _state["error"] = str(exc)


@asynccontextmanager
async def lifespan(app):
    if LOAD_MODEL:
        # Load in the background so the service answers /health immediately.
        threading.Thread(target=_load_model, daemon=True).start()
    yield


app = FastAPI(title="CampusFix AI service", version="0.1.0", lifespan=lifespan)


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
