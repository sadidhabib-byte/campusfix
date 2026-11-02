# CampusFix UX: pages and flow

Login sends each role to its own home page. Every queue and list opens the same issue page. The notification bell is on every page.

```mermaid
flowchart LR
  login[1 Login] -->|Student, Teacher| my[3 My issues]
  my <--> report[2 Report an issue]
  login -->|Class Teacher| l1[5 L1 queue]
  login -->|Coordinator| l2[6 L2 queue]
  login -->|Department staff| l3[7 L3 queue]
  login -->|Principal| ov[8 Oversight]
  login -->|Admin| admin[9 Admin]
  report --> detail[4 Issue detail]
  my --> detail
  l1 --> detail
  l2 --> detail
  l3 --> detail
  ov --> detail
  timer((Escalation timer)) -.moves overdue issues.-> l2 & l3 & ov
```

## 1. Login

**Who:** All roles  
**Purpose:** Sign in with a school ID and password. Each role lands on its own home page.  
**Actions:** Enter ID + password; Generic error on a wrong login  
**Stories:** CF-08, CF-03

## 2. Report an issue

**Who:** Student, Teacher  
**Purpose:** Describe the problem, pick the room and add photos. The AI pre-fills category and priority and shows similar open issues before submit.  
**Actions:** Support an existing issue instead; Submit anyway  
**Stories:** CF-09, CF-10, CF-13, CF-14

## 3. My issues

**Who:** Student, Teacher  
**Purpose:** Every issue I reported, with its code, current level, status and priority.  
**Actions:** Open an issue; Start a new report  
**Stories:** CF-11, CF-16

## 4. Issue detail

**Who:** Everyone involved  
**Purpose:** Photos, details and the timestamped timeline of every hand-off and escalation. Buttons depend on the viewer's role.  
**Actions:** Upvote; Act on the issue (staff)  
**Stories:** CF-21, CF-16, CF-20

## 5. L1 queue

**Who:** Class Teacher  
**Purpose:** Issues from my class waiting for verification, sorted by time left before escalation.  
**Actions:** Forward to coordinator (adjust priority); Reject with a reason  
**Stories:** CF-18

## 6. L2 queue

**Who:** Section Coordinator  
**Purpose:** Verified issues from my section. The AI-suggested department is pre-selected.  
**Actions:** Assign department; Reject with a reason  
**Stories:** CF-19

## 7. L3 queue

**Who:** Department staff  
**Purpose:** Issues assigned to my department, with their deadlines.  
**Actions:** Start work (In progress); Resolve with a proof photo  
**Stories:** CF-20

## 8. Oversight

**Who:** Principal  
**Purpose:** Overdue and escalated issues across the school, and who missed which deadline.  
**Actions:** Reassign a department; Open the timeline  
**Stories:** CF-24, CF-25

## 9. Admin

**Who:** Admin  
**Purpose:** Users and school structure, deadlines per priority, the moderation queue and analytics.  
**Actions:** Manage users and structure; Review flagged reports  
**Stories:** CF-26, CF-27, CF-28, CF-29
