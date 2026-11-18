// Sample data for the clickable draft. Mirrors backend/prisma/seed.js; every person is a placeholder.

export const DEMO_PASSWORD = 'campusfix123'

export const USERS = [
  { loginId: 's-7-b-1', name: 'Student 1, Class 7-B', role: 'STUDENT', classroom: '7-B' },
  { loginId: 's-6-a-1', name: 'Student 1, Class 6-A', role: 'STUDENT', classroom: '6-A' },
  { loginId: 'teacher-7-b', name: 'Class Teacher 7-B', role: 'TEACHER', classroom: '7-B' },
  { loginId: 'teacher-6-a', name: 'Class Teacher 6-A', role: 'TEACHER', classroom: '6-A' },
  { loginId: 'coord-middle', name: 'Middle Section Coordinator', role: 'COORDINATOR', section: 'Middle' },
  { loginId: 'staff-maint', name: 'Maintenance Staff', role: 'DEPT_STAFF', department: 'Maintenance' },
  { loginId: 'staff-it', name: 'IT Staff', role: 'DEPT_STAFF', department: 'IT' },
  { loginId: 'principal', name: 'Principal', role: 'PRINCIPAL' },
  { loginId: 'admin', name: 'System Admin', role: 'ADMIN' },
]

export const SECTION_OF = { '3-A': 'Junior', '4-A': 'Junior', '6-A': 'Middle', '7-B': 'Middle', '9-A': 'Senior', '10-A': 'Senior' }

export const LOCATIONS = [
  ...Object.keys(SECTION_OF).map((c) => `Class ${c}`),
  'Computer Lab', 'Science Lab', 'Library', 'Canteen', 'Playground', 'Washroom (Ground Floor)', 'School bus',
]

export const DEPARTMENTS = ['Maintenance', 'IT', 'Admin & Accounts']

export const DEPARTMENT_OF = {
  Electrical: 'Maintenance',
  'Plumbing & Water': 'Maintenance',
  'Furniture & Building': 'Maintenance',
  Cleanliness: 'Maintenance',
  'IT & Wi-Fi': 'IT',
  'Projector & Lab Equipment': 'IT',
  Transport: 'Admin & Accounts',
  'Fees & Administration': 'Admin & Accounts',
  Other: 'Admin & Accounts',
}
export const CATEGORIES = Object.keys(DEPARTMENT_OF)

export const DEFAULT_DEADLINE_HOURS = { URGENT: 2, NORMAL: 24, LOW: 72 }

const H = 3600 * 1000

