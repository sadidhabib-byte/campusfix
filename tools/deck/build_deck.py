"""Builds docs/CampusFix_Project_Update_1.pptx from data.py on top of the proposal deck's theme.

Run from the repo root:  python tools/deck/build_deck.py docs/CampusFix_Project_Update_1.pptx
Needs: pip install python-pptx lxml
"""
import sys
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_LABEL_POSITION
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

from data import *  # noqa: F403

HERE = Path(__file__).resolve().parent
ASSETS = HERE / "assets"
OUT = sys.argv[1]
p = Presentation(HERE / "template.pptx")

# Start from the proposal deck so the theme, layout and footer match; drop its slides.
sld_ids = p.slides._sldIdLst
for sid in list(sld_ids):
    p.part.drop_rel(sid.rId)
    sld_ids.remove(sid)
LAYOUT = p.slide_layouts[1]

TEAL, INK, MUTED, BODY = "0F9D8A", "0F172A", "64748B", "334155"
RED, BLUE, AMBER, SLATE, BORDER, TINT = "DC2626", "2563EB", "D97706", "334155", "E2E8F0", "DDF7F1"
AMBER_TINT, WHITE, GRAY, LIGHT = "FEF3C7", "FFFFFF", "94A3B8", "F1F5F9"
NAVY = "0F172A"
OWNER_COLOR = {SYED: TEAL, SADID: BLUE, TAWSIF: SLATE, KANON: "7C3AED"}
MOSCOW_COLOR = {"Must": RED, "Should": AMBER, "Could": BLUE, "Won't": GRAY}


def rgb(h):
    return RGBColor.from_string(h)


