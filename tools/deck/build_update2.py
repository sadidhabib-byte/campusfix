"""Builds docs/CampusFix_Project_Update_2.pptx from data2.py.

Run from the repo root:  python tools/deck/build_update2.py docs/CampusFix_Project_Update_2.pptx
"""
import sys

from PIL import Image
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

import helpers
from helpers import *  # noqa: F403
from data2 import *  # noqa: F403

OUT = sys.argv[1]
p = helpers.start()
OWNER_COLOR = {SYED: TEAL, SADID: BLUE, TAWSIF: SLATE, KANON: "7C3AED"}
MOSCOW_COLOR = {"Must": RED, "Should": AMBER, "Could": BLUE}
STATUS_COLOR = {"Done": TEAL, "Next": BLUE, "Planned": MUTED}
REAL = ASSETS / "real"
CROPPED = ASSETS / "real" / "cropped"
pct = {m: round(100 * v / ITEMS_TOTAL) for m, v in MOSCOW.items()}

# Desktop screenshots cropped to the useful top part for the slides
CROPPED.mkdir(exist_ok=True)
for name in ("02-my-issues", "05-l1-queue", "07-l2-assign", "09-oversight", "12-timeline", "03-report"):
    Image.open(REAL / f"{name}.png").crop((130, 40, 1310, 474)).save(CROPPED / f"{name}.png")

# ================= Title =================
s = slide_(dark=True)
text(s, 0.75, 0.72, 6, 0.3, "PROJECT UPDATE 2", size=11, color=TEAL, bold=True, spc=140)
text(s, 0.75, 1.35, 7.6, 0.7, "CampusFix", size=38, color=WHITE, bold=True)
text(s, 0.78, 2.25, 7.4, 1.2, ["From draft to real software", "A leaner backlog, a lighter Must list, and the core flow built"],
     size=17, color="CBD5E1")
box(s, 8.6, 1.25, 3.5, 3.5, fill="132B31", line=TEAL, lw=1)
text(s, 9.0, 1.55, 2.7, 2.9, [[(str(len(BACKLOG)), {"size": 48, "bold": True, "color": TEAL})],
                              [("backlog items (was 39)", {"size": 12.5, "color": "CBD5E1"})],
                              [(f"{pct['Must']}%", {"size": 34, "bold": True, "color": WHITE})],
                              [("of points are Must (was 75%)", {"size": 12.5, "color": "CBD5E1"})]],
     align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, gap=6)
text(s, 0.78, 5.6, 7.4, 0.4, "Pilot partner: Al Sharif International School, Mirpur 10", size=12, color="CBD5E1")
text(s, 0.78, 6.3, 11.8, 0.35, NAMES_LINE, size=10, color=GRAY)

# ================= Feedback → what we did =================
s = slide_()
header(s, "SINCE UPDATE 1", "Two pieces of feedback, both fixed, and the core flow is now real",
       "Update 1 showed a plan and a clickable mock. Update 2 shows a leaner plan and working software.")
fb = [(RED, "Issue 1 · Backlog too big", "“Make a better, efficient backlog; don't make too much backlog.”",
       [f"39 stories → {len(BACKLOG)} backlog items", "One item = one feature a user can see",
        "Technical work moved into the Definition of Done", "Small UI pieces merged into their feature"]),
      (AMBER, "Issue 2 · Too much Must", "“Reduce the Must, increase Should and Could.”",
       [f"Must 75% → {pct['Must']}% of points", f"Should {pct['Should']}%, Could {pct['Could']}%",
        "Must = only the flow the pilot cannot run without", "AI is Should: CampusFix still works if it is down"]),
      (TEAL, "And we built it", "Sprint 2 (1–7 Dec): every Must item, for real",
       ["Login, report, track, L1 → L2 → L3, escalation", "Data saved in PostgreSQL through the API",
        "9 API tests + a browser run of the 7-B story", f"Velocity {S2_DONE} of {committed(2)} points"])]
