// One database backup now, into BACKUP_DIR (default: the backups folder next to backend).
// Usage: npm run backup        (or "Backup CampusFix now.bat" in the repo folder)
import { config } from '../src/config.js';
import { writeBackup } from '../src/backup.js';
import { prisma } from '../src/db.js';

try {
  console.log(`Backup saved: ${await writeBackup(config.backupDir === 'off' ? undefined : config.backupDir)}`);
} finally {
  await prisma.$disconnect();
}
