// Sample issues so the pilot demo starts with realistic queues. Used by the seed and by /api/demo/reset.
import { prisma } from './db.js';
import * as wf from './workflow.js';

const H = 3600 * 1000;

export async function createSampleIssues() {
  const user = async (loginId) => {
    const u = await prisma.user.findUnique({ where: { loginId }, include: { department: true } });
    return { id: u.id, role: u.role, department: u.department };
  };
  const loc = async (room) => (await prisma.location.findFirst({ where: { room } })).id;
  const cat = async (name) => (await prisma.category.findUnique({ where: { name } })).id;
  const dept = async (name) => (await prisma.department.findUnique({ where: { name } })).id;
  const ago = (h) => new Date(Date.now() - h * H);

  const [s7b, s6a, t7b, t6a, coord, maint, it] = await Promise.all(
    ['s-7-b-1', 's-6-a-1', 'teacher-7-b', 'teacher-6-a', 'coord-middle', 'staff-maint', 'staff-it'].map(user),
  );

  // CF-0001: waiting at L1 in Class 7-B
  await wf.createIssue(s7b, {
    title: 'Class 7-B was not cleaned this morning', description: 'Paper and dust all over the floor.',
    locationId: await loc('Class 7-B'), categoryId: await cat('Cleanliness'), priority: 'NORMAL',
  }, ago(4));

  // CF-0002: a teacher's report, so it waits at L2
  await wf.createIssue(t6a, {
    title: 'Wi-Fi is not working in the Computer Lab', description: 'No device can connect since Sunday.',
    locationId: await loc('Computer Lab'), categoryId: await cat('IT & Wi-Fi'), priority: 'NORMAL',
  }, ago(19));

  // CF-0003: urgent leak assigned to Maintenance, 30 min before its deadline
  const leak = await wf.createIssue(s6a, {
    title: 'Water leaking from the ceiling of Class 6-A', description: 'Water drips onto the desks near the window.',
    locationId: await loc('Class 6-A'), categoryId: await cat('Plumbing & Water'), priority: 'URGENT',
  }, ago(2.5));
  await wf.forward(leak.code, t6a, {}, ago(2.2));
  await wf.assign(leak.code, coord, { departmentId: await dept('Maintenance') }, ago(1.5));

  // CF-0004: projector being fixed by IT
  const proj = await wf.createIssue(s7b, {
    title: 'Projector in Class 7-B shows no picture', description: 'The projector turns on but the screen stays blue.',
    locationId: await loc('Class 7-B'), categoryId: await cat('Projector & Lab Equipment'), priority: 'NORMAL',
  }, ago(26));
  await wf.forward(proj.code, t7b, {}, ago(22));
  await wf.assign(proj.code, coord, { departmentId: await dept('IT') }, ago(5));
  await wf.start(proj.code, it, ago(3));

  // CF-0005: already resolved
  const bench = await wf.createIssue(s7b, {
    title: 'Bench in Class 7-B has a sharp nail', description: 'Third row bench, a nail sticks out.',
    locationId: await loc('Class 7-B'), categoryId: await cat('Furniture & Building'), priority: 'URGENT',
  }, ago(32));
  await wf.forward(bench.code, t7b, {}, ago(31.5));
  await wf.assign(bench.code, coord, { departmentId: await dept('Maintenance') }, ago(30));
  await wf.start(bench.code, maint, ago(29));
  await wf.resolve(bench.code, maint, { note: 'Nail removed and bench sanded' }, ago(28.5));
}
