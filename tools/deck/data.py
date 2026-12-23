"""Single source for the Project Update 1 deck and the backlog/UX markdown in docs/."""

SYED, SADID, TAWSIF, KANON = "Syed", "Sadid", "Tawsif", "Kanon"
FULL = {SYED: "Syed Ashfaq Shafin", SADID: "Sadid Mehal Habib", TAWSIF: "Tawsif Ahmed", KANON: "Kanon Hossain"}
TEAM = (SYED, SADID, TAWSIF, KANON)
NAMES_LINE = ("Syed Ashfaq Shafin • 2312845042   |   Sadid Mehal Habib • 2312064042   |   "
              "Tawsif Ahmed • 2231200043   |   Kanon Hossain • 2111363642")

SPRINTS = [
    # n, dates, theme, goal
    (1, "25 Oct – 31 Oct", "Foundations", "All three services run on a schema that models the school's hierarchy."),
    (2, "3 Nov – 9 Nov", "Accounts & reporting", "A student logs in, reports an issue with photos and it lands in the Class Teacher's queue."),
    (3, "10 Nov – 16 Nov", "AI assistance", "The form suggests category and priority and catches duplicate reports."),
    (4, "17 Nov – 23 Nov", "Routing chain", "An issue moves L1 → L2 → L3 to Resolved, with a timeline and notifications."),
    (5, "24 Nov – 30 Nov", "Escalation & admin", "Overdue issues escalate automatically; the Principal and Admin can act."),
    (6, "1 Dec – 7 Dec", "Pilot & demo", "Deployed, school onboarded, and the Class 7-B instance runs live."),
]

EPICS = {
    "E1": "Foundations", "E2": "Reporting", "E3": "AI assistance", "E4": "Routing workflow",
    "E5": "Escalation & oversight", "E6": "Administration", "E7": "Release & pilot",
}

