# CampusFix Product Backlog

Product Owner: Sadid Mehal Habib · Scrum Master: Syed Ashfaq Shafin · Dev Team: the whole team.

39 stories · 155 story points: 140 MVP (90%) + 15 for system & hierarchy fixes (10%) · 6 one-week sprints. Story points use the Fibonacci scale (reference story: CF-16 Upvotes = 3).

| Sprint | Dates | Theme | Points |
| --- | --- | --- | --- |
| 1 | 25 Oct – 31 Oct | Foundations | 23 |
| 2 | 3 Nov – 9 Nov | Accounts & reporting | 24 |
| 3 | 10 Nov – 16 Nov | AI assistance | 27 |
| 4 | 17 Nov – 23 Nov | Routing chain | 27 |
| 5 | 24 Nov – 30 Nov | Escalation & admin | 28 |
| 6 | 1 Dec – 7 Dec | Pilot & demo | 26 |

## Sprint 1: Foundations (25 Oct – 31 Oct)

**Goal:** All three services run on a schema that models the school's hierarchy.

### CF-01 Repo + CI

As the team, we want one GitHub repo with CI, so that every change is tested before it merges.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E1 Foundations · **Requirements:** Setup · **Status:** In review

**Acceptance criteria**

- [ ] Monorepo with frontend/, backend/ and ai-service/
- [ ] CI runs backend tests, frontend lint + build and AI tests on every PR
- [ ] README explains how to run all three services

### CF-02 Hierarchy DB schema

As the backend developer, I want a database schema that models the school's hierarchy, so that routing and escalation can be built on it.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Sadid Mehal Habib · **Epic:** E1 Foundations · **Requirements:** FR-08, FR-09 · **Status:** Done

**Acceptance criteria**

- [x] Tables for sections, classrooms, departments, categories, issues, events and deadlines
- [x] Migration runs on an empty database
- [x] Seed loads 3 sections, 6 classes, 3 departments and 29 users

### CF-03 Role-based app shell

As a user, I want to see only the pages for my role, so that the app stays simple and secure.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E1 Foundations · **Requirements:** NFR-02, NFR-04 · **Status:** Done

**Acceptance criteria**

- [x] 6 roles, each with its own home page
- [x] Opening another role's URL redirects to my home page
- [x] Header works at 360 px

### CF-04 Wireframes + UX flow

As the team, we want wireframes and a UX flow for every page, so that frontend and backend build the same screens.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E1 Foundations · **Requirements:** NFR-04 · **Status:** Done

**Acceptance criteria**

- [x] 9 pages, each with its purpose, role and actions
- [x] Flow from login to every role's home page
- [x] Presented in the sprint review

### CF-05 AI service skeleton

As the AI developer, I want a service that loads the embedding model, so that later sprints can classify and compare issues.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E1 Foundations · **Requirements:** FR-03, FR-04 · **Status:** Done

**Acceptance criteria**

- [x] /health reports the model loaded with 384-dimension embeddings
- [x] Service stays up if the model fails to load
- [x] Test passes in CI without downloading the model

### CF-06 Labelled dataset

As the AI developer, I want a labelled dataset of school issues, so that the classifier and duplicate threshold can be trained and measured.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E1 Foundations · **Requirements:** FR-03, FR-04 · **Status:** Done

**Acceptance criteria**

- [x] At least 300 rows
- [x] 9 categories and 3 priorities
- [x] Duplicate groups contain only true paraphrases
- [x] Baseline accuracy and threshold reported

### CF-07 SRS, ERD, use cases, API

As the team, we want an SRS, ERD, use-case diagram and API contract, so that everyone builds against the same requirements.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Sadid Mehal Habib · **Epic:** E1 Foundations · **Requirements:** All · **Status:** Done

**Acceptance criteria**

- [x] FR-01 to FR-10 and NFR-01 to NFR-05 in testable form
- [x] ERD matches the Prisma schema
- [x] OpenAPI lists every endpoint with its sprint

## Sprint 2: Accounts & reporting (3 Nov – 9 Nov)

**Goal:** A student logs in, reports an issue with photos and it lands in the Class Teacher's queue.

### CF-08 Login

As a student or teacher, I want to log in with my school ID and password, so that only I can report under my name.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Sadid Mehal Habib · **Epic:** E2 Reporting · **Requirements:** FR-01, NFR-02

**Acceptance criteria**

