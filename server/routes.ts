import express from 'express';
import type { Response } from 'express';
import {
  getOptionalAuthUser,
  hashPassword,
  loadUserProfile,
  requireAuth,
  requireRole,
  signToken,
  verifyEnvAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import { db } from './db.ts';

const VALID_CATEGORIES = new Set([
  'Tailoring',
  'Computer Usage',
  'First Aid',
  'Communication Skills',
  'Entrepreneurship',
  'Other',
]);

const VALID_WORKSHOP_STATUSES = new Set(['Active', 'Upcoming', 'Completed', 'Cancelled']);
const VALID_ATTENDANCE_STATUSES = new Set(['Present', 'Absent', 'Late']);

const CATEGORY_DEFAULT_IMAGES: Record<string, string> = {
  Tailoring: '/src/assets/images/workshop_tailoring_1797520971709.jpg',
  'Computer Usage': '/src/assets/images/workshop_computer_1797520971245.jpg',
  'First Aid': '/src/assets/images/workshop_first_aid_1797520972257.jpg',
  'Communication Skills': '/src/assets/images/workshop_communication_1797520972090.jpg',
  Entrepreneurship: '/src/assets/images/workshop_entrepreneurship_1797520972861.jpg',
  Other: '/src/assets/images/workshop_entrepreneurship_1797520972861.jpg',
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidDate(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

function cleanText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function calcAttendanceRate(present: number, late: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round(((present + late) / total) * 100);
}

function sendBadRequest(res: Response, message: string): void {
  res.status(400).json({ error: message });
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // ---------------- AUTH ROUTES ----------------

  router.get('/auth/status', (_req, res) => {
    const adminRow = db
      .prepare("SELECT id, email, password_hash FROM users WHERE role = 'admin' LIMIT 1")
      .get() as { id: number; email: string; password_hash: string } | undefined;

    const hasEnvAdminPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const adminClaimed = Boolean(adminRow && adminRow.password_hash.length > 0) || hasEnvAdminPasscode;

    const demoTrainer = db
      .prepare("SELECT email, password_hash FROM users WHERE email = 'meera.trainer@civiccraft.org'")
      .get() as { email: string; password_hash: string } | undefined;

    const demoParticipant = db
      .prepare("SELECT email, password_hash FROM users WHERE email = 'ananya.participant@civiccraft.org'")
      .get() as { email: string; password_hash: string } | undefined;

    res.json({
      adminClaimed,
      hasEnvAdminPasscode,
      adminEmail: adminRow?.email || 'admin@civiccraft.org',
      demoTrainerEmail: demoTrainer && demoTrainer.password_hash.length > 0 ? demoTrainer.email : null,
      demoParticipantEmail:
        demoParticipant && demoParticipant.password_hash.length > 0 ? demoParticipant.email : null,
    });
  });

  router.post('/auth/bootstrap-admin', (req, res) => {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      res.status(409).json({
        error: 'Administrator passcode is already configured via environment secrets.',
      });
      return;
    }

    const name = cleanText(req.body?.name, 80) || 'Community Admin';
    const email = cleanText(req.body?.email, 120).toLowerCase() || 'admin@civiccraft.org';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const initializeDemoLogins = Boolean(req.body?.initializeDemoLogins);

    if (!isValidEmail(email)) {
      sendBadRequest(res, 'Please enter a valid administrator email address.');
      return;
    }
    if (password.length < 8) {
      sendBadRequest(res, 'Password must be at least 8 characters long.');
      return;
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.exec('BEGIN IMMEDIATE;');
    try {
      const existingAdmin = db
        .prepare("SELECT id, password_hash FROM users WHERE role = 'admin' LIMIT 1")
        .get() as { id: number; password_hash: string } | undefined;

      if (existingAdmin && existingAdmin.password_hash.length > 0) {
        db.exec('ROLLBACK;');
        res.status(409).json({ error: 'Administrator account has already been claimed.' });
        return;
      }

      const duplicateEmail = db
        .prepare('SELECT id FROM users WHERE email = ?')
        .get(email) as { id: number } | undefined;

      if (duplicateEmail && (!existingAdmin || duplicateEmail.id !== existingAdmin.id)) {
        db.exec('ROLLBACK;');
        res.status(409).json({ error: 'That email is already used by another account.' });
        return;
      }

      let adminId: number;
      if (existingAdmin) {
        db.prepare('UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?').run(
          name,
          email,
          passwordHash,
          existingAdmin.id
        );
        adminId = existingAdmin.id;
      } else {
        const result = db
          .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(name, email, passwordHash, 'admin', now);
        adminId = Number(result.lastInsertRowid);
      }

      if (initializeDemoLogins) {
        const demoHash = hashPassword(password);
        db.prepare(
          "UPDATE users SET password_hash = ? WHERE email IN ('meera.trainer@civiccraft.org', 'ananya.participant@civiccraft.org') AND password_hash = ''"
        ).run(demoHash);
      }

      db.exec('COMMIT;');

      const user = loadUserProfile(adminId);
      if (!user) {
        res.status(500).json({ error: 'Failed to load administrator profile.' });
        return;
      }
      const token = signToken(user);
      res.status(201).json({ token, user });
    } catch (err) {
      db.exec('ROLLBACK;');
      console.error('Bootstrap admin error:', err);
      res.status(500).json({ error: 'Unable to initialize administrator account.' });
    }
  });

  router.post('/auth/login', (req, res) => {
    const email = cleanText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      sendBadRequest(res, 'Please enter both a valid email address and password.');
      return;
    }

    const envPasscodeSet = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );

    let row = db
      .prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?')
      .get(email) as
      | { id: number; name: string; email: string; password_hash: string; role: string }
      | undefined;

    // Allow env-configured ADMIN_PASSCODE to provision/sign-in admin@civiccraft.org directly
    if (!row && envPasscodeSet && email === 'admin@civiccraft.org') {
      if (!verifyEnvAdminPasscode(password)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const now = new Date().toISOString();
      const inserted = db
        .prepare("INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, '', 'admin', ?)")
        .run('Community Admin', email, now);
      row = {
        id: Number(inserted.lastInsertRowid),
        name: 'Community Admin',
        email,
        password_hash: '',
        role: 'admin',
      };
    }

    if (!row) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    let valid = false;
    if (row.role === 'admin' && envPasscodeSet) {
      valid = verifyEnvAdminPasscode(password);
    } else {
      valid = verifyPassword(password, row.password_hash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = loadUserProfile(row.id);
    if (!user) {
      res.status(401).json({ error: 'Account could not be loaded.' });
      return;
    }

    const token = signToken(user);
    res.json({ token, user });
  });

  router.post('/auth/register', (req, res) => {
    const name = cleanText(req.body?.name, 80);
    const email = cleanText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const phone = cleanText(req.body?.phone, 30);
    const neighborhood = cleanText(req.body?.neighborhood, 100);
    const skillInterest = cleanText(req.body?.skillInterest, 120);
    const emergencyContact = cleanText(req.body?.emergencyContact, 120);

    if (name.length < 2) {
      sendBadRequest(res, 'Full name must be at least 2 characters.');
      return;
    }
    if (!isValidEmail(email)) {
      sendBadRequest(res, 'Please provide a valid email address.');
      return;
    }
    if (password.length < 8) {
      sendBadRequest(res, 'Password must be at least 8 characters long.');
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.exec('BEGIN IMMEDIATE;');
    try {
      const userRes = db
        .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(name, email, passwordHash, 'participant', now);
      const userId = Number(userRes.lastInsertRowid);

      db.prepare(
        'INSERT INTO participants (user_id, phone, neighborhood, skill_interest, emergency_contact, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(userId, phone, neighborhood, skillInterest, emergencyContact, now);

      db.exec('COMMIT;');

      const user = loadUserProfile(userId);
      if (!user) {
        res.status(500).json({ error: 'Registration succeeded but profile could not be loaded.' });
        return;
      }
      const token = signToken(user);
      res.status(201).json({ token, user });
    } catch (err) {
      db.exec('ROLLBACK;');
      console.error('Register error:', err);
      res.status(500).json({ error: 'Could not complete registration.' });
    }
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    let profile: Record<string, unknown> | null = null;
    if (user.role === 'participant' && user.participantId) {
      profile =
        (db
          .prepare('SELECT phone, neighborhood, skill_interest AS skillInterest, emergency_contact AS emergencyContact FROM participants WHERE id = ?')
          .get(user.participantId) as Record<string, unknown> | undefined) ?? null;
    } else if (user.role === 'trainer' && user.trainerId) {
      profile =
        (db
          .prepare('SELECT specialty, bio, phone FROM trainers WHERE id = ?')
          .get(user.trainerId) as Record<string, unknown> | undefined) ?? null;
    }
    res.json({ user, profile });
  });

  router.put('/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const name = cleanText(req.body?.name, 80);
    if (name.length < 2) {
      sendBadRequest(res, 'Name must be at least 2 characters.');
      return;
    }

    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, user.id);

    if (user.role === 'participant' && user.participantId) {
      const phone = cleanText(req.body?.phone, 30);
      const neighborhood = cleanText(req.body?.neighborhood, 100);
      const skillInterest = cleanText(req.body?.skillInterest, 120);
      const emergencyContact = cleanText(req.body?.emergencyContact, 120);
      db.prepare(
        'UPDATE participants SET phone = ?, neighborhood = ?, skill_interest = ?, emergency_contact = ? WHERE id = ?'
      ).run(phone, neighborhood, skillInterest, emergencyContact, user.participantId);
    } else if (user.role === 'trainer' && user.trainerId) {
      const specialty = cleanText(req.body?.specialty, 120);
      const bio = cleanText(req.body?.bio, 400);
      const phone = cleanText(req.body?.phone, 30);
      db.prepare('UPDATE trainers SET specialty = ?, bio = ?, phone = ? WHERE id = ?').run(
        specialty || 'Community Trainer',
        bio,
        phone,
        user.trainerId
      );
    }

    const updated = loadUserProfile(user.id);
    res.json({ user: updated });
  });

  // ---------------- DASHBOARD STATS ----------------

  router.get('/dashboard/stats', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;

    if (user.role === 'participant') {
      const pId = user.participantId!;
      const regStats = db
        .prepare("SELECT COUNT(*) AS count FROM registrations WHERE participant_id = ? AND status = 'Confirmed'")
        .get(pId) as { count: number };

      const attStats = db
        .prepare(`
          SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS presentCount,
            SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS lateCount,
            SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absentCount
          FROM attendance
          WHERE participant_id = ?
        `)
        .get(pId) as {
          total: number;
          presentCount: number | null;
          lateCount: number | null;
          absentCount: number | null;
        };

      const total = attStats.total || 0;
      const present = attStats.presentCount || 0;
      const late = attStats.lateCount || 0;
      const absent = attStats.absentCount || 0;

      const upcomingWorkshops = db
        .prepare(`
          SELECT w.id, w.title, w.category, w.location, w.schedule_date AS scheduleDate,
                 w.start_time AS startTime, w.end_time AS endTime, w.status,
                 u.name AS trainerName
          FROM registrations r
          JOIN workshops w ON w.id = r.workshop_id
          LEFT JOIN trainers t ON t.id = w.trainer_id
          LEFT JOIN users u ON u.id = t.user_id
          WHERE r.participant_id = ? AND r.status = 'Confirmed' AND w.status IN ('Active', 'Upcoming')
          ORDER BY w.schedule_date ASC
          LIMIT 5
        `)
        .all(pId);

      res.json({
        role: 'participant',
        kpis: {
          enrolledWorkshops: regStats.count,
          sessionsAttended: present + late,
          totalSessionsMarked: total,
          attendanceRate: calcAttendanceRate(present, late, total),
          presentCount: present,
          lateCount: late,
          absentCount: absent,
        },
        upcomingWorkshops,
      });
      return;
    }

    const isTrainer = user.role === 'trainer';
    const trainerFilter = isTrainer ? 'WHERE w.trainer_id = ?' : '';
    const trainerParams = isTrainer ? [user.trainerId!] : [];

    const workshopCounts = db
      .prepare(`
        SELECT
          COUNT(*) AS totalWorkshops,
          SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS activeWorkshops,
          SUM(CASE WHEN status = 'Upcoming' THEN 1 ELSE 0 END) AS upcomingWorkshops
        FROM workshops w
        ${trainerFilter}
      `)
      .get(...trainerParams) as {
        totalWorkshops: number;
        activeWorkshops: number | null;
        upcomingWorkshops: number | null;
      };

    const participantCountQuery = isTrainer
      ? `SELECT COUNT(DISTINCT r.participant_id) AS totalParticipants
         FROM registrations r
         JOIN workshops w ON w.id = r.workshop_id
         WHERE r.status = 'Confirmed' AND w.trainer_id = ?`
      : 'SELECT COUNT(*) AS totalParticipants FROM participants';

    const participantCount = db.prepare(participantCountQuery).get(...trainerParams) as {
      totalParticipants: number;
    };

    const attendanceSummary = db
      .prepare(`
        SELECT
          COUNT(*) AS totalAttendance,
          SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS presentCount,
          SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) AS lateCount,
          SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absentCount
        FROM attendance a
        JOIN workshops w ON w.id = a.workshop_id
        ${trainerFilter}
      `)
      .get(...trainerParams) as {
        totalAttendance: number;
        presentCount: number | null;
        lateCount: number | null;
        absentCount: number | null;
      };

    const totalAtt = attendanceSummary.totalAttendance || 0;
    const present = attendanceSummary.presentCount || 0;
    const late = attendanceSummary.lateCount || 0;
    const absent = attendanceSummary.absentCount || 0;

    const recentRegistrations = db
      .prepare(`
        SELECT
          r.id,
          r.registered_at AS registeredAt,
          r.status,
          u.name AS participantName,
          u.email AS participantEmail,
          w.id AS workshopId,
          w.title AS workshopTitle,
          w.category
        FROM registrations r
        JOIN participants p ON p.id = r.participant_id
        JOIN users u ON u.id = p.user_id
        JOIN workshops w ON w.id = r.workshop_id
        ${trainerFilter}
        ORDER BY r.registered_at DESC
        LIMIT 6
      `)
      .all(...trainerParams);

    const upcomingWorkshops = db
      .prepare(`
        SELECT
          w.id,
          w.title,
          w.category,
          w.location,
          w.schedule_date AS scheduleDate,
          w.start_time AS startTime,
          w.end_time AS endTime,
          w.capacity,
          w.status,
          u.name AS trainerName,
          (SELECT COUNT(*) FROM registrations r WHERE r.workshop_id = w.id AND r.status = 'Confirmed') AS enrolledCount
        FROM workshops w
        LEFT JOIN trainers t ON t.id = w.trainer_id
        LEFT JOIN users u ON u.id = t.user_id
        ${isTrainer ? "WHERE w.trainer_id = ? AND w.status IN ('Active', 'Upcoming')" : "WHERE w.status IN ('Active', 'Upcoming')"}
        ORDER BY w.schedule_date ASC
        LIMIT 5
      `)
      .all(...trainerParams);

    const workshopChartStats = db
      .prepare(`
        SELECT
          w.id,
          w.title,
          w.category,
          w.capacity,
          (SELECT COUNT(*) FROM registrations r WHERE r.workshop_id = w.id AND r.status = 'Confirmed') AS enrolled,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id) AS totalMarked,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id AND a.status IN ('Present', 'Late')) AS attendedMarked
        FROM workshops w
        ${trainerFilter}
        ORDER BY w.id ASC
      `)
      .all(...trainerParams)
      .map((row: Record<string, unknown>) => {
        const totalMarked = Number(row.totalMarked || 0);
        const attendedMarked = Number(row.attendedMarked || 0);
        const titleStr = String(row.title || '');
        const shortName = titleStr.length > 22 ? `${titleStr.slice(0, 20)}…` : titleStr;
        return {
          id: row.id,
          name: shortName,
          fullTitle: titleStr,
          category: row.category,
          enrolled: Number(row.enrolled || 0),
          capacity: Number(row.capacity || 0),
          attendanceRate: totalMarked > 0 ? Math.round((attendedMarked / totalMarked) * 100) : 0,
        };
      });

    const attendanceTrend = db
      .prepare(`
        SELECT
          a.session_date AS date,
          SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present,
          SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) AS late,
          SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absent
        FROM attendance a
        JOIN workshops w ON w.id = a.workshop_id
        ${trainerFilter}
        GROUP BY a.session_date
        ORDER BY a.session_date ASC
        LIMIT 14
      `)
      .all(...trainerParams);

    res.json({
      role: user.role,
      kpis: {
        totalParticipants: participantCount.totalParticipants,
        totalWorkshops: workshopCounts.totalWorkshops,
        activeWorkshops: workshopCounts.activeWorkshops || 0,
        upcomingWorkshops: workshopCounts.upcomingWorkshops || 0,
        totalAttendanceRecords: totalAtt,
        overallAttendanceRate: calcAttendanceRate(present, late, totalAtt),
        presentCount: present,
        lateCount: late,
        absentCount: absent,
      },
      recentRegistrations,
      upcomingWorkshops,
      workshopChartStats,
      attendanceTrend,
    });
  });

  // ---------------- WORKSHOPS ROUTES ----------------

  router.get('/workshops', (req, res) => {
    const category = cleanText(req.query.category, 60);
    const status = cleanText(req.query.status, 30);
    const search = cleanText(req.query.search, 80).toLowerCase();
    const trainerIdParam = req.query.trainerId ? Number(req.query.trainerId) : null;

    const optionalUser = getOptionalAuthUser(req);
    const participantId = optionalUser?.participantId ?? null;

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (category && category !== 'All') {
      conditions.push('w.category = ?');
      params.push(category);
    }
    if (status && status !== 'All') {
      conditions.push('w.status = ?');
      params.push(status);
    }
    if (trainerIdParam && Number.isInteger(trainerIdParam)) {
      conditions.push('w.trainer_id = ?');
      params.push(trainerIdParam);
    }
    if (search) {
      conditions.push('(LOWER(w.title) LIKE ? OR LOWER(w.location) LIKE ? OR LOWER(w.category) LIKE ?)');
      const pat = `%${search}%`;
      params.push(pat, pat, pat);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db
      .prepare(`
        SELECT
          w.id,
          w.title,
          w.category,
          w.description,
          w.trainer_id AS trainerId,
          w.location,
          w.schedule_date AS scheduleDate,
          w.start_time AS startTime,
          w.end_time AS endTime,
          w.total_sessions AS totalSessions,
          w.capacity,
          w.status,
          w.image_url AS imageUrl,
          w.created_at AS createdAt,
          u.name AS trainerName,
          t.specialty AS trainerSpecialty,
          (SELECT COUNT(*) FROM registrations r WHERE r.workshop_id = w.id AND r.status = 'Confirmed') AS enrolledCount,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id) AS totalAttendanceMarked,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id AND a.status IN ('Present', 'Late')) AS attendedCount
        FROM workshops w
        LEFT JOIN trainers t ON t.id = w.trainer_id
        LEFT JOIN users u ON u.id = t.user_id
        ${whereClause}
        ORDER BY
          CASE w.status WHEN 'Active' THEN 1 WHEN 'Upcoming' THEN 2 WHEN 'Completed' THEN 3 ELSE 4 END,
          w.schedule_date ASC
      `)
      .all(...params) as Array<Record<string, unknown>>;

    let enrolledSet = new Set<number>();
    if (participantId) {
      const myRegs = db
        .prepare("SELECT workshop_id FROM registrations WHERE participant_id = ? AND status = 'Confirmed'")
        .all(participantId) as Array<{ workshop_id: number }>;
      enrolledSet = new Set(myRegs.map((r) => r.workshop_id));
    }

    const workshops = rows.map((row) => {
      const totalMarked = Number(row.totalAttendanceMarked || 0);
      const attended = Number(row.attendedCount || 0);
      return {
        ...row,
        enrolledCount: Number(row.enrolledCount || 0),
        attendanceRate: totalMarked > 0 ? Math.round((attended / totalMarked) * 100) : null,
        isEnrolled: enrolledSet.has(Number(row.id)),
      };
    });

    res.json({ workshops });
  });

  router.get('/workshops/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const workshopId = Number(req.params.id);
    if (!Number.isInteger(workshopId) || workshopId <= 0) {
      sendBadRequest(res, 'Invalid workshop ID.');
      return;
    }

    const workshop = db
      .prepare(`
        SELECT
          w.id, w.title, w.category, w.description, w.trainer_id AS trainerId,
          w.location, w.schedule_date AS scheduleDate, w.start_time AS startTime,
          w.end_time AS endTime, w.total_sessions AS totalSessions, w.capacity,
          w.status, w.image_url AS imageUrl,
          u.name AS trainerName, t.specialty AS trainerSpecialty
        FROM workshops w
        LEFT JOIN trainers t ON t.id = w.trainer_id
        LEFT JOIN users u ON u.id = t.user_id
        WHERE w.id = ?
      `)
      .get(workshopId) as Record<string, unknown> | undefined;

    if (!workshop) {
      res.status(404).json({ error: 'Workshop not found.' });
      return;
    }

    const user = req.user!;
    if (user.role === 'trainer' && Number(workshop.trainerId) !== user.trainerId) {
      res.status(403).json({ error: 'You can only view rosters for your assigned workshops.' });
      return;
    }

    if (user.role === 'participant') {
      const myReg = db
        .prepare("SELECT id, status, registered_at AS registeredAt FROM registrations WHERE workshop_id = ? AND participant_id = ?")
        .get(workshopId, user.participantId!);
      res.json({ workshop, myRegistration: myReg ?? null, roster: [] });
      return;
    }

    const roster = db
      .prepare(`
        SELECT
          p.id AS participantId,
          u.name,
          u.email,
          p.phone,
          p.neighborhood,
          r.id AS registrationId,
          r.status AS registrationStatus,
          r.registered_at AS registeredAt,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id) AS totalMarked,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.status = 'Present') AS presentCount,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.status = 'Late') AS lateCount,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.status = 'Absent') AS absentCount
        FROM registrations r
        JOIN participants p ON p.id = r.participant_id
        JOIN users u ON u.id = p.user_id
        WHERE r.workshop_id = ? AND r.status = 'Confirmed'
        ORDER BY u.name ASC
      `)
      .all(workshopId)
      .map((row: Record<string, unknown>) => {
        const total = Number(row.totalMarked || 0);
        const present = Number(row.presentCount || 0);
        const late = Number(row.lateCount || 0);
        return {
          ...row,
          attendanceRate: calcAttendanceRate(present, late, total),
        };
      });

    res.json({ workshop, roster });
  });

  router.post('/workshops', requireAuth, requireRole('admin'), (req, res) => {
    const title = cleanText(req.body?.title, 120);
    const category = cleanText(req.body?.category, 60);
    const description = cleanText(req.body?.description, 800);
    const trainerId = req.body?.trainerId ? Number(req.body.trainerId) : null;
    const location = cleanText(req.body?.location, 140);
    const scheduleDate = cleanText(req.body?.scheduleDate, 20);
    const startTime = cleanText(req.body?.startTime, 10);
    const endTime = cleanText(req.body?.endTime, 10);
    const totalSessions = Number(req.body?.totalSessions || 6);
    const capacity = Number(req.body?.capacity);
    const status = cleanText(req.body?.status, 30) || 'Upcoming';

    if (title.length < 3) {
      sendBadRequest(res, 'Workshop title must be at least 3 characters.');
      return;
    }
    if (!VALID_CATEGORIES.has(category)) {
      sendBadRequest(res, 'Please select a valid workshop category.');
      return;
    }
    if (description.length < 10) {
      sendBadRequest(res, 'Please provide a workshop description (at least 10 characters).');
      return;
    }
    if (!location) {
      sendBadRequest(res, 'Workshop location is required.');
      return;
    }
    if (!isValidDate(scheduleDate)) {
      sendBadRequest(res, 'Schedule date must be in YYYY-MM-DD format.');
      return;
    }
    if (!startTime || !endTime) {
      sendBadRequest(res, 'Start time and end time are required.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
      sendBadRequest(res, 'Capacity must be an integer between 1 and 500.');
      return;
    }
    if (!Number.isInteger(totalSessions) || totalSessions < 1 || totalSessions > 100) {
      sendBadRequest(res, 'Total sessions must be between 1 and 100.');
      return;
    }
    if (!VALID_WORKSHOP_STATUSES.has(status)) {
      sendBadRequest(res, 'Invalid workshop status.');
      return;
    }

    if (trainerId !== null) {
      const t = db.prepare('SELECT id FROM trainers WHERE id = ?').get(trainerId);
      if (!t) {
        sendBadRequest(res, 'Selected trainer does not exist.');
        return;
      }
    }

    const imageUrl = CATEGORY_DEFAULT_IMAGES[category] || CATEGORY_DEFAULT_IMAGES.Other;
    const now = new Date().toISOString();

    const result = db
      .prepare(`
        INSERT INTO workshops (
          title, category, description, trainer_id, location,
          schedule_date, start_time, end_time, total_sessions, capacity, status, image_url, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        title,
        category,
        description,
        trainerId,
        location,
        scheduleDate,
        startTime,
        endTime,
        totalSessions,
        capacity,
        status,
        imageUrl,
        now
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), message: 'Workshop created successfully.' });
  });

  router.put('/workshops/:id', requireAuth, requireRole('admin'), (req, res) => {
    const workshopId = Number(req.params.id);
    if (!Number.isInteger(workshopId) || workshopId <= 0) {
      sendBadRequest(res, 'Invalid workshop ID.');
      return;
    }

    const existing = db.prepare('SELECT id, category FROM workshops WHERE id = ?').get(workshopId) as
      | { id: number; category: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Workshop not found.' });
      return;
    }

    const title = cleanText(req.body?.title, 120);
    const category = cleanText(req.body?.category, 60);
    const description = cleanText(req.body?.description, 800);
    const trainerId = req.body?.trainerId ? Number(req.body.trainerId) : null;
    const location = cleanText(req.body?.location, 140);
    const scheduleDate = cleanText(req.body?.scheduleDate, 20);
    const startTime = cleanText(req.body?.startTime, 10);
    const endTime = cleanText(req.body?.endTime, 10);
    const totalSessions = Number(req.body?.totalSessions || 6);
    const capacity = Number(req.body?.capacity);
    const status = cleanText(req.body?.status, 30);

    if (title.length < 3 || !VALID_CATEGORIES.has(category) || description.length < 10 || !location) {
      sendBadRequest(res, 'Please complete all required workshop fields.');
      return;
    }
    if (!isValidDate(scheduleDate) || !startTime || !endTime || !VALID_WORKSHOP_STATUSES.has(status)) {
      sendBadRequest(res, 'Invalid schedule date, time, or status.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
      sendBadRequest(res, 'Capacity must be an integer between 1 and 500.');
      return;
    }

    const enrolledCount = db
      .prepare("SELECT COUNT(*) AS count FROM registrations WHERE workshop_id = ? AND status = 'Confirmed'")
      .get(workshopId) as { count: number };

    if (capacity < enrolledCount.count) {
      sendBadRequest(
        res,
        `Capacity cannot be reduced below current confirmed enrollment (${enrolledCount.count} participants).`
      );
      return;
    }

    if (trainerId !== null) {
      const t = db.prepare('SELECT id FROM trainers WHERE id = ?').get(trainerId);
      if (!t) {
        sendBadRequest(res, 'Selected trainer does not exist.');
        return;
      }
    }

    const imageUrl = CATEGORY_DEFAULT_IMAGES[category] || CATEGORY_DEFAULT_IMAGES.Other;

    db.prepare(`
      UPDATE workshops
      SET title = ?, category = ?, description = ?, trainer_id = ?, location = ?,
          schedule_date = ?, start_time = ?, end_time = ?, total_sessions = ?,
          capacity = ?, status = ?, image_url = ?
      WHERE id = ?
    `).run(
      title,
      category,
      description,
      trainerId,
      location,
      scheduleDate,
      startTime,
      endTime,
      totalSessions,
      capacity,
      status,
      imageUrl,
      workshopId
    );

    res.json({ message: 'Workshop updated successfully.' });
  });

  router.delete('/workshops/:id', requireAuth, requireRole('admin'), (req, res) => {
    const workshopId = Number(req.params.id);
    if (!Number.isInteger(workshopId) || workshopId <= 0) {
      sendBadRequest(res, 'Invalid workshop ID.');
      return;
    }

    const info = db.prepare('DELETE FROM workshops WHERE id = ?').run(workshopId);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Workshop not found.' });
      return;
    }

    res.json({ message: 'Workshop deleted.' });
  });

  // ---------------- TRAINERS ROUTES ----------------

  router.get('/trainers', requireAuth, (_req, res) => {
    const trainers = db
      .prepare(`
        SELECT
          t.id,
          t.user_id AS userId,
          u.name,
          u.email,
          t.specialty,
          t.bio,
          t.phone,
          (SELECT COUNT(*) FROM workshops w WHERE w.trainer_id = t.id) AS workshopCount,
          (
            SELECT COUNT(DISTINCT r.participant_id)
            FROM registrations r
            JOIN workshops w ON w.id = r.workshop_id
            WHERE w.trainer_id = t.id AND r.status = 'Confirmed'
          ) AS activeParticipants
        FROM trainers t
        JOIN users u ON u.id = t.user_id
        ORDER BY u.name ASC
      `)
      .all();

    res.json({ trainers });
  });

  router.post('/trainers', requireAuth, requireRole('admin'), (req, res) => {
    const name = cleanText(req.body?.name, 80);
    const email = cleanText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const specialty = cleanText(req.body?.specialty, 120);
    const bio = cleanText(req.body?.bio, 400);
    const phone = cleanText(req.body?.phone, 30);

    if (name.length < 2 || !isValidEmail(email)) {
      sendBadRequest(res, 'Please enter a valid trainer name and email.');
      return;
    }
    if (password.length < 8) {
      sendBadRequest(res, 'Trainer password must be at least 8 characters.');
      return;
    }
    if (!specialty) {
      sendBadRequest(res, 'Trainer specialty is required.');
      return;
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.exec('BEGIN IMMEDIATE;');
    try {
      const uRes = db
        .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(name, email, passwordHash, 'trainer', now);
      const userId = Number(uRes.lastInsertRowid);

      const tRes = db
        .prepare('INSERT INTO trainers (user_id, specialty, bio, phone, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(userId, specialty, bio, phone, now);

      db.exec('COMMIT;');
      res.status(201).json({
        id: Number(tRes.lastInsertRowid),
        message: 'Trainer account created successfully.',
      });
    } catch (err) {
      db.exec('ROLLBACK;');
      console.error('Create trainer error:', err);
      res.status(500).json({ error: 'Failed to create trainer.' });
    }
  });

  router.delete('/trainers/:id', requireAuth, requireRole('admin'), (req, res) => {
    const trainerId = Number(req.params.id);
    if (!Number.isInteger(trainerId) || trainerId <= 0) {
      sendBadRequest(res, 'Invalid trainer ID.');
      return;
    }

    const row = db.prepare('SELECT user_id FROM trainers WHERE id = ?').get(trainerId) as
      | { user_id: number }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Trainer not found.' });
      return;
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(row.user_id);
    res.json({ message: 'Trainer removed.' });
  });

  // ---------------- PARTICIPANTS ROUTES ----------------

  router.get('/participants', requireAuth, requireRole('admin', 'trainer'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const search = cleanText(req.query.search, 80).toLowerCase();
    const workshopId = req.query.workshopId ? Number(req.query.workshopId) : null;

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (user.role === 'trainer') {
      conditions.push(`
        EXISTS (
          SELECT 1 FROM registrations r2
          JOIN workshops w2 ON w2.id = r2.workshop_id
          WHERE r2.participant_id = p.id AND r2.status = 'Confirmed' AND w2.trainer_id = ?
        )
      `);
      params.push(user.trainerId!);
    }

    if (workshopId && Number.isInteger(workshopId)) {
      conditions.push(`
        EXISTS (
          SELECT 1 FROM registrations r3
          WHERE r3.participant_id = p.id AND r3.workshop_id = ? AND r3.status = 'Confirmed'
        )
      `);
      params.push(workshopId);
    }

    if (search) {
      conditions.push(
        '(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(p.neighborhood) LIKE ? OR LOWER(p.skill_interest) LIKE ?)'
      );
      const pat = `%${search}%`;
      params.push(pat, pat, pat, pat);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db
      .prepare(`
        SELECT
          p.id,
          p.user_id AS userId,
          u.name,
          u.email,
          p.phone,
          p.neighborhood,
          p.skill_interest AS skillInterest,
          p.emergency_contact AS emergencyContact,
          p.created_at AS createdAt,
          (SELECT COUNT(*) FROM registrations r WHERE r.participant_id = p.id AND r.status = 'Confirmed') AS enrolledCount,
          (SELECT GROUP_CONCAT(w.title, ' · ')
           FROM registrations r
           JOIN workshops w ON w.id = r.workshop_id
           WHERE r.participant_id = p.id AND r.status = 'Confirmed') AS enrolledWorkshops,
          (SELECT COUNT(*) FROM attendance a WHERE a.participant_id = p.id) AS totalMarked,
          (SELECT COUNT(*) FROM attendance a WHERE a.participant_id = p.id AND a.status = 'Present') AS presentCount,
          (SELECT COUNT(*) FROM attendance a WHERE a.participant_id = p.id AND a.status = 'Late') AS lateCount,
          (SELECT COUNT(*) FROM attendance a WHERE a.participant_id = p.id AND a.status = 'Absent') AS absentCount
        FROM participants p
        JOIN users u ON u.id = p.user_id
        ${whereClause}
        ORDER BY u.name ASC
      `)
      .all(...params) as Array<Record<string, unknown>>;

    const participants = rows.map((r) => {
      const total = Number(r.totalMarked || 0);
      const present = Number(r.presentCount || 0);
      const late = Number(r.lateCount || 0);
      return {
        ...r,
        enrolledCount: Number(r.enrolledCount || 0),
        totalMarked: total,
        presentCount: present,
        lateCount: late,
        absentCount: Number(r.absentCount || 0),
        attendanceRate: calcAttendanceRate(present, late, total),
      };
    });

    res.json({ participants });
  });

  router.post('/participants', requireAuth, requireRole('admin'), (req, res) => {
    const name = cleanText(req.body?.name, 80);
    const email = cleanText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const phone = cleanText(req.body?.phone, 30);
    const neighborhood = cleanText(req.body?.neighborhood, 100);
    const skillInterest = cleanText(req.body?.skillInterest, 120);
    const emergencyContact = cleanText(req.body?.emergencyContact, 120);

    if (name.length < 2 || !isValidEmail(email)) {
      sendBadRequest(res, 'Please enter a valid full name and email address.');
      return;
    }
    if (password && password.length < 8) {
      sendBadRequest(res, 'If setting an initial password, it must be at least 8 characters.');
      return;
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) {
      res.status(409).json({ error: 'A user with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const passwordHash = password ? hashPassword(password) : '';

    db.exec('BEGIN IMMEDIATE;');
    try {
      const uRes = db
        .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(name, email, passwordHash, 'participant', now);
      const userId = Number(uRes.lastInsertRowid);

      const pRes = db
        .prepare(
          'INSERT INTO participants (user_id, phone, neighborhood, skill_interest, emergency_contact, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(userId, phone, neighborhood, skillInterest, emergencyContact, now);

      db.exec('COMMIT;');
      res.status(201).json({
        id: Number(pRes.lastInsertRowid),
        message: 'Participant registered successfully.',
      });
    } catch (err) {
      db.exec('ROLLBACK;');
      console.error('Create participant error:', err);
      res.status(500).json({ error: 'Failed to register participant.' });
    }
  });

  router.get('/participants/:id/history', requireAuth, (req: AuthenticatedRequest, res) => {
    const participantId = Number(req.params.id);
    if (!Number.isInteger(participantId) || participantId <= 0) {
      sendBadRequest(res, 'Invalid participant ID.');
      return;
    }

    const user = req.user!;
    if (user.role === 'participant' && user.participantId !== participantId) {
      res.status(403).json({ error: 'You can only view your own attendance history.' });
      return;
    }

    if (user.role === 'trainer') {
      const teaches = db
        .prepare(`
          SELECT 1 FROM registrations r
          JOIN workshops w ON w.id = r.workshop_id
          WHERE r.participant_id = ? AND w.trainer_id = ? AND r.status = 'Confirmed'
          LIMIT 1
        `)
        .get(participantId, user.trainerId!);
      if (!teaches) {
        res.status(403).json({ error: 'Participant is not enrolled in any of your workshops.' });
        return;
      }
    }

    const participant = db
      .prepare(`
        SELECT p.id, u.name, u.email, p.phone, p.neighborhood,
               p.skill_interest AS skillInterest, p.emergency_contact AS emergencyContact
        FROM participants p
        JOIN users u ON u.id = p.user_id
        WHERE p.id = ?
      `)
      .get(participantId);

    if (!participant) {
      res.status(404).json({ error: 'Participant not found.' });
      return;
    }

    const enrollments = db
      .prepare(`
        SELECT
          r.id AS registrationId,
          r.workshop_id AS workshopId,
          r.status,
          r.registered_at AS registeredAt,
          w.title AS workshopTitle,
          w.category,
          w.schedule_date AS scheduleDate,
          w.start_time AS startTime,
          w.end_time AS endTime,
          w.location,
          w.status AS workshopStatus
        FROM registrations r
        JOIN workshops w ON w.id = r.workshop_id
        WHERE r.participant_id = ? AND r.status = 'Confirmed'
        ORDER BY r.registered_at DESC
      `)
      .all(participantId);

    const records = db
      .prepare(`
        SELECT
          a.id,
          a.workshop_id AS workshopId,
          w.title AS workshopTitle,
          w.category,
          a.session_date AS sessionDate,
          a.status,
          a.notes,
          a.marked_at AS markedAt
        FROM attendance a
        JOIN workshops w ON w.id = a.workshop_id
        WHERE a.participant_id = ?
        ORDER BY a.session_date DESC, a.id DESC
      `)
      .all(participantId);

    res.json({ participant, enrollments, records });
  });

  router.delete('/participants/:id', requireAuth, requireRole('admin'), (req, res) => {
    const participantId = Number(req.params.id);
    if (!Number.isInteger(participantId) || participantId <= 0) {
      sendBadRequest(res, 'Invalid participant ID.');
      return;
    }

    const row = db.prepare('SELECT user_id FROM participants WHERE id = ?').get(participantId) as
      | { user_id: number }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Participant not found.' });
      return;
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(row.user_id);
    res.json({ message: 'Participant deleted.' });
  });

  // ---------------- REGISTRATIONS (ENROLLMENT) ROUTES ----------------

  router.get('/registrations', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const workshopId = req.query.workshopId ? Number(req.query.workshopId) : null;

    const conditions: string[] = ["r.status = 'Confirmed'"];
    const params: Array<number> = [];

    if (user.role === 'participant') {
      conditions.push('r.participant_id = ?');
      params.push(user.participantId!);
    } else if (user.role === 'trainer') {
      conditions.push('w.trainer_id = ?');
      params.push(user.trainerId!);
    }

    if (workshopId && Number.isInteger(workshopId)) {
      conditions.push('r.workshop_id = ?');
      params.push(workshopId);
    }

    const rows = db
      .prepare(`
        SELECT
          r.id,
          r.workshop_id AS workshopId,
          r.participant_id AS participantId,
          r.status,
          r.registered_at AS registeredAt,
          w.title AS workshopTitle,
          w.category,
          w.location,
          w.schedule_date AS scheduleDate,
          w.start_time AS startTime,
          w.end_time AS endTime,
          w.status AS workshopStatus,
          w.capacity,
          tu.name AS trainerName,
          pu.name AS participantName,
          pu.email AS participantEmail,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = r.participant_id) AS totalMarked,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = r.participant_id AND a.status = 'Present') AS presentCount,
          (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = r.participant_id AND a.status = 'Late') AS lateCount
        FROM registrations r
        JOIN workshops w ON w.id = r.workshop_id
        JOIN participants p ON p.id = r.participant_id
        JOIN users pu ON pu.id = p.user_id
        LEFT JOIN trainers t ON t.id = w.trainer_id
        LEFT JOIN users tu ON tu.id = t.user_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY r.registered_at DESC
      `)
      .all(...params)
      .map((row: Record<string, unknown>) => {
        const total = Number(row.totalMarked || 0);
        const present = Number(row.presentCount || 0);
        const late = Number(row.lateCount || 0);
        return {
          ...row,
          attendanceRate: calcAttendanceRate(present, late, total),
        };
      });

    res.json({ registrations: rows });
  });

  router.post('/registrations', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const workshopId = Number(req.body?.workshopId);
    if (!Number.isInteger(workshopId) || workshopId <= 0) {
      sendBadRequest(res, 'Valid workshopId is required.');
      return;
    }

    let targetParticipantId: number | null = null;
    if (user.role === 'participant') {
      targetParticipantId = user.participantId ?? null;
    } else if (user.role === 'admin') {
      targetParticipantId = req.body?.participantId ? Number(req.body.participantId) : null;
    } else {
      res.status(403).json({ error: 'Trainers cannot create workshop enrollments directly.' });
      return;
    }

    if (!targetParticipantId || !Number.isInteger(targetParticipantId)) {
      sendBadRequest(res, 'Please select a valid participant to enroll.');
      return;
    }

    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE;');
    try {
      const workshop = db
        .prepare('SELECT id, title, capacity, status FROM workshops WHERE id = ?')
        .get(workshopId) as { id: number; title: string; capacity: number; status: string } | undefined;

      if (!workshop) {
        db.exec('ROLLBACK;');
        res.status(404).json({ error: 'Workshop not found.' });
        return;
      }

      if (workshop.status === 'Cancelled' || workshop.status === 'Completed') {
        db.exec('ROLLBACK;');
        res.status(400).json({
          error: `Enrollment is closed because this workshop is ${workshop.status.toLowerCase()}.`,
        });
        return;
      }

      const participant = db
        .prepare('SELECT id FROM participants WHERE id = ?')
        .get(targetParticipantId);
      if (!participant) {
        db.exec('ROLLBACK;');
        res.status(404).json({ error: 'Participant profile not found.' });
        return;
      }

      const existingReg = db
        .prepare('SELECT id, status FROM registrations WHERE workshop_id = ? AND participant_id = ?')
        .get(workshopId, targetParticipantId) as { id: number; status: string } | undefined;

      if (existingReg && existingReg.status === 'Confirmed') {
        db.exec('ROLLBACK;');
        res.status(409).json({ error: 'Participant is already registered for this workshop.' });
        return;
      }

      const enrolled = db
        .prepare("SELECT COUNT(*) AS count FROM registrations WHERE workshop_id = ? AND status = 'Confirmed'")
        .get(workshopId) as { count: number };

      if (enrolled.count >= workshop.capacity) {
        db.exec('ROLLBACK;');
        res.status(409).json({
          error: `Workshop "${workshop.title}" is full (${enrolled.count}/${workshop.capacity} seats filled).`,
        });
        return;
      }

      let regId: number;
      if (existingReg) {
        db.prepare("UPDATE registrations SET status = 'Confirmed', registered_at = ? WHERE id = ?").run(
          now,
          existingReg.id
        );
        regId = existingReg.id;
      } else {
        const result = db
          .prepare("INSERT INTO registrations (workshop_id, participant_id, status, registered_at) VALUES (?, ?, 'Confirmed', ?)")
          .run(workshopId, targetParticipantId, now);
        regId = Number(result.lastInsertRowid);
      }

      db.exec('COMMIT;');
      res.status(201).json({
        id: regId,
        message: `Successfully enrolled in ${workshop.title}.`,
      });
    } catch (err) {
      db.exec('ROLLBACK;');
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Failed to complete workshop enrollment.' });
    }
  });

  router.delete('/registrations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const regId = Number(req.params.id);
    if (!Number.isInteger(regId) || regId <= 0) {
      sendBadRequest(res, 'Invalid registration ID.');
      return;
    }

    const user = req.user!;
    const reg = db
      .prepare('SELECT id, participant_id FROM registrations WHERE id = ?')
      .get(regId) as { id: number; participant_id: number } | undefined;

    if (!reg) {
      res.status(404).json({ error: 'Registration not found.' });
      return;
    }

    if (user.role === 'participant' && reg.participant_id !== user.participantId) {
      res.status(403).json({ error: 'You can only cancel your own registrations.' });
      return;
    }
    if (user.role === 'trainer') {
      res.status(403).json({ error: 'Trainers cannot delete participant registrations.' });
      return;
    }

    db.prepare('DELETE FROM registrations WHERE id = ?').run(regId);
    res.json({ message: 'Enrollment cancelled successfully.' });
  });

  // ---------------- ATTENDANCE ROUTES ----------------

  router.get('/attendance', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const workshopId = req.query.workshopId ? Number(req.query.workshopId) : null;
    const sessionDate = cleanText(req.query.sessionDate, 20);

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (user.role === 'participant') {
      conditions.push('a.participant_id = ?');
      params.push(user.participantId!);
    } else if (user.role === 'trainer') {
      conditions.push('w.trainer_id = ?');
      params.push(user.trainerId!);
    }

    if (workshopId && Number.isInteger(workshopId)) {
      conditions.push('a.workshop_id = ?');
      params.push(workshopId);
    }
    if (sessionDate && isValidDate(sessionDate)) {
      conditions.push('a.session_date = ?');
      params.push(sessionDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const records = db
      .prepare(`
        SELECT
          a.id,
          a.workshop_id AS workshopId,
          w.title AS workshopTitle,
          w.category,
          a.participant_id AS participantId,
          pu.name AS participantName,
          pu.email AS participantEmail,
          a.session_date AS sessionDate,
          a.status,
          a.notes,
          a.marked_at AS markedAt
        FROM attendance a
        JOIN workshops w ON w.id = a.workshop_id
        JOIN participants p ON p.id = a.participant_id
        JOIN users pu ON pu.id = p.user_id
        ${whereClause}
        ORDER BY a.session_date DESC, pu.name ASC
        LIMIT 300
      `)
      .all(...params);

    res.json({ records });
  });

  router.get(
    '/attendance/roster',
    requireAuth,
    requireRole('admin', 'trainer'),
    (req: AuthenticatedRequest, res) => {
      const workshopId = Number(req.query.workshopId);
      const sessionDate = cleanText(req.query.sessionDate, 20) || new Date().toISOString().slice(0, 10);

      if (!Number.isInteger(workshopId) || workshopId <= 0) {
        sendBadRequest(res, 'Valid workshopId is required.');
        return;
      }
      if (!isValidDate(sessionDate)) {
        sendBadRequest(res, 'Invalid sessionDate format (expected YYYY-MM-DD).');
        return;
      }

      const workshop = db
        .prepare('SELECT id, title, category, trainer_id AS trainerId, capacity, status FROM workshops WHERE id = ?')
        .get(workshopId) as { id: number; trainerId: number | null; title: string } | undefined;

      if (!workshop) {
        res.status(404).json({ error: 'Workshop not found.' });
        return;
      }

      if (req.user!.role === 'trainer' && workshop.trainerId !== req.user!.trainerId) {
        res.status(403).json({ error: 'You are not assigned to this workshop.' });
        return;
      }

      const roster = db
        .prepare(`
          SELECT
            p.id AS participantId,
            u.name,
            u.email,
            p.phone,
            p.neighborhood,
            a.status AS currentStatus,
            a.notes AS currentNotes,
            (SELECT COUNT(*) FROM attendance a2 WHERE a2.workshop_id = r.workshop_id AND a2.participant_id = p.id) AS totalMarked,
            (SELECT COUNT(*) FROM attendance a2 WHERE a2.workshop_id = r.workshop_id AND a2.participant_id = p.id AND a2.status = 'Present') AS presentCount,
            (SELECT COUNT(*) FROM attendance a2 WHERE a2.workshop_id = r.workshop_id AND a2.participant_id = p.id AND a2.status = 'Late') AS lateCount,
            (SELECT COUNT(*) FROM attendance a2 WHERE a2.workshop_id = r.workshop_id AND a2.participant_id = p.id AND a2.status = 'Absent') AS absentCount
          FROM registrations r
          JOIN participants p ON p.id = r.participant_id
          JOIN users u ON u.id = p.user_id
          LEFT JOIN attendance a
            ON a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.session_date = ?
          WHERE r.workshop_id = ? AND r.status = 'Confirmed'
          ORDER BY u.name ASC
        `)
        .all(sessionDate, workshopId)
        .map((row: Record<string, unknown>) => {
          const total = Number(row.totalMarked || 0);
          const present = Number(row.presentCount || 0);
          const late = Number(row.lateCount || 0);
          return {
            ...row,
            attendanceRate: calcAttendanceRate(present, late, total),
          };
        });

      const sessionDates = db
        .prepare('SELECT DISTINCT session_date AS sessionDate FROM attendance WHERE workshop_id = ? ORDER BY session_date DESC')
        .all(workshopId) as Array<{ sessionDate: string }>;

      res.json({
        workshop,
        sessionDate,
        roster,
        loggedDates: sessionDates.map((d) => d.sessionDate),
      });
    }
  );

  router.post(
    '/attendance/mark',
    requireAuth,
    requireRole('admin', 'trainer'),
    (req: AuthenticatedRequest, res) => {
      const workshopId = Number(req.body?.workshopId);
      const sessionDate = cleanText(req.body?.sessionDate, 20);
      const records = Array.isArray(req.body?.records) ? req.body.records : [];

      if (!Number.isInteger(workshopId) || workshopId <= 0) {
        sendBadRequest(res, 'Valid workshopId is required.');
        return;
      }
      if (!isValidDate(sessionDate)) {
        sendBadRequest(res, 'Valid sessionDate (YYYY-MM-DD) is required.');
        return;
      }
      if (records.length === 0) {
        sendBadRequest(res, 'At least one attendance record is required.');
        return;
      }

      const workshop = db
        .prepare('SELECT id, trainer_id AS trainerId, title FROM workshops WHERE id = ?')
        .get(workshopId) as { id: number; trainerId: number | null; title: string } | undefined;

      if (!workshop) {
        res.status(404).json({ error: 'Workshop not found.' });
        return;
      }

      if (req.user!.role === 'trainer' && workshop.trainerId !== req.user!.trainerId) {
        res.status(403).json({ error: 'You are not authorized to mark attendance for this workshop.' });
        return;
      }

      const registeredRows = db
        .prepare("SELECT participant_id FROM registrations WHERE workshop_id = ? AND status = 'Confirmed'")
        .all(workshopId) as Array<{ participant_id: number }>;
      const registeredIds = new Set(registeredRows.map((r) => r.participant_id));

      for (const rec of records) {
        const pId = Number(rec?.participantId);
        const st = cleanText(rec?.status, 20);
        if (!Number.isInteger(pId) || !registeredIds.has(pId)) {
          sendBadRequest(
            res,
            'Attendance can only be marked for participants actively registered in this workshop.'
          );
          return;
        }
        if (!VALID_ATTENDANCE_STATUSES.has(st)) {
          sendBadRequest(res, 'Attendance status must be Present, Absent, or Late.');
          return;
        }
      }

      const now = new Date().toISOString();
      const upsert = db.prepare(`
        INSERT INTO attendance (workshop_id, participant_id, session_date, status, notes, marked_by, marked_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(workshop_id, participant_id, session_date)
        DO UPDATE SET
          status = excluded.status,
          notes = excluded.notes,
          marked_by = excluded.marked_by,
          marked_at = excluded.marked_at
      `);

      db.exec('BEGIN IMMEDIATE;');
      try {
        for (const rec of records) {
          const pId = Number(rec.participantId);
          const st = cleanText(rec.status, 20);
          const notes = cleanText(rec.notes, 250);
          upsert.run(workshopId, pId, sessionDate, st, notes, req.user!.id, now);
        }
        db.exec('COMMIT;');
        res.json({
          savedCount: records.length,
          message: `Saved attendance for ${records.length} participants on ${sessionDate}.`,
        });
      } catch (err) {
        db.exec('ROLLBACK;');
        console.error('Mark attendance error:', err);
        res.status(500).json({ error: 'Failed to save attendance records.' });
      }
    }
  );

  // ---------------- REPORTS ROUTE ----------------

  router.get(
    '/reports/workshops',
    requireAuth,
    requireRole('admin', 'trainer'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const workshopId = req.query.workshopId ? Number(req.query.workshopId) : null;

      const conditions: string[] = [];
      const params: Array<number> = [];

      if (user.role === 'trainer') {
        conditions.push('w.trainer_id = ?');
        params.push(user.trainerId!);
      }
      if (workshopId && Number.isInteger(workshopId)) {
        conditions.push('w.id = ?');
        params.push(workshopId);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const workshops = db
        .prepare(`
          SELECT
            w.id,
            w.title,
            w.category,
            w.location,
            w.schedule_date AS scheduleDate,
            w.start_time AS startTime,
            w.end_time AS endTime,
            w.capacity,
            w.status,
            u.name AS trainerName,
            (SELECT COUNT(*) FROM registrations r WHERE r.workshop_id = w.id AND r.status = 'Confirmed') AS enrolledCount,
            (SELECT COUNT(DISTINCT a.session_date) FROM attendance a WHERE a.workshop_id = w.id) AS sessionsLogged,
            (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id AND a.status = 'Present') AS presentCount,
            (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id AND a.status = 'Late') AS lateCount,
            (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = w.id AND a.status = 'Absent') AS absentCount
          FROM workshops w
          LEFT JOIN trainers t ON t.id = w.trainer_id
          LEFT JOIN users u ON u.id = t.user_id
          ${whereClause}
          ORDER BY w.schedule_date DESC
        `)
        .all(...params) as Array<Record<string, unknown>>;

      const reports = workshops.map((w) => {
        const wId = Number(w.id);
        const enrolled = Number(w.enrolledCount || 0);
        const capacity = Number(w.capacity || 1);
        const present = Number(w.presentCount || 0);
        const late = Number(w.lateCount || 0);
        const absent = Number(w.absentCount || 0);
        const totalMarked = present + late + absent;

        const participantRows = db
          .prepare(`
            SELECT
              p.id AS participantId,
              u.name,
              u.email,
              p.phone,
              p.neighborhood,
              r.registered_at AS registeredAt,
              (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.status = 'Present') AS presentCount,
              (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.status = 'Late') AS lateCount,
              (SELECT COUNT(*) FROM attendance a WHERE a.workshop_id = r.workshop_id AND a.participant_id = p.id AND a.status = 'Absent') AS absentCount
            FROM registrations r
            JOIN participants p ON p.id = r.participant_id
            JOIN users u ON u.id = p.user_id
            WHERE r.workshop_id = ? AND r.status = 'Confirmed'
            ORDER BY u.name ASC
          `)
          .all(wId)
          .map((p: Record<string, unknown>) => {
            const pPres = Number(p.presentCount || 0);
            const pLate = Number(p.lateCount || 0);
            const pAbs = Number(p.absentCount || 0);
            const pTotal = pPres + pLate + pAbs;
            return {
              ...p,
              presentCount: pPres,
              lateCount: pLate,
              absentCount: pAbs,
              totalMarked: pTotal,
              attendanceRate: calcAttendanceRate(pPres, pLate, pTotal),
            };
          });

        return {
          ...w,
          enrolledCount: enrolled,
          fillRate: Math.round((enrolled / capacity) * 100),
          presentCount: present,
          lateCount: late,
          absentCount: absent,
          totalMarked,
          attendanceRate: calcAttendanceRate(present, late, totalMarked),
          participants: participantRows,
        };
      });

      res.json({ reports });
    }
  );

  return router;
}
