// Routing (FR-08), deadline reminders and deadline escalation (FR-09) for issues.
// Reporter → L1 Class Teacher → L2 Section Coordinator → L3 Department; a missed deadline moves the issue up,
// and an L3 miss goes to the Principal.
import { prisma } from './db.js';
import { httpError } from './errors.js';
import { departmentStaffIds, notify, principalIds } from './notify.js';
import { analyzeIssue } from './analysis.js';

const HOUR = 3600 * 1000;
export const OPEN = ['SUBMITTED', 'FORWARDED', 'ASSIGNED', 'IN_PROGRESS'];

let slaCache = null;
async function slaPolicy(priority) {
  slaCache ??= Object.fromEntries((await prisma.slaPolicy.findMany()).map((p) => [p.priority, p]));
  return slaCache[priority];
}
const slaHours = async (priority) => (await slaPolicy(priority)).hoursPerLevel;
export const clearSlaCache = () => (slaCache = null);

// Who owns an issue at a level: the people told about reminders and escalations
async function levelOwners(issue, level, departmentId) {
  switch (level) {
    case 'L1_CLASS_TEACHER':
      return [issue.classroom?.classTeacherId];
    case 'L2_COORDINATOR':
      return [issue.classroom?.section?.coordinatorId];
    case 'L3_DEPARTMENT':
      return departmentStaffIds(departmentId);
    case 'PRINCIPAL':
      return principalIds();
    default:
      return [];
  }
}

const shortTime = (ms) => (ms < HOUR ? `${Math.max(1, Math.round(ms / 60000))} min` : `${Math.round((ms / HOUR) * 10) / 10} h`);

const dueFrom = async (start, priority) => new Date(start.getTime() + (await slaHours(priority)) * HOUR);

