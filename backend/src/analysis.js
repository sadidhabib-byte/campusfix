// Stores what the AI service thinks of a new report (PB-08, PB-09, PB-15):
//   aiCategoryId / aiPriority / aiConfidence  the model's own suggestion, kept next to what the reporter chose
//   embedding                                 384 numbers that /issues/similar reuses instead of re-encoding the issue
//   ModerationFlag                            raised when the report looks like spam or abuse; an admin decides
// Every step is optional: if the AI service is down, the issue is simply left for backfillAnalysis() to retry.
import { prisma } from './db.js';
import { callAi, isBangla } from './ai.js';
import { notify } from './notify.js';

const PRIORITIES = ['URGENT', 'NORMAL', 'LOW'];

// Returns true if the AI service answered the classification
export async function analyzeIssue(issue) {
  const text = `${issue.title} ${issue.description}`.trim();
  const [cls, mod] = await Promise.all([callAi('/classify', { text, with_embedding: true }), callAi('/moderate', { text })]);

  if (cls) {
    // The English-only model's category for a Bangla report is a guess: keep only the embedding, so staff are not misled
    const guess = isBangla(text);
    const category = !guess && cls.category ? await prisma.category.findUnique({ where: { name: cls.category } }) : null;
    await prisma.issue.update({
      where: { id: issue.id },
      data: {
        aiCategoryId: category?.id ?? null,
        aiConfidence: !guess && typeof cls.confidence === 'number' ? cls.confidence : null,
        aiPriority: !guess && PRIORITIES.includes(cls.priority) ? cls.priority : null,
        embedding: Array.isArray(cls.embedding) ? cls.embedding : [],
      },
    });
  }

  // One open flag per issue is enough for the admin to review it
  if (mod?.flagged && !(await prisma.moderationFlag.findFirst({ where: { issueId: issue.id } }))) {
    const reason = (mod.reasons?.length ? mod.reasons.join('; ') : 'Flagged by the AI check').slice(0, 300);
    await prisma.moderationFlag.create({ data: { issueId: issue.id, reason, score: mod.score ?? null } });
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN', isActive: true }, select: { id: true } });
    await notify(admins.map((a) => a.id), issue.id, `${issue.code} was flagged for review: ${reason}`);
  }

  return Boolean(cls);
}

// Fills the AI fields of issues reported while the AI service was down or still loading.
// Stops at the first failure, so an offline AI service costs one request per check.
export async function backfillAnalysis(limit = 20) {
  const pending = await prisma.issue.findMany({
    // A list column left unset is NULL in PostgreSQL, which isEmpty does not match
    where: { isHidden: false, OR: [{ embedding: { equals: null } }, { embedding: { isEmpty: true } }] },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, code: true, title: true, description: true },
  });
  let filled = 0;
  for (const issue of pending) {
    if (!(await analyzeIssue(issue))) break;
    filled += 1;
  }
  return filled;
}