# id, epic, short title, story, acceptance criteria, MoSCoW, points, sprint, owner, requirements
STORIES = [
    ("CF-01", "E1", "Repo + CI",
     "As the team, we want one GitHub repo with CI, so that every change is tested before it merges.",
     ["Monorepo with frontend/, backend/ and ai-service/", "CI runs backend tests, frontend lint + build and AI tests on every PR",
      "README explains how to run all three services"], "Must", 3, 1, TAWSIF, "Setup"),
    ("CF-02", "E1", "Hierarchy DB schema",
     "As the backend developer, I want a database schema that models the school's hierarchy, so that routing and escalation can be built on it.",
     ["Tables for sections, classrooms, departments, categories, issues, events and deadlines",
      "Migration runs on an empty database", "Seed loads 3 sections, 6 classes, 3 departments and 29 users"],
     "Must", 5, 1, SADID, "FR-08, FR-09"),
    ("CF-03", "E1", "Role-based app shell",
     "As a user, I want to see only the pages for my role, so that the app stays simple and secure.",
     ["6 roles, each with its own home page", "Opening another role's URL redirects to my home page", "Header works at 360 px"],
     "Must", 3, 1, SYED, "NFR-02, NFR-04"),
    ("CF-04", "E1", "Wireframes + UX flow",
     "As the team, we want wireframes and a UX flow for every page, so that frontend and backend build the same screens.",
     ["9 pages, each with its purpose, role and actions", "Flow from login to every role's home page", "Presented in the sprint review"],
     "Must", 3, 1, SYED, "NFR-04"),
    ("CF-05", "E1", "AI service skeleton",
     "As the AI developer, I want a service that loads the embedding model, so that later sprints can classify and compare issues.",
     ["/health reports the model loaded with 384-dimension embeddings", "Service stays up if the model fails to load",
      "Test passes in CI without downloading the model"], "Must", 3, 1, TAWSIF, "FR-03, FR-04"),
    ("CF-06", "E1", "Labelled dataset",
     "As the AI developer, I want a labelled dataset of school issues, so that the classifier and duplicate threshold can be trained and measured.",
     ["At least 300 rows", "9 categories and 3 priorities", "Duplicate groups contain only true paraphrases",
      "Baseline accuracy and threshold reported"], "Must", 3, 1, TAWSIF, "FR-03, FR-04"),
    ("CF-07", "E1", "SRS, ERD, use cases, API",
     "As the team, we want an SRS, ERD, use-case diagram and API contract, so that everyone builds against the same requirements.",
     ["FR-01 to FR-10 and NFR-01 to NFR-05 in testable form", "ERD matches the Prisma schema",
      "OpenAPI lists every endpoint with its sprint"], "Must", 3, 1, SADID, "All"),

    ("CF-08", "E2", "Login",
     "As a student or teacher, I want to log in with my school ID and password, so that only I can report under my name.",
     ["Passwords hashed with bcrypt", "Wrong ID or password shows one generic error", "Session (JWT) expires after 8 h; logout clears it"],
     "Must", 5, 2, SADID, "FR-01, NFR-02"),
    ("CF-09", "E2", "Report an issue",
     "As a student, I want to report an issue with a title, description and room, so that the right teacher sees it.",
     ["Title and description required; room picked from a list", "Issue gets a code like CF-0001",
      "Lands in my Class Teacher's L1 queue (a teacher's own report starts at L2)"], "Must", 5, 2, SYED, "FR-01, FR-08"),
    ("CF-10", "E2", "Photo upload",
     "As a student, I want to attach up to 3 photos, so that staff can see the problem.",
     ["JPG or PNG, up to 5 MB each", "Preview before submitting", "Photos shown on the issue page"], "Must", 3, 2, SADID, "FR-02"),
    ("CF-11", "E2", "My issues list",
     "As a reporter, I want a list of my issues with their level and status, so that I know where each one is.",
     ["Newest first", "Shows code, level, status and priority", "Clear empty state when I have none"], "Must", 3, 2, SYED, "FR-06"),
    ("CF-12", "E3", "Category classifier v1",
     "As a reporter, I want the system to suggest a category, so that I don't need to know which department fixes what.",
     ["/classify returns a category and confidence", "At least 85% accuracy on held-out data", "Answers within 1 s"],
     "Must", 5, 2, TAWSIF, "FR-03"),

    ("CF-13", "E3", "AI suggestions in form",
     "As a reporter, I want the suggested category and priority filled in, so that submitting is quick.",
     ["Both pre-selected and editable", "If the AI is down, the form still submits within 3 s"], "Must", 3, 3, SYED, "FR-03"),
    ("CF-14", "E3", "Duplicate detection",
     "As a reporter, I want to see similar open issues at the same location before I submit, so that I don't file a duplicate.",
     ["Up to 3 matches above the tuned threshold", "'Support this instead' or 'Submit anyway'",
      "Duplicate precision at least 0.80 on the dataset"], "Must", 8, 3, TAWSIF, "FR-04"),
    ("CF-15", "E3", "Embeddings + AI timeout",
     "As the API, I want to store each issue's embedding and call the AI with a timeout, so that search is fast and failures are safe.",
     ["384 numbers saved per issue", "3 s timeout, then save without a suggestion", "Contract tests between Express and FastAPI"],
     "Must", 5, 3, SADID, "FR-03, FR-04"),
    ("CF-16", "E2", "Upvotes",
     "As a student, I want to upvote an existing issue, so that staff see how many people it affects.",
     ["One vote per user, can be undone", "Count shown on cards and on the issue page"], "Should", 3, 3, SADID, "FR-05"),
    ("CF-17", "E2", "Open-issues feed",
     "As a student, I want a feed of open issues filtered by category, so that I can check before reporting.",
     ["Open issues only, newest first", "Filter by category and location"], "Could", 3, 3, SYED, "FR-05"),

    ("CF-18", "E4", "L1 Class Teacher queue",
     "As a class teacher, I want a queue of my class's issues to verify, so that only genuine issues go further.",
     ["Shows only my classroom's issues", "Forward (may change priority) or reject with a reason", "Time left before escalation is visible"],
     "Must", 5, 4, SYED, "FR-08"),
    ("CF-19", "E4", "L2 assign department",
     "As a section coordinator, I want to assign forwarded issues to a department, so that the right team acts.",
     ["AI-suggested department pre-selected", "Can reject with a reason", "Assignment written to the timeline"],
     "Must", 3, 4, SADID, "FR-08"),
    ("CF-20", "E4", "L3 resolve with proof",
     "As department staff, I want to mark issues In progress and Resolved with a proof photo, so that the reporter knows it is fixed.",
     ["Only allowed status changes (others return 409)", "Proof photo optional", "Every change logged"], "Must", 5, 4, SADID, "FR-06"),
    ("CF-21", "E4", "Issue timeline",
     "As a reporter, I want a timestamped timeline of my issue, so that I can see every hand-off.",
     ["Every event with time, level and actor", "Automatic actions shown as 'System'"], "Must", 3, 4, SYED, "FR-06, FR-10"),
    ("CF-22", "E4", "Notifications",
     "As a user, I want a notification when my issue changes, so that I don't have to keep checking.",
     ["Bell with unread count", "One notification per status change or escalation", "Mark as read"], "Must", 3, 4, TAWSIF, "FR-07"),
    ("CF-23", "E3", "AI moderation flag",
     "As an admin, I want the AI to flag inappropriate reports, so that I can review them.",
     ["/moderate returns a flag and a reason", "Works for Bangla and English text", "Never deletes anything"],
     "Should", 3, 4, TAWSIF, "NFR-03"),

    ("CF-24", "E5", "Escalation engine",
     "As the principal, I want overdue issues to move up automatically by priority, so that no issue gets stuck.",
     ["Runs every minute: L1 → L2, L2 → suggested department + alert, L3 → Principal", "Reminder at 75% of the deadline",
      "Fires within 1 min and survives a restart; demo mode 1 h = 1 min"], "Must", 8, 5, SADID, "FR-09, NFR-05"),
    ("CF-25", "E5", "Principal dashboard",
     "As the principal, I want a dashboard of overdue and escalated issues, so that I can act on them.",
     ["Grouped by level", "Shows who missed which deadline", "Can reassign a department"], "Must", 5, 5, SYED, "FR-10"),
    ("CF-26", "E5", "Deadline settings",
     "As an admin, I want to set the deadline for each priority, so that the school can tune its rules.",
     ["Edit hours for Urgent, Normal and Low", "Applies from the next level change", "Change is logged"], "Should", 2, 5, SADID, "FR-09"),
    ("CF-27", "E6", "Admin: users & structure",
     "As an admin, I want to manage users, classes, sections, departments and categories, so that the hierarchy matches the school.",
     ["Create, edit and deactivate users", "Set each class teacher, coordinator and department head"], "Should", 5, 5, SYED, "NFR-02"),
    ("CF-28", "E6", "Moderation queue",
     "As an admin, I want a moderation queue, so that a person decides about flagged reports.",
     ["Approve, hide or remove", "The AI can never remove a report alone", "Every decision logged"], "Should", 3, 5, TAWSIF, "NFR-03"),

    ("CF-29", "E6", "Analytics",
     "As management, I want analytics on categories, resolution time and escalations per level, so that we can plan repairs.",
     ["Charts by category and status", "Average resolution time", "Escalations per level"], "Could", 3, 6, TAWSIF, "—"),
    ("CF-30", "E7", "Deployment",
     "As the team, we want the system deployed online, so that the school can use it.",
     ["Frontend on Vercel; API, database and AI on Render", "Production smoke test passes"], "Must", 3, 6, TAWSIF, "—"),
    ("CF-31", "E7", "School onboarding",
     "As the school, we want real accounts and a short training, so that staff can start using CampusFix.",
     ["Real users imported", "30-minute training for teachers and coordinators"], "Must", 3, 6, SADID, "—"),
    ("CF-32", "E7", "Live Class 7-B demo",
     "As our faculty, we want to see the Class 7-B instance run live, so that the workflow is proven.",
     ["Reporter → L1 → L2 → L3 with one escalation", "Resolved with a proof photo; timeline shown"], "Must", 2, 6, SYED, "FR-08, FR-09"),
    ("CF-33", "E7", "Test suite + load test",
     "As the team, we want tests for every requirement and a load test, so that we know the system works.",
     ["At least one test per FR and NFR", "Pages under 3 s at 50 users", "Results in the final report"], "Must", 5, 6, KANON, "NFR-01"),
    ("CF-34", "E7", "Mobile polish",
     "As a student, I want the app to work well on a phone, so that I can report from anywhere.",
     ["All pages usable at 360 px", "Accessible labels and contrast"], "Should", 2, 6, SYED, "NFR-04"),

    # Should / Could stories added after faculty feedback
    ("CF-39", "E4", "Rate the fix",
     "As a reporter, I want to rate how well my issue was fixed, so that the school can measure service quality.",
     ["1–5 stars once the issue is Resolved", "Optional comment", "Average rating shown in analytics"],
     "Should", 2, 4, SYED, "Pilot metric"),
    ("CF-41", "E2", "Anonymous report",
     "As a student, I want to report a sensitive issue without my name shown to staff, so that I feel safe reporting it.",
     ["Checkbox on the report form", "Name hidden from L1–L3, visible to the admin only"], "Could", 2, 3, SADID, "FR-01"),
    ("CF-42", "E4", "Email alerts",
     "As a teacher, I want an email when an issue reaches my queue, so that I notice it even when I am not logged in.",
     ["Email on a new queue item and on escalation", "Each user can turn it off"], "Could", 2, 5, TAWSIF, "FR-07"),
    ("CF-40", "E2", "Room QR codes",
     "As a student, I want to scan a QR code on the classroom door, so that the room is filled in for me.",
     ["One printable QR code per room", "Scanning opens the report form with the room selected"], "Could", 3, 6, SYED, "FR-02"),
    ("CF-43", "E6", "Export reports",
     "As the principal, I want to export monthly issue reports, so that I can share them with the school management.",
     ["CSV and PDF", "Filter by month and department"], "Could", 2, 6, TAWSIF, "FR-10"),
]