def text(slide, x, y, w, h, runs, size=10.5, color=BODY, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, spc=None, italic=False, gap=4):
    """runs: str, or list of paragraphs; each paragraph a str or list of (text, opts) tuples."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    paras = [runs] if isinstance(runs, str) else runs
    for i, para in enumerate(paras):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        par.alignment = align
        if i:
            par.space_before = Pt(gap)
        for t, o in ([(para, {})] if isinstance(para, str) else para):
            r = par.add_run()
            r.text = t
            f = r.font
            f.size = Pt(o.get("size", size))
            f.bold = o.get("bold", bold)
            f.italic = o.get("italic", italic)
            f.color.rgb = rgb(o.get("color", color))
            if spc:
                r._r.get_or_add_rPr().set("spc", str(spc))
    return tb


def box(slide, x, y, w, h, fill=WHITE, line=BORDER, shape=MSO_SHAPE.ROUNDED_RECTANGLE, lw=0.75, dash=False, adj=0.08):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill:
        s.fill.solid()
        s.fill.fore_color.rgb = rgb(fill)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = rgb(line)
        s.line.width = Pt(lw)
        if dash:
            s.line.dash_style = 4
    else:
        s.line.fill.background()
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = adj
    s.shadow.inherit = False
    return s


def line(slide, x1, y1, x2, y2, color=GRAY, width=1.25, dash=False, head=True):
    c = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = rgb(color)
    c.line.width = Pt(width)
    if dash:
        c.line.dash_style = 4
    if head:
        tail = etree.SubElement(c.line._get_or_add_ln(), qn("a:tailEnd"))
        tail.set("type", "triangle")
        tail.set("w", "med")
        tail.set("h", "med")
    return c


def card(slide, x, y, w, h, accent, title, body, title_size=13, body_size=10.5):
    box(slide, x, y, w, h)
    box(slide, x, y, 0.06, h, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    text(slide, x + 0.22, y + 0.18, w - 0.4, 0.3, title, size=title_size, color=INK, bold=True)
    text(slide, x + 0.22, y + 0.58, w - 0.4, h - 0.7, body, size=body_size)


def band(slide, y, h, runs, size=11):
    box(slide, 0.7, y, 11.93, h, fill=TINT, line=None)
    text(slide, 0.95, y, 11.45, h, runs, size=size, anchor=MSO_ANCHOR.MIDDLE)


def header(slide, kicker, title, sub):
    text(slide, 0.65, 0.48, 8, 0.2, kicker, size=10, color=TEAL, bold=True, spc=140)
    text(slide, 0.65, 0.78, 12, 0.5, title, size=27, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(slide, 0.65, 1.36, 11.8, 0.4, sub, size=13, color=MUTED)


def slide_(dark=False):
    s = p.slides.add_slide(LAYOUT)
    if dark:
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = rgb(NAVY)
    return s


def table(slide, x, y, widths, rows, header_row, size=9.5, header_size=9.5, row_fills=None):
    shape = slide.shapes.add_table(len(rows) + 1, len(widths), Inches(x), Inches(y),
                                   Inches(sum(widths)), Inches(0.3 * (len(rows) + 1)))
    tbl = shape.table
    tblPr = tbl._tbl.tblPr
    for attr in ("firstRow", "bandRow"):
        tblPr.set(attr, "0")
    style = tblPr.find(qn("a:tableStyleId"))
    if style is not None:
        style.text = "{5940675A-B579-460E-94D1-54222C63F5DA}"  # "No Style, Table Grid"
    for i, w in enumerate(widths):
        tbl.columns[i].width = Inches(w)
    for r, row in enumerate([header_row] + rows):
        tbl.rows[r].height = Inches(0.3)
        for c, val in enumerate(row):
            cell = tbl.cell(r, c)
            cell.margin_left = cell.margin_right = Inches(0.07)
            cell.margin_top = cell.margin_bottom = Inches(0.04)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE if r == 0 else MSO_ANCHOR.TOP
            cell.fill.solid()
            cell.fill.fore_color.rgb = rgb(LIGHT if r == 0 else (row_fills or {}).get(r - 1, WHITE))
            tf = cell.text_frame
            tf.word_wrap = True
            # str = one paragraph; [(text, opts), ...] = one paragraph of runs; otherwise a list of paragraphs
            paras = [val] if isinstance(val, str) or (val and isinstance(val[0], tuple)) else val
            for i, para in enumerate(paras):
                par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
                if i:
                    par.space_before = Pt(2)
                for t, o in ([(para, {})] if isinstance(para, str) else para):
                    run = par.add_run()
                    run.text = t
                    run.font.size = Pt(o.get("size", header_size if r == 0 else size))
                    run.font.bold = o.get("bold", r == 0)
                    run.font.color.rgb = rgb(o.get("color", MUTED if r == 0 else BODY))
            # thin grey grid; borders must come before the fill inside tcPr
            tcPr = cell._tc.get_or_add_tcPr()
            for k, edge in enumerate(("a:lnL", "a:lnR", "a:lnT", "a:lnB")):
                ln = etree.Element(qn(edge), w="6350")
                sf = etree.SubElement(ln, qn("a:solidFill"))
                etree.SubElement(sf, qn("a:srgbClr"), val=BORDER)
                tcPr.insert(k, ln)
    return shape


def style_chart(chart, colors, legend=True, size=10):
    chart.font.size = Pt(size)
    chart.font.color.rgb = rgb(MUTED)
    chart.has_legend = legend
    if legend:
        chart.legend.position = XL_LEGEND_POSITION.TOP
        chart.legend.include_in_layout = False
        chart.legend.font.size = Pt(size)
    for s, col in zip(chart.plots[0].series, colors):
        fmt = s.format
        if chart.chart_type in (XL_CHART_TYPE.LINE, XL_CHART_TYPE.LINE_MARKERS):
            fmt.line.color.rgb = rgb(col)
            fmt.line.width = Pt(2.25)
        else:
            fmt.fill.solid()
            fmt.fill.fore_color.rgb = rgb(col)
    va = chart.value_axis
    va.major_gridlines.format.line.color.rgb = rgb(BORDER)
    va.format.line.fill.background()
    va.tick_labels.font.size = Pt(size)
    ca = chart.category_axis
    ca.format.line.color.rgb = rgb("CBD5E1")
    ca.tick_labels.font.size = Pt(size)


def color_markers(chart, colors):
    for ser, col in zip(chart.plots[0].series, colors):
        ser.marker.format.fill.solid()
        ser.marker.format.fill.fore_color.rgb = rgb(col)
        ser.marker.format.line.color.rgb = rgb(col)


def chart_title(slide, x, y, t, sub):
    text(slide, x, y, 5.8, 0.3, t, size=13, color=INK, bold=True)
    text(slide, x, y + 0.32, 5.8, 0.25, sub, size=10, color=MUTED)


def stick(slide, cx, y, label, color=INK):
    """UML actor: head, body, arms, legs, name underneath."""
    box(slide, cx - 0.1, y, 0.2, 0.2, fill=WHITE, line=color, shape=MSO_SHAPE.OVAL, lw=1.25)
    for x1, y1, x2, y2 in [(cx, y + 0.2, cx, y + 0.45), (cx - 0.18, y + 0.28, cx + 0.18, y + 0.28),
                           (cx, y + 0.45, cx - 0.15, y + 0.65), (cx, y + 0.45, cx + 0.15, y + 0.65)]:
        line(slide, x1, y1, x2, y2, color=color, width=1.25, head=False)
    text(slide, cx - 0.75, y + 0.7, 1.5, 0.25, label, size=10, color=INK, bold=True, align=PP_ALIGN.CENTER)


def ellipse(slide, cx, cy, w, h, label, fill=WHITE, line_color="64748B"):
    box(slide, cx - w / 2, cy - h / 2, w, h, fill=fill, line=line_color, shape=MSO_SHAPE.OVAL, lw=1)
    text(slide, cx - w / 2 + 0.1, cy - h / 2, w - 0.2, h, label, size=9.5, color=INK, align=PP_ALIGN.CENTER,
         anchor=MSO_ANCHOR.MIDDLE)


def shot(slide, name, x, y, w, h, caption):
    box(slide, x - 0.03, y - 0.03, w + 0.06, h + 0.06, fill=WHITE, line="CBD5E1", lw=0.75, shape=MSO_SHAPE.RECTANGLE)
    slide.shapes.add_picture(str(ASSETS / name), Inches(x), Inches(y), Inches(w), Inches(h))
    text(slide, x, y + h + 0.08, w, 0.25, caption, size=10, color=INK, bold=True)


# ================= Title =================
s = slide_(dark=True)
text(s, 0.75, 0.72, 6, 0.3, "PROJECT UPDATE 1 · REVISED", size=11, color=TEAL, bold=True, spc=140)
text(s, 0.75, 1.35, 7.6, 0.7, "CampusFix", size=38, color=WHITE, bold=True)
text(s, 0.78, 2.25, 7.4, 1.0, ["Users, stories, backlog and points, AI, mobile flow", "Sprint 1 completed · draft website demo"], size=17, color="CBD5E1")
box(s, 8.6, 1.25, 3.5, 3.5, fill="132B31", line=TEAL, lw=1)
text(s, 9.0, 1.6, 2.7, 2.8, [[("6", {"size": 54, "bold": True, "color": TEAL})],
                             [("types of users", {"size": 13, "color": "CBD5E1"})],
                             [(str(TOTAL), {"size": 30, "bold": True, "color": WHITE})],
                             [(f"story points · {round(100 * MVP_TOTAL / TOTAL)}% MVP", {"size": 13, "color": "CBD5E1"})]],
     align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, gap=6)
text(s, 0.78, 5.6, 7.4, 0.4, "Pilot partner: Al Sharif International School, Mirpur 10", size=12, color="CBD5E1")
text(s, 0.78, 6.3, 11.8, 0.35, NAMES_LINE, size=10, color=GRAY)

# ================= Agenda =================
s = slide_()
header(s, "AGENDA", "What this update covers", "Revised after faculty feedback: users, stories, points, AI and the mobile flow are now explicit.")
items = [("1", "Users", "How many types of users, and what each one does"),
         ("2", "Agile SDLC", "Scrum process and team roles: PO, SM, Dev Team"),
         ("3", "Vision & user stories", "One clear vision, one clear story per user type"),
         ("4", "Backlog & points", "Every story with its points and sprint; 90% MVP, 10% fixes"),
         ("5", "Sprints", "Theme, stories, velocity and burndown for each sprint"),
         ("6", "AI integration", "Where the AI plugs in, and what people still decide"),
         ("7", "UX & mobile flow", "How features connect, step by step on a phone"),
         ("8", "Use cases, Sprint 1 & demo", "Use case diagram, Sprint 1 completion, live website")]
for i, (n, t, d) in enumerate(items):
    x = 0.7 + (i // 4) * 6.08
    y = 1.95 + (i % 4) * 1.15
    box(s, x, y, 5.85, 0.95)
    box(s, x + 0.22, y + 0.21, 0.52, 0.52, fill=TEAL, line=None, shape=MSO_SHAPE.OVAL)
    text(s, x + 0.22, y + 0.21, 0.52, 0.52, n, size=15, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.95, y + 0.12, 4.7, 0.35, t, size=14, color=INK, bold=True)
    text(s, x + 0.95, y + 0.48, 4.7, 0.4, d, size=10.5)

# ================= Users =================
s = slide_()
total_accounts = sum(u[1] for u in USER_TYPES)
header(s, "USERS", f"6 types of users, {total_accounts} accounts in our pilot setup",
       "Everyone logs in with a school ID. Each type sees only its own pages (role-based access).")
box(s, 0.7, 1.95, 3.0, 4.5, fill=TINT, line=None)
text(s, 0.95, 2.15, 2.6, 4.2,
     [[("6", {"size": 60, "bold": True, "color": TEAL})], [("user types", {"size": 14, "bold": True, "color": INK})],
      [(str(total_accounts), {"size": 44, "bold": True, "color": INK})], [("total accounts in the pilot", {"size": 12, "color": INK})],
      [("+ 2 system actors (AI service, escalation timer), which are not people", {"size": 10, "color": MUTED})]], gap=4)
rows = []
for i, (role, n, who, does) in enumerate(USER_TYPES, 1):
    rows.append([[(str(i), {"bold": True, "color": TEAL})], [(role, {"bold": True, "color": INK})],
                 [(str(n), {"bold": True, "color": INK, "size": 13})], who, does])
rows.append(["", [("Total", {"bold": True, "color": INK})], [(str(total_accounts), {"bold": True, "color": INK, "size": 13})],
             "6 user types", "Real numbers replace the pilot setup when the school is onboarded (Sprint 6)"])
table(s, 3.95, 1.95, [0.35, 1.7, 0.75, 2.95, 2.93], rows, ["#", "User type", "Users", "Who they are", "What they use CampusFix for"],
      size=10, header_size=9.5, row_fills={len(rows) - 1: LIGHT})

# ================= Agile SDLC =================
s = slide_()
header(s, "AGILE SDLC", "We use Scrum with 1-week sprints",
       "Six sprints from 25 Oct to 7 Dec. Each one ends with a working increment we can demo.")
steps = [("Product backlog", f"{len(STORIES)} stories, ordered by value"), ("Sprint planning", "Pick stories that fit our velocity"),
         ("Sprint backlog", "Stories + tasks for this week"), ("Sprint (1 week)", "Build, test, review PRs"),
         ("Increment", "Working software, merged"), ("Sprint review", "Demo to stakeholders"),
         ("Retrospective", "Keep, change, try next")]
W, G, Y0 = 1.53, 0.205, 2.05
for i, (t, d) in enumerate(steps):
    x = 0.7 + i * (W + G)
    hl = i == 3
    box(s, x, Y0, W, 1.25, fill=TINT if hl else WHITE, line=TEAL if hl else "CBD5E1", lw=2 if hl else 1)
    text(s, x + 0.1, Y0 + 0.15, W - 0.2, 0.5, t, size=11.5, color=INK, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + 0.1, Y0 + 0.66, W - 0.2, 0.55, d, size=9.5, color=BODY, align=PP_ALIGN.CENTER)
    if i < len(steps) - 1:
        line(s, x + W + 0.02, Y0 + 0.62, x + W + G - 0.02, Y0 + 0.62)
sx = 0.7 + 3 * (W + G)
text(s, sx - 0.2, Y0 - 0.33, W + 0.4, 0.25, "↻ daily 10-min stand-up", size=9.5, color=TEAL, bold=True, align=PP_ALIGN.CENTER)
ry = Y0 + 1.6
lx, rx = 0.7 + W / 2, 0.7 + 6 * (W + G) + W / 2
line(s, rx, Y0 + 1.27, rx, ry, head=False)
line(s, rx, ry, lx, ry, head=False)
line(s, lx, ry, lx, Y0 + 1.29)
text(s, 4.5, ry + 0.06, 4.3, 0.25, "next sprint: re-order the backlog with what we learned", size=9.5, color=MUTED,
     align=PP_ALIGN.CENTER)
cad = [("Sprint length", "1 week × 6 sprints", "25 Oct – 7 Dec, pilot demo in Sprint 6"),
       ("Events", "Plan · stand-up · review · retro", "Planning on day 1, review and retro on the last day"),
       ("Tools", "Notion board · GitHub", "Board columns: To do, In progress, In review, Done. PRs need 1 review; CI must pass"),
       ("Definition of done", "Merged, tested, demoable", "Acceptance criteria met, docs updated")]
for i, (t, big, d) in enumerate(cad):
    x = 0.7 + i * 3.0
    box(s, x, 4.5, 2.83, 1.95, fill=WHITE)
    text(s, x + 0.2, 4.65, 2.5, 0.25, t.upper(), size=9.5, color=TEAL, bold=True, spc=80)
    text(s, x + 0.2, 4.97, 2.5, 0.55, big, size=13, color=INK, bold=True)
    text(s, x + 0.2, 5.55, 2.5, 0.85, d, size=10)

# ================= Scrum team =================
s = slide_()
header(s, "SCRUM TEAM", "Product Owner, Scrum Master and Development Team",
       "In a small team the PO and SM are also developers. Ownership below is primary, not exclusive.")
roles = [(BLUE, "Product Owner", "Sadid Mehal Habib",
          ["Owns and orders the product backlog", "Writes acceptance criteria with the school",
           "Accepts or rejects stories in the sprint review", "Main contact for Al Sharif International School"]),
         (TEAL, "Scrum Master", "Syed Ashfaq Shafin",
          ["Runs planning, stand-ups, review and retro", "Keeps the Notion board and burndown up to date",
           "Removes blockers between frontend, backend and AI", "Protects the sprint from scope creep"]),
         (SLATE, "Development Team", "The whole team",
          [[("Syed: ", {"bold": True, "color": INK}), ("frontend, UI/UX, wireframes", {})],
           [("Sadid: ", {"bold": True, "color": INK}), ("backend, database, API, escalation", {})],
           [("Tawsif: ", {"bold": True, "color": INK}), ("AI service, dataset, integration, CI, deployment", {})],
           [("Kanon: ", {"bold": True, "color": INK}), ("QA and testing (from Sprint 2)", {})],
           "Estimates together with planning poker"])]
for i, (col, role, who, its) in enumerate(roles):
    x = 0.7 + i * 4.09
    box(s, x, 1.95, 3.75, 3.6)
    text(s, x + 0.3, 2.15, 3.2, 0.25, role.upper(), size=10.5, color=col, bold=True, spc=100)
    text(s, x + 0.3, 2.47, 3.2, 0.4, who, size=16, color=INK, bold=True)
    text(s, x + 0.3, 3.1, 3.2, 2.3, [[("– ", {}), *(it if isinstance(it, list) else [(it, {})])] for it in its], size=11, gap=7)
band(s, 5.85, 0.62, [[("Stakeholders: ", {"bold": True, "color": INK}),
                       ("Al Sharif International School (students, teachers, coordinators, departments, Principal) and our CSE327 faculty.", {})]])

# ================= Vision =================
s = slide_()
header(s, "VISION STATEMENT", "Why CampusFix exists",
       "One sentence we can all repeat, then the same vision in the standard product-vision template.")
box(s, 0.7, 1.95, 11.93, 1.5, fill=TINT, line=None)
text(s, 1.0, 2.05, 11.4, 1.3, [[("VISION  ", {"size": 10, "bold": True, "color": TEAL})],
                               [("Every problem in the school reaches the right person and is fixed on time, "
                                 "while the person who reported it can watch it happen.", {"size": 20, "bold": True, "color": INK})]],
     anchor=MSO_ANCHOR.MIDDLE, gap=4)
vrows = [("For", "the students and staff of Al Sharif International School"),
         ("Who", "today report problems verbally or by message, with no tracking"),
         ("CampusFix is", "a web and mobile platform for reporting and resolving issues, assisted by AI"),
         ("That", "routes each issue Class Teacher → Coordinator → Department, and escalates it when a deadline is missed"),
         ("Unlike", "verbal complaints, messages, or city tools like FixMyStreet and SeeClickFix"),
         ("Our product", "follows the school's own hierarchy, catches duplicate reports, and never lets an issue go silent")]
for i, (k, v) in enumerate(vrows):
    x = 0.7 + (i % 2) * 6.08
    y = 3.7 + (i // 2) * 0.92
    box(s, x, y, 5.85, 0.78)
    text(s, x + 0.2, y, 1.45, 0.78, k, size=12, color=TEAL, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 1.7, y, 4.0, 0.78, v, size=11, anchor=MSO_ANCHOR.MIDDLE)

# ================= User stories by user type =================
s = slide_()
header(s, "USER STORIES", "One clear story for each type of user",
       "Format: As a <user>, I want <goal>, so that <benefit>. Acceptance criteria (AC) say how we test it.")
for i, (role, story, ac) in enumerate(ROLE_STORIES):
    x = 0.7 + (i % 3) * 4.09
    y = 1.95 + (i // 3) * 2.35
    box(s, x, y, 3.75, 2.15)
    text(s, x + 0.22, y + 0.15, 3.3, 0.28, role.upper(), size=10, color=TEAL, bold=True, spc=80)
    who, rest = story.split(", I want ")
    want = rest.split(", so that ")
    text(s, x + 0.22, y + 0.45, 3.35, 0.95,
         [[(who, {"bold": True, "color": INK}), (", I want ", {"color": MUTED}),
           (want[0], {"bold": True, "color": INK}), (", so that ", {"color": MUTED}), (want[1].rstrip("."), {"color": INK})]],
         size=10.5)
    text(s, x + 0.22, y + 1.4, 3.35, 0.7, [[("AC: ", {"bold": True, "color": INK}), (" · ".join(ac), {})]], size=9.5)

# ================= Functional requirements =================
s = slide_()
header(s, "PROJECT REQUIREMENTS", "Ten functional requirements",
       "FR-01 to FR-07 come from the proposal; FR-08 to FR-10 were added for the school pilot.")
rows, fills = [], {}
for i, (fid, req, mos, spr) in enumerate(FR):
    rows.append([[(fid, {"bold": True, "color": INK})], req, [(mos, {"bold": True, "color": MOSCOW_COLOR[mos]})], spr])
    if i >= 7:
        fills[i] = "FFFBEB"
table(s, 0.7, 1.95, [1.0, 8.73, 1.1, 1.1], rows, ["ID", "The system shall…", "MoSCoW", "Sprint"], size=11, header_size=10,
      row_fills=fills)
text(s, 0.7, 6.45, 11.9, 0.3, "Highlighted rows: requirements added for the routing and escalation the school needs.",
     size=10, color=MUTED)

# ================= NFR =================
s = slide_()
header(s, "PROJECT REQUIREMENTS", "Five quality requirements, each with a test",
       "NFR-05 was added because escalations must not be lost if the server restarts.")
for i, (nid, name, req, test_) in enumerate(NFR):
    x = 0.7 + (i % 3) * 4.09
    y = 1.95 + (i // 3) * 2.3
    card(s, x, y, 3.75, 2.05, TEAL if i < 4 else AMBER, f"{nid}  {name}",
         [req, [("Verified by: ", {"bold": True, "color": INK}), (test_, {})]], body_size=11)
box(s, 0.7 + 2 * 4.09, 4.25, 3.75, 2.05, fill=TINT, line=None)
text(s, 0.92 + 2 * 4.09, 4.45, 3.3, 1.7,
     [[("Security in practice", {"bold": True, "color": INK, "size": 12})],
      "Role-based routes are already enforced in the frontend (Sprint 1); every API route will check the role from Sprint 2."],
     size=10.5, gap=6)

# ================= Product backlog overview =================
s = slide_()
header(s, "PRODUCT BACKLOG", f"{TOTAL} story points: {round(100 * MVP_TOTAL / TOTAL)}% MVP, {round(100 * FIX_TOTAL / TOTAL)}% system & hierarchy fixes",
       f"{len(STORIES)} user stories in 7 epics build the MVP; from Sprint 2, each sprint keeps 3 points for fixes.")
rows = []
for eid, name in EPICS.items():
    st = [x for x in STORIES if x[1] == eid]
    rows.append([[(eid, {"bold": True, "color": INK})], [(name, {"bold": True, "color": INK})],
                 ", ".join(x[0] for x in sorted(st)), str(len(st)),
                 " · ".join(f"{m} {sum(1 for x in st if x[5] == m)}" for m in ("Must", "Should", "Could") if any(x[5] == m for x in st)),
                 [(str(sum(x[6] for x in st)), {"bold": True, "color": INK})],
                 ", ".join(f"S{n}" for n in sorted({x[7] for x in st}))])
rows.append([[("Fix", {"bold": True, "color": INK})], [("System & hierarchy fixes", {"bold": True, "color": INK})],
             "3 points kept in each of Sprints 2–6", "5", "Reserved", [(str(FIX_TOTAL), {"bold": True, "color": INK})], "S2–S6"])
rows.append(["", [("Total", {"bold": True, "color": INK})], "", str(len(STORIES) + 5), "",
             [(str(TOTAL), {"bold": True, "color": INK})], "S1–S6"])
table(s, 0.7, 1.95, [0.55, 2.35, 4.4, 0.7, 1.95, 0.8, 1.18], rows,
      ["Epic", "Name", "Stories", "Count", "MoSCoW", "Points", "Sprints"], size=10, header_size=10,
      row_fills={len(rows) - 2: "F1F5F9", len(rows) - 1: LIGHT})
BY = 4.95
box(s, 0.7, BY, 11.93 * MVP_TOTAL / TOTAL, 0.42, fill=TEAL, line=None, shape=MSO_SHAPE.RECTANGLE)
box(s, 0.7 + 11.93 * MVP_TOTAL / TOTAL, BY, 11.93 * FIX_TOTAL / TOTAL, 0.42, fill=GRAY, line=None, shape=MSO_SHAPE.RECTANGLE)
text(s, 0.85, BY, 8, 0.42, f"MVP: {MVP_TOTAL} points ({100 * MVP_TOTAL / TOTAL:.0f}%)", size=11, color=WHITE, bold=True,
     anchor=MSO_ANCHOR.MIDDLE)
text(s, 0.7 + 11.93 * MVP_TOTAL / TOTAL, BY, 11.93 * FIX_TOTAL / TOTAL, 0.42, f"Fixes {FIX_TOTAL} ({100 * FIX_TOTAL / TOTAL:.0f}%)",
     size=9.5, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
band(s, 5.55, 0.8, [[("Why 90 / 10: ", {"bold": True, "color": INK}),
                    ("90% of our points build the MVP the school pilot needs. The other 10% is kept in every sprint from Sprint 2 "
                     "for system fixes and hierarchy changes (a new class teacher, a split department) that only show up once "
                     "the school uses it.", {})]], size=10.5)
text(s, 0.7, 6.5, 11.9, 0.3, "Not in this release (Won't): " + ", ".join(f"{i} {t}" for i, t in WONT) + ".",
     size=10, color=MUTED)

# ================= Full backlog: every story, its points and its sprint =================
import re


def user_of(story):
    return re.match(r"As (?:a |an |the )?(.+?),", story).group(1)


def want_of(story):
    return re.search(r"(?:I|we) want (.+?), so that", story).group(1)


entries = []
for n in range(1, 7):
    for x in sorted([x for x in STORIES if x[7] == n]):
        entries.append([[(x[0], {"bold": True, "color": INK})], [(x[2], {"bold": True, "color": INK})], user_of(x[3]),
                        want_of(x[3]), [(x[5], {"bold": True, "color": MOSCOW_COLOR[x[5]]})],
                        [(str(x[6]), {"bold": True, "color": INK})], f"S{n}", [(x[8], {"bold": True, "color": OWNER_COLOR[x[8]]})]])
    if n in FIX_POINTS:
        entries.append([[(f"FIX-{n}", {"bold": True, "color": MUTED})], [("System & hierarchy fixes", {"bold": True, "color": INK})],
                        "school", "bugs and hierarchy changes found in the pilot fixed", [("10%", {"bold": True, "color": GRAY})],
                        [(str(FIX_POINTS[n]), {"bold": True, "color": INK})], f"S{n}", [("Team", {"bold": True, "color": GRAY})]])
pages = [entries[:15], entries[15:30], entries[30:]]
for k, chunk in enumerate(pages, 1):
    s = slide_()
    first, last = chunk[0][6], chunk[-1][6]
    header(s, f"PRODUCT BACKLOG  ·  {k} OF {len(pages)}", f"Every backlog item, its story, points and sprint ({first}–{last})",
           "User story = As a <user>, I want <goal>. Full stories with acceptance criteria are on each sprint slide.")
    fills = {i: "F8FAFC" for i, r in enumerate(chunk) if r[0][0][0].startswith("FIX")}
    table(s, 0.7, 1.9, [0.7, 2.15, 1.45, 4.75, 0.8, 0.45, 0.65, 0.98], chunk,
          ["ID", "Backlog item", "User", "I want …", "MoSCoW", "SP", "Sprint", "Owner"], size=9, header_size=9, row_fills=fills)

# ================= Point distribution =================
s = slide_()
header(s, "POINT DISTRIBUTION", "Where the 155 points go: by epic and by sprint" if TOTAL == 155 else "Where the points go: by epic and by sprint",
       "Each story's points sit in exactly one sprint. Rows add up to each epic, columns to each sprint's commitment.")
rows = []
for eid, name in EPICS.items():
    vals = [sum(x[6] for x in STORIES if x[1] == eid and x[7] == n) for n in range(1, 7)]
    rows.append([[(f"{eid} {name}", {"bold": True, "color": INK})]] + [str(v) if v else "–" for v in vals]
                + [[(str(sum(vals)), {"bold": True, "color": INK})]])
rows.append([[("Fixes (10%)", {"bold": True, "color": MUTED})]] + [str(FIX_POINTS.get(n, 0)) if n in FIX_POINTS else "–" for n in range(1, 7)]
            + [[(str(FIX_TOTAL), {"bold": True, "color": INK})]])
rows.append([[("Sprint total", {"bold": True, "color": INK})]] + [[(str(sprint_points(n)), {"bold": True, "color": INK})] for n in range(1, 7)]
            + [[(str(TOTAL), {"bold": True, "color": TEAL})]])
table(s, 0.7, 1.95, [2.35] + [0.5] * 6 + [0.65], rows, ["Epic", "S1", "S2", "S3", "S4", "S5", "S6", "Total"],
      size=10, header_size=9.5, row_fills={len(rows) - 2: "F8FAFC", len(rows) - 1: LIGHT})
cd = CategoryChartData()
cd.categories = [f"S{n}" for n in range(1, 7)]
cd.add_series("MVP stories", [mvp_points(n) for n in range(1, 7)])
cd.add_series("System & hierarchy fixes", [FIX_POINTS.get(n) for n in range(1, 7)])
ch = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_STACKED, Inches(6.9), Inches(2.55), Inches(5.75), Inches(3.3), cd).chart
style_chart(ch, [TEAL, GRAY])
pl = ch.plots[0]
pl.gap_width = 55
pl.has_data_labels = True
pl.data_labels.font.size = Pt(10)
pl.data_labels.font.color.rgb = rgb(WHITE)
pl.data_labels.position = XL_LABEL_POSITION.CENTER
ch.value_axis.maximum_scale = 30
chart_title(s, 6.9, 1.95, "MVP vs fixes in every sprint", "From Sprint 2 about 90% MVP and 10% fixes; Sprint 1 was all MVP")
band(s, 6.05, 0.55, [[("Must / Should / Could inside the MVP: ", {"bold": True, "color": INK}),
                       (" · ".join(f"{m} {sum(x[6] for x in STORIES if x[5] == m)} pts" for m in ("Must", "Should", "Could"))
                        + f"  ·  per member: " + ", ".join(f"{o} {sum(owner_points(n, o) for n in range(1, 7))}" for o in TEAM)
                        + f", fixes shared {FIX_TOTAL}", {})]], size=10.5)

# ================= Story points =================
s = slide_()
header(s, "STORY POINTS", "How we estimate: Fibonacci points by planning poker",
       "Points measure size, effort and risk together, never hours. Anything above 8 must be split.")
scale = [("1", "Trivial", "A text or style change"), ("2", "Small", "Deadline settings (CF-26)"),
         ("3", "Reference story", "Upvotes (CF-16): one endpoint, one button, one test"),
         ("5", "Medium", "Login with bcrypt + JWT (CF-08)"), ("8", "Large, risky", "Escalation engine (CF-24)"),
         ("13", "Too big", "Split it before the sprint")]
for i, (n, name, ex) in enumerate(scale):
    x = 0.7 + i * 2.0
    hl = n == "3"
    box(s, x, 1.95, 1.83, 2.35, fill=TINT if hl else WHITE, line=TEAL if hl else BORDER, lw=1.5 if hl else 0.75)
    text(s, x, 2.05, 1.83, 0.85, n, size=40, color=TEAL if hl else INK, bold=True, align=PP_ALIGN.CENTER,
         anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.12, 2.95, 1.6, 0.3, name, size=11, color=INK, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + 0.12, 3.3, 1.6, 0.9, ex, size=9.5, align=PP_ALIGN.CENTER)
proc = ["The PO reads the story and its acceptance criteria", "Each member picks a card in secret",
        "Highest and lowest explain their reasoning", "Re-vote until we agree; compare with the reference story"]
box(s, 0.7, 4.6, 5.8, 1.85)
text(s, 0.95, 4.75, 5.3, 0.3, "Planning poker, step by step", size=13, color=INK, bold=True)
text(s, 0.95, 5.15, 5.3, 1.3, [f"{i + 1}.  {t}" for i, t in enumerate(proc)], size=10.5, gap=3)
box(s, 6.83, 4.6, 5.8, 1.85)
text(s, 7.08, 4.75, 5.3, 0.3, "Points per sprint", size=13, color=INK, bold=True)
text(s, 7.08, 5.15, 5.3, 1.3,
     [" · ".join(f"S{n}: {sprint_points(n)}" for n in range(1, 4)),
      " · ".join(f"S{n}: {sprint_points(n)}" for n in range(4, 7)),
      [("Planned average velocity: ", {"bold": True, "color": INK}), (f"{TOTAL / 6:.1f} points per sprint", {})]],
     size=11, gap=6)

# ================= MoSCoW =================
s = slide_()
must_pts = sum(x[6] for x in STORIES if x[5] == "Must")
mos_pct = {m: round(100 * sum(x[6] for x in STORIES if x[5] == m) / MVP_TOTAL) for m in ("Must", "Should", "Could")}
header(s, "MOSCOW PRIORITISATION",
       f"MVP mix: Must {mos_pct['Must']}%, Should {mos_pct['Should']}%, Could {mos_pct['Could']}%",
       "If a sprint runs short, Could stories move out first, then Should; Must stories never do. The 10% fix allowance is separate.")
groups = [("Must", "Without these, no demo"), ("Should", "Important, has a workaround"),
          ("Could", "Nice if time allows"), ("Won't", "Not in this release")]
for i, (g, d) in enumerate(groups):
    x = 0.7 + i * 3.0
    st = [x_ for x_ in STORIES if x_[5] == g]
    col = MOSCOW_COLOR[g]
    box(s, x, 1.95, 2.83, 4.55)
    text(s, x + 0.2, 2.1, 2.4, 0.4, g.upper(), size=15, color=col, bold=True, spc=80)
    text(s, x + 0.2, 2.5, 2.4, 0.25, d, size=10, color=MUTED)
    stat = f"{len(st)} stories · {sum(x_[6] for x_ in st)} pts" if g != "Won't" else f"{len(WONT)} items · 0 pts"
    text(s, x + 0.2, 2.8, 2.4, 0.3, stat, size=11.5, color=INK, bold=True)
    if g == "Must":
        by_sprint = [[(f"S{n}  ", {"bold": True, "color": INK}), (", ".join(x_[0] for x_ in st if x_[7] == n), {})]
                     for n in range(1, 7)]
        text(s, x + 0.2, 3.2, 2.45, 3.2, by_sprint, size=9.5, gap=5)
    else:
        names = ([f"{x_[0]} {x_[2]} · S{x_[7]}" for x_ in sorted(st)] if g != "Won't" else [f"{i_} {t}" for i_, t in WONT])
        text(s, x + 0.2, 3.2, 2.5, 3.2, names, size=9.5, gap=2)
text(s, 0.7, 6.6, 11.9, 0.3, "Titles of every story are on the sprint backlog slides that follow.", size=10, color=MUTED)

# ================= Sprint backlogs =================
for n, dates, theme, goal in SPRINTS:
    s = slide_()
    st = sorted(x for x in STORIES if x[7] == n)
    owners = ", ".join(f"{o} {owner_points(n, o)}" for o in TEAM if owner_points(n, o))
    fix = FIX_POINTS.get(n, 0)
    header(s, f"SPRINT {n}  ·  {dates.upper()}  ·  THEME: {theme.upper()}", f"Sprint {n}: {theme}  ·  {sprint_points(n)} points",
           f"Goal: {goal}  ·  MVP {mvp_points(n)}" + (f" + fixes {fix}" if fix else "") + f"  ·  {owners}")
    if fix:
        band(s, 6.55, 0.4, [[(f"+ {fix} points (about 10%) kept for system & hierarchy fixes: ", {"bold": True, "color": INK}),
                              ("bugs found by QA and changes to the school's hierarchy found while piloting.", {})]], size=10)
    rows = []
    for sid, ep, title, story, ac, mos, pts, spr, own, req in st:
        rows.append([[[(sid, {"bold": True, "color": INK})], [(req, {"size": 8.5, "color": MUTED})]],
                     [[(title, {"bold": True, "color": INK})], story],
                     ["• " + a for a in ac],
                     [(mos, {"bold": True, "color": MOSCOW_COLOR[mos]})],
                     [(str(pts), {"bold": True, "color": INK})],
                     [(own, {"bold": True, "color": OWNER_COLOR[own]})]])
    table(s, 0.7, 1.9, [0.95, 4.35, 4.73, 0.75, 0.45, 0.7], rows,
          ["ID", "User story", "Acceptance criteria", "MoSCoW", "SP", "Owner"], size={5: 10.5, 6: 9.5}.get(len(st), 8.5),
          header_size=9.5)

# ================= Velocity + workload =================
s = slide_()
header(s, "VELOCITY", f"Sprint 1 velocity: {S1_DONE} of {sprint_points(1)} committed points",
       "Velocity = points of stories that met their acceptance criteria. Sprints 2–6 show what we committed.")
cd = CategoryChartData()
cd.categories = [f"S{n}" for n in range(1, 7)]
cd.add_series("Committed", [sprint_points(n) for n in range(1, 7)])
cd.add_series("Completed", [S1_DONE] + [None] * 5)
ch = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(0.7), Inches(2.6), Inches(5.9), Inches(3.4), cd).chart
style_chart(ch, ["CBD5E1", TEAL])
pl = ch.plots[0]
pl.gap_width = 60
pl.overlap = -10
pl.has_data_labels = True
pl.data_labels.font.size = Pt(10)
pl.data_labels.font.color.rgb = rgb(INK)
pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END
ch.value_axis.maximum_scale = 30
chart_title(s, 0.7, 1.95, "Committed vs completed points", "Story points per sprint")

cd = CategoryChartData()
cd.categories = [f"S{n}" for n in range(1, 7)]
for o in TEAM:
    cd.add_series(o, [owner_points(n, o) or None for n in range(1, 7)])  # None: no "0" label
cd.add_series("Fixes (shared)", [FIX_POINTS.get(n) for n in range(1, 7)])
ch = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_STACKED, Inches(6.9), Inches(2.6), Inches(5.75), Inches(3.4), cd).chart
style_chart(ch, [OWNER_COLOR[o] for o in TEAM] + [GRAY])
pl = ch.plots[0]
pl.gap_width = 60
pl.has_data_labels = True
pl.data_labels.font.size = Pt(9)
pl.data_labels.font.color.rgb = rgb(WHITE)
pl.data_labels.position = XL_LABEL_POSITION.CENTER
ch.value_axis.maximum_scale = 30
tot = {o: sum(owner_points(n, o) for n in range(1, 7)) for o in TEAM}
chart_title(s, 6.9, 1.95, "Work divided across the team",
            "Points per member: " + ", ".join(f"{o} {tot[o]}" for o in TEAM) + f"; fixes shared {FIX_TOTAL}")
band(s, 6.2, 0.55, [[("Why 20, not 23: ", {"bold": True, "color": INK}),
                      ("CF-01 (3 pts) meets its criteria only once the repo is pushed and CI runs on GitHub; it carries over to Sprint 2.", {})]],
     size=10.5)

# ================= Burndown =================
s = slide_()
header(s, "BURNDOWN", "Sprint 1 burned down in two steps and ended 2 days late",
       "Reconstructed from file timestamps, because we did not log progress daily in Sprint 1.")
cd = CategoryChartData()
cd.categories = ["Start"] + S1_DAYS
ideal = [sprint_points(1)] + [round(sprint_points(1) * (1 - (i + 1) / 7), 1) if i < 7 else 0 for i in range(len(S1_DAYS))]
cd.add_series("Ideal", ideal)
cd.add_series("Actual (points remaining)", [sprint_points(1)] + S1_ACTUAL)
ch = s.shapes.add_chart(XL_CHART_TYPE.LINE_MARKERS, Inches(0.7), Inches(2.6), Inches(5.9), Inches(3.4), cd).chart
style_chart(ch, [GRAY, TEAL], size=9)
ch.plots[0].series[0].format.line.dash_style = 4
color_markers(ch, [GRAY, TEAL])
ch.value_axis.maximum_scale = 25
chart_title(s, 0.7, 1.95, f"Sprint 1 burndown ({sprint_points(1)} points)", "Points remaining at the end of each day")

cd = CategoryChartData()
cd.categories = ["Start"] + [f"After S{n}" for n in range(1, 7)]
planned = [TOTAL]
for n in range(1, 7):
    planned.append(planned[-1] - sprint_points(n))
cd.add_series("Planned", planned)
cd.add_series("Actual", [TOTAL, TOTAL - S1_DONE] + [None] * 5)
ch = s.shapes.add_chart(XL_CHART_TYPE.LINE_MARKERS, Inches(6.9), Inches(2.6), Inches(5.75), Inches(3.4), cd).chart
style_chart(ch, [GRAY, TEAL], size=9)
ch.plots[0].series[0].format.line.dash_style = 4
color_markers(ch, [GRAY, TEAL])
chart_title(s, 6.9, 1.95, f"Release burndown ({TOTAL} points)", "Points left in the whole backlog after each sprint")
band(s, 6.2, 0.55, [[("Reading it: ", {"bold": True, "color": INK}),
                      ("11 points closed on day 1, then nothing until 2 Nov. Lesson: smaller tasks and a daily board update (see retro).", {})]],
     size=10.5)

# ================= AI integration =================
s = slide_()
header(s, "AI INTEGRATION", "The AI suggests at three points; a person always decides",
       "A separate Python service the API calls over HTTP. If it is slow or down, CampusFix keeps working without suggestions.")
chain = [("Report form", "React · student types the problem"), ("Express API", "sends text, 3 s timeout"),
         ("AI service", "FastAPI · all-MiniLM-L6-v2 embeddings"), ("Suggestion shown", "category, priority, duplicates, flag"),
         ("Person decides", "reporter, teacher, coordinator, admin")]
CW, CG = 2.2, 0.23
for i, (t, d) in enumerate(chain):
    x = 0.7 + i * (CW + CG)
    hl = i == 2
    box(s, x, 1.95, CW, 0.95, fill=TINT if hl else WHITE, line=TEAL if hl else "CBD5E1", lw=2 if hl else 1)
    text(s, x + 0.1, 2.02, CW - 0.2, 0.35, t, size=12, color=INK, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + 0.1, 2.4, CW - 0.2, 0.45, d, size=9.5, align=PP_ALIGN.CENTER)
    if i < len(chain) - 1:
        line(s, x + CW + 0.02, 2.42, x + CW + CG - 0.02, 2.42)
ai = [("1  Category & priority", "/classify", "Logistic regression on sentence embeddings, trained on our 403 labelled school issues.",
       "Baseline: 96% category accuracy on held-out data.", "Reporter can change both; Class Teacher confirms priority.", "CF-12 (S2), CF-13 (S3)"),
      ("2  Duplicate detection", "/similar", "Cosine similarity between the new report and open issues at the same location.",
       "Baseline: precision 0.58, recall 0.73 at 0.66; target 0.80.", "Reporter picks “Support this instead” or “Submit anyway”.", "CF-14, CF-15 (S3)"),
      ("3  Moderation flag", "/moderate", "Bangla and English keyword list plus similarity to known spam and abusive examples.",
       "Flags only; never deletes anything.", "Admin approves, hides or removes.", "CF-23 (S4), CF-28 (S5)")]
for i, (t, ep, how, now_, human, stories) in enumerate(ai):
    x = 0.7 + i * 4.09
    box(s, x, 3.2, 3.75, 3.15)
    text(s, x + 0.22, 3.33, 3.3, 0.3, t, size=13, color=INK, bold=True)
    text(s, x + 0.22, 3.66, 3.3, 0.25, ep, size=10, color=TEAL, bold=True)
    text(s, x + 0.22, 3.98, 3.35, 2.35,
         [how, [("Now: ", {"bold": True, "color": INK}), (now_, {})], [("Human control: ", {"bold": True, "color": INK}), (human, {})],
          [("Stories: ", {"bold": True, "color": INK}), (stories, {"color": MUTED})]], size=10, gap=5)
text(s, 0.7, 6.55, 11.9, 0.3, "Built so far: AI service with the model loaded, dataset and baseline (Sprint 1). The draft website uses a "
     "keyword stand-in until /classify and /similar connect in Sprints 2–3.", size=9.5, color=MUTED)

# ================= UX flow =================
s = slide_()
header(s, "UX DIAGRAM", "How the pages connect",
       "Login sends each role to its own home page; every queue opens the same issue page.")
LX, LY = 0.7, 3.85
box(s, LX, LY, 1.75, 0.95, fill=TINT, line=TEAL, lw=1.5)
text(s, LX, LY, 1.75, 0.95, [[("1  Login", {"bold": True, "color": INK, "size": 12})], [("all roles", {"color": MUTED, "size": 9.5})]],
     align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, gap=1)
homes = [("3  My issues", "Student, Teacher"), ("2  Report an issue", "Student, Teacher"), ("5  L1 queue", "Class Teacher"),
         ("6  L2 queue", "Section Coordinator"), ("7  L3 queue", "Department staff"), ("8  Oversight", "Principal"),
         ("9  Admin", "Admin")]
HX, HW, HH, HG, HY = 3.35, 3.1, 0.55, 0.13, 1.95
DX, DW, DY, DH = 8.0, 2.2, 3.7, 1.25
for i, (t, r) in enumerate(homes):
    y = HY + i * (HH + HG)
    box(s, HX, y, HW, HH, fill=WHITE, line="CBD5E1", lw=1)
    text(s, HX + 0.15, y, 1.75, HH, t, size=11, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, HX + 1.8, y, 1.2, HH, r, size=9, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
    line(s, LX + 1.77, LY + 0.47, HX - 0.03, y + HH / 2, color="CBD5E1", width=1)
    if i != 6:
        line(s, HX + HW + 0.03, y + HH / 2, DX - 0.03, DY + DH / 2, color="CBD5E1", width=1)
box(s, DX, DY, DW, DH, fill=TINT, line=TEAL, lw=1.5)
text(s, DX, DY, DW, DH, [[("4  Issue detail", {"bold": True, "color": INK, "size": 12})],
                         [("timeline + role actions", {"color": MUTED, "size": 9.5})]],
     align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, gap=1)
ay = HY + 6 * (HH + HG)
text(s, HX + HW + 0.25, ay + 0.02, 3.6, HH, "→ users & structure · deadlines · moderation · analytics", size=9, color=MUTED,
     anchor=MSO_ANCHOR.MIDDLE)
box(s, 10.6, 1.95, 2.03, 1.35, fill=WHITE, line=AMBER, lw=1)
text(s, 10.72, 2.05, 1.8, 1.2, [[("Notification bell", {"bold": True, "color": INK, "size": 10.5})],
                                "On every page; a click opens the issue"], size=9.5, gap=3)
line(s, 11.6, 3.32, DX + DW - 0.3, DY - 0.02, color=AMBER, width=1, dash=True)
box(s, 10.6, 5.35, 2.03, 1.15, fill=WHITE, line=AMBER, lw=1)
text(s, 10.72, 5.45, 1.8, 1.0, [[("Escalation timer", {"bold": True, "color": INK, "size": 10.5})],
                                "Moves overdue issues to the next queue"], size=9.5, gap=3)
text(s, 0.7, 6.75, 9, 0.25, "The feature map and the phone-screen flows that follow show each step in depth.", size=9.5, color=MUTED)


# ================= Feature map + mobile flows =================
exec((HERE / "mobile_section.py").read_text(encoding="utf-8"))

# ================= Use case diagram =================
s = slide_()
header(s, "USE CASE DIAGRAM", "Who does what in CampusFix",
       "Six human actors and two system actors. The AI only suggests; people make every decision.")
BX0, BY0, BX1, BY1 = 2.3, 1.85, 11.0, 6.05
box(s, BX0, BY0, BX1 - BX0, BY1 - BY0, fill="FBFDFF", line=SLATE, lw=1, adj=0.02)
text(s, BX0 + 0.15, BY0 + 0.06, 3, 0.22, "CampusFix system", size=9.5, color=MUTED, bold=True)
EW, EH = 2.3, 0.44
L, M_, R = 3.65, 6.6, 9.6
left = ["Report issue", "Upvote issue", "Track issue & timeline", "Receive notifications", "Verify & forward (L1)",
        "Reject issue (L1 / L2)"]
mid = ["Escalate overdue issue", "Send deadline reminder", "Attach photos", "Suggest category & priority",
       "Detect similar issues", "Flag inappropriate content"]
right = ["Assign department (L2)", "Update status & resolve (L3)", "View overdue dashboard", "Reassign escalated issue",
         "Manage users & structure", "Configure deadlines", "Moderate flagged reports", "View analytics"]
ly = [2.4 + i * 0.66 for i in range(6)]
ry_ = [2.35 + i * 0.49 for i in range(8)]
for t, y in zip(left, ly):
    ellipse(s, L, y, EW, EH, t)
AI_CASES = ("Suggest category & priority", "Detect similar issues", "Flag inappropriate content")
for t, y in zip(mid, ly):
    ellipse(s, M_, y, EW, EH, t, fill=TINT if t in AI_CASES else (AMBER_TINT if y < 3.2 else WHITE))
for t, y in zip(right, ry_):
    ellipse(s, R, y, EW, 0.4, t)
stick(s, 1.25, 2.3, "Student")
stick(s, 1.25, 4.35, "Class Teacher")
stick(s, 11.85, 1.95, "Coordinator")
stick(s, 11.85, 2.95, "Dept staff")
stick(s, 11.85, 3.95, "Principal")
stick(s, 11.85, 5.05, "Admin")
LE, RE = L - EW / 2, R + EW / 2
ink_line = dict(color="64748B", width=1, head=False)
for i in (0, 1, 2, 3):
    line(s, 1.45, 2.6, LE, ly[i], **ink_line)
for i in (0, 2, 3, 4, 5):
    line(s, 1.45, 4.65, LE, ly[i], **ink_line)
line(s, 11.65, 2.25, RE, ry_[0], **ink_line)
line(s, 11.65, 3.25, RE, ry_[1], **ink_line)
for i in (2, 3):
    line(s, 11.65, 4.25, RE, ry_[i], **ink_line)
for i in (4, 5, 6, 7):
    line(s, 11.65, 5.35, RE, ry_[i], **ink_line)
for i in (2, 3, 4, 5):  # Report issue «include»s the AI checks, «extend»ed by photos
    line(s, L + EW / 2, ly[0] + 0.05, M_ - EW / 2, ly[i], color=GRAY, width=1, dash=True)
AIX, SCX = 5.15, 8.1
for cx, lab in ((AIX, "AI service"), (SCX, "Escalation timer")):
    box(s, cx - 0.7, 6.2, 1.4, 0.42, fill=WHITE, line=SLATE, lw=1, adj=0.15)
    text(s, cx - 0.7, 6.2, 1.4, 0.42, [[("«system»", {"size": 7.5, "color": MUTED})], [(lab, {"bold": True, "color": INK, "size": 9})]],
         align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, gap=0)
line(s, AIX, 6.18, AIX, ly[3], color=TEAL, width=1, head=False)
for i in (3, 4, 5):
    line(s, AIX, ly[i], M_ - EW / 2, ly[i], color=TEAL, width=1, head=False)
line(s, SCX, 6.18, SCX, ly[0], color=AMBER, width=1, head=False)
for i in (0, 1):
    line(s, SCX, ly[i], M_ + EW / 2, ly[i], color=AMBER, width=1, head=False)
text(s, 0.65, 6.72, 4.6, 0.25, "Dashed: Report issue «include»s the AI checks, «extend»ed by photos.", size=9, color=MUTED)
text(s, 9.3, 6.72, 3.4, 0.25, "Every human actor logs in first.", size=9, color=MUTED, align=PP_ALIGN.RIGHT)

# ================= Sprint 1 completion =================
s = slide_()
header(s, "SPRINT 1 COMPLETION", f"6 of 7 stories done, {S1_DONE} of {sprint_points(1)} points",
       "Each member delivered their own stories; CF-01 closes as soon as the repo is pushed to GitHub.")
rows, fills = [], {}
for i, st in enumerate([x for x in STORIES if x[7] == 1]):
    status, evidence = S1_STATUS[st[0]]
    rows.append([[(st[0], {"bold": True, "color": INK})], [(st[2], {"bold": True, "color": INK})],
                 [(FULL[st[8]], {"bold": True, "color": OWNER_COLOR[st[8]]})], [(str(st[6]), {"bold": True, "color": INK})],
                 [(status, {"bold": True, "color": TEAL if status == "Done" else AMBER})], evidence])
    if status != "Done":
        fills[i] = "FFFBEB"
table(s, 0.7, 1.95, [0.8, 2.3, 1.8, 0.5, 1.0, 5.53], rows, ["ID", "Story", "Owner", "SP", "Status", "Evidence"],
      size=10, header_size=9.5, row_fills=fills)
S1_TEAM = [o for o in TEAM if any(x[8] == o for x in STORIES if x[7] == 1)]
for i, o in enumerate(S1_TEAM):
    done = sum(x[6] for x in STORIES if x[7] == 1 and x[8] == o and S1_STATUS[x[0]][0] == "Done")
    total = sum(x[6] for x in STORIES if x[7] == 1 and x[8] == o)
    x = 0.7 + i * 4.09
    box(s, x, 5.45, 3.75, 1.0, fill=TINT, line=None)
    text(s, x + 0.25, 5.45, 2.2, 1.0, [[(FULL[o], {"bold": True, "color": INK, "size": 12})],
                                       [({SYED: "Frontend + UX", SADID: "Backend + database + docs", TAWSIF: "AI + dataset + CI"}[o],
                                         {"color": MUTED, "size": 10})]], anchor=MSO_ANCHOR.MIDDLE, gap=2)
    text(s, x + 2.4, 5.45, 1.15, 1.0, [[(f"{done}/{total}", {"bold": True, "color": OWNER_COLOR[o], "size": 22})],
                                       [("points done", {"color": MUTED, "size": 9})]],
         align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE, gap=0)

# ================= Evidence =================
s = slide_()
header(s, "SPRINT 1 COMPLETION", "What we can show working today",
       "Every number below comes from running the code in our repository.")
stats = [("29", "users seeded", "3 sections, 6 classes, 3 departments; Principal and Admin", SADID),
         ("403", "labelled issues", "9 categories, 3 priorities, 175 duplicate groups", TAWSIF),
         ("96%", "category baseline", "Held-out accuracy, split so paraphrases never leak", TAWSIF),
         ("6", "role-based pages", "A wrong-role URL redirects home; lint and build pass", SYED)]
for i, (big, lab, d, o) in enumerate(stats):
    x = 0.7 + i * 3.0
    box(s, x, 1.95, 2.83, 2.1)
    text(s, x + 0.22, 2.05, 2.4, 0.75, big, size=36, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.22, 2.8, 2.4, 0.28, lab, size=11.5, color=INK, bold=True)
    text(s, x + 0.22, 3.12, 2.4, 0.6, d, size=9.5)
    text(s, x + 0.22, 3.72, 2.4, 0.25, FULL[o], size=9, color=OWNER_COLOR[o], bold=True)
box(s, 0.7, 4.3, 5.85, 2.15)
text(s, 0.95, 4.45, 5.4, 0.3, "Duplicate detection baseline (Tawsif)", size=13, color=INK, bold=True)
text(s, 0.95, 4.85, 5.4, 1.55,
     [[("Threshold 0.66 → precision 0.58, recall 0.73", {"bold": True, "color": INK})],
      "Measured on 3,105 pairs of issues reported at the same location.",
      [("Below our 0.80 target. ", {"bold": True, "color": AMBER}),
       ("Sprint 3 (CF-14) adds a same-category filter and tunes the threshold.", {})]], size=10.5, gap=5)
box(s, 6.83, 4.3, 5.8, 2.15)
text(s, 7.08, 4.45, 5.3, 0.3, "Tests passing", size=13, color=INK, bold=True)
text(s, 7.08, 4.85, 5.3, 1.55,
     ["Backend: /api/health and 404 handling (node --test)", "Backend: /api/health/db reads the seeded database",
      "AI service: /health without the model (pytest)", "Frontend: ESLint clean, production build succeeds"],
     size=10.5, gap=5)

# ================= Draft website demo =================
s = slide_()
header(s, "DRAFT WEBSITE  ·  LOCALHOST", "Demo: the Class 7-B story, click by click",
       "A clickable draft of every page. It runs on sample data in the browser; the real API connects in Sprint 2.")
demo_steps = [("Student", "reports the sparking fan; AI suggests Electrical + Urgent"),
              ("Class Teacher", "verifies and forwards it (L1)"),
              ("Coordinator", "assigns Maintenance, pre-selected by the AI (L2)"),
              ("+1 h, +1 h", "Maintenance misses the 2 h deadline: auto-escalated"),
              ("Principal", "sees it on Oversight and reassigns it"),
              ("Maintenance", "starts work and resolves it with a note"),
              ("Student", "sees every step on the timeline, with notifications")]
box(s, 0.7, 1.95, 4.2, 4.85)
text(s, 0.95, 2.1, 3.8, 0.3, "Live script (about 4 minutes)", size=13, color=INK, bold=True)
text(s, 0.95, 2.5, 3.75, 4.2, [[(f"{i + 1}  {who}: ", {"bold": True, "color": INK}), (what, {})]
                                for i, (who, what) in enumerate(demo_steps)], size=10.5, gap=7)
GX, GW, GH = 5.15, 3.65, 1.98
shot(s, "demo-02-report.png", GX, 1.95, GW, GH, "Report an issue · AI suggestion")
shot(s, "demo-05-l1-queue.png", GX + GW + 0.2, 1.95, GW, GH, "L1 queue · time left before escalation")
shot(s, "demo-07-oversight.png", GX, 4.4, GW, GH, "Principal oversight · escalated issues")
shot(s, "demo-08-timeline.png", GX + GW + 0.2, 4.4, GW, GH, "Issue timeline · including the escalation")

s = slide_()
header(s, "DRAFT WEBSITE  ·  LOCALHOST", "AI assist, admin and mobile in the draft",
       "Every page from the UX slides is clickable. What works and what is mocked is stated plainly below.")
shot(s, "demo-04-duplicate.png", 0.7, 1.95, 4.95, 2.68, "Duplicate check · Support this instead")
shot(s, "demo-11-analytics.png", 5.9, 1.95, 4.95, 2.68, "Admin · analytics, moderation, deadlines")
shot(s, "demo-12-mobile.png", 11.2, 1.95, 1.25, 2.7, "Phone, 390 px")
rows = [[[("Working", {"bold": True, "color": TEAL})], "Every page, role-based navigation, routing L1 → L2 → L3, deadline escalation, notifications, timeline, moderation"],
        [[("Mocked", {"bold": True, "color": AMBER})], "Data lives in the browser (no database yet); AI suggestions use keyword rules, not the embedding model"],
        [[("Next", {"bold": True, "color": BLUE})], "Sprint 2 swaps the mock for the Express API + PostgreSQL; Sprint 3 for the AI service"]]
table(s, 0.7, 5.45, [1.1, 10.83], rows, ["", "Draft website status"], size=10.5, header_size=10)
text(s, 0.7, 6.88, 11.9, 0.2, "Run it: cd frontend, npm run dev, open localhost:5173 · demo password for every account: campusfix123",
     size=9, color=MUTED)

# ================= Retro + Sprint 2 =================
s = slide_()
header(s, "SPRINT 1 RETROSPECTIVE", "What we keep, what we change, and Sprint 2",
       f"Sprint 2 commits {sprint_points(2)} points (MVP {mvp_points(2)} + fixes {FIX_POINTS[2]}) plus the 3-point carry-over (CF-01): {sprint_points(2) + 3} in total.")
retro = [(TEAL, "Went well", ["Hierarchy modelled in the schema on day 1", "Real pilot partner secured",
                              "AI baseline measured early, not guessed"]),
         (AMBER, "To improve", ["Burndown flat for 6 days: tasks were too big", "Sprint ended 2 days late",
                                "Repo not on GitHub yet, so CI never ran"]),
         (BLUE, "Actions for Sprint 2", ["Daily stand-up + board update (Syed, SM)", "No task bigger than one day",
                                         "Push to GitHub on day 1 (Tawsif)"])]
for i, (col, t, its) in enumerate(retro):
    card(s, 0.7 + i * 4.09, 1.95, 3.75, 2.2, col, t, ["– " + it for it in its], body_size=11)
rows = []
for st in [x for x in STORIES if x[7] == 2]:
    rows.append([[(st[0], {"bold": True, "color": INK})], [(st[2], {"bold": True, "color": INK})], st[9],
                 [(FULL[st[8]], {"bold": True, "color": OWNER_COLOR[st[8]]})], [(str(st[6]), {"bold": True, "color": INK})]])
rows.append([[("CF-01", {"bold": True, "color": INK})], [("Repo + CI (carry-over)", {"bold": True, "color": INK})], "Setup",
             [(FULL[TAWSIF], {"bold": True, "color": OWNER_COLOR[TAWSIF]})], [("3", {"bold": True, "color": INK})]])
table(s, 0.7, 4.4, [0.9, 3.6, 2.3, 2.2, 0.6], rows, ["ID", "Sprint 2 story", "Requirement", "Owner", "SP"], size=9.5,
      header_size=9, row_fills={len(rows) - 1: "FFFBEB"})
box(s, 10.55, 4.4, 2.08, 2.1, fill=TINT, line=None)
text(s, 10.7, 4.5, 1.8, 1.9, [[("Sprint 2 demo", {"bold": True, "color": INK, "size": 11.5})],
                              "A student logs in, reports the 7-B fan with a photo, and it appears in the L1 queue."],
     size=10, gap=4)

# ================= Q&A =================
s = slide_(dark=True)
text(s, 0.8, 1.4, 6.5, 0.7, "CampusFix", size=40, color="5EEAD4", bold=True)
text(s, 0.82, 2.35, 7.0, 0.5, "Report smarter. Track clearly. Resolve transparently.", size=18, color="CBD5E1")
text(s, 8.8, 2.0, 2.8, 0.8, "Q&A", size=42, color=WHITE, bold=True)
text(s, 0.82, 6.2, 11.7, 0.3, NAMES_LINE, size=10, color=GRAY)

for i, sl in enumerate(p.slides, 1):
    text(sl, 12.2, 7.1, 1.0, 0.3, str(i), size=9, color=GRAY, align=PP_ALIGN.RIGHT)
p.save(OUT)
print("saved", OUT, len(p.slides), "slides")
