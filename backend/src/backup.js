// Daily backups of the whole database, for a school PC with no IT staff.
//   backupIfDue()   called by the server's job loop: writes a backup when the newest one is a day old, keeps the last 30
//   writeBackup()   one backup now (npm run backup)
//   restoreBackup() replaces every table with a backup's rows (npm run restore -- <file>)
// A backup is one gzipped JSON file with every row of every table, read through Prisma while CampusFix keeps running,
// so it needs no PostgreSQL tools (the bundled database has no pg_dump). New tables are included automatically.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Prisma } from '@prisma/client';
import { prisma } from './db.js';
import { config } from './config.js';

const FORMAT = 'campusfix-backup';
const DAY = 24 * 60 * 60 * 1000;
const NAME = /^campusfix-\d{4}-\d{2}-\d{2}_\d{4}\.json\.gz$/;

const models = () => Prisma.dmmf.datamodel.models;
const delegate = (model) => prisma[model.name[0].toLowerCase() + model.name.slice(1)];
const table = (model) => `"${model.dbName ?? model.name}"`;
const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;

// Backups in dir, newest first
export function listBackups(dir = config.backupDir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => NAME.test(f))
    .map((f) => ({ file: path.join(dir, f), time: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.time - a.time);
}

// Writes one backup and deletes all but the newest `keep`; returns its path
export async function writeBackup(dir = config.backupDir, keep = config.backupKeep, now = new Date()) {
  const tables = {};
  for (const model of models()) tables[model.name] = await delegate(model).findMany();
  const data = { format: FORMAT, version: 1, createdAt: now.toISOString(), tables };
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `campusfix-${stamp(now)}.json.gz`);
  // Written under a temporary name first, so a power cut never leaves a half-written backup that looks complete
  fs.writeFileSync(`${file}.tmp`, zlib.gzipSync(JSON.stringify(data)));
  fs.renameSync(`${file}.tmp`, file);
  for (const old of listBackups(dir).slice(keep)) fs.rmSync(old.file, { force: true });
  return file;
}

// A backup if the newest is older than a day (or there is none); returns its path, or null
export async function backupIfDue(dir = config.backupDir, now = new Date()) {
  const newest = listBackups(dir)[0];
  if (newest && now.getTime() - newest.time < DAY) return null;
  return writeBackup(dir, config.backupKeep, now);
}

// Replaces all data with the backup's. Foreign keys are checked off for the copy (users and departments point at
// each other), then the id counters are moved past the restored rows so new reports get fresh numbers.
export async function restoreBackup(file) {
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
  if (data.format !== FORMAT) throw new Error(`${file} is not a CampusFix backup.`);
  const counts = {};
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET LOCAL session_replication_role = replica');
    for (const model of models()) await tx.$executeRawUnsafe(`DELETE FROM ${table(model)}`);
    for (const model of models()) {
      const rows = data.tables[model.name] ?? [];
      const txModel = tx[model.name[0].toLowerCase() + model.name.slice(1)];
      for (let i = 0; i < rows.length; i += 200) await txModel.createMany({ data: rows.slice(i, i + 200) });
      counts[model.name] = rows.length;
      const id = model.fields.find((f) => f.isId && f.type === 'Int' && f.default?.name === 'autoincrement');
      if (id) {
        await tx.$executeRawUnsafe(
          `SELECT setval(pg_get_serial_sequence('${table(model)}', '${id.name}'), COALESCE(MAX("${id.name}"), 1), MAX("${id.name}") IS NOT NULL) FROM ${table(model)}`,
        );
      }
    }
  }, { timeout: 10 * 60 * 1000 });
  return { createdAt: data.createdAt, counts };
}
