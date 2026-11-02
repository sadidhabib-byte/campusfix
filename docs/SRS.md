# CampusFix: Software Requirements Specification (Sprint 1 draft)

CSE327 Software Engineering · Syed Ashfaq Shafin (2312845042) · Sadid Mehal Habib (2312064042) · Tawsif Ahmed (2231200043)

Pilot partner: **Al Sharif International School, Mirpur 10, Dhaka**.

## 1. Purpose

CampusFix collects issue reports from students and teachers. Each report passes through two intermediaries
(Class Teacher, then Section Coordinator) to the department that solves it. If any level misses its deadline,
the issue moves up the hierarchy automatically.

## 2. Users and roles

| Role | Level | What they do |
| --- | --- | --- |
| Student | Reporter | Reports issues, tracks them, upvotes existing issues |
| Teacher | Reporter, and L1 for their own classroom | Verifies issues from their class and forwards them, or rejects them |
| Section Coordinator | L2 | Approves forwarded issues and assigns a department |
| Department Staff | L3 | Works on assigned issues and resolves them with a proof photo |
| Principal | Oversight | Receives escalations from L3 and sees every overdue issue |
| Admin | — | Manages users, structure, deadlines and moderation |

## 3. Routing and escalation rules

1. A new issue goes to the **Class Teacher** of the reporter's classroom (L1). For an issue in a shared space
   (lab, library, canteen), L1 is the reporter's own class teacher. When a teacher reports an issue, they have
   verified it already, so it starts at L2.
2. L1 forwards the issue to the **Section Coordinator** of that classroom's section (L2), or rejects it with a reason.
3. L2 assigns the issue to a **department** (L3). The AI-suggested category pre-selects the department.
4. L3 moves the issue to In progress, then Resolved (a proof photo is optional).
5. **Deadline per level** = `SlaPolicy.hoursPerLevel` for the issue's priority: Urgent 2 h, Normal 24 h,
   Low 72 h. The clock restarts whenever the issue enters a new level.
6. At 75% of the deadline, the current owner gets a reminder.
7. **When a deadline passes:**
   - at L1, the issue is auto-forwarded to L2;
   - at L2, it is auto-assigned to the AI-suggested department and the Principal is alerted;
   - at L3, it is escalated to the Principal, who can reassign it or push the department.
8. Every hand-off and escalation is written to the issue timeline with a timestamp. A system action has no actor.
9. **Demo mode** (`SLA_TIME_SCALE=60`) makes 1 hour of deadline pass in 1 minute.

## 4. Functional requirements

| ID | Requirement | Sprint |
| --- | --- | --- |
| FR-01 | The system shall allow registered students and teachers to submit issue reports. | 2 |
| FR-02 | The system shall allow users to attach images and location information. | 2 |
| FR-03 | The system shall automatically suggest a category and priority for submitted reports. | 2–3 |
| FR-04 | The system shall identify potentially similar existing reports before creating a duplicate. | 3 |
| FR-05 | The system shall allow users to support/upvote existing issues. | 3 |
| FR-06 | The system shall allow authorized staff to update report status. | 4 |
| FR-07 | The system shall notify users when the status of their reports changes. | 4 |
| FR-08 | The system shall route every report through L1 Class Teacher and L2 Section Coordinator before assigning it to an L3 department. | 4 |
| FR-09 | The system shall move an issue to the next level when the current owner misses the deadline set by its priority. | 5 |
| FR-10 | The system shall log every hand-off and escalation and give the Principal a dashboard of overdue issues. | 5 |

## 5. Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-01 Performance | Common pages respond within 3 s under normal load (50 concurrent users). |
| NFR-02 Security | Passwords are hashed with bcrypt; protected endpoints need a JWT and the right role. |
| NFR-03 Reliability | Reports are never hard-deleted except by an authorized admin action; moderation hides them instead. |
| NFR-04 Usability | Every screen works on mobile (360 px) and desktop (1440 px) browsers. |
| NFR-05 Deadline accuracy | Escalations happen within 1 minute of the deadline, and survive a server restart because the deadline is stored in the database. |

## 6. User stories

- **Student, report an issue**: as a student, I want to report a problem in my classroom so that it reaches the
  person who can fix it. *AC: title + description required · room selectable · code CF-xxxx created · issue
  appears in my Class Teacher's queue.*
- **Class Teacher, verify**: as a class teacher, I want to verify issues from my class so that only genuine
  issues go further. *AC: I see only my classroom's issues · forward or reject with a reason · the timer is
  visible.*
- **Coordinator, assign**: as a section coordinator, I want to assign verified issues to a department so that
  the right team acts. *AC: the AI-suggested department is pre-selected · assignment is logged.*
- **Department, resolve**: as maintenance staff, I want to update and resolve assigned issues so that the
  reporter knows it is fixed. *AC: status editable · proof photo optional · reporter notified.*
- **Principal, oversee**: as the principal, I want to see issues that missed their deadline so that nothing is
  ignored. *AC: overdue list across levels · escalation history · can reassign.*
- **Student, track**: as a student, I want to follow my issue through each level. *AC: current level and status
  visible · every change timestamped · notification on each change.*
- **Admin, moderate**: as an admin, I want flagged reports reviewed by a person. *AC: AI only flags · an admin
  approves, hides or removes.*

## 7. Out of scope (course MVP)

Multi-school tenancy, parent accounts, SMS, payment, native mobile apps.
