// PB-12 Admin basics: deadline hours, adding users, deactivating them and resetting passwords. PB-15: moderation review.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from './db.js';
import { requireAuth, requireRole } from './auth.js';
import { httpError } from './errors.js';
import { OPEN, clearSlaCache } from './workflow.js';
import { notify } from './notify.js';

const ROLES = ['STUDENT', 'TEACHER', 'COORDINATOR', 'DEPT_STAFF', 'PRINCIPAL', 'ADMIN'];
const MIN_PASSWORD = 6;

export const admin = Router();
admin.use(requireAuth, requireRole('ADMIN'));

const userRow = (u) => ({
  id: u.id,
  loginId: u.loginId,
  name: u.name,
  role: u.role,
  isActive: u.isActive,
  place: u.classroom?.name ?? u.teaches?.[0]?.name ?? u.coordinates?.[0]?.name ?? u.department?.name ?? null,
});
const USER_INCLUDE = {
  classroom: { select: { name: true } },
  teaches: { select: { name: true } },
  coordinates: { select: { name: true } },
  department: { select: { name: true } },
};

// Class 5, 6 … 10 in number order, not text order (where "10" comes before "5")
const byClassName = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true });

// Everything the admin forms need
admin.get('/structure', async (req, res) => {
  const [classrooms, sections, departments, users, sla] = await Promise.all([
    prisma.classroom.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    prisma.section.findMany({ orderBy: { id: 'asc' }, select: { id: true, name: true } }),
    prisma.department.findMany({ orderBy: { id: 'asc' }, select: { id: true, name: true } }),
    prisma.user.findMany({ orderBy: [{ role: 'asc' }, { loginId: 'asc' }], include: USER_INCLUDE }),
    prisma.slaPolicy.findMany(),
  ]);
  classrooms.sort(byClassName);
  res.json({
    classrooms, sections, departments,
    users: users.map(userRow),
    deadlines: Object.fromEntries(sla.map((p) => [p.priority, p.hoursPerLevel])),
  });
});

// New deadlines apply from the next time an issue enters a level
admin.put('/deadlines', async (req, res) => {
  const updates = Object.entries(req.body ?? {}).filter(([p]) => ['URGENT', 'NORMAL', 'LOW'].includes(p));
  if (!updates.length) throw httpError(400, 'Send hours for URGENT, NORMAL or LOW.');
  for (const [priority, value] of updates) {
    const hours = Number(value);
    if (!(hours >= 0.25 && hours <= 168)) throw httpError(400, 'Hours must be between 0.25 and 168.');
    await prisma.slaPolicy.update({ where: { priority }, data: { hoursPerLevel: hours } });
  }
  clearSlaCache();
  res.json(Object.fromEntries((await prisma.slaPolicy.findMany()).map((p) => [p.priority, p.hoursPerLevel])));
});

admin.post('/users', async (req, res) => {
  const { loginId, name, role, password, classroomId, sectionId, departmentId } = req.body ?? {};
  const id = String(loginId ?? '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(id)) throw httpError(400, 'Login ID: 3–40 letters, numbers, dots or dashes.');
  if (!name?.trim()) throw httpError(400, 'Name is required.');
  if (!ROLES.includes(role)) throw httpError(400, 'Choose a role.');
  if (String(password ?? '').length < MIN_PASSWORD) throw httpError(400, `Password must be at least ${MIN_PASSWORD} characters.`);
  if (role === 'STUDENT' && !classroomId) throw httpError(400, 'A student needs a class.');
  if (role === 'DEPT_STAFF' && !departmentId) throw httpError(400, 'Department staff need a department.');
  if (await prisma.user.findUnique({ where: { loginId: id } })) throw httpError(409, `Login ID ${id} is already taken.`);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        loginId: id, name: name.trim(), role, passwordHash: await bcrypt.hash(String(password), 10),
        classroomId: role === 'STUDENT' ? Number(classroomId) : null,
        departmentId: role === 'DEPT_STAFF' ? Number(departmentId) : null,
      },
    });
    // A new class teacher or coordinator takes over that class or section (L1 / L2)
    if (role === 'TEACHER' && classroomId) await tx.classroom.update({ where: { id: Number(classroomId) }, data: { classTeacherId: created.id } });
    if (role === 'COORDINATOR' && sectionId) await tx.section.update({ where: { id: Number(sectionId) }, data: { coordinatorId: created.id } });
    return tx.user.findUnique({ where: { id: created.id }, include: USER_INCLUDE });
  });
  res.status(201).json(userRow(user));
});

