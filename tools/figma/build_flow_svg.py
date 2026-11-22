"""Builds docs/figma/CampusFix_Mobile_Flow.svg: the mobile user flow as one board for Figma.

Drag the SVG onto a Figma canvas: screens import as images, every label as editable text, arrows as vectors.
Run from the repo root:  python tools/figma/build_flow_svg.py
"""
import base64
import io
import textwrap
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SHOTS = ROOT / "tools" / "deck" / "assets" / "mobile"
OUT = ROOT / "docs" / "figma" / "CampusFix_Mobile_Flow.svg"

INK, MUTED, BODY, BG = "#0F172A", "#64748B", "#334155", "#F8FAFC"
TEAL, BLUE, AMBER, SLATE = "#0F9D8A", "#2563EB", "#D97706", "#475569"
FONT = "Inter, Arial, sans-serif"

PW, PH, BEZ = 390, 844, 14          # phone screen size and bezel
GAP = 210                          # space between phones (holds the action label)
LEFT, TOP = 140, 330               # canvas margins
ROW_H = 1330

ROWS = [
    (TEAL, "1  Student reports an issue", "Reporter · about one minute", [
        ("m01-login", "Log in", "Student", "School ID + password. Each user type lands on its own home page.", "taps Sign in"),
        ("m02-my-issues", "My issues", "Student", "Every report with its level, status and time left.", "taps + New issue"),
        ("m03-report", "Report form", "Student", "Title, description, room and up to 3 photos.", "types the problem"),
        ("m04-ai", "AI suggestion", "AI service", "Category and priority filled in while typing. The student can change both.", "scrolls down"),
        ("m05-duplicate", "Duplicate check", "AI service", "Same problem already open here? Support it instead, or submit anyway.", None),
    ], "Submit → the issue goes to the Class Teacher's L1 queue"),
    (BLUE, "2  Routing chain: Class Teacher → Coordinator → Department", "Each level sees only its own queue", [
        ("m06-l1-queue", "L1 queue", "Class Teacher", "Issues from Class 7-B only, sorted by time left before escalation.", "opens CF-0008"),
        ("m07-l1-action", "Verify & forward", "Class Teacher", "Confirms priority, then forwards to L2 or rejects with a reason.", "taps Verify & forward"),
        ("m08-l2-assign", "Assign department", "Section Coordinator", "The AI-suggested department is pre-selected.", "taps Assign"),
        ("m09-l3-queue", "L3 queue", "Department staff", "Maintenance sees its jobs; the 2 h deadline counts down.", None),
    ], "2 h deadline missed → the escalation timer moves it to the Principal"),
    (AMBER, "3  Escalation and closing the loop", "Nothing gets stuck; the reporter sees everything", [
        ("m10-oversight", "Escalated", "Principal", "The missed deadline lands on Oversight with “Act now”.", "taps Act now"),
        ("m11-reassign", "Reassign", "Principal", "Sends it back to a department with a fresh deadline.", "taps Reassign"),
        ("m12-resolve", "Resolve with proof", "Department staff", "Note + proof photo, then Mark resolved.", "taps Mark resolved"),
        ("m13-timeline", "Timeline", "Student", "Every hand-off with time and actor, including the escalation.", "taps the bell"),
        ("m14-notifications", "Notifications", "Student", "One alert per change; tapping one opens the issue.", None),
    ], None),
    (SLATE, "4  Admin: the settings behind the flow", "Changes here change how rows 1–3 behave", [
        ("m15-moderation", "Moderation", "Admin", "Fed by row 1: the AI flags spam on new reports; the admin approves or hides.", None),
        ("m16-deadlines", "Deadlines", "Admin", "Feeds rows 2–3: hours per priority (Urgent 2 h, Normal 24 h, Low 72 h) drive the escalation timer.", None),
    ], None),
]


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def txt(x, y, s, size, color=INK, weight=400, anchor="start"):
    return (f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{color}" '
            f'text-anchor="{anchor}">{esc(s)}</text>')


def lines(x, y, s, size, width, color=BODY, lh=1.35, weight=400):
    return "".join(txt(x, y + i * size * lh, ln, size, color, weight) for i, ln in enumerate(textwrap.wrap(s, width)))


def image_data(name):
    im = Image.open(SHOTS / f"{name}.png").convert("RGB").resize((PW * 2, PH * 2))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=82)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


width = LEFT * 2 + 5 * (PW + 2 * BEZ) + 4 * GAP
height = TOP + ROW_H * len(ROWS) + 40
out = [f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{width}" height="{height}" '
       f'viewBox="0 0 {width} {height}">',
       "<defs>"]
for name, col in (("teal", TEAL), ("blue", BLUE), ("amber", AMBER), ("slate", SLATE)):
    out.append(f'<marker id="arrow-{name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" '
               f'orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{col}"/></marker>')
out.append(f'<clipPath id="screen"><rect width="{PW}" height="{PH}" rx="34"/></clipPath></defs>')
out.append(f'<rect width="{width}" height="{height}" fill="{BG}"/>')

# Title and legend
out.append(txt(LEFT, 120, "CampusFix · Mobile user flow", 64, INK, 700))
out.append(txt(LEFT, 180, "Al Sharif International School pilot · the Class 7-B sparking fan, from report to resolution. "
                          "Real screens from our draft website at phone size (390 × 844).", 28, MUTED))
