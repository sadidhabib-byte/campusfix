import os

os.environ["LOAD_MODEL"] = "0"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


def test_health_ok_without_model():
    with TestClient(app) as client:
        res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is False


def test_classify_waits_for_the_model():
    with TestClient(app) as client:
        res = client.post("/classify", json={"text": "Fan is sparking"})
    assert res.status_code == 503


def test_similar_with_no_candidates_needs_no_model():
    with TestClient(app) as client:
        res = client.post("/similar", json={"text": "Fan is sparking", "candidates": []})
    assert res.status_code == 200
    assert res.json() == {"matches": []}