// Deactivated users cannot log in; their reports and history stay (NFR-03)
admin.patch('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (typeof req.body?.isActive !== 'boolean') throw httpError(400, 'Send isActive: true or false.');
  if (id === req.user.id && !req.body.isActive) throw httpError(400, 'You cannot deactivate your own account.');
  const user = await prisma.user.update({ where: { id }, data: { isActive: req.body.isActive }, include: USER_INCLUDE }).catch(() => null);
  if (!user) throw httpError(404, 'User not found.');
  res.json(userRow(user));
});

admin.post('/users/:id/password', async (req, res) => {
  const password = String(req.body?.password ?? '');
  if (password.length < MIN_PASSWORD) throw httpError(400, `Password must be at least ${MIN_PASSWORD} characters.`);
  const user = await prisma.user
    .update({ where: { id: Number(req.params.id) }, data: { passwordHash: await bcrypt.hash(password, 10) }, include: USER_INCLUDE })
    .catch(() => null);
  if (!user) throw httpError(404, 'User not found.');
  res.json(userRow(user));
});

// PB-15: reports the AI check flagged as spam or abuse. The AI only flags; an admin approves or hides (NFR-03).
const flagRow = (f) => ({
  id: f.id,
  reason: f.reason,
  score: f.score,
  createdAt: f.createdAt,
  decision: f.decision,
  reviewedAt: f.reviewedAt,
  reviewer: f.reviewer?.name ?? null,
  issue: {
    code: f.issue.code, title: f.issue.title, description: f.issue.description,
    reporter: f.issue.reporter.name, status: f.issue.status, hidden: f.issue.isHidden,
  },
});
const FLAG_INCLUDE = {
  reviewer: { select: { name: true } },
  issue: { select: { code: true, title: true, description: true, status: true, isHidden: true, reporter: { select: { name: true } } } },
};

admin.get('/moderation', async (req, res) => {
  const [pending, reviewed] = await Promise.all([
    prisma.moderationFlag.findMany({ where: { decision: null }, orderBy: { createdAt: 'asc' }, include: FLAG_INCLUDE }),
    prisma.moderationFlag.findMany({ where: { decision: { not: null } }, orderBy: { reviewedAt: 'desc' }, take: 20, include: FLAG_INCLUDE }),
  ]);
  res.json({ pending: pending.map(flagRow), reviewed: reviewed.map(flagRow) });
});

// APPROVED keeps the report as it is. HIDDEN soft-deletes it: it leaves every list and queue, and an open issue
// is closed as rejected so it no longer escalates. Nothing is hard-deleted.
admin.post('/moderation/:id', async (req, res) => {
  const { decision } = req.body ?? {};
  if (!['APPROVED', 'HIDDEN'].includes(decision)) throw httpError(400, 'Decision must be APPROVED or HIDDEN.');
  const flag = await prisma.moderationFlag.findUnique({ where: { id: Number(req.params.id) }, include: { issue: true } });
  if (!flag) throw httpError(404, 'Flag not found.');
  if (flag.decision) throw httpError(409, `This flag was already reviewed (${flag.decision}).`);
  const now = new Date();
  const { issue } = flag;

  await prisma.$transaction(async (tx) => {
    // Any other open flag on the same report gets the same decision
    await tx.moderationFlag.updateMany({
      where: { issueId: issue.id, decision: null },
      data: { decision, reviewerId: req.user.id, reviewedAt: now },
    });
    if (decision === 'HIDDEN') {
      const open = OPEN.includes(issue.status);
      await tx.issue.update({
        where: { id: issue.id },
        data: {
          isHidden: true,
          ...(open ? { status: 'REJECTED', dueAt: null } : {}),
          events: {
            create: {
              type: 'REJECTED', actorId: req.user.id, fromStatus: issue.status, toStatus: open ? 'REJECTED' : issue.status,
              note: `Hidden by an admin after moderation review: ${flag.reason}`, createdAt: now,
            },
          },
        },
      });
    }
  });
  if (decision === 'HIDDEN') {
    await notify([issue.reporterId], issue.id, `${issue.code} was removed by an admin because it broke the reporting rules`, now);
  }
  const updated = await prisma.moderationFlag.findUnique({ where: { id: flag.id }, include: FLAG_INCLUDE });
  res.json(flagRow(updated));
});
