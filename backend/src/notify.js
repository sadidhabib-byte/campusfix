// In-app notifications (PB-10): one row per person per hand-off, read through /api/notifications.
import { prisma } from './db.js';

export async function notify(userIds, issueId, message, at = new Date()) {
  const ids = [...new Set(userIds.flat().filter(Boolean))];
  if (!ids.length) return;
  await prisma.notification.createMany({ data: ids.map((userId) => ({ userId, issueId, message, createdAt: at })) });
}

export async function departmentStaffIds(departmentId) {
  if (!departmentId) return [];
  const staff = await prisma.user.findMany({ where: { departmentId, role: 'DEPT_STAFF', isActive: true }, select: { id: true } });
  return staff.map((u) => u.id);
}

export async function principalIds() {
  return (await prisma.user.findMany({ where: { role: 'PRINCIPAL', isActive: true }, select: { id: true } })).map((u) => u.id);
}
