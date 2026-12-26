// Backups (backup.js) against the seeded test database: a backup restores every row, new rows after a restore get
// fresh ids, old backups are pruned, and a recent backup is not repeated.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Prisma } from '@prisma/client';

const { prisma } = await import('../src/db.js');
const { backupIfDue, listBackups, restoreBackup, writeBackup } = await import('../src/backup.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusfix-backup-test-'));

after(async () => {
  fs.rmSync(dir, { recursive: true, force: true });
  await prisma.$disconnect();
});

const counts = async () => {
  const out = {};
  for (const m of Prisma.dmmf.datamodel.models) out[m.name] = await prisma[m.name[0].toLowerCase() + m.name.slice(1)].count();
  return out;
};

test('a backup restores every row, and new rows after it get fresh ids', async () => {
  const before = await counts();
  const issue = await prisma.issue.findFirst({ orderBy: { id: 'asc' }, include: { events: true } });
  const file = await writeBackup(dir, 30);

  // Data that arrives after the backup disappears when the backup is restored
  const user = await prisma.user.findFirst();
  await prisma.notification.create({ data: { userId: user.id, message: 'written after the backup' } });
  await prisma.issue.update({ where: { id: issue.id }, data: { title: 'changed after the backup' } });

  const { counts: restored } = await restoreBackup(file);
  assert.deepEqual(await counts(), before);
  assert.deepEqual(restored, before);
  const again = await prisma.issue.findUnique({ where: { id: issue.id }, include: { events: true } });
  assert.equal(again.title, issue.title);
  assert.equal(again.createdAt.getTime(), issue.createdAt.getTime(), 'dates survive the round trip');
  assert.equal(again.events.length, issue.events.length);

  // The id counter moved past the restored rows
  const fresh = await prisma.notification.create({ data: { userId: user.id, message: 'after restore' } });
  const maxBefore = (await prisma.notification.aggregate({ _max: { id: true }, where: { id: { not: fresh.id } } }))._max.id ?? 0;
  assert.ok(fresh.id > maxBefore);
  await prisma.notification.delete({ where: { id: fresh.id } });
});

test('only the newest backups are kept, and a recent one is not repeated', async () => {
  const sub = path.join(dir, 'keep');
  const day = 24 * 60 * 60 * 1000;
  for (let i = 4; i >= 0; i--) {
    const at = new Date(Date.now() - i * day - 60_000);
    const file = await writeBackup(sub, 3, at);
    fs.utimesSync(file, at, at);
  }
  assert.equal(listBackups(sub).length, 3);
  assert.equal(await backupIfDue(sub), null, 'the newest backup is a minute old: no new one');
  const newest = listBackups(sub)[0].file;
  const old = new Date(Date.now() - 25 * 60 * 60 * 1000);
  fs.utimesSync(newest, old, old);
  assert.ok(await backupIfDue(sub), 'a day later: a new backup');
  assert.equal(listBackups(sub).length, 4, 'the daily backup keeps BACKUP_KEEP (30), not the 3 used above');
});
