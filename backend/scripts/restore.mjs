// Replaces ALL current data with a backup's. Usage: npm run restore -- <backup file>
// restore-campusfix.ps1 in the repo folder wraps this: it stops CampusFix, asks for confirmation and saves a
// backup of the current data first, so a restore can itself be undone.
import { restoreBackup } from '../src/backup.js';
import { prisma } from '../src/db.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run restore -- <backup file>');
  process.exit(1);
}
try {
  const { createdAt, counts } = await restoreBackup(file);
  console.log(`Restored the backup from ${createdAt}:`);
  for (const [name, n] of Object.entries(counts)) console.log(`  ${name}: ${n}`);
} finally {
  await prisma.$disconnect();
}
