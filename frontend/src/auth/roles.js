// Mirrors the Role enum in backend/prisma/schema.prisma
export const ROLES = {
  STUDENT: 'STUDENT',
  TEACHER: 'TEACHER',
  COORDINATOR: 'COORDINATOR',
  DEPT_STAFF: 'DEPT_STAFF',
  PRINCIPAL: 'PRINCIPAL',
  ADMIN: 'ADMIN',
}

export const ROLE_LABELS = {
  STUDENT: 'Student',
  TEACHER: 'Class Teacher (L1)',
  COORDINATOR: 'Section Coordinator (L2)',
  DEPT_STAFF: 'Department Staff (L3)',
  PRINCIPAL: 'Principal',
  ADMIN: 'Admin',
}

export const CAN_REPORT = [ROLES.STUDENT, ROLES.TEACHER]
export const HAS_QUEUE = [ROLES.TEACHER, ROLES.COORDINATOR, ROLES.DEPT_STAFF]

// Where each role lands after login
export const HOME_BY_ROLE = {
  STUDENT: '/my-issues',
  TEACHER: '/queue',
  COORDINATOR: '/queue',
  DEPT_STAFF: '/queue',
  PRINCIPAL: '/oversight',
  ADMIN: '/admin',
}
