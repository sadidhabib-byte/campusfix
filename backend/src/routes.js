import { Router } from 'express';
import { prisma } from './db.js';
import { requireAuth, requireRole } from './auth.js';
import { httpError } from './errors.js';
import { createSampleIssues } from './demo.js';
import { DUPLICATE_THRESHOLD, callAi, isBangla, wordOverlap } from './ai.js';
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
    // Classrooms first in number order (Class 5 … Class 10), then shared rooms as created
    locations: locations
      .map((l) => ({ id: l.id, name: l.room, classroom: l.classroom?.name ?? null }))
      .sort((a, b) => (!a.classroom || !b.classroom
        ? Number(!a.classroom) - Number(!b.classroom)
        : a.classroom.localeCompare(b.classroom, 'en', { numeric: true }))),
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

// PB-14: support (upvote) an open issue instead of reporting it again; posting again removes the support
api.post('/issues/:code/support', requireRole('STUDENT', 'TEACHER'), async (req, res) => {
  const issue = await prisma.issue.findUnique({ where: { code: req.params.code } });
  if (!issue || issue.isHidden) throw httpError(404, `Issue ${req.params.code} not found.`);
  const key = { userId_issueId: { userId: req.user.id, issueId: issue.id } };
  if (await prisma.upvote.findUnique({ where: key })) await prisma.upvote.delete({ where: key });
  else await prisma.upvote.create({ data: { userId: req.user.id, issueId: issue.id } });
  const updated = await prisma.issue.findUnique({ where: { id: issue.id }, include: wf.ISSUE_INCLUDE });
  res.json(wf.serialize(updated, req.user));
});

// PB-08: category and priority from the AI model; { source: 'unavailable' } lets the form fall back to keywords,
// and { source: 'language' } says the report is in Bangla, which the English-only model cannot read
api.post('/ai/suggest', async (req, res) => {
  const text = `${req.body?.title ?? ''} ${req.body?.description ?? ''}`.trim();
  if (isBangla(text)) return res.json({ source: 'language' });
  const result = text.split(/\s+/).length >= 2 ? await callAi('/classify', { text }) : null;
  res.json(result ? { source: 'ai', ...result } : { source: 'unavailable' });
});

// PB-09: open issues at the same place, in the same category and priority, that read like this report
api.post('/issues/similar', async (req, res) => {
  const { title = '', description = '', locationId, categoryId, priority } = req.body ?? {};
  const text = `${title} ${description}`.trim();
  if (!locationId || text.split(/\s+/).length < 2) return res.json({ source: 'none', matches: [] });
  const candidates = await prisma.issue.findMany({
    where: {
      status: { in: wf.OPEN }, isHidden: false, locationId: Number(locationId),
      ...(categoryId ? { categoryId: Number(categoryId) } : {}), ...(priority ? { priority } : {}),
    },
    include: wf.ISSUE_INCLUDE,
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  // Stored embeddings save the AI service re-encoding every candidate; older issues without one send only their text.
  // Bangla reports (new or old) are compared by shared words, since the English-only model cannot tell them apart.
  const bangla = isBangla(text);
  const english = bangla ? [] : candidates.filter((c) => !isBangla(`${c.title} ${c.description}`));
  const ai = english.length
    ? await callAi('/similar', {
      text,
      candidates: english.map((c) => ({
        id: c.code, text: `${c.title} ${c.description}`, ...(c.embedding?.length ? { vector: c.embedding } : {}),
      })),
    })
    : null;
  const aiScores = ai ? Object.fromEntries(ai.matches.map((m) => [m.id, m.score])) : {};
  const scored = (c) => {
    const other = `${c.title} ${c.description}`;
    if (ai && c.code in aiScores) return { score: aiScores[c.code], passes: aiScores[c.code] >= DUPLICATE_THRESHOLD };
    const score = wordOverlap(text, other);
    return { score, passes: score >= 0.5 };
  };
  const matches = candidates
    .map((c) => ({ ...wf.serialize(c, req.user), ...scored(c) }))
    .filter((m) => m.passes)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ code, title, status, level, priority, supporters, supportedByMe, score }) => ({
      code, title, status, level, priority, supporters, supportedByMe, score,
    }));
  res.json({ source: ai ? 'ai' : bangla ? 'language' : 'keywords', matches });
});

