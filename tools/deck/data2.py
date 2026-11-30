"""Backlog v2 for Project Update 2: fewer, user-facing items and a lighter Must list (faculty feedback)."""

SYED, SADID, TAWSIF, KANON = "Syed", "Sadid", "Tawsif", "Kanon"
FULL = {SYED: "Syed Ashfaq Shafin", SADID: "Sadid Mehal Habib", TAWSIF: "Tawsif Ahmed", KANON: "Kanon Hossain"}
TEAM = (SYED, SADID, TAWSIF)
NAMES_LINE = ("Syed Ashfaq Shafin • 2312845042   |   Sadid Mehal Habib • 2312064042   |   "
              "Tawsif Ahmed • 2231200043   |   Kanon Hossain • 2111363642")

# Sprints after re-planning. Sprint 1 used the old 39-story backlog; November had no sprint.
SPRINTS = [
    (1, "25–31 Oct", "Foundations", "Done"),
    (2, "1–7 Dec", "The real core flow (all Must)", "Done"),
    (3, "8–14 Dec", "AI + notifications + oversight", "Next"),
    (4, "15–21 Dec", "Admin, deployment, school onboarding", "Planned"),
    (5, "22–28 Dec", "Could-haves, polish, final report", "Planned"),
]

# id, item, user, I want…, acceptance criteria, MoSCoW, points, sprint, owner, status, replaces (old Update 1 IDs)
BACKLOG = [
    ("PB-01", "Log in by role", "student / staff", "to log in with my school ID and see only my own pages",
     ["Passwords hashed (bcrypt)", "One generic error for a wrong ID or password", "Each role lands on its own page"],
     "Must", 5, 2, SADID, "Done", "CF-08, CF-03"),
    ("PB-02", "Report an issue", "student", "to report a problem with a room and photos",
     ["Title + description required", "Room and up to 3 photos", "Code like CF-0006; a teacher's report starts at L2"],
     "Must", 5, 2, SYED, "Done", "CF-09, CF-10"),
    ("PB-03", "Track my issues", "reporter", "to see where each issue is and what happened to it",
     ["Level, status and time left", "Timeline with time and actor, incl. System"],
     "Must", 3, 2, SYED, "Done", "CF-11, CF-21"),
    ("PB-04", "L1: verify & forward", "class teacher", "to verify my class's issues before they go further",
     ["Only my class", "Forward (may change priority) or reject with a reason"],
     "Must", 3, 2, SYED, "Done", "CF-18"),
    ("PB-05", "L2: assign department", "coordinator", "to send each verified issue to the right department",
     ["Only my section", "The category's department pre-selected", "Reject with a reason"],
     "Must", 3, 2, SADID, "Done", "CF-19"),
    ("PB-06", "L3: work & resolve", "department staff", "to start and resolve my department's jobs",
     ["Only my department", "Start → Resolve with note / proof photo", "Wrong-stage actions refused (409)"],
     "Must", 3, 2, SADID, "Done", "CF-20"),
    ("PB-07", "Deadline escalation", "principal", "overdue issues to move up by themselves",
     ["2 h / 24 h / 72 h by priority", "L1 → L2 → department → Principal; checked every 30 s and on restart",
      "Principal reassigns"], "Must", 8, 2, SADID, "Done", "CF-24"),

    ("PB-08", "AI category & priority", "reporter", "the form to suggest category and priority",
     ["Real /classify from the AI service", "Editable; 3 s timeout, then the keyword fallback"],
     "Should", 5, 3, TAWSIF, "Next", "CF-12, CF-13, CF-15"),
    ("PB-09", "AI duplicate check", "reporter", "to see similar open issues before I submit",
     ["Same location, top 3 matches", "“Support this instead”", "Precision ≥ 0.80"], "Should", 5, 3, TAWSIF, "Next", "CF-14"),
    ("PB-10", "Notifications", "reporter", "an alert whenever my issue changes",
     ["Bell with unread count", "One per hand-off or escalation"], "Should", 3, 3, TAWSIF, "Next", "CF-22"),
    ("PB-11", "Principal oversight", "principal", "one page of overdue and escalated issues",
     ["Counts per level", "Who missed which deadline", "Close-to-deadline list"], "Should", 5, 3, SYED, "Next", "CF-25"),
    ("PB-12", "Admin: users & deadlines", "admin", "to manage users, school structure and deadline hours",
     ["Create / deactivate users", "Set class teachers, coordinators", "Edit hours per priority"],
     "Should", 5, 4, SADID, "Planned", "CF-26, CF-27"),
    ("PB-13", "Deploy & onboard school", "school", "CampusFix online with our real accounts",
     ["Vercel + Render", "Real users imported", "30-min staff training"], "Should", 5, 4, TAWSIF, "Planned", "CF-30, CF-31"),

    ("PB-14", "Support (upvote) an issue", "student", "to support an issue that affects me too",
     ["One per user, undo allowed", "Count shown"], "Could", 2, 4, SYED, "Planned", "CF-16"),
    ("PB-15", "AI moderation flag", "admin", "spam and abuse flagged for me to review",
     ["AI flags only", "Admin approves or hides"], "Could", 3, 4, TAWSIF, "Planned", "CF-23, CF-28"),
    ("PB-16", "Rate the fix", "reporter", "to rate how well my issue was fixed",
     ["1–5 stars after Resolved"], "Could", 2, 4, SYED, "Planned", "CF-39"),
    ("PB-17", "Analytics & export", "principal", "charts and a monthly report",
     ["By category and status", "Average time to resolve", "CSV / PDF"], "Could", 3, 5, TAWSIF, "Planned", "CF-29, CF-43"),
    ("PB-18", "Room QR codes", "student", "to scan the classroom door to fill in the room",
     ["One printable code per room"], "Could", 2, 5, SADID, "Planned", "CF-40"),
    ("PB-19", "Email alerts", "teacher", "an email when an issue reaches my queue",
     ["New item and escalation", "Can be turned off"], "Could", 2, 5, SADID, "Planned", "CF-42"),
]

