// PostgreSQL 17 that lives in this folder (data/), for Windows PCs without a database install.
//   node db.mjs start    create the database on first use, then start the server (no-op if it is running)
//   node db.mjs stop     stop the server
//   node db.mjs status   exit code 0 if running
// It listens on localhost only. The login matches backend/.env.example: postgres / campusfix_dev, database campusfix.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initdb, pg_ctl as pgCtl, postgres } from '@embedded-postgres/windows-x64';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(here, 'data');
const LOG = path.join(here, 'postgres.log');
const PORT = process.env.PGPORT || '5432';
const USER = 'postgres';
const PASSWORD = 'campusfix_dev';
const DATABASE = 'campusfix';

const run = (exe, args, opts = {}) => spawnSync(exe, args, { encoding: 'utf8', windowsHide: true, ...opts });
const isRunning = () => run(pgCtl, ['status', '-D', DATA]).status === 0;

function init() {
  if (fs.existsSync(path.join(DATA, 'PG_VERSION'))) return;
  console.log('Creating the CampusFix database (first run only)...');
  const pwfile = path.join(os.tmpdir(), `campusfix-pw-${process.pid}`);
  fs.writeFileSync(pwfile, PASSWORD);
  try {
    const r = run(initdb, ['-D', DATA, '-U', USER, `--pwfile=${pwfile}`, '-A', 'scram-sha-256', '-E', 'UTF8', '--no-locale']);
    if (r.status !== 0) throw new Error(`initdb failed:\n${r.stdout}\n${r.stderr}`);
  } finally {
    fs.rmSync(pwfile, { force: true });
  }
  // Create the campusfix database with the server in single-user mode, so no client program is needed
  const single = run(postgres, ['--single', '-D', DATA, 'postgres'], { input: `CREATE DATABASE ${DATABASE};\n` });
  if (single.status !== 0) throw new Error(`Creating the database failed:\n${single.stdout}\n${single.stderr}`);
}

function start() {
  init();
  if (isRunning()) return console.log('Database already running.');
  // stdio 'ignore': the server would inherit captured pipes and keep this call waiting forever. It logs to LOG.
  const r = run(pgCtl, ['start', '-w', '-t', '60', '-D', DATA, '-l', LOG, '-o', `-p ${PORT} -c listen_addresses=localhost`], { stdio: 'ignore' });
  if (r.status !== 0) {
    const tail = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').slice(-15).join('\n') : '';
    throw new Error(`The database did not start. Is another PostgreSQL already using port ${PORT}?\n${tail}`);
  }
  console.log(`Database running on localhost:${PORT}.`);
}

function stop() {
  if (!isRunning()) return console.log('Database is not running.');
  run(pgCtl, ['stop', '-w', '-D', DATA, '-m', 'fast']);
  console.log('Database stopped.');
}

const command = process.argv[2];
try {
  if (command === 'start') start();
  else if (command === 'stop') stop();
  else if (command === 'status') {
    const up = isRunning();
    console.log(up ? 'Database running.' : 'Database not running.');
    process.exitCode = up ? 0 : 3;
  } else {
    console.log('Usage: node db.mjs start | stop | status');
    process.exitCode = 1;
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
