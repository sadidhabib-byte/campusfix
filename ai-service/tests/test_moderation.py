import os

os.environ["LOAD_MODEL"] = "0"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.moderation import check  # noqa: E402


def test_ordinary_reports_are_not_flagged():
    for text in [
        "Ceiling fan in Class 7-B is sparking and smells of burning",
        "The projector is useless, it shows a blue screen",
        "Water leaking from the ceiling of Class 6-A",
        "Wi-Fi is not working in the Computer Lab since Sunday",
    ]:
        assert check(text)["flagged"] is False, text


def test_abuse_is_flagged_with_a_reason():
    result = check("The teacher is an idiot")
    assert result["flagged"] is True
    assert "Insulting language" in result["reasons"]
    assert check("this sh1t school")["flagged"] is True, "letter swaps are normalised"
    threat = check("I will beat him after class")
    assert threat["flagged"] is True and threat["score"] >= 0.9


def test_spam_is_flagged():
    assert check("Cheap phones at www.example.com")["flagged"] is True
    assert check("asdfasdf qwerty")["flagged"] is True
    assert check("WHY IS NOTHING EVER FIXED IN THIS SCHOOL")["flagged"] is False, "capitals alone are not flagged"
    assert check("FIX IT YOU IDIOTS, NOTHING EVER WORKS HERE")["flagged"] is True


def test_moderate_endpoint_works_without_the_model():
    with TestClient(app) as client:
        res = client.post("/moderate", json={"text": "you are a moron"})
    assert res.status_code == 200
    assert res.json()["flagged"] is True