- [ ] Passwords hashed with bcrypt
- [ ] Wrong ID or password shows one generic error
- [ ] Session (JWT) expires after 8 h; logout clears it

### CF-09 Report an issue

As a student, I want to report an issue with a title, description and room, so that the right teacher sees it.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Syed Ashfaq Shafin · **Epic:** E2 Reporting · **Requirements:** FR-01, FR-08

**Acceptance criteria**

- [ ] Title and description required; room picked from a list
- [ ] Issue gets a code like CF-0001
- [ ] Lands in my Class Teacher's L1 queue (a teacher's own report starts at L2)

### CF-10 Photo upload

As a student, I want to attach up to 3 photos, so that staff can see the problem.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Sadid Mehal Habib · **Epic:** E2 Reporting · **Requirements:** FR-02

**Acceptance criteria**

- [ ] JPG or PNG, up to 5 MB each
- [ ] Preview before submitting
- [ ] Photos shown on the issue page

### CF-11 My issues list

As a reporter, I want a list of my issues with their level and status, so that I know where each one is.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E2 Reporting · **Requirements:** FR-06

**Acceptance criteria**

- [ ] Newest first
- [ ] Shows code, level, status and priority
- [ ] Clear empty state when I have none

### CF-12 Category classifier v1

As a reporter, I want the system to suggest a category, so that I don't need to know which department fixes what.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Tawsif Ahmed · **Epic:** E3 AI assistance · **Requirements:** FR-03

**Acceptance criteria**

- [ ] /classify returns a category and confidence
- [ ] At least 85% accuracy on held-out data
- [ ] Answers within 1 s

## Sprint 3: AI assistance (10 Nov – 16 Nov)

**Goal:** The form suggests category and priority and catches duplicate reports.

### CF-13 AI suggestions in form

As a reporter, I want the suggested category and priority filled in, so that submitting is quick.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E3 AI assistance · **Requirements:** FR-03

**Acceptance criteria**

- [ ] Both pre-selected and editable
- [ ] If the AI is down, the form still submits within 3 s

### CF-14 Duplicate detection

As a reporter, I want to see similar open issues at the same location before I submit, so that I don't file a duplicate.

**MoSCoW:** Must · **Points:** 8 · **Owner:** Tawsif Ahmed · **Epic:** E3 AI assistance · **Requirements:** FR-04

**Acceptance criteria**

- [ ] Up to 3 matches above the tuned threshold
- [ ] 'Support this instead' or 'Submit anyway'
- [ ] Duplicate precision at least 0.80 on the dataset

### CF-15 Embeddings + AI timeout

As the API, I want to store each issue's embedding and call the AI with a timeout, so that search is fast and failures are safe.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Sadid Mehal Habib · **Epic:** E3 AI assistance · **Requirements:** FR-03, FR-04

**Acceptance criteria**

- [ ] 384 numbers saved per issue
- [ ] 3 s timeout, then save without a suggestion
- [ ] Contract tests between Express and FastAPI

### CF-16 Upvotes

As a student, I want to upvote an existing issue, so that staff see how many people it affects.

**MoSCoW:** Should · **Points:** 3 · **Owner:** Sadid Mehal Habib · **Epic:** E2 Reporting · **Requirements:** FR-05

**Acceptance criteria**

- [ ] One vote per user, can be undone
- [ ] Count shown on cards and on the issue page

### CF-17 Open-issues feed

As a student, I want a feed of open issues filtered by category, so that I can check before reporting.

**MoSCoW:** Could · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E2 Reporting · **Requirements:** FR-05

**Acceptance criteria**

- [ ] Open issues only, newest first
- [ ] Filter by category and location

### CF-41 Anonymous report

As a student, I want to report a sensitive issue without my name shown to staff, so that I feel safe reporting it.

**MoSCoW:** Could · **Points:** 2 · **Owner:** Sadid Mehal Habib · **Epic:** E2 Reporting · **Requirements:** FR-01

**Acceptance criteria**

- [ ] Checkbox on the report form
- [ ] Name hidden from L1–L3, visible to the admin only

## Sprint 4: Routing chain (17 Nov – 23 Nov)

**Goal:** An issue moves L1 → L2 → L3 to Resolved, with a timeline and notifications.

### CF-18 L1 Class Teacher queue

As a class teacher, I want a queue of my class's issues to verify, so that only genuine issues go further.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Syed Ashfaq Shafin · **Epic:** E4 Routing workflow · **Requirements:** FR-08

