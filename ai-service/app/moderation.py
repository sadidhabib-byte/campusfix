"""Spam and abuse check for new reports (PB-15).

Rule-based, so it works the moment the service starts, without the embedding model. It only flags: an admin
reviews every flag and decides whether to hide the report, so a false alarm costs one click, not a lost report.
"""

import re

THRESHOLD = 0.5

# Normalise common letter swaps before matching words ("sh1t", "@ss")
_LEET = str.maketrans({"@": "a", "$": "s", "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "!": "i"})

PROFANITY = {
    "fuck", "fucking", "fucked", "fucker", "motherfucker", "shit", "shitty", "bullshit", "bitch", "bastard",
    "asshole", "dick", "cunt", "slut", "whore", "wanker", "prick",
}
INSULTS = {"idiot", "idiots", "stupid", "moron", "morons", "dumb", "loser", "losers", "retard", "retarded"}
_PEOPLE = r"(you|u|him|her|them|sir|madam|miss|teacher|principal|everyone)"
THREATS = [
    re.compile(rf"\b(kill|beat|hurt|stab|shoot|slap|punch)\s+{_PEOPLE}\b"),
    re.compile(r"\bi\s*('ll|will|am going to|gonna)\s+(kill|beat|hurt|stab|shoot)\b"),
]
_LINK = re.compile(r"(https?://|www\.)\S+")
_REPEATED_CHAR = re.compile(r"(.)\1{5,}")
_REPEATED_WORD = re.compile(r"\b(\w+)(\s+\1\b){3,}")
_MASH = ("asdf", "sdfg", "qwer", "wert", "zxcv", "hjkl", "jkl;")


def check(text: str) -> dict:
    """Returns {"flagged": bool, "score": 0..1, "reasons": [...]}; the highest single signal sets the score."""
    lower = text.lower()
    words = re.findall(r"[a-z]+", lower.translate(_LEET))
    signals = []

    if any(w in PROFANITY for w in words):
        signals.append((0.9, "Profanity"))
    if any(p.search(lower) for p in THREATS):
        signals.append((0.95, "Possible threat against a person"))
    if any(w in INSULTS for w in words):
        signals.append((0.6, "Insulting language"))
    if _LINK.search(lower):
        signals.append((0.7, "Contains a link (possible spam)"))
    if any(m in lower for m in _MASH):
        signals.append((0.6, "Looks like keyboard mashing"))
    if _REPEATED_CHAR.search(lower):
        signals.append((0.5, "Repeated characters"))
    if _REPEATED_WORD.search(lower):
        signals.append((0.5, "The same word repeated"))
    letters = [c for c in text if c.isalpha()]
    if len(letters) >= 20 and sum(c.isupper() for c in letters) / len(letters) > 0.8:
        signals.append((0.3, "Written in capitals"))  # shouting about a real problem is not abuse on its own

    score = max((s for s, _ in signals), default=0.0)
    return {"flagged": score >= THRESHOLD, "score": round(score, 2), "reasons": [r for _, r in signals]}
