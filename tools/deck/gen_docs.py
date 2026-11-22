"""Writes docs/Product_Backlog.md and docs/UX.md from data.py, so the docs always match the deck.

Run from the repo root:  python tools/deck/gen_docs.py
"""
from pathlib import Path

from data import (EPICS, FIX_AC, FIX_POINTS, FIX_STORY, FIX_TOTAL, FULL, MVP_TOTAL, PAGES, S1_STATUS, SPRINTS, STORIES, TOTAL,
                  WONT, SADID, SYED, sprint_points)

DOCS = Path(__file__).resolve().parents[2] / "docs"

out = ["# CampusFix Product Backlog\n",
       f"Product Owner: {FULL[SADID]} · Scrum Master: {FULL[SYED]} · Dev Team: the whole team.\n",
       f"{len(STORIES)} stories · {TOTAL} story points: {MVP_TOTAL} MVP ({100 * MVP_TOTAL / TOTAL:.0f}%) + {FIX_TOTAL} for "
       f"system & hierarchy fixes ({100 * FIX_TOTAL / TOTAL:.0f}%) · 6 one-week sprints. "
       "Story points use the Fibonacci scale (reference story: CF-16 Upvotes = 3).\n",
       "| Sprint | Dates | Theme | Points |\n| --- | --- | --- | --- |"]
out += [f"| {n} | {d} | {t} | {sprint_points(n)} |" for n, d, t, g in SPRINTS]
out.append("")
for n, d, t, g in SPRINTS:
    out.append(f"## Sprint {n}: {t} ({d})\n\n**Goal:** {g}\n")
    for sid, ep, title, story, ac, mos, pts, spr, own, req in [x for x in STORIES if x[7] == n]:
        done = n == 1 and S1_STATUS[sid][0] == "Done"
        status = f" · **Status:** {S1_STATUS[sid][0]}" if n == 1 else ""
        out.append(f"### {sid} {title}\n\n{story}\n\n**MoSCoW:** {mos} · **Points:** {pts} · **Owner:** {FULL[own]} · "
                   f"**Epic:** {ep} {EPICS[ep]} · **Requirements:** {req}{status}\n\n**Acceptance criteria**\n")
        out += [f"- [{'x' if done else ' '}] {a}" for a in ac]
        out.append("")
out.append("## System & hierarchy fixes (about 10% of each sprint from Sprint 2)\n")
out.append(FIX_STORY + "\n")
out.append(" · ".join(f"Sprint {n}: {p} points" for n, p in FIX_POINTS.items()) + "\n")
out += [f"- [ ] {a}" for a in FIX_AC]
out.append("")
out.append("## Won't have (this release)\n")
out += [f"- {i} {t}" for i, t in WONT]
(DOCS / "Product_Backlog.md").write_text("\n".join(out) + "\n", encoding="utf-8")

ux = ["# CampusFix UX: pages and flow\n",
      "Login sends each role to its own home page. Every queue and list opens the same issue page. "
      "The notification bell is on every page.\n",
      "```mermaid\nflowchart LR\n  login[1 Login] -->|Student, Teacher| my[3 My issues]\n  my <--> report[2 Report an issue]\n"
      "  login -->|Class Teacher| l1[5 L1 queue]\n  login -->|Coordinator| l2[6 L2 queue]\n"
      "  login -->|Department staff| l3[7 L3 queue]\n  login -->|Principal| ov[8 Oversight]\n  login -->|Admin| admin[9 Admin]\n"
      "  report --> detail[4 Issue detail]\n  my --> detail\n  l1 --> detail\n  l2 --> detail\n  l3 --> detail\n  ov --> detail\n"
      "  timer((Escalation timer)) -.moves overdue issues.-> l2 & l3 & ov\n```\n"]
for i, (name, roles, purpose, actions, stories) in enumerate(PAGES, 1):
    ux.append(f"## {i}. {name}\n\n**Who:** {roles}  \n**Purpose:** {purpose}  \n**Actions:** {'; '.join(actions)}  \n**Stories:** {stories}\n")
(DOCS / "UX.md").write_text("\n".join(ux), encoding="utf-8")
print("wrote docs/Product_Backlog.md and docs/UX.md")