**Acceptance criteria**

- [ ] Shows only my classroom's issues
- [ ] Forward (may change priority) or reject with a reason
- [ ] Time left before escalation is visible

### CF-19 L2 assign department

As a section coordinator, I want to assign forwarded issues to a department, so that the right team acts.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Sadid Mehal Habib · **Epic:** E4 Routing workflow · **Requirements:** FR-08

**Acceptance criteria**

- [ ] AI-suggested department pre-selected
- [ ] Can reject with a reason
- [ ] Assignment written to the timeline

### CF-20 L3 resolve with proof

As department staff, I want to mark issues In progress and Resolved with a proof photo, so that the reporter knows it is fixed.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Sadid Mehal Habib · **Epic:** E4 Routing workflow · **Requirements:** FR-06

**Acceptance criteria**

- [ ] Only allowed status changes (others return 409)
- [ ] Proof photo optional
- [ ] Every change logged

### CF-21 Issue timeline

As a reporter, I want a timestamped timeline of my issue, so that I can see every hand-off.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E4 Routing workflow · **Requirements:** FR-06, FR-10

**Acceptance criteria**

- [ ] Every event with time, level and actor
- [ ] Automatic actions shown as 'System'

### CF-22 Notifications

As a user, I want a notification when my issue changes, so that I don't have to keep checking.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E4 Routing workflow · **Requirements:** FR-07

**Acceptance criteria**

- [ ] Bell with unread count
- [ ] One notification per status change or escalation
- [ ] Mark as read

### CF-23 AI moderation flag

As an admin, I want the AI to flag inappropriate reports, so that I can review them.

**MoSCoW:** Should · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E3 AI assistance · **Requirements:** NFR-03

**Acceptance criteria**

- [ ] /moderate returns a flag and a reason
- [ ] Works for Bangla and English text
- [ ] Never deletes anything

### CF-39 Rate the fix

As a reporter, I want to rate how well my issue was fixed, so that the school can measure service quality.

**MoSCoW:** Should · **Points:** 2 · **Owner:** Syed Ashfaq Shafin · **Epic:** E4 Routing workflow · **Requirements:** Pilot metric

**Acceptance criteria**

- [ ] 1–5 stars once the issue is Resolved
- [ ] Optional comment
- [ ] Average rating shown in analytics

## Sprint 5: Escalation & admin (24 Nov – 30 Nov)

**Goal:** Overdue issues escalate automatically; the Principal and Admin can act.

### CF-24 Escalation engine

As the principal, I want overdue issues to move up automatically by priority, so that no issue gets stuck.

**MoSCoW:** Must · **Points:** 8 · **Owner:** Sadid Mehal Habib · **Epic:** E5 Escalation & oversight · **Requirements:** FR-09, NFR-05

**Acceptance criteria**

- [ ] Runs every minute: L1 → L2, L2 → suggested department + alert, L3 → Principal
- [ ] Reminder at 75% of the deadline
- [ ] Fires within 1 min and survives a restart; demo mode 1 h = 1 min

### CF-25 Principal dashboard

As the principal, I want a dashboard of overdue and escalated issues, so that I can act on them.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Syed Ashfaq Shafin · **Epic:** E5 Escalation & oversight · **Requirements:** FR-10

**Acceptance criteria**

- [ ] Grouped by level
- [ ] Shows who missed which deadline
- [ ] Can reassign a department

### CF-26 Deadline settings

As an admin, I want to set the deadline for each priority, so that the school can tune its rules.

**MoSCoW:** Should · **Points:** 2 · **Owner:** Sadid Mehal Habib · **Epic:** E5 Escalation & oversight · **Requirements:** FR-09

**Acceptance criteria**

- [ ] Edit hours for Urgent, Normal and Low
- [ ] Applies from the next level change
- [ ] Change is logged

### CF-27 Admin: users & structure

As an admin, I want to manage users, classes, sections, departments and categories, so that the hierarchy matches the school.

**MoSCoW:** Should · **Points:** 5 · **Owner:** Syed Ashfaq Shafin · **Epic:** E6 Administration · **Requirements:** NFR-02

**Acceptance criteria**

- [ ] Create, edit and deactivate users
- [ ] Set each class teacher, coordinator and department head

### CF-28 Moderation queue

As an admin, I want a moderation queue, so that a person decides about flagged reports.

**MoSCoW:** Should · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E6 Administration · **Requirements:** NFR-03