// Everything a viewer needs about an issue, including what they may do next
export const ISSUE_INCLUDE = {
  reporter: { select: { name: true } },
  location: true,
  category: { select: { name: true, departmentId: true } },
  aiCategory: { select: { name: true } },
  department: { select: { id: true, name: true } },
  classroom: { select: { name: true, classTeacherId: true, section: { select: { coordinatorId: true } } } },
  images: { select: { url: true, isProof: true }, orderBy: { id: 'asc' } },
  events: { include: { actor: { select: { name: true } } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
  upvotes: { select: { userId: true } },
};

export function allowedActions(issue, user) {
  if (!OPEN.includes(issue.status)) return [];
  switch (issue.currentLevel) {
    case 'L1_CLASS_TEACHER':
      return user.id === issue.classroom?.classTeacherId ? ['forward', 'reject'] : [];
    case 'L2_COORDINATOR':
      return user.id === issue.classroom?.section?.coordinatorId ? ['assign', 'reject'] : [];
    case 'L3_DEPARTMENT':
      if (user.role !== 'DEPT_STAFF' || user.department?.name !== issue.department?.name) return [];
      return issue.status === 'ASSIGNED' ? ['start'] : ['resolve'];
    case 'PRINCIPAL':
      return user.role === 'PRINCIPAL' ? ['assign'] : [];
    default:
      return [];
  }
}

export function serialize(issue, user) {
  return {
    code: issue.code,
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
    status: issue.status,
    level: issue.currentLevel,
    location: issue.location ? `${issue.location.room}` : null,
    classroom: issue.classroom?.name ?? null,
    category: issue.category?.name ?? null,
    // What the AI model suggested when the issue was reported (null if the AI service was unavailable)
    ai: issue.aiCategory || issue.aiPriority
      ? { category: issue.aiCategory?.name ?? null, priority: issue.aiPriority, confidence: issue.aiConfidence }
      : null,
    suggestedDepartmentId: issue.category?.departmentId ?? null,
    department: issue.department?.name ?? null,
    reporter: issue.reporter?.name,
    supporters: issue.upvotes?.length ?? 0,
    supportedByMe: issue.upvotes?.some((u) => u.userId === user.id) ?? false,
    mine: issue.reporterId === user.id,
    escalations: issue.escalationCount,
    levelEnteredAt: issue.levelEnteredAt,
    dueAt: issue.dueAt,
    createdAt: issue.createdAt,
    resolvedAt: issue.resolvedAt,
    photos: issue.images?.filter((i) => !i.isProof).map((i) => i.url) ?? [],
    proofPhotos: issue.images?.filter((i) => i.isProof).map((i) => i.url) ?? [], // added by L3 when resolving
    events: issue.events?.map((e) => ({
      type: e.type, at: e.createdAt, actor: e.actor?.name ?? 'System', note: e.note, fromLevel: e.fromLevel, toLevel: e.toLevel,
    })) ?? [],
    actions: allowedActions(issue, user),
  };
}

async function load(code) {
  const issue = await prisma.issue.findUnique({ where: { code }, include: ISSUE_INCLUDE });
  if (!issue) throw httpError(404, `Issue ${code} not found.`);
  return issue;
}

// Photos arrive as data URLs (the app shrinks them to about 200-400 KB). Only real images are stored, so nothing
// else can end up in an <img src> on another person's screen.
const MAX_PHOTO_CHARS = 8 * 1024 * 1024;
function checkPhoto(photo) {
  if (typeof photo !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)) {
    throw httpError(400, 'Photos must be JPG, PNG or WebP images.');
  }
  if (photo.length > MAX_PHOTO_CHARS) throw httpError(400, 'A photo is too large. Please take it again.');
}

function need(issue, user, action) {
  if (!allowedActions(issue, user).includes(action)) throw httpError(409, 'This action is not allowed at the issue’s current stage.');
}

// FR-01, FR-02: a student's report starts at L1; a teacher has already verified it, so theirs starts at L2.
export async function createIssue(user, { title, description, locationId, categoryId, priority = 'NORMAL', photos = [] }, now = new Date()) {
  if (!title?.trim() || !description?.trim()) throw httpError(400, 'Title and description are required.');
  if (!['URGENT', 'NORMAL', 'LOW'].includes(priority)) throw httpError(400, 'Unknown priority.');
  if (!Array.isArray(photos) || photos.length > 3) throw httpError(400, 'You can attach up to 3 photos.');
  photos.forEach(checkPhoto);
  const me = await prisma.user.findUnique({
    where: { id: user.id },
    include: { classroom: { include: { section: true } }, teaches: { include: { section: true } } },
  });
  const classroom = me.classroom ?? me.teaches[0];
  if (!classroom) throw httpError(400, 'Only students and class teachers can report issues.');
  const byTeacher = user.role === 'TEACHER';
  const level = byTeacher ? 'L2_COORDINATOR' : 'L1_CLASS_TEACHER';

  const created = await prisma.$transaction(async (tx) => {
    const issue = await tx.issue.create({
      data: {
        code: `TMP-${now.getTime()}-${user.id}`,
        title: title.trim(),
        description: description.trim(),
        priority,
        status: byTeacher ? 'FORWARDED' : 'SUBMITTED',
        currentLevel: level,
        currentAssigneeId: byTeacher ? classroom.section.coordinatorId : classroom.classTeacherId,
        reporterId: user.id,
        classroomId: classroom.id,
        locationId: locationId ? Number(locationId) : null,
        categoryId: categoryId ? Number(categoryId) : null,
        levelEnteredAt: now,
        dueAt: await dueFrom(now, priority),
        createdAt: now,
        images: { create: photos.map((url) => ({ url })) },
        events: {
          create: {
            type: 'CREATED', actorId: user.id, toLevel: level, createdAt: now,
            note: byTeacher ? 'Reported by a teacher, so it starts at L2' : null,
          },
        },
      },
    });
    return tx.issue.update({ where: { id: issue.id }, data: { code: `CF-${String(issue.id).padStart(4, '0')}` } });
  });
  await notify([created.currentAssigneeId], created.id, `New issue ${created.code} in your queue: ${created.title}`, now);
  // Record the AI's category, priority, embedding and moderation check. Never blocks or fails the report.
  await analyzeIssue(created).catch((err) => console.error(`AI analysis of ${created.code} failed`, err));
  return load(created.code);
}

export async function forward(code, user, { priority, note } = {}, now = new Date()) {
  const issue = await load(code);
  need(issue, user, 'forward');
  const newPriority = ['URGENT', 'NORMAL', 'LOW'].includes(priority) ? priority : issue.priority;
  const events = [];
  if (newPriority !== issue.priority) {
    events.push({ type: 'PRIORITY_CHANGED', actorId: user.id, note: `${issue.priority} → ${newPriority}`, createdAt: now });
  }
  events.push({ type: 'FORWARDED', actorId: user.id, fromLevel: 'L1_CLASS_TEACHER', toLevel: 'L2_COORDINATOR', note, createdAt: now });
  await prisma.issue.update({
    where: { code },
    data: {
      priority: newPriority, status: 'FORWARDED', currentLevel: 'L2_COORDINATOR',
      currentAssigneeId: issue.classroom.section.coordinatorId, levelEnteredAt: now, dueAt: await dueFrom(now, newPriority),
      reminderSentAt: null,
      events: { create: events },
    },
  });
  await notify([issue.reporterId], issue.id, `${code} was verified by your class teacher and sent to the coordinator`, now);
  await notify([issue.classroom.section.coordinatorId], issue.id, `New issue ${code} in your queue: ${issue.title}`, now);
  return load(code);
}

// L2 assigns a department; the Principal uses the same action to reassign an escalated issue.
export async function assign(code, user, { departmentId }, now = new Date()) {
  const issue = await load(code);
  need(issue, user, 'assign');
  const department = await prisma.department.findUnique({ where: { id: Number(departmentId) } });
  if (!department) throw httpError(400, 'Choose a department.');
  await prisma.issue.update({
    where: { code },
    data: {
      departmentId: department.id, currentAssigneeId: department.headId, status: 'ASSIGNED', currentLevel: 'L3_DEPARTMENT',
      levelEnteredAt: now, dueAt: await dueFrom(now, issue.priority), reminderSentAt: null,
      events: {
        create: {
          type: 'ASSIGNED', actorId: user.id, fromLevel: issue.currentLevel, toLevel: 'L3_DEPARTMENT', createdAt: now,
          note: `${issue.currentLevel === 'PRINCIPAL' ? 'Reassigned' : 'Assigned'} to ${department.name}`,
        },
      },
    },
  });
  const how = issue.currentLevel === 'PRINCIPAL' ? 'reassigned by the Principal' : 'assigned';
  await notify([issue.reporterId], issue.id, `${code} was ${how} to ${department.name}`, now);
  await notify(await departmentStaffIds(department.id), issue.id, `New job ${code} for ${department.name}: ${issue.title}`, now);
  return load(code);
}

export async function start(code, user, now = new Date()) {
  const issue = await load(code);
  need(issue, user, 'start');
  await prisma.issue.update({
    where: { code },
    data: {
      status: 'IN_PROGRESS',
      events: { create: { type: 'STATUS_CHANGED', actorId: user.id, toLevel: 'L3_DEPARTMENT', createdAt: now } },
    },
  });
  await notify([issue.reporterId], issue.id, `Work started on ${code}`, now);
  return load(code);
}

export async function resolve(code, user, { note, proof } = {}, now = new Date()) {
  const issue = await load(code);
  need(issue, user, 'resolve');
  if (proof) checkPhoto(proof);
  await prisma.issue.update({
    where: { code },
    data: {
      status: 'RESOLVED', resolvedAt: now, dueAt: null,
      images: proof ? { create: { url: proof, isProof: true } } : undefined,
      events: { create: { type: 'RESOLVED', actorId: user.id, note: note || (proof ? 'Proof photo attached' : null), createdAt: now } },
    },
  });
  await notify([issue.reporterId], issue.id, `${code} is resolved${note ? `: ${note}` : ''}`, now);
  return load(code);
}

export async function reject(code, user, { reason }, now = new Date()) {
  const issue = await load(code);
  need(issue, user, 'reject');
  if (!reason?.trim()) throw httpError(400, 'Give a reason for rejecting.');
  await prisma.issue.update({
    where: { code },
    data: {
      status: 'REJECTED', dueAt: null,
      events: { create: { type: 'REJECTED', actorId: user.id, note: reason.trim(), createdAt: now } },
    },
  });
  await notify([issue.reporterId], issue.id, `${code} was rejected: ${reason.trim()}`, now);
  return load(code);
}

// FR-09: move every overdue open issue up one level, repeating if a long gap passed several deadlines.
// Deadlines live in the database, so a restart never loses an escalation (NFR-05).
export async function escalateOverdue(now = new Date()) {
  const overdue = await prisma.issue.findMany({
    where: { status: { in: OPEN }, isHidden: false, dueAt: { lte: now } },
    include: { classroom: { include: { section: true } }, category: true, department: true },
  });
  const principal = await prisma.user.findFirst({ where: { role: 'PRINCIPAL', isActive: true } });
  let moved = 0;
  for (const issue of overdue) {
    let { currentLevel: level, dueAt, departmentId } = issue;
    let status = issue.status;
    let assignee = issue.currentAssigneeId;
    const events = [];
    const hours = await slaHours(issue.priority);
    const missedLevel = level;
    while (dueAt && dueAt <= now) {
      const at = dueAt;
      let next;
      let note;
      if (level === 'L1_CLASS_TEACHER') {
        next = 'L2_COORDINATOR';
        status = 'FORWARDED';
        assignee = issue.classroom.section.coordinatorId;
        note = `Class Teacher missed the ${hours} h deadline; sent to the Section Coordinator`;
      } else if (level === 'L2_COORDINATOR') {
        next = 'L3_DEPARTMENT';
        status = 'ASSIGNED';
        departmentId = issue.category?.departmentId ?? departmentId;
        assignee = null;
        note = `Coordinator missed the ${hours} h deadline; auto-assigned to the suggested department`;
      } else {
        next = 'PRINCIPAL';
        assignee = principal?.id ?? null;
        note = `Department missed the ${hours} h deadline; escalated to the Principal`;
      }
      events.push({ type: 'ESCALATED', fromLevel: level, toLevel: next, note, createdAt: at });
      level = next;
      dueAt = next === 'PRINCIPAL' ? null : new Date(at.getTime() + hours * HOUR);
    }
    await prisma.issue.update({
      where: { id: issue.id },
      data: {
        currentLevel: level, status, dueAt, departmentId, currentAssigneeId: assignee,
        levelEnteredAt: events.at(-1).createdAt, escalationCount: { increment: events.length },
        reminderSentAt: null, // the new owner gets their own reminder
        events: { create: events },
      },
    });
    const at = events.at(-1).createdAt;
    const missedBy = await levelOwners(issue, missedLevel, issue.departmentId);
    const newOwners = await levelOwners(issue, level, departmentId);
    await notify(missedBy, issue.id, `You missed the ${hours} h deadline on ${issue.code}; it moved up a level`, at);
    await notify(newOwners, issue.id, `${issue.code} was escalated to you: ${issue.title}`, at);
    await notify([issue.reporterId], issue.id, `${issue.code} moved up a level after a missed deadline`, at);
    moved += 1;
  }
  return moved;
}

// SRS 3.6: once an issue has used reminderPct (75%) of its time at a level, remind its current owners, once per level.
// reminderSentAt is cleared whenever the issue changes level (forward, assign, escalate).
export async function sendReminders(now = new Date()) {
  const open = await prisma.issue.findMany({
    where: { status: { in: OPEN }, isHidden: false, reminderSentAt: null, dueAt: { gt: now } },
    include: { classroom: { include: { section: true } } },
  });
  let sent = 0;
  for (const issue of open) {
    const { reminderPct } = await slaPolicy(issue.priority);
    const total = issue.dueAt - issue.levelEnteredAt;
    if (now - issue.levelEnteredAt < (reminderPct / 100) * total) continue;
    // Claim the reminder first, so two overlapping checks never send it twice
    const { count } = await prisma.issue.updateMany({ where: { id: issue.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (!count) continue;
    const left = shortTime(issue.dueAt - now);
    await prisma.issueEvent.create({
      data: {
        issueId: issue.id, type: 'REMINDER_SENT', fromLevel: issue.currentLevel, createdAt: now,
        note: `${reminderPct}% of the deadline used; ${left} left before it escalates`,
      },
    });
    await notify(await levelOwners(issue, issue.currentLevel, issue.departmentId), issue.id,
      `Reminder: ${issue.code} escalates in ${left} unless you act: ${issue.title}`, now);
    sent += 1;
  }
  return sent;
}

// Which issues wait in this user's queue, oldest deadline first
export async function queueFor(user) {
  const where = {
    TEACHER: { currentLevel: 'L1_CLASS_TEACHER', classroom: { classTeacherId: user.id } },
    COORDINATOR: { currentLevel: 'L2_COORDINATOR', classroom: { section: { coordinatorId: user.id } } },
    DEPT_STAFF: { currentLevel: 'L3_DEPARTMENT', department: { name: user.department?.name ?? '' } },
    PRINCIPAL: { currentLevel: 'PRINCIPAL' },
  }[user.role];
  if (!where) return [];
  return prisma.issue.findMany({
    where: { ...where, status: { in: OPEN }, isHidden: false },
    include: ISSUE_INCLUDE,
    orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
  });
}