for i, (col, t, quote, items) in enumerate(fb):
    x = 0.7 + i * 4.09
    box(s, x, 1.95, 3.75, 3.6)
    box(s, x, 1.95, 0.06, 3.6, fill=col, line=None, shape=MSO_SHAPE.RECTANGLE)
    text(s, x + 0.25, 2.12, 3.3, 0.3, t, size=13.5, color=INK, bold=True)
    text(s, x + 0.25, 2.55, 3.3, 0.75, quote, size=10.5, color=MUTED, italic=True)
    text(s, x + 0.25, 3.4, 3.3, 2.9, ["– " + it for it in items], size=11, gap=8)

# ================= How the backlog got leaner =================
s = slide_()
header(s, "ISSUE 1  ·  EFFICIENT BACKLOG", f"39 stories became {len(BACKLOG)} backlog items",
       "Same product, fewer and clearer items: each one is a feature a user can see and a tester can check.")
rules = [("1", "One item per user-visible feature", "Login + role pages were two stories; now one: PB-01."),
         ("2", "Technical work is not a backlog item", "Repo, CI, schema and docs were done in Sprint 1; tests and mobile "
                                                       "layout are now part of the Definition of Done for every item."),
         ("3", "Merge pieces of the same feature", "Report form + photo upload → PB-02. Category AI + form + timeout → PB-08."),
         ("4", "Cut what the pilot doesn't need", "Open-issues feed and anonymous reports moved to Won't.")]
for i, (n, t, d) in enumerate(rules):
    y = 1.95 + i * 1.1
    box(s, 0.7, y, 6.1, 0.95)
    box(s, 0.92, y + 0.22, 0.5, 0.5, fill=TEAL, line=None, shape=MSO_SHAPE.OVAL)
    text(s, 0.92, y + 0.22, 0.5, 0.5, n, size=14, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.62, y + 0.1, 5.0, 0.3, t, size=12.5, color=INK, bold=True)
    text(s, 1.62, y + 0.42, 5.0, 0.5, d, size=10)
rows = [[[(a, {"bold": True, "color": INK})], b, [(c, {"color": TEAL if "Done" in c else BODY})]] for a, b, c in NOT_ITEMS]
table(s, 7.1, 1.95, [1.45, 2.0, 2.08], rows, ["Old IDs", "What", "Where it went"], size=10, header_size=9.5)
box(s, 7.1, 4.35, 5.53, 1.95, fill=TINT, line=None)
text(s, 7.35, 4.5, 5.1, 1.7,
     [[("Definition of Done (every item)", {"bold": True, "color": INK, "size": 12})],
      "Acceptance criteria met · API and browser tests pass · works on a 360 px phone · merged after one review · "
      "QA (Kanon) has checked it"], size=10.5, gap=6)

# ================= Product backlog v2 =================
s = slide_()
header(s, "PRODUCT BACKLOG  ·  V2", f"{len(BACKLOG)} items, {ITEMS_TOTAL} points, each with its sprint",
       "Ordered by priority. Every item's acceptance criteria are on its sprint slide; old IDs show what it replaced.")
rows, fills = [], {}
for i, (bid, item, user, want, ac, mos, pts, spr, own, status, old) in enumerate(BACKLOG):
    rows.append([[(bid, {"bold": True, "color": INK})], [(item, {"bold": True, "color": INK})], user, want,
                 [(mos, {"bold": True, "color": MOSCOW_COLOR[mos]})], [(str(pts), {"bold": True, "color": INK})], f"S{spr}",
                 [(own, {"bold": True, "color": OWNER_COLOR[own]})], [(status, {"bold": True, "color": STATUS_COLOR[status]})],
                 [(old, {"color": MUTED, "size": 8})]])
    if status == "Done":
        fills[i] = "F0FDFA"
table(s, 0.7, 1.82, [0.62, 1.95, 1.2, 3.95, 0.72, 0.4, 0.5, 0.7, 0.72, 1.17], rows,
      ["ID", "Backlog item", "User", "I want …", "MoSCoW", "SP", "Spr.", "Owner", "Status", "Was"], size=8.5, header_size=8.5,
      row_fills=fills, row_h=0.24, pad=0.025)

