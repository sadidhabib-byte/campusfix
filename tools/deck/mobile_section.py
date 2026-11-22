# Feature map + mobile flow slides. exec()'d by build_deck.py so it shares its helpers.

# ================= Feature map: which feature connects to which =================
s = slide_()
header(s, "UX  ·  FEATURE MAP", "Which feature connects to which",
       "Read each row left to right: who uses it, what starts it, and where it leads next. Colours match the mobile flows.")
FEATURES = [
    ("1", "Login", "All 6 user types", "Opening the app", "Each user type's own home page", "CF-08, CF-03", INK),
    ("2", "Report issue", "Student, Teacher", "“Report issue” button or a room QR code", "AI checks → L1 queue (a teacher's report → L2)", "CF-09, CF-10, CF-40", TEAL),
    ("3", "AI suggestion", "System", "Typing in the report form", "Pre-fills category + priority; pre-selects the L2 department", "CF-12, CF-13", TEAL),
    ("4", "Duplicate check", "System", "Report text + room", "“Support this instead” → upvote on the existing issue", "CF-14, CF-16", TEAL),
    ("5", "L1 queue", "Class Teacher", "A new report from their class", "Forward → L2 queue · Reject → reporter notified", "CF-18", BLUE),
    ("6", "L2 queue", "Section Coordinator", "A forwarded issue", "Assign → L3 queue of that department", "CF-19", BLUE),
    ("7", "L3 queue", "Department staff", "An assigned issue", "Start work → Resolve with proof → timeline + rating", "CF-20, CF-39", BLUE),
    ("8", "Escalation timer", "System", "A deadline passes (2 / 24 / 72 h)", "Next level's queue; from L3 → Principal oversight", "CF-24", AMBER),
    ("9", "Principal oversight", "Principal", "An escalation", "Reassign → back to an L3 queue", "CF-25", AMBER),
    ("10", "Timeline + notifications", "Everyone involved", "Every hand-off and escalation", "Bell and My issues of the reporter", "CF-21, CF-22, CF-42", TEAL),
    ("11", "Admin", "Admin", "School setup and AI flags", "Deadlines → escalation timer · users → who sits at L1/L2/L3 · moderation", "CF-26–28", SLATE),
    ("12", "Analytics + export", "Principal, Admin", "Resolved issues and ratings", "Charts, monthly CSV / PDF report", "CF-29, CF-43", SLATE),
]
rows = [[[(n, {"bold": True, "color": c})], [(f, {"bold": True, "color": INK})], who, trig, [("→ ", {"bold": True, "color": c}), (nxt, {})],
         [(st, {"color": MUTED})]] for n, f, who, trig, nxt, st, c in FEATURES]
table(s, 0.7, 1.9, [0.4, 2.05, 1.75, 2.75, 3.95, 1.03], rows,
      ["#", "Feature", "Used by", "Started by", "Connects to", "Stories"], size=9.5, header_size=9.5)


# ================= Mobile flows =================
def phone(slide, name, x, y, w):
    h = w * 1688 / 780
    box(slide, x - 0.07, y - 0.07, w + 0.14, h + 0.14, fill=NAVY, line=None, adj=0.08)
    slide.shapes.add_picture(str(ASSETS / "mobile" / f"{name}.png"), Inches(x), Inches(y), Inches(w), Inches(h))
    return h


def flow_slide(kicker, title, sub, steps, color):
    s = slide_()
    header(s, kicker, title, sub)
    n = len(steps)
    pw = 1.6 if n <= 5 else 1.45
    gap = (11.93 - n * pw) / (n - 1)
    y = 1.95
    for i, (shot_name, step, who, what) in enumerate(steps):
        x = 0.7 + i * (pw + gap)
        h = phone(s, shot_name, x, y, pw)
        if i < n - 1:
            line(s, x + pw + 0.12, y + h / 2, x + pw + gap - 0.12, y + h / 2, color=color, width=2)
        box(s, x - 0.07, y + h + 0.2, 0.32, 0.32, fill=color, line=None, shape=MSO_SHAPE.OVAL)
        text(s, x - 0.07, y + h + 0.2, 0.32, 0.32, str(i + 1), size=10, color=WHITE, bold=True, align=PP_ALIGN.CENTER,
             anchor=MSO_ANCHOR.MIDDLE)
        cw = min(pw + gap - 0.15, 12.63 - x)  # caption width, kept inside the slide
        text(s, x + 0.32, y + h + 0.17, cw - 0.3, 0.38, step, size=10.5, color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE)
        text(s, x - 0.07, y + h + 0.6, cw, 0.22, who, size=9, color=color, bold=True)
        text(s, x - 0.07, y + h + 0.84, cw, 0.9, what, size=9)
    return s


flow_slide("MOBILE FLOW  ·  1 OF 3", "Student: report an issue in under a minute",
           "Real screens from our draft website at phone size (390 px). Arrows follow what the user taps.",
           [("m01-login", "Log in", "Student", "School ID + password. Lands on My issues."),
            ("m02-my-issues", "My issues", "Student", "Every report with level, status and time left. Taps “+ New issue”."),
            ("m03-report", "Report form", "Student", "Title, description, room, up to 3 photos."),
            ("m04-ai", "AI suggestion", "AI service", "Category and priority filled in while typing; the student can change them."),
            ("m05-duplicate", "Duplicate check", "AI service", "Same problem already reported? “Support this instead”, or submit → L1 queue.")],
           TEAL)
flow_slide("MOBILE FLOW  ·  2 OF 3", "Routing chain: Class Teacher → Coordinator → Department",
           "Each level sees only its own queue, sorted by time left before the issue escalates.",
           [("m06-l1-queue", "L1 queue", "Class Teacher", "Issues from Class 7-B only, with the time left on each."),
            ("m07-l1-action", "Verify & forward", "Class Teacher", "Confirms priority and forwards to L2, or rejects with a reason."),
            ("m08-l2-assign", "Assign department", "Section Coordinator", "AI-suggested department is pre-selected → L3 queue."),
            ("m09-l3-queue", "L3 queue", "Department staff", "Maintenance sees its jobs; the 2 h deadline is counting down."),
            ("m12-resolve", "Resolve with proof", "Department staff", "Note + proof photo → Resolved; the reporter is notified.")],
           BLUE)
flow_slide("MOBILE FLOW  ·  3 OF 3", "Escalation, closing the loop, and admin",
           "When a deadline is missed the timer moves the issue up; the reporter can follow every step.",
           [("m10-oversight", "Escalated", "Escalation timer → Principal", "Maintenance missed 2 h, so the issue lands on Oversight."),
            ("m11-reassign", "Reassign", "Principal", "Sends it back to a department with a fresh deadline."),
            ("m13-timeline", "Timeline", "Student", "Every hand-off with time and actor, including the escalation."),
            ("m14-notifications", "Notifications", "Student", "One alert per change; tapping opens the issue."),
            ("m15-moderation", "Moderation", "Admin", "AI-flagged spam; the admin approves or hides it."),
            ("m16-deadlines", "Deadlines", "Admin", "Hours per priority; these drive the escalation timer.")],
           AMBER)
