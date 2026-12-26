# CampusFix Product Backlog v2 (Update 2)

19 items · 72 points + 8 fix points (about 10% per sprint) = 80. MoSCoW: Must 30 pts (42%), Should 28 (39%), Could 14 (19%).

Replaces the 39-story backlog in [Product_Backlog.md](Product_Backlog.md). Technical work (repo, CI, tests, mobile layout) is part of the Definition of Done instead of separate items.

**Definition of Done:** acceptance criteria met · API and browser tests pass · works on a 360 px phone · merged after one review · checked by QA.

| Sprint | Dates | Theme | Points | Status |
| --- | --- | --- | --- | --- |
| 1 | 25–31 Oct | Foundations | 23 (old backlog) | Done |
| 2 | 1–7 Dec | The real core flow (all Must) | 32 | Done |
| 3 | 8–14 Dec | AI + notifications + oversight | 20 | Next |
| 4 | 15–21 Dec | Admin, deployment, school onboarding | 19 | Planned |
| 5 | 22–28 Dec | Could-haves, polish, final report | 9 | Planned |

## Must

### PB-01 Log in by role · 5 pts · Sprint 2 · Sadid Mehal Habib · Done

As a student / staff, I want to log in with my school ID and see only my own pages. (Replaces CF-08, CF-03.)

- [x] Passwords hashed (bcrypt)
- [x] One generic error for a wrong ID or password
- [x] Each role lands on its own page

### PB-02 Report an issue · 5 pts · Sprint 2 · Syed Ashfaq Shafin · Done

As a student, I want to report a problem with a room and photos. (Replaces CF-09, CF-10.)

- [x] Title + description required
- [x] Room and up to 3 photos
- [x] Code like CF-0006; a teacher's report starts at L2

### PB-03 Track my issues · 3 pts · Sprint 2 · Syed Ashfaq Shafin · Done

As a reporter, I want to see where each issue is and what happened to it. (Replaces CF-11, CF-21.)

- [x] Level, status and time left
- [x] Timeline with time and actor, incl. System

### PB-04 L1: verify & forward · 3 pts · Sprint 2 · Syed Ashfaq Shafin · Done

As a class teacher, I want to verify my class's issues before they go further. (Replaces CF-18.)

- [x] Only my class
- [x] Forward (may change priority) or reject with a reason

### PB-05 L2: assign department · 3 pts · Sprint 2 · Sadid Mehal Habib · Done

As a coordinator, I want to send each verified issue to the right department. (Replaces CF-19.)

- [x] Only my section
- [x] The category's department pre-selected
- [x] Reject with a reason

### PB-06 L3: work & resolve · 3 pts · Sprint 2 · Sadid Mehal Habib · Done

As a department staff, I want to start and resolve my department's jobs. (Replaces CF-20.)

- [x] Only my department
- [x] Start → Resolve with note / proof photo
- [x] Wrong-stage actions refused (409)

### PB-07 Deadline escalation · 8 pts · Sprint 2 · Sadid Mehal Habib · Done

As a principal, I want overdue issues to move up by themselves. (Replaces CF-24.)

- [x] 2 h / 24 h / 72 h by priority
- [x] L1 → L2 → department → Principal; checked every 30 s and on restart
- [x] Principal reassigns

## Should

### PB-08 AI category & priority · 5 pts · Sprint 3 · Tawsif Ahmed · Next

As a reporter, I want the form to suggest category and priority. (Replaces CF-12, CF-13, CF-15.)

- [ ] Real /classify from the AI service
- [ ] Editable; 3 s timeout, then the keyword fallback

### PB-09 AI duplicate check · 5 pts · Sprint 3 · Tawsif Ahmed · Next

As a reporter, I want to see similar open issues before I submit. (Replaces CF-14.)

- [ ] Same location, top 3 matches
- [ ] “Support this instead”
- [ ] Precision ≥ 0.80

### PB-10 Notifications · 3 pts · Sprint 3 · Tawsif Ahmed · Next

As a reporter, I want an alert whenever my issue changes. (Replaces CF-22.)

- [ ] Bell with unread count
- [ ] One per hand-off or escalation

### PB-11 Principal oversight · 5 pts · Sprint 3 · Syed Ashfaq Shafin · Next

As a principal, I want one page of overdue and escalated issues. (Replaces CF-25.)

- [ ] Counts per level
- [ ] Who missed which deadline
- [ ] Close-to-deadline list

### PB-12 Admin: users & deadlines · 5 pts · Sprint 4 · Sadid Mehal Habib · Planned

As a admin, I want to manage users, school structure and deadline hours. (Replaces CF-26, CF-27.)

- [ ] Create / deactivate users
- [ ] Set class teachers, coordinators
- [ ] Edit hours per priority

### PB-13 Deploy & onboard school · 5 pts · Sprint 4 · Tawsif Ahmed · Planned

As a school, I want CampusFix online with our real accounts. (Replaces CF-30, CF-31.)

- [ ] Vercel + Render
- [ ] Real users imported
- [ ] 30-min staff training

## Could

### PB-14 Support (upvote) an issue · 2 pts · Sprint 4 · Syed Ashfaq Shafin · Planned

As a student, I want to support an issue that affects me too. (Replaces CF-16.)

- [ ] One per user, undo allowed
- [ ] Count shown

### PB-15 AI moderation flag · 3 pts · Sprint 4 · Tawsif Ahmed · Done

As a admin, I want spam and abuse flagged for me to review. (Replaces CF-23, CF-28.)

- [x] AI flags only (rule-based check in the AI service, /moderate)
- [x] Admin approves or hides (Admin → Moderation)

### PB-16 Rate the fix · 2 pts · Sprint 4 · Syed Ashfaq Shafin · Planned

As a reporter, I want to rate how well my issue was fixed. (Replaces CF-39.)

- [ ] 1–5 stars after Resolved

### PB-17 Analytics & export · 3 pts · Sprint 5 · Tawsif Ahmed · Planned

As a principal, I want charts and a monthly report. (Replaces CF-29, CF-43.)

- [ ] By category and status
- [ ] Average time to resolve
- [ ] CSV / PDF

### PB-18 Room QR codes · 2 pts · Sprint 5 · Sadid Mehal Habib · Planned

As a student, I want to scan the classroom door to fill in the room. (Replaces CF-40.)

- [ ] One printable code per room

### PB-19 Email alerts · 2 pts · Sprint 5 · Sadid Mehal Habib · Planned

As a teacher, I want an email when an issue reaches my queue. (Replaces CF-42.)

- [ ] New item and escalation
- [ ] Can be turned off

### PB-20 English / Bangla interface · 3 pts · Sprint 4 · Done

As a student at a Bangla-medium school, I want to use CampusFix in Bangla. (Moved up from Won't, which listed it as CF-38, at the school's request.)

- [x] English / বাংলা switch in the header and on the login page, remembered on each device; phones set to Bangla start in Bangla
- [x] Every screen, status, notification, timeline note and error message in Bangla, with Bangla digits and dates
- [x] Room, category and department names translated; what people type is shown as written
- [x] Bangla reports skip the English-only AI model: keyword rules suggest the category, shared words find duplicates
- [x] `npm run i18n:check` lists any phrase without Bangla
- [ ] A Bangla-speaking teacher reviews the wording

## Won't (this release)

- Parent accounts
- SMS alerts
- Multi-school
- Open-issues feed
- Anonymous reports