# About 10% of each sprint from Sprint 2 is kept for fixes found by QA (owner: QA + the story owner)
FIX_POINTS = {2: 2, 3: 2, 4: 2, 5: 2}

# Old Update 1 items that are no longer backlog items, and where they went
NOT_ITEMS = [
    ("CF-01 to CF-07", "Foundations", "Done in Sprint 1"),
    ("CF-33, CF-34", "Tests, mobile layout", "Definition of Done for every item"),
    ("CF-32", "Live 7-B demo", "Sprint review, not a feature"),
    ("CF-17, CF-41", "Open feed, anonymous report", "Won't (this release)"),
]
WONT = ["Parent accounts", "SMS alerts", "Multi-school", "Bangla interface", "Open-issues feed", "Anonymous reports"]

# Sprint 2 actual: all 7 Must items + 2 fix points closed on 1 Dec (tests + browser run)
S2_DONE = 32
S1_DONE, S1_COMMITTED = 20, 23

# Kanon's QA checks for Sprint 2: what, requirement, how, result
QA = [
    ("Wrong password gets one generic error", "FR-01, NFR-02", "API test", "Pass"),
    ("Title and description are required", "FR-01", "API test", "Pass"),
    ("A teacher's report starts at L2", "FR-08", "API test", "Pass"),
    ("Only the class teacher of 7-B can act at L1", "FR-08, NFR-02", "API test", "Pass"),
    ("IT cannot work on a Maintenance job", "FR-06, NFR-02", "API test", "Pass"),
    ("Full route L1 → L2 → L3 → missed 2 h → Principal → resolved", "FR-06, FR-08, FR-09", "API test", "Pass"),
    ("An L1 miss moves the issue to the coordinator", "FR-09", "API test", "Pass"),
    ("Rejecting needs a reason", "FR-06", "API test", "Pass"),
    ("Whole 7-B story clicked in a browser, desktop + phone", "All Must", "Browser (Edge)", "Pass"),
]


def points(n):
    return sum(b[6] for b in BACKLOG if b[7] == n)


def committed(n):
    return points(n) + FIX_POINTS.get(n, 0)


ITEMS_TOTAL = sum(b[6] for b in BACKLOG)
TOTAL = ITEMS_TOTAL + sum(FIX_POINTS.values())
MOSCOW = {m: sum(b[6] for b in BACKLOG if b[5] == m) for m in ("Must", "Should", "Could")}