# About 10% of every sprint from Sprint 2 is kept for system and hierarchy fixes: bugs found by QA, and changes
# to the school's hierarchy (a new class teacher, a department split) found while piloting. Sprint 1 had none.
FIX_POINTS = {2: 3, 3: 3, 4: 3, 5: 3, 6: 3}
FIX_STORY = ("As the school, we want bugs and hierarchy changes found during the pilot fixed every sprint, "
             "so that CampusFix keeps matching how the school really works.")
FIX_AC = ["QA (Kanon) triages the bug list on day 1", "Hierarchy changes from the school applied in the admin data",
          "All earlier tests still pass"]

# Who uses CampusFix: role, accounts in the pilot setup, who they are, what they use it for
USER_TYPES = [
    ("Student", 12, "Reports problems in class or on campus", "Report with photo · track status · upvote · notifications"),
    ("Class Teacher", 6, "L1: one per classroom, also reports", "Verify, forward or reject their class's issues"),
    ("Section Coordinator", 3, "L2: one per section (Primary, Middle, Senior)", "Assign verified issues to a department"),
    ("Department staff", 6, "L3: Maintenance, IT, Admin & Accounts (head + staff)", "Start work, resolve with proof photo"),
    ("Principal", 1, "Oversight of the whole school", "Receives escalations, reassigns, sees overdue issues"),
    ("Admin", 1, "Runs the system for the school", "Users, structure, deadlines, moderation, analytics"),
]

