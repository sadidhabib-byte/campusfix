import { Router } from 'express';
import { prisma } from './db.js';
import { requireAuth, requireRole } from './auth.js';
import { httpError } from './errors.js';
import { createSampleIssues } from './demo.js';
import * as wf from './workflow.js';

export const api = Router();
api.use(requireAuth);

// Lists the report form and the coordinator's department picker need
api.get('/meta', async (req, res) => {
  const [locations, categories, departments, sla] = await Promise.all([
    prisma.location.findMany({ orderBy: { id: 'asc' }, select: { id: true, room: true, classroom: { select: { name: true } } } }),
    prisma.category.findMany({ orderBy: { id: 'asc' }, select: { id: true, name: true, departmentId: true } }),
    prisma.department.findMany({ orderBy: { id: 'asc' }, select: { id: true, name: true } }),
    prisma.slaPolicy.findMany(),
  ]);
  res.json({
    locations: locations.map((l) => ({ id: l.id, name: l.room, classroom: l.classroom?.name ?? null })),
    categories,
    departments,
    deadlines: Object.fromEntries(sla.map((p) => [p.priority, p.hoursPerLevel])),
  });
});

api.get('/issues', async (req, res) => {
  const issues = await prisma.issue.findMany({
    where: { reporterId: req.user.id, isHidden: false },
    include: wf.ISSUE_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
  res.json(issues.map((i) => wf.serialize(i, req.user)));
});

api.post('/issues', requireRole('STUDENT', 'TEACHER'), async (req, res) => {
  const body = { ...req.body };
  if (!body.categoryId) body.categoryId = (await prisma.category.findUnique({ where: { name: 'Other' } }))?.id;
  const issue = await wf.createIssue(req.user, body);
  res.status(201).json(wf.serialize(issue, req.user));
});

api.get('/queue', async (req, res) => {
  res.json((await wf.queueFor(req.user)).map((i) => wf.serialize(i, req.user)));
});

api.get('/issues/:code', async (req, res) => {
  const issue = await prisma.issue.findUnique({ where: { code: req.params.code }, include: wf.ISSUE_INCLUDE });
  if (!issue || issue.isHidden) throw httpError(404, `Issue ${req.params.code} not found.`);
  res.json(wf.serialize(issue, req.user));
});

const act = (fn) => async (req, res) => res.json(wf.serialize(await fn(req.params.code, req.user, req.body ?? {}), req.user));
api.post('/issues/:code/forward', act(wf.forward));
api.post('/issues/:code/assign', act(wf.assign));
api.post('/issues/:code/start', act((code, user) => wf.start(code, user)));
api.post('/issues/:code/resolve', act(wf.resolve));
api.post('/issues/:code/reject', act(wf.reject));

// Demo controls for presenting the pilot: only mounted when DEMO_MODE=1
export const demo = Router();
demo.use(requireAuth);

// Pretend time passed: move every open deadline back, then run the escalation check
demo.post('/advance', async (req, res) => {
  const hours = Math.min(Math.max(Number(req.body?.hours) || 1, 1), 72);
  const shift = hours * 3600 * 1000;
  const open = await prisma.issue.findMany({ where: { dueAt: { not: null } }, select: { id: true, dueAt: true, levelEnteredAt: true } });
  for (const i of open) {
    await prisma.issue.update({
      where: { id: i.id },
      data: { dueAt: new Date(i.dueAt.getTime() - shift), levelEnteredAt: new Date(i.levelEnteredAt.getTime() - shift) },
    });
  }
  const escalated = await wf.escalateOverdue();
  res.json({ hours, escalated });
});

demo.post('/reset', async (req, res) => {
  await prisma.issue.deleteMany();
  await prisma.$executeRawUnsafe('ALTER SEQUENCE "Issue_id_seq" RESTART WITH 1');
  await createSampleIssues();
  res.json({ ok: true });
});