# ================= MoSCoW v2 =================
s = slide_()
header(s, "ISSUE 2  ·  MOSCOW", f"Must cut to {pct['Must']}%; Should {pct['Should']}% and Could {pct['Could']}%",
       "Must = the pilot cannot run without it. Should = important, but CampusFix still works without it. Could = nice extras.")
groups = [("Must", "The core flow only"), ("Should", "Works without it, but much better with it"),
          ("Could", "If time allows"), ("Won't", "Not in this release")]
for i, (g, d) in enumerate(groups):
    x = 0.7 + i * 3.0
    items = [b for b in BACKLOG if b[5] == g]
    col = MOSCOW_COLOR.get(g, GRAY)
    box(s, x, 1.95, 2.83, 4.15)
    text(s, x + 0.2, 2.1, 2.4, 0.4, g.upper(), size=15, color=col, bold=True, spc=80)
    text(s, x + 0.2, 2.48, 2.45, 0.45, d, size=10, color=MUTED)
    if g != "Won't":
        text(s, x + 0.2, 2.95, 2.4, 0.35, f"{len(items)} items · {MOSCOW[g]} pts · {pct[g]}%", size=12, color=INK, bold=True)
        text(s, x + 0.2, 3.4, 2.5, 2.6, [[(f"{b[0]} ", {"bold": True, "color": INK}), (b[1], {})] for b in items], size=10, gap=4)
    else:
        text(s, x + 0.2, 2.95, 2.4, 0.35, f"{len(WONT)} items · 0 pts", size=12, color=INK, bold=True)
        text(s, x + 0.2, 3.4, 2.5, 2.6, WONT, size=10, gap=4)