# One clear story per user type, with acceptance criteria
ROLE_STORIES = [
    ("Student", "As a student, I want to report a broken fan with a photo, so that it gets fixed without me chasing anyone.",
     ["Title and description required", "Gets a code like CF-0008", "Sees every status change"]),
    ("Class Teacher", "As a class teacher, I want to verify my class's reports, so that only genuine issues reach the coordinator.",
     ["Sees only my classroom", "Forward or reject with a reason", "Escalates if I don't act in time"]),
    ("Section Coordinator", "As a section coordinator, I want to send each verified issue to the right department, so that work starts quickly.",
     ["AI-suggested department pre-selected", "Assignment written to the timeline"]),
    ("Department staff", "As maintenance staff, I want my jobs sorted by deadline, so that I fix the most urgent first.",
     ["Time left shown on each job", "Resolve with a note and proof photo"]),
    ("Principal", "As the principal, I want to see every missed deadline, so that no issue is ignored.",
     ["Escalations arrive automatically", "Can reassign a department"]),
    ("Admin", "As the admin, I want to set up users, departments and deadlines, so that the system matches our school.",
     ["Edit deadline hours per priority", "Decide on AI-flagged reports"]),
]

WONT = [("CF-35", "Parent accounts"), ("CF-36", "SMS notifications"), ("CF-37", "Multi-school tenancy"), ("CF-38", "Bangla interface")]

# Sprint 1 status (honest): CF-01 waits on the first push to GitHub so CI can actually run.
S1_STATUS = {
    "CF-01": ("In review", "CI workflow written and all suites pass locally; closes when the repo is pushed to GitHub"),
    "CF-02": ("Done", "backend/prisma/schema.prisma, migration 'init', seed loads 29 users"),
    "CF-03": ("Done", "frontend/src/App.jsx + RequireRole; lint and build pass"),
    "CF-04": ("Done", "docs/UX.md + UX slides in this deck"),
    "CF-05": ("Done", "ai-service/app/main.py; model loads, 384-d"),
    "CF-06": ("Done", "403 rows, 175 duplicate groups; scripts/baseline_eval.py"),
    "CF-07": ("Done", "docs/SRS.md, ERD.md, use-case.puml, openapi.yaml"),
}
# Points remaining at the end of each day, reconstructed from file timestamps.
S1_DAYS = ["25 Oct", "26 Oct", "27 Oct", "28 Oct", "29 Oct", "30 Oct", "31 Oct", "1 Nov", "2 Nov"]
S1_ACTUAL = [12, 12, 12, 12, 12, 12, 12, 12, 3]

