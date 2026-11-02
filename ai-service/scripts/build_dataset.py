"""Builds data/school_issues.csv: the 55 hand-written seed rows plus phrasing variants.

Each issue type has clusters of hand-written paraphrases, combined with school rooms. Only paraphrases of the
same issue in the same room share a duplicate_group, so groups are true positive pairs for duplicate detection.

Run from ai-service/:  python scripts/build_dataset.py
"""

import csv
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
SEED = DATA / "school_issues_seed.csv"
OUT = DATA / "school_issues.csv"

CLASSROOMS = ["3-A", "4-A", "6-A", "7-B", "9-A", "10-A"]
SPACES = ["Computer Lab", "Science Lab", "Library", "Canteen", "Staff Room", "Auditorium"]
WASHROOMS = ["ground floor washroom", "first floor washroom", "girls' washroom", "boys' washroom"]

# (category, priority, places, clusters). Each cluster holds paraphrases of ONE issue; {r} is the room.
TYPES = [
    ("Electrical", "URGENT", CLASSROOMS, [
        ["Ceiling fan in Class {r} is sparking", "Sparks coming from the fan in {r}", "The fan of {r} gives sparks and smells burnt"],
        ["Exposed wires hanging near the door of {r}", "Live wires are open near the switchboard in Class {r}"],
    ]),
    ("Electrical", "NORMAL", CLASSROOMS, [
        ["Fan in Class {r} is not working", "The ceiling fan of {r} does not turn on", "{r} fan stopped working"],
        ["Lights in Class {r} keep flickering", "Tube lights are blinking in {r}"],
    ]),
    ("Electrical", "NORMAL", SPACES, [
        ["AC in the {r} is not cooling", "The air conditioner in the {r} is broken"],
        ["No power in the {r} sockets", "Plug points in the {r} have no electricity"],
    ]),
    ("Plumbing & Water", "URGENT", WASHROOMS, [
        ["Water overflowing in the {r}", "Pipe burst in the {r}, floor is flooded"],
        ["Tap in the {r} will not close and water keeps running", "The {r} tap is broken and wasting water"],
    ]),
    ("Plumbing & Water", "NORMAL", WASHROOMS, [
        ["Flush not working in the {r}", "Toilet in the {r} does not flush"],
        ["No water in the {r}", "Taps are dry in the {r}"],
    ]),
    ("Plumbing & Water", "URGENT", CLASSROOMS, [
        ["Water leaking from the ceiling of Class {r}", "Rain water dripping inside {r}"],
    ]),
    ("Furniture & Building", "URGENT", CLASSROOMS, [
        ["Window glass in {r} is cracked and may fall", "Broken window pane in Class {r}"],
        ["Broken bench in Class {r} has a sharp nail sticking out", "A nail is coming out of a bench in {r}"],
    ]),
    ("Furniture & Building", "NORMAL", CLASSROOMS, [
        ["Door lock of Class {r} is broken", "Cannot lock the door of {r}"],
        ["Whiteboard in {r} is loose on the wall", "The board in Class {r} is about to fall off"],
    ]),
    ("Furniture & Building", "LOW", SPACES, [
        ["Paint is peeling off the walls in the {r}", "Walls of the {r} need painting"],
        ["Curtains in the {r} are torn", "The {r} curtains are ripped"],
    ]),
    ("Cleanliness", "NORMAL", CLASSROOMS, [
        ["Class {r} was not cleaned today", "Floor of {r} is dirty and full of paper", "Nobody swept {r} this morning"],
    ]),
    ("Cleanliness", "NORMAL", WASHROOMS, [
        ["The {r} is very dirty", "Bad smell from the {r}"],
        ["No soap or tissue in the {r}", "The {r} has no soap"],
    ]),
    ("Cleanliness", "LOW", SPACES, [
        ["Dust everywhere in the {r}", "The {r} has not been dusted"],
    ]),
    ("IT & Wi-Fi", "NORMAL", ["Computer Lab", "Library", "Staff Room", "Science Lab"], [
        ["Wi-Fi is not working in the {r}", "No internet connection in the {r} today", "Cannot connect to Wi-Fi in the {r}"],
    ]),
    ("IT & Wi-Fi", "NORMAL", ["Computer Lab", "Staff Room", "Library"], [
        ["Computers in the {r} do not start", "PCs in the {r} will not boot"],
        ["Printer in the {r} is not printing", "The {r} printer is jammed"],
    ]),
    ("Projector & Lab Equipment", "NORMAL", CLASSROOMS, [
        ["Projector in Class {r} shows no picture", "Multimedia projector of {r} is not turning on"],
        ["Speaker in Class {r} is not working", "No sound from the {r} speakers"],
    ]),
    ("Projector & Lab Equipment", "NORMAL", ["Science Lab", "Computer Lab"], [
        ["Microscopes in the {r} are broken", "Lab equipment in the {r} is damaged"],
    ]),
    ("Transport", "NORMAL", ["Mirpur 11", "Pallabi", "Kazipara", "Mirpur 2", "Rupnagar"], [
        ["School bus on the {r} route came very late", "{r} bus was late again today"],
        ["The {r} bus left before I reached the stop", "{r} route bus did not wait at my stop"],
    ]),
    ("Transport", "URGENT", ["Mirpur 11", "Pallabi", "Kazipara", "Mirpur 2"], [
        ["The {r} bus driver was driving dangerously fast", "{r} bus is driven too fast and unsafe"],
    ]),
    ("Fees & Administration", "NORMAL", ["fee receipt", "admit card", "report card", "ID card"], [
        ["There is a mistake on my {r}", "My {r} has wrong information"],
        ["I have not received my {r} yet", "Still waiting for my {r}"],
    ]),
    ("Other", "NORMAL", ["Canteen"], [
        ["Food in the {r} was stale today", "The {r} served old food"],
        ["Prices in the {r} increased without notice", "{r} raised prices suddenly"],
    ]),
    ("Other", "URGENT", ["playground", "main gate", "corridor"], [
        ["Stray dog in the {r}", "A dog is roaming in the {r}"],
    ]),
]


def slug(text):
    return "".join(ch if ch.isalnum() else "-" for ch in text.lower()).strip("-")


def main():
    with SEED.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    seen = {r["text"].lower() for r in rows}

    for t_index, (category, priority, places, clusters) in enumerate(TYPES):
        for c_index, cluster in enumerate(clusters):
            for place in places:
                group = f"t{t_index}c{c_index}-{slug(place)}"
                for phrase in cluster:
                    text = phrase.format(r=place)
                    text = text[0].upper() + text[1:]
                    if text.lower() in seen:
                        continue
                    seen.add(text.lower())
                    rows.append({"text": text, "category": category, "priority": priority, "duplicate_group": group})

    with OUT.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["text", "category", "priority", "duplicate_group"])
        writer.writeheader()
        writer.writerows(rows)

    cats = {}
    for r in rows:
        cats[r["category"]] = cats.get(r["category"], 0) + 1
    print(f"{len(rows)} rows -> {OUT.name}")
    for c, n in sorted(cats.items(), key=lambda kv: -kv[1]):
        print(f"  {c}: {n}")


if __name__ == "__main__":
    main()