// PB-10: my notifications, newest first
api.get('/notifications', async (req, res) => {
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { issue: { select: { code: true } } },
    }),
    prisma.notification.count({ where: { userId: req.user.id, readAt: null } }),
  ]);
  res.json({
    unread,
    items: items.map((n) => ({ id: n.id, message: n.message, code: n.issue?.code ?? null, at: n.createdAt, read: Boolean(n.readAt) })),
  });
});

api.post('/notifications/read', async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user.id, readAt: null }, data: { readAt: new Date() } });
  res.json({ ok: true });
});

// PB-11: one page for the Principal: open issues per level, missed deadlines, and what is about to be missed
const LEVEL_OWNER = { L1_CLASS_TEACHER: 'Class Teacher', L2_COORDINATOR: 'Section Coordinator', L3_DEPARTMENT: 'Department' };
api.get('/oversight', requireRole('PRINCIPAL', 'ADMIN'), async (req, res) => {
  const now = Date.now();
  const [open, escalations, resolved] = await Promise.all([
    prisma.issue.findMany({ where: { status: { in: wf.OPEN }, isHidden: false }, include: wf.ISSUE_INCLUDE }),
    prisma.issueEvent.findMany({
      where: { type: 'ESCALATED' },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        issue: {
          select: {
            code: true, title: true, priority: true,
            classroom: { select: { name: true, classTeacher: { select: { name: true } }, section: { select: { coordinator: { select: { name: true } } } } } },
            department: { select: { name: true } },
          },
        },
      },
    }),
    prisma.issue.findMany({ where: { status: 'RESOLVED', resolvedAt: { not: null } }, select: { createdAt: true, resolvedAt: true } }),
  ]);
  const whoMissed = (e) =>
    ({
      L1_CLASS_TEACHER: e.issue.classroom?.classTeacher?.name,
      L2_COORDINATOR: e.issue.classroom?.section?.coordinator?.name,
      L3_DEPARTMENT: e.issue.department?.name,
    })[e.fromLevel] ?? LEVEL_OWNER[e.fromLevel];
  const dueSoon = open
    .filter((i) => i.dueAt && i.dueAt.getTime() - now < 0.25 * (i.dueAt.getTime() - i.levelEnteredAt.getTime()))
    .sort((a, b) => a.dueAt - b.dueAt);
  const hours = resolved.map((i) => (i.resolvedAt - i.createdAt) / 3600000);
  res.json({
    openByLevel: Object.fromEntries(
      ['L1_CLASS_TEACHER', 'L2_COORDINATOR', 'L3_DEPARTMENT', 'PRINCIPAL'].map((l) => [l, open.filter((i) => i.currentLevel === l).length]),
    ),
    totals: {
      open: open.length,
      resolved: resolved.length,
      escalationsLast20: escalations.length,
      avgHoursToResolve: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null,
    },
    missed: escalations.map((e) => ({
      code: e.issue.code, title: e.issue.title, priority: e.issue.priority, at: e.createdAt,
      level: e.fromLevel, owner: LEVEL_OWNER[e.fromLevel], who: whoMissed(e), movedTo: e.toLevel,
    })),
    dueSoon: dueSoon.map((i) => wf.serialize(i, req.user)),
  });
});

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
  const reminders = await wf.sendReminders();
  res.json({ hours, escalated, reminders });
});

demo.post('/reset', async (req, res) => {
  await prisma.issue.deleteMany();
  await prisma.$executeRawUnsafe('ALTER SEQUENCE "Issue_id_seq" RESTART WITH 1');
  await createSampleIssues();
  res.json({ ok: true });
});

