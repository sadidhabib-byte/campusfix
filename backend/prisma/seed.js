// Demo data modelled on Al Sharif International School (Mirpur 10).
// All people are placeholders: replace with real staff during onboarding.
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createSampleIssues } from '../src/demo.js';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'campusfix123';

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = (loginId, name, role, extra = {}) =>
    prisma.user.upsert({
      where: { loginId },
      update: {},
      create: { loginId, name, role, passwordHash, ...extra },
    });

  // Deadlines per level, by priority (FR-09)
  for (const [priority, hoursPerLevel] of [['URGENT', 2], ['NORMAL', 24], ['LOW', 72]]) {
    await prisma.slaPolicy.upsert({
      where: { priority },
      update: { hoursPerLevel },
      create: { priority, hoursPerLevel },
    });
  }

  // Oversight
  await user('principal', 'Principal (demo)', 'PRINCIPAL', { email: 'principal@demo.campusfix' });
  await user('admin', 'System Admin (demo)', 'ADMIN', { email: 'admin@demo.campusfix' });

  // L3 departments, their heads and staff
  const departments = {};
  for (const [key, name] of [['maint', 'Maintenance'], ['it', 'IT'], ['admin', 'Admin & Accounts']]) {
    const head = await user(`head-${key}`, `Head of ${name} (demo)`, 'DEPT_STAFF');
    const dept = await prisma.department.upsert({
      where: { name },
      update: { headId: head.id },
      create: { name, headId: head.id },
    });
    await prisma.user.update({ where: { id: head.id }, data: { departmentId: dept.id } });
    await user(`staff-${key}`, `${name} Staff (demo)`, 'DEPT_STAFF', { departmentId: dept.id });
    departments[key] = dept;
  }

  // Categories map to a default L3 department
  const categories = [
    ['Electrical', 'maint'], ['Plumbing & Water', 'maint'], ['Furniture & Building', 'maint'],
    ['Cleanliness', 'maint'], ['IT & Wi-Fi', 'it'], ['Projector & Lab Equipment', 'it'],
    ['Transport', 'admin'], ['Fees & Administration', 'admin'], ['Other', 'admin'],
  ];
  for (const [name, dept] of categories) {
    await prisma.category.upsert({
      where: { name },
      update: { departmentId: departments[dept].id },
      create: { name, departmentId: departments[dept].id },
    });
  }

  // L2 sections with coordinators, L1 classrooms with class teachers, and students.
  // Classes 5 to 10 only: Playgroup to Class 4 are too young to report issues themselves.
  const sections = [
    ['Primary', ['5-A']],
    ['Middle', ['6-A', '7-B', '8-A']],
    ['Senior', ['9-A', '10-A']],
  ];
  for (const [sectionName, rooms] of sections) {
    const coordinator = await user(`coord-${sectionName.toLowerCase()}`, `${sectionName} Section Coordinator (demo)`, 'COORDINATOR');
    const section = await prisma.section.upsert({
      where: { name: sectionName },
      update: { coordinatorId: coordinator.id },
      create: { name: sectionName, coordinatorId: coordinator.id },
    });
    for (const room of rooms) {
      const slug = room.toLowerCase();
      const teacher = await user(`teacher-${slug}`, `Class Teacher ${room} (demo)`, 'TEACHER');
      const classroom = await prisma.classroom.upsert({
        where: { name: room },
        update: { classTeacherId: teacher.id, sectionId: section.id },
        create: { name: room, sectionId: section.id, classTeacherId: teacher.id },
      });
      await prisma.location.upsert({
        where: { building_room: { building: 'Main Building', room: `Class ${room}` } },
        update: { classroomId: classroom.id },
        create: { building: 'Main Building', room: `Class ${room}`, classroomId: classroom.id },
      });
      for (const n of [1, 2]) {
        await user(`s-${slug}-${n}`, `Student ${n}, Class ${room} (demo)`, 'STUDENT', { classroomId: classroom.id });
      }
    }
  }

  // Shared spaces that are not a classroom
  for (const room of ['Computer Lab', 'Science Lab', 'Library', 'Canteen', 'Playground', 'Washroom (Ground Floor)']) {
    await prisma.location.upsert({
      where: { building_room: { building: 'Main Building', room } },
      update: {},
      create: { building: 'Main Building', room },
    });
  }

  if ((await prisma.issue.count()) === 0) await createSampleIssues();

  console.log(`Seeded. Every demo account uses the password "${DEMO_PASSWORD}".`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
