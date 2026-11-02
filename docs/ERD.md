# CampusFix ERD (Sprint 1)

Source of truth: [backend/prisma/schema.prisma](../backend/prisma/schema.prisma). GitHub renders this diagram.

```mermaid
erDiagram
    SECTION ||--o{ CLASSROOM : contains
    USER |o--o{ SECTION : "coordinates (L2)"
    USER |o--o{ CLASSROOM : "class teacher (L1)"
    CLASSROOM |o--o{ USER : "students"
    DEPARTMENT ||--o{ CATEGORY : "default route"
    USER |o--o{ DEPARTMENT : "heads"
    DEPARTMENT |o--o{ USER : "staff (L3)"
    CLASSROOM |o--o{ LOCATION : has
    USER ||--o{ ISSUE : reports
    USER |o--o{ ISSUE : "current assignee"
    CLASSROOM |o--o{ ISSUE : "decides L1"
    LOCATION |o--o{ ISSUE : at
    CATEGORY |o--o{ ISSUE : "category / AI category"
    DEPARTMENT |o--o{ ISSUE : "assigned (L3)"
    SLA_POLICY ||..o{ ISSUE : "sets dueAt by priority"
    ISSUE ||--o{ ISSUE_IMAGE : has
    ISSUE ||--o{ ISSUE_EVENT : "timeline"
    USER |o--o{ ISSUE_EVENT : "actor (null = system)"
    ISSUE ||--o{ UPVOTE : receives
    USER ||--o{ UPVOTE : gives
    ISSUE ||--o{ MODERATION_FLAG : flagged
    USER ||--o{ NOTIFICATION : receives

    ISSUE {
        int id PK
        string code UK "CF-0001"
        string title
        string description
        enum priority "URGENT | NORMAL | LOW"
        enum status "SUBMITTED | FORWARDED | ASSIGNED | IN_PROGRESS | RESOLVED | REJECTED"
        enum currentLevel "L1_CLASS_TEACHER | L2_COORDINATOR | L3_DEPARTMENT | PRINCIPAL"
        datetime levelEnteredAt
        datetime dueAt "deadline at the current level"
        int escalationCount
        float_array embedding "384-d, MiniLM"
    }
    SLA_POLICY {
        enum priority PK
        float hoursPerLevel "2 / 24 / 72"
        int reminderPct "75"
    }
    ISSUE_EVENT {
        int id PK
        enum type "CREATED | FORWARDED | ASSIGNED | ESCALATED | ..."
        enum fromLevel
        enum toLevel
        datetime createdAt
    }
```

**How escalation uses the schema.** A job runs every minute and selects open issues where `dueAt < now()`
(indexed). For each one it moves `currentLevel` up (see SRS §3), resets `levelEnteredAt` and `dueAt`,
increments `escalationCount`, and writes an `ESCALATED` event with no actor. Because the deadline lives in the
database, an escalation that falls due during a server restart still fires (NFR-05).
