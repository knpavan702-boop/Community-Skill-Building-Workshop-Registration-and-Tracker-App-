import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from './db.ts';

export type UserRole = 'admin' | 'trainer' | 'participant';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  trainerId?: number | null;
  participantId?: number | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, hexHash] = storedHash.split(':');
  if (!salt || !hexHash) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyEnvAdminPasscode(inputPasscode: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured) {
    return false;
  }
  const a = Buffer.from(inputPasscode);
  const b = Buffer.from(configured);
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function signToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

export function loadUserProfile(userId: number): AuthUser | null {
  const row = db
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(userId) as { id: number; name: string; email: string; role: UserRole } | undefined;

  if (!row) {
    return null;
  }

  let trainerId: number | null = null;
  let participantId: number | null = null;

  if (row.role === 'trainer') {
    const t = db.prepare('SELECT id FROM trainers WHERE user_id = ?').get(row.id) as
      | { id: number }
      | undefined;
    trainerId = t ? t.id : null;
  } else if (row.role === 'participant') {
    const p = db.prepare('SELECT id FROM participants WHERE user_id = ?').get(row.id) as
      | { id: number }
      | undefined;
    participantId = p ? p.id : null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    trainerId,
    participantId,
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub?: number | string };
    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(401).json({ error: 'Invalid session token.' });
      return;
    }

    const user = loadUserProfile(userId);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired or is invalid. Please sign in again.' });
  }
}

export function getOptionalAuthUser(req: Request): AuthUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return null;
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub?: number | string };
    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }
    return loadUserProfile(userId);
  } catch {
    return null;
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'You do not have permission to perform this action.',
      });
      return;
    }
    next();
  };
}