// Issues already in the system when the demo starts. Times are relative to "now".
export function initialIssues(now) {
  const ev = (type, minsAgo, actor, extra = {}) => ({ type, at: now - minsAgo * 60 * 1000, actor, ...extra })
  return [
    {
      code: 'CF-0001', title: 'Projector in Class 7-B shows no picture', description: 'The projector turns on but the screen stays blue.',
      location: 'Class 7-B', classroom: '7-B', reporter: 's-7-b-1', category: 'Projector & Lab Equipment', priority: 'NORMAL',
      status: 'IN_PROGRESS', level: 'L3_DEPARTMENT', department: 'IT', levelEnteredAt: now - 5 * H, dueAt: now + 19 * H,
      events: [
        ev('CREATED', 26 * 60, 'Student 1, Class 7-B'), ev('FORWARDED', 22 * 60, 'Class Teacher 7-B'),
        ev('ASSIGNED', 5 * 60, 'Middle Section Coordinator', { note: 'Assigned to IT' }), ev('IN_PROGRESS', 3 * 60, 'IT Staff'),
      ],
      upvoters: ['s-6-a-1'],
    },
    {
      code: 'CF-0002', title: 'Class 7-B was not cleaned this morning', description: 'Paper and dust all over the floor.',
      location: 'Class 7-B', classroom: '7-B', reporter: 's-7-b-1', category: 'Cleanliness', priority: 'NORMAL',
      status: 'SUBMITTED', level: 'L1_CLASS_TEACHER', levelEnteredAt: now - 4 * H, dueAt: now + 20 * H,
      events: [ev('CREATED', 4 * 60, 'Student 1, Class 7-B')], upvoters: [],
    },
    {
      code: 'CF-0003', title: 'Wi-Fi is not working in the Computer Lab', description: 'No device can connect since Sunday.',
      location: 'Computer Lab', classroom: '6-A', reporter: 'teacher-6-a', category: 'IT & Wi-Fi', priority: 'NORMAL',
      status: 'FORWARDED', level: 'L2_COORDINATOR', levelEnteredAt: now - 19 * H, dueAt: now + 5 * H,
      events: [ev('CREATED', 19 * 60, 'Class Teacher 6-A', { note: 'Reported by a teacher, so it starts at L2' })],
      upvoters: ['s-6-a-1', 's-7-b-1'],
    },
    {
      code: 'CF-0004', title: 'Water leaking from the ceiling of Class 6-A', description: 'Water drips onto the desks near the window.',
      location: 'Class 6-A', classroom: '6-A', reporter: 's-6-a-1', category: 'Plumbing & Water', priority: 'URGENT',
      status: 'ASSIGNED', level: 'L3_DEPARTMENT', department: 'Maintenance', levelEnteredAt: now - 1.5 * H, dueAt: now + 0.5 * H,
      events: [
        ev('CREATED', 150, 'Student 1, Class 6-A'), ev('FORWARDED', 130, 'Class Teacher 6-A'),
        ev('ASSIGNED', 90, 'Middle Section Coordinator', { note: 'Assigned to Maintenance' }),
      ],
      upvoters: [],
    },
    {
      code: 'CF-0005', title: 'Bench in Class 7-B has a sharp nail', description: 'Third row bench, a nail sticks out.',
      location: 'Class 7-B', classroom: '7-B', reporter: 's-7-b-1', category: 'Furniture & Building', priority: 'URGENT',
      status: 'RESOLVED', level: 'L3_DEPARTMENT', department: 'Maintenance', levelEnteredAt: now - 30 * H, dueAt: null,
      resolvedAt: now - 28.5 * H,
      events: [
        ev('CREATED', 32 * 60, 'Student 1, Class 7-B'), ev('FORWARDED', 31.5 * 60, 'Class Teacher 7-B'),
        ev('ASSIGNED', 30 * 60, 'Middle Section Coordinator', { note: 'Assigned to Maintenance' }),
        ev('RESOLVED', 28.5 * 60, 'Maintenance Staff', { note: 'Nail removed and bench sanded' }),
      ],
      upvoters: [],
    },
    {
      code: 'CF-0006', title: 'School bus on the Mirpur 11 route came very late', description: 'Bus arrived 40 minutes late two days in a row.',
      location: 'School bus', classroom: '6-A', reporter: 's-6-a-1', category: 'Transport', priority: 'NORMAL',
      status: 'FORWARDED', level: 'L2_COORDINATOR', levelEnteredAt: now - 2 * H, dueAt: now + 22 * H,
      events: [ev('CREATED', 10 * 60, 'Student 1, Class 6-A'), ev('FORWARDED', 2 * 60, 'Class Teacher 6-A')],
      upvoters: [],
    },
    {
      code: 'CF-0007', title: 'test test asdf', description: 'asdf asdf',
      location: 'Class 7-B', classroom: '7-B', reporter: 's-7-b-1', category: 'Other', priority: 'LOW',
      status: 'SUBMITTED', level: 'L1_CLASS_TEACHER', levelEnteredAt: now - 1 * H, dueAt: now + 71 * H,
      events: [ev('CREATED', 60, 'Student 1, Class 7-B')], upvoters: [],
      flag: 'Looks like spam or a test message',
    },
  ].map((i) => ({ photos: [], escalations: 0, hidden: false, createdAt: i.events[0].at, ...i }))
}
