import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { prisma } from './db.js';
import { httpError } from './errors.js';

const TOKEN_HOURS = 8;

// Fields the frontend needs to show who is logged in and which queue they own
const USER_SELECT = {
  id: true,
  loginId: true,
  name: true,
  role: true,
  classroom: { select: { name: true, section: { select: { name: true } } } },
  department: { select: { name: true } },
  coordinates: { select: { name: true } },
  teaches: { select: { name: true, section: { select: { name: true } } } },
};

export const publicUser = (u) => ({
  id: u.id,
  loginId: u.loginId,
  name: u.name,
  role: u.role,
  // a student's own class, or the class a teacher is responsible for (L1)
  classroom: u.classroom?.name ?? u.teaches?.[0]?.name ?? null,
  section: u.coordinates?.[0]?.name ?? u.classroom?.section?.name ?? u.teaches?.[0]?.section?.name ?? null,
  department: u.department?.name ?? null,
});

export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) throw httpError(401, 'Please log in.');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw httpError(401, 'Your session has expired. Please log in again.');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { ...USER_SELECT, isActive: true } });
  if (!user?.isActive) throw httpError(401, 'Please log in.');
  req.user = user;
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, 'You do not have access to this.');
  next();
};

export const authRouter = Router();

// FR-01, NFR-02: one generic error for a wrong ID or password
authRouter.post('/login', async (req, res) => {
  const { loginId = '', password = '' } = req.body ?? {};
  const user = await prisma.user.findUnique({
    where: { loginId: String(loginId).trim().toLowerCase() },
    select: { ...USER_SELECT, isActive: true, passwordHash: true },
  });
  const ok = user?.isActive && (await bcrypt.compare(String(password), user.passwordHash));
  if (!ok) throw httpError(401, 'Wrong ID or password.');
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: `${TOKEN_HOURS}h` });
  res.json({ token, user: publicUser(user) });
});

// Quick-login list for testing (SHOW_LOGINS=1 or DEMO_MODE=1): IDs and roles only, never passwords
authRouter.get('/logins', async (req, res) => {
  if (!config.showLogins) throw httpError(404, 'Not found.');
  const users = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: [{ role: 'asc' }, { loginId: 'asc' }],
    select: { loginId: true, role: true },
  });
  res.json(users);
});

authRouter.get('/me', requireAuth, (req, res) => res.json(publicUser(req.user)));