FR = [
    ("FR-01", "Registered students and teachers can submit issue reports.", "Must", "2"),
    ("FR-02", "Users can attach images and location information.", "Must", "2"),
    ("FR-03", "The system suggests a category and priority for each report.", "Must", "2–3"),
    ("FR-04", "The system finds similar existing reports before a duplicate is created.", "Must", "3"),
    ("FR-05", "Users can support (upvote) existing issues.", "Should", "3"),
    ("FR-06", "Authorized staff can update report status.", "Must", "4"),
    ("FR-07", "Users are notified when the status of their report changes.", "Must", "4"),
    ("FR-08", "Every report is routed L1 Class Teacher → L2 Coordinator → L3 Department.", "Must", "4"),
    ("FR-09", "An issue moves up a level when its owner misses the deadline for its priority.", "Must", "5"),
    ("FR-10", "Every hand-off and escalation is logged; the Principal sees overdue issues.", "Must", "5"),
]
NFR = [
    ("NFR-01", "Performance", "Common pages respond within 3 s at 50 concurrent users.", "Load test, Sprint 6"),
    ("NFR-02", "Security", "Passwords hashed with bcrypt; every protected endpoint checks the JWT and role.", "RBAC tests per route"),
    ("NFR-03", "Reliability", "Reports are never hard-deleted except by an admin; moderation hides them.", "Soft delete + audit log"),
    ("NFR-04", "Usability", "Every page works on mobile (360 px) and desktop (1440 px).", "Usability test, 5 students"),
    ("NFR-05", "Deadline accuracy", "Escalations fire within 1 minute of the deadline and survive a restart.", "Escalation job test"),
]

# UX pages: name, roles, purpose, actions, stories
PAGES = [
    ("Login", "All roles", "Sign in with a school ID and password. Each role lands on its own home page.",
     ["Enter ID + password", "Generic error on a wrong login"], "CF-08, CF-03"),
    ("Report an issue", "Student, Teacher",
     "Describe the problem, pick the room and add photos. The AI pre-fills category and priority and shows similar open issues before submit.",
     ["Support an existing issue instead", "Submit anyway"], "CF-09, CF-10, CF-13, CF-14"),
    ("My issues", "Student, Teacher", "Every issue I reported, with its code, current level, status and priority.",
     ["Open an issue", "Start a new report"], "CF-11, CF-16"),
    ("Issue detail", "Everyone involved",
     "Photos, details and the timestamped timeline of every hand-off and escalation. Buttons depend on the viewer's role.",
     ["Upvote", "Act on the issue (staff)"], "CF-21, CF-16, CF-20"),
    ("L1 queue", "Class Teacher", "Issues from my class waiting for verification, sorted by time left before escalation.",
     ["Forward to coordinator (adjust priority)", "Reject with a reason"], "CF-18"),
    ("L2 queue", "Section Coordinator", "Verified issues from my section. The AI-suggested department is pre-selected.",
     ["Assign department", "Reject with a reason"], "CF-19"),
    ("L3 queue", "Department staff", "Issues assigned to my department, with their deadlines.",
     ["Start work (In progress)", "Resolve with a proof photo"], "CF-20"),
    ("Oversight", "Principal", "Overdue and escalated issues across the school, and who missed which deadline.",
     ["Reassign a department", "Open the timeline"], "CF-24, CF-25"),
    ("Admin", "Admin", "Users and school structure, deadlines per priority, the moderation queue and analytics.",
     ["Manage users and structure", "Review flagged reports"], "CF-26, CF-27, CF-28, CF-29"),
]


def mvp_points(n):
    return sum(s[6] for s in STORIES if s[7] == n)


def sprint_points(n):
    """Everything committed in sprint n: MVP stories plus the fix allowance."""
    return mvp_points(n) + FIX_POINTS.get(n, 0)


def owner_points(n, owner):
    return sum(s[6] for s in STORIES if s[7] == n and s[8] == owner)


MVP_TOTAL = sum(s[6] for s in STORIES)
FIX_TOTAL = sum(FIX_POINTS.values())
TOTAL = MVP_TOTAL + FIX_TOTAL
S1_DONE = sum(s[6] for s in STORIES if s[7] == 1 and S1_STATUS[s[0]][0] == "Done")