# before / after bar
for k, (label, vals) in enumerate((("Update 1", {"Must": 75, "Should": 14, "Could": 11}), ("Update 2", pct))):
    y = 6.28 + k * 0.33
    text(s, 0.7, y, 1.0, 0.27, label, size=9.5, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    x = 1.75
    for m in ("Must", "Should", "Could"):
        w = 10.88 * vals[m] / 100
        box(s, x, y, w, 0.27, fill=MOSCOW_COLOR[m], line=None, shape=MSO_SHAPE.RECTANGLE)
        text(s, x, y, w, 0.27, f"{m} {vals[m]}%", size=8.5, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        x += w

# ================= Re-planned sprints =================
s = slide_()
header(s, "SPRINT PLAN", "Re-planned: four more one-week sprints after a November gap",
       "No sprint ran in November, so we re-planned from 1 Dec instead of pretending. About 10% of each sprint stays free for fixes.")
rows = []
for n, dates, theme, status in SPRINTS:
    items = [b for b in BACKLOG if b[7] == n]
    rows.append([[(f"Sprint {n}", {"bold": True, "color": INK})], dates, [(theme, {"bold": True, "color": INK})],
                 ", ".join(b[0] for b in items) if items else "Old backlog: CF-01 to CF-07",
                 str(points(n)) if items else "23 (old)", str(FIX_POINTS.get(n, "–")),
                 [(str(committed(n)) if items else "23", {"bold": True, "color": INK})],
                 [(status if status != "Done" or n != 1 else "Done (20/23)", {"bold": True, "color": STATUS_COLOR[status]})]])
table(s, 0.7, 1.95, [1.0, 1.1, 2.85, 3.4, 0.95, 0.65, 0.95, 1.03], rows,
      ["Sprint", "Dates", "Theme", "Items", "Item pts", "Fixes", "Total", "Status"], size=10.5, header_size=9.5,
      row_fills={1: "F0FDFA"})
band(s, 3.95, 0.8, [[("Why the gap: ", {"bold": True, "color": INK}),
                     ("after Sprint 1 the team prepared Update 1 and the clickable draft, but did not run Sprint 2 on time. "
                      "Lesson: a sprint starts on its planned day even if the last review slipped.", {})]], size=10.5)
band(s, 4.9, 0.6, [[("Capacity: ", {"bold": True, "color": INK}),
                    ("about 20 points a sprint with four members; Sprint 5 is kept light for the final report and presentation.", {})]],
     size=10.5)

# ================= Sprint 2 backlog + result =================
s = slide_()
header(s, "SPRINT 2  ·  1–7 DEC  ·  THEME: THE REAL CORE FLOW", f"Sprint 2: every Must item done · {S2_DONE} of {committed(2)} points",
       "Acceptance criteria checked by the API tests and a browser run; 2 fix points used for 3 bugs QA found.")
rows = []
for bid, item, user, want, ac, mos, pts, spr, own, status, old in [b for b in BACKLOG if b[7] == 2]:
    rows.append([[(bid, {"bold": True, "color": INK})],
                 [[(item, {"bold": True, "color": INK})], f"As a {user}, I want {want}."],
                 ["• " + a for a in ac], [(str(pts), {"bold": True, "color": INK})],
                 [(own, {"bold": True, "color": OWNER_COLOR[own]})], [("Done", {"bold": True, "color": TEAL})]])
table(s, 0.7, 1.85, [0.7, 4.45, 5.1, 0.45, 0.68, 0.55], rows, ["ID", "User story", "Acceptance criteria", "SP", "Owner", ""],
      size=9, header_size=9)

# ================= What is real now =================
s = slide_()
header(s, "SPRINT 2  ·  WHAT IS REAL NOW", "The website now runs on a real API and database",
       "The browser mock from Update 1 is gone. Every click below saves to PostgreSQL and survives a restart.")
chain = [("React website", "pages for 6 user types", TEAL), ("Express API", "JWT login, role checks, routing rules", BLUE),
         ("PostgreSQL", "issues, levels, deadlines, timeline", BLUE), ("Escalation job", "every 30 s + on start-up", AMBER),
         ("AI service", "connects in Sprint 3 (Should)", GRAY)]
for i, (t, d, col) in enumerate(chain):
    x = 0.7 + i * 2.43
    box(s, x, 1.95, 2.2, 1.05, fill=WHITE, line=col, lw=1.5 if col != GRAY else 1, dash=col == GRAY)
    text(s, x + 0.1, 2.05, 2.0, 0.35, t, size=12, color=INK, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + 0.1, 2.45, 2.0, 0.5, d, size=9.5, align=PP_ALIGN.CENTER)
    if i < len(chain) - 1:
        line(s, x + 2.22, 2.47, x + 2.41, 2.47, dash=i == 3)
facts = [("7", "API actions", "report · forward · assign · start · resolve · reject · reassign"),
         ("9 / 9", "API tests pass", "including the full 7-B route with a real escalation"),
         ("12", "browser checks", "the 7-B story clicked in Edge on desktop and phone"),
         ("5", "sample issues", "“Reset demo” restores them for every presentation")]
for i, (big, lab, d) in enumerate(facts):
    x = 0.7 + i * 3.0
    box(s, x, 3.35, 2.83, 1.9)
    text(s, x + 0.22, 3.45, 2.4, 0.7, big, size=32, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.22, 4.15, 2.4, 0.28, lab, size=11.5, color=INK, bold=True)
    text(s, x + 0.22, 4.47, 2.45, 0.7, d, size=9.5)
band(s, 5.55, 0.85, [[("Still a stand-in: ", {"bold": True, "color": INK}),
                      ("the category/priority suggestion uses keyword rules until PB-08 connects the real AI model in Sprint 3. "
                       "Notifications, oversight dashboard and admin tools are Should items in Sprints 3–4.", {})]], size=10.5)

# ================= Demo screenshots =================
s = slide_()
header(s, "LIVE DEMO  ·  REAL DATA", "The Class 7-B story, saved in the database",
       "Student reports → Class Teacher forwards → Coordinator assigns → Maintenance misses 2 h → Principal → resolved.")
GX, GW, GH = 0.7, 5.85, 3.17
for k, (name, cap) in enumerate((("05-l1-queue", "L1 queue · the new report from 7-B with 2 h left"),
                                  ("07-l2-assign", "L2 · Maintenance pre-selected for an electrical issue"),
                                  ("09-oversight", "Principal · escalated after Maintenance missed 2 h"),
                                  ("12-timeline", "Reporter's timeline · every hand-off, incl. System"))):
    x = GX + (k % 2) * (GW + 0.23)
    y = 1.85 + (k // 2) * 2.52
    h = 2.12
    box(s, x - 0.03, y - 0.03, GW + 0.06, h + 0.06, fill=WHITE, line="CBD5E1", lw=0.75, shape=MSO_SHAPE.RECTANGLE)
    s.shapes.add_picture(str(CROPPED / f"{name}.png"), Inches(x), Inches(y), Inches(GW), Inches(h))
    text(s, x, y + h + 0.06, GW, 0.25, cap, size=10, color=INK, bold=True)

# ================= Mobile =================
s = slide_()
header(s, "LIVE DEMO  ·  ON A PHONE", "The same real flow at phone size",
       "Every page passes the Definition of Done check at 390 px. These are screens from the running system, not mock-ups.")
phones = [("03-report", "1  Report", "Student"), ("06-l1-action", "2  Verify & forward", "Class Teacher"),
          ("07-l2-assign", "3  Assign", "Coordinator"), ("10-reassign", "4  Reassign", "Principal"),
          ("12-timeline", "5  Timeline", "Student")]
pw, gap = 1.6, (11.93 - 5 * 1.6) / 4
for i, (name, step, who) in enumerate(phones):
    x = 0.7 + i * (pw + gap)
    h = pw * 1688 / 780
    box(s, x - 0.07, 1.88, pw + 0.14, h + 0.14, fill=NAVY, line=None, adj=0.08)
    s.shapes.add_picture(str(ASSETS / "real-mobile" / f"{name}.png"), Inches(x), Inches(1.95), Inches(pw), Inches(h))
    if i < 4:
        line(s, x + pw + 0.12, 1.95 + h / 2, x + pw + gap - 0.12, 1.95 + h / 2, color=TEAL, width=2)
    text(s, x, 1.95 + h + 0.2, pw + 0.5, 0.3, step, size=11, color=INK, bold=True)
    text(s, x, 1.95 + h + 0.5, pw + 0.5, 0.25, who, size=9.5, color=TEAL, bold=True)
band(s, 6.3, 0.55, [[("Same database, same rules: ", {"bold": True, "color": INK}),
                     ("the phone and the desktop call the same API, so a report made on a phone shows up in the teacher's queue at once.", {})]],
     size=10.5)

# ================= QA =================
s = slide_()
header(s, "QUALITY  ·  QA (KANON)", "Nine checks for Sprint 2, all passing",
       "Each check maps to a requirement. They run with one command (npm test / npm run e2e:demo) before every merge.")
rows = [[str(i + 1), [(w, {"bold": True, "color": INK})], r, h, [(res, {"bold": True, "color": TEAL})]] for i, (w, r, h, res) in enumerate(QA)]
table(s, 0.7, 1.9, [0.4, 6.1, 2.2, 1.9, 1.33], rows, ["#", "Check", "Requirement", "How", "Result"], size=10.5, header_size=9.5)
band(s, 5.75, 0.7, [[("Bugs found and fixed in Sprint 2 (fix allowance): ", {"bold": True, "color": INK}),
                      ("teacher's queue title showed “Class null” · “Work started” shown twice · browser test broke after an Edge update.", {})]],
     size=10.5)

# ================= Velocity + burndown =================
s = slide_()
header(s, "VELOCITY & BURNDOWN", f"Velocity: Sprint 1 {S1_DONE} points, Sprint 2 {S2_DONE} points",
       "Sprint 1 counted the old backlog; from Sprint 2 the new backlog. The release burndown below uses backlog v2.")
cd = CategoryChartData()
cd.categories = ["S1", "S2", "S3", "S4", "S5"]
cd.add_series("Committed", [S1_COMMITTED] + [committed(n) for n in range(2, 6)])
cd.add_series("Completed", [S1_DONE, S2_DONE, None, None, None])
ch = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(0.7), Inches(2.6), Inches(5.9), Inches(3.4), cd).chart
style_chart(ch, ["CBD5E1", TEAL])
pl = ch.plots[0]
pl.gap_width = 60
pl.overlap = -10
pl.has_data_labels = True
pl.data_labels.font.size = Pt(10)
pl.data_labels.font.color.rgb = rgb(INK)
pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END
ch.value_axis.maximum_scale = 40
chart_title(s, 0.7, 1.95, "Committed vs completed points", "S3–S5 show what we will commit")

cd = CategoryChartData()
cd.categories = ["Start", "After S2", "After S3", "After S4", "After S5"]
left, planned = TOTAL, [TOTAL]
for n in range(2, 6):
    left -= committed(n)
    planned.append(left)
cd.add_series("Planned", planned)
cd.add_series("Actual", [TOTAL, TOTAL - S2_DONE, None, None, None])
ch = s.shapes.add_chart(XL_CHART_TYPE.LINE_MARKERS, Inches(6.9), Inches(2.6), Inches(5.75), Inches(3.4), cd).chart
style_chart(ch, [GRAY, TEAL], size=9)
ch.plots[0].series[0].format.line.dash_style = 4
color_markers(ch, [GRAY, TEAL])
chart_title(s, 6.9, 1.95, f"Release burndown, backlog v2 ({TOTAL} points)", "Points left after each sprint, including fixes")
band(s, 6.2, 0.55, [[("Daily tracking from Sprint 3: ", {"bold": True, "color": INK}),
                      ("the Scrum Master updates the board every day, so the next sprint burndown is measured, not reconstructed.", {})]],
     size=10.5)

# ================= Sprint 3 plan =================
s = slide_()
header(s, "NEXT  ·  SPRINT 3  ·  8–14 DEC", f"Sprint 3: AI, notifications and oversight · {committed(3)} points",
       "All Should items: the system already works without them, and becomes smarter and easier with them.")
rows = []
for bid, item, user, want, ac, mos, pts, spr, own, status, old in [b for b in BACKLOG if b[7] == 3]:
    rows.append([[(bid, {"bold": True, "color": INK})], [[(item, {"bold": True, "color": INK})], f"As a {user}, I want {want}."],
                 ["• " + a for a in ac], [(mos, {"bold": True, "color": MOSCOW_COLOR[mos]})], [(str(pts), {"bold": True, "color": INK})],
                 [(own, {"bold": True, "color": OWNER_COLOR[own]})]])
table(s, 0.7, 1.9, [0.7, 4.4, 4.68, 0.8, 0.45, 0.9], rows, ["ID", "User story", "Acceptance criteria", "MoSCoW", "SP", "Owner"],
      size=10, header_size=9.5)
band(s, 4.75, 0.6, [[(f"+ {FIX_POINTS[3]} points for fixes. ", {"bold": True, "color": INK}),
                    ("Demo goal: the 7-B report gets its category from the real AI model, the duplicate check finds it again, "
                     "and the student gets a notification at every hand-off.", {})]], size=10.5)
band(s, 5.5, 0.6, [[("AI target: ", {"bold": True, "color": INK}),
                     ("duplicate precision from 0.58 to at least 0.80, by filtering on the same location and category.", {})]],
     size=10.5)

# ================= Q&A =================
s = slide_(dark=True)
text(s, 0.8, 1.4, 6.5, 0.7, "CampusFix", size=40, color="5EEAD4", bold=True)
text(s, 0.82, 2.35, 7.0, 0.5, "Report smarter. Track clearly. Resolve transparently.", size=18, color="CBD5E1")
text(s, 8.8, 2.0, 2.8, 0.8, "Q&A", size=42, color=WHITE, bold=True)
text(s, 0.82, 6.2, 11.7, 0.3, NAMES_LINE, size=10, color=GRAY)

helpers.number_and_save(OUT)