lx = LEFT
for col, label in ((TEAL, "Reporter + AI"), (BLUE, "Routing chain L1 → L2 → L3"), (AMBER, "Escalation + follow-up"), (SLATE, "Admin settings")):
    out.append(f'<rect x="{lx}" y="214" width="22" height="22" rx="11" fill="{col}"/>')
    out.append(txt(lx + 34, 233, label, 24, BODY, 600))
    lx += 34 + len(label) * 13 + 70

marker = {TEAL: "teal", BLUE: "blue", AMBER: "amber", SLATE: "slate"}
for r, (col, title, sub, screens, handoff) in enumerate(ROWS):
    y0 = TOP + r * ROW_H
    out.append(txt(LEFT, y0 + 40, title, 40, col, 700))
    out.append(txt(LEFT, y0 + 82, sub, 24, MUTED))
    py = y0 + 170
    for i, (shot, step, who, what, action) in enumerate(screens):
        px = LEFT + i * (PW + 2 * BEZ + GAP)
        n = i + 1
        out.append(f'<g id="row{r + 1}-step{n}">')
        out.append(f'<circle cx="{px + 18}" cy="{py - 38}" r="18" fill="{col}"/>')
        out.append(txt(px + 18, py - 30, str(n), 22, "#FFFFFF", 700, "middle"))
        out.append(txt(px + 48, py - 29, step, 28, INK, 700))
        out.append(f'<rect x="{px}" y="{py}" width="{PW + 2 * BEZ}" height="{PH + 2 * BEZ}" rx="46" fill="{INK}"/>')
        out.append(f'<g transform="translate({px + BEZ},{py + BEZ})" clip-path="url(#screen)">'
                   f'<image width="{PW}" height="{PH}" preserveAspectRatio="xMidYMid slice" '
                   f'xlink:href="{image_data(shot)}"/></g>')
        ty = py + PH + 2 * BEZ + 46
        out.append(txt(px, ty, who, 22, col, 700))
        out.append(lines(px, ty + 36, what, 22, 36))
        out.append("</g>")
        if action:
            ax0, ax1, ay = px + PW + 2 * BEZ + 18, px + PW + 2 * BEZ + GAP - 18, py + PH / 2
            out.append(f'<line x1="{ax0}" y1="{ay}" x2="{ax1}" y2="{ay}" stroke="{col}" stroke-width="4" '
                       f'marker-end="url(#arrow-{marker[col]})"/>')
            out.append(lines(ax0, ay - 58, action, 20, 16, col, weight=600))
    if handoff:
        # Elbow from this row's last screen to the next row's first screen, kept in the margins
        last_x = LEFT + (len(screens) - 1) * (PW + 2 * BEZ + GAP) + PW + 2 * BEZ
        nxt = ROWS[r + 1][0]
        mid_y = py + PH / 2
        gap_y = y0 + ROW_H - 24
        next_mid = TOP + (r + 1) * ROW_H + 170 + PH / 2
        path = (f"M{last_x + 18} {mid_y} H{width - 60} V{gap_y} H60 V{next_mid} H{LEFT - 14}")
        out.append(f'<path d="{path}" fill="none" stroke="{nxt}" stroke-width="4" stroke-dasharray="14 10" '
                   f'marker-end="url(#arrow-{marker[nxt]})"/>')
        label_w = len(handoff) * 12.5 + 40
        lx0 = width / 2 - label_w / 2
        out.append(f'<rect x="{lx0}" y="{gap_y - 26}" width="{label_w}" height="52" rx="26" fill="#FFFFFF" stroke="{nxt}" stroke-width="2"/>')
        out.append(txt(width / 2, gap_y + 8, handoff, 24, nxt, 700, "middle"))

# Connection summary in the free space beside the admin row
cx, cy = LEFT + 2 * (PW + 2 * BEZ + GAP) + 40, TOP + 3 * ROW_H + 130
cw = width - cx - LEFT
out.append(f'<g id="connections"><rect x="{cx}" y="{cy}" width="{cw}" height="900" rx="28" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>')
out.append(txt(cx + 50, cy + 80, "How the features connect", 36, INK, 700))
CONNECTIONS = [
    (TEAL, "Report form", "→ AI suggestion + duplicate check → Class Teacher's L1 queue (a teacher's own report skips to L2)"),
    (TEAL, "AI moderation flag", "→ Admin moderation queue; a person always makes the decision"),
    (BLUE, "L1 Forward", "→ Section Coordinator's L2 queue · Reject → the reporter is told why"),
    (BLUE, "L2 Assign", "→ that department's L3 queue, with the AI-suggested department pre-selected"),
    (AMBER, "Any missed deadline", "→ escalation timer moves the issue up: L1 → L2 → department → Principal"),
    (AMBER, "Principal Reassign", "→ back to an L3 queue with a fresh deadline"),
    (AMBER, "Every hand-off", "→ timeline entry + notification to the reporter"),
    (SLATE, "Admin deadlines", "→ how long each level gets (Urgent 2 h · Normal 24 h · Low 72 h)"),
]
for i, (col, what, to) in enumerate(CONNECTIONS):
    yy = cy + 160 + i * 92
    out.append(f'<circle cx="{cx + 62}" cy="{yy - 8}" r="11" fill="{col}"/>')
    out.append(txt(cx + 90, yy, what, 26, INK, 700))
    out.append(lines(cx + 90, yy + 34, to, 22, 130, BODY))
out.append("</g>")

out.append("</svg>")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text("\n".join(out), encoding="utf-8")
print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1e6:.1f} MB, {width}×{height})")