**Acceptance criteria**

- [ ] Approve, hide or remove
- [ ] The AI can never remove a report alone
- [ ] Every decision logged

### CF-42 Email alerts

As a teacher, I want an email when an issue reaches my queue, so that I notice it even when I am not logged in.

**MoSCoW:** Could · **Points:** 2 · **Owner:** Tawsif Ahmed · **Epic:** E4 Routing workflow · **Requirements:** FR-07

**Acceptance criteria**

- [ ] Email on a new queue item and on escalation
- [ ] Each user can turn it off

## Sprint 6: Pilot & demo (1 Dec – 7 Dec)

**Goal:** Deployed, school onboarded, and the Class 7-B instance runs live.

### CF-29 Analytics

As management, I want analytics on categories, resolution time and escalations per level, so that we can plan repairs.

**MoSCoW:** Could · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E6 Administration · **Requirements:** —

**Acceptance criteria**

- [ ] Charts by category and status
- [ ] Average resolution time
- [ ] Escalations per level

### CF-30 Deployment

As the team, we want the system deployed online, so that the school can use it.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Tawsif Ahmed · **Epic:** E7 Release & pilot · **Requirements:** —

**Acceptance criteria**

- [ ] Frontend on Vercel; API, database and AI on Render
- [ ] Production smoke test passes

### CF-31 School onboarding

As the school, we want real accounts and a short training, so that staff can start using CampusFix.

**MoSCoW:** Must · **Points:** 3 · **Owner:** Sadid Mehal Habib · **Epic:** E7 Release & pilot · **Requirements:** —

**Acceptance criteria**

- [ ] Real users imported
- [ ] 30-minute training for teachers and coordinators

### CF-32 Live Class 7-B demo

As our faculty, we want to see the Class 7-B instance run live, so that the workflow is proven.

**MoSCoW:** Must · **Points:** 2 · **Owner:** Syed Ashfaq Shafin · **Epic:** E7 Release & pilot · **Requirements:** FR-08, FR-09

**Acceptance criteria**

- [ ] Reporter → L1 → L2 → L3 with one escalation
- [ ] Resolved with a proof photo; timeline shown

### CF-33 Test suite + load test

As the team, we want tests for every requirement and a load test, so that we know the system works.

**MoSCoW:** Must · **Points:** 5 · **Owner:** Kanon Hossain · **Epic:** E7 Release & pilot · **Requirements:** NFR-01

**Acceptance criteria**

- [ ] At least one test per FR and NFR
- [ ] Pages under 3 s at 50 users
- [ ] Results in the final report

### CF-34 Mobile polish

As a student, I want the app to work well on a phone, so that I can report from anywhere.

**MoSCoW:** Should · **Points:** 2 · **Owner:** Syed Ashfaq Shafin · **Epic:** E7 Release & pilot · **Requirements:** NFR-04

**Acceptance criteria**

- [ ] All pages usable at 360 px
- [ ] Accessible labels and contrast

### CF-40 Room QR codes

As a student, I want to scan a QR code on the classroom door, so that the room is filled in for me.

**MoSCoW:** Could · **Points:** 3 · **Owner:** Syed Ashfaq Shafin · **Epic:** E2 Reporting · **Requirements:** FR-02

**Acceptance criteria**

- [ ] One printable QR code per room
- [ ] Scanning opens the report form with the room selected

### CF-43 Export reports

As the principal, I want to export monthly issue reports, so that I can share them with the school management.

**MoSCoW:** Could · **Points:** 2 · **Owner:** Tawsif Ahmed · **Epic:** E6 Administration · **Requirements:** FR-10

**Acceptance criteria**

- [ ] CSV and PDF
- [ ] Filter by month and department

## System & hierarchy fixes (about 10% of each sprint from Sprint 2)

As the school, we want bugs and hierarchy changes found during the pilot fixed every sprint, so that CampusFix keeps matching how the school really works.

Sprint 2: 3 points · Sprint 3: 3 points · Sprint 4: 3 points · Sprint 5: 3 points · Sprint 6: 3 points

- [ ] QA (Kanon) triages the bug list on day 1
- [ ] Hierarchy changes from the school applied in the admin data
- [ ] All earlier tests still pass

## Won't have (this release)

- CF-35 Parent accounts
- CF-36 SMS notifications
- CF-37 Multi-school tenancy
- CF-38 Bangla interface
