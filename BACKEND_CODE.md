# CivicCraft Commons — Complete Backend Source Code

Includes environment configuration, package scripts, Express server entry point, SQLite database schema & seeding, authentication/RBAC helpers, and REST API routes.

---

## `.env.example`

```env
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"

# ADMIN_PASSCODE: Optional server-side passcode for the Administrator account.
# If unset, the first user can claim the Admin account directly in the UI.
ADMIN_PASSCODE=""
```

---

## `package.json`

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "start": "node server.ts",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@types/jsonwebtoken": "^9.0.10",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.3",
    "jspdf": "^4.2.1",
    "jspdf-autotable": "^5.0.9",
    "lucide-react": "^0.546.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "recharts": "^3.11.3",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "@types/express": "^4.17.21"
  }
}
```

---

## `server.ts`

```ts
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { initSchema, seedInitialData } from './server/db.ts';
import { createApiRouter } from './server/routes.ts';

async function startServer(): Promise<void> {
  initSchema();
  seedInitialData();

  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', createApiRouter());

  // Error handler for malformed JSON or unexpected errors
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CivicCraft Commons server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
```

---

## `server/db.ts`

```ts
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'civiccraft.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('admin', 'trainer', 'participant')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trainers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      specialty TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL DEFAULT '',
      neighborhood TEXT NOT NULL DEFAULT '',
      skill_interest TEXT NOT NULL DEFAULT '',
      emergency_contact TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workshops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (
        'Tailoring',
        'Computer Usage',
        'First Aid',
        'Communication Skills',
        'Entrepreneurship',
        'Other'
      )),
      description TEXT NOT NULL,
      trainer_id INTEGER REFERENCES trainers(id) ON DELETE SET NULL,
      location TEXT NOT NULL,
      schedule_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      total_sessions INTEGER NOT NULL DEFAULT 6,
      capacity INTEGER NOT NULL CHECK(capacity > 0),
      status TEXT NOT NULL CHECK(status IN ('Active', 'Upcoming', 'Completed', 'Cancelled')),
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workshop_id INTEGER NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
      participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Confirmed' CHECK(status IN ('Confirmed', 'Cancelled')),
      registered_at TEXT NOT NULL,
      UNIQUE(workshop_id, participant_id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workshop_id INTEGER NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
      participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      session_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Present', 'Absent', 'Late')),
      notes TEXT NOT NULL DEFAULT '',
      marked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      marked_at TEXT NOT NULL,
      UNIQUE(workshop_id, participant_id, session_date)
    );

    CREATE INDEX IF NOT EXISTS idx_registrations_workshop ON registrations(workshop_id, status);
    CREATE INDEX IF NOT EXISTS idx_registrations_participant ON registrations(participant_id, status);
    CREATE INDEX IF NOT EXISTS idx_attendance_workshop_date ON attendance(workshop_id, session_date);
    CREATE INDEX IF NOT EXISTS idx_attendance_participant ON attendance(participant_id);
  `);
}

export function seedInitialData(): void {
  const existingWorkshops = db.prepare('SELECT COUNT(*) AS count FROM workshops').get() as { count: number };
  if (existingWorkshops.count > 0) {
    return;
  }

  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const insertTrainer = db.prepare(
      'INSERT INTO trainers (user_id, specialty, bio, phone, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const insertParticipant = db.prepare(
      'INSERT INTO participants (user_id, phone, neighborhood, skill_interest, emergency_contact, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertWorkshop = db.prepare(`
      INSERT INTO workshops (
        title, category, description, trainer_id, location,
        schedule_date, start_time, end_time, total_sessions, capacity, status, image_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertRegistration = db.prepare(
      'INSERT INTO registrations (workshop_id, participant_id, status, registered_at) VALUES (?, ?, ?, ?)'
    );
    const insertAttendance = db.prepare(
      'INSERT INTO attendance (workshop_id, participant_id, session_date, status, notes, marked_by, marked_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    // Seed Trainers (password_hash left empty until claimed/set by admin)
    const trainerSpecs = [
      {
        name: 'Meera Deshmukh',
        email: 'meera.trainer@civiccraft.org',
        specialty: 'Tailoring & Textile Craft',
        bio: 'Master garment pattern instructor with 14 years leading women-led tailoring cooperatives.',
        phone: '+91 98450 11201',
      },
      {
        name: 'Karthik Subramanian',
        email: 'karthik.trainer@civiccraft.org',
        specialty: 'Digital Literacy & Office Tools',
        bio: 'Community IT mentor specializing in spreadsheet workflows, email etiquette, and online public services.',
        phone: '+91 98450 11202',
      },
      {
        name: 'Dr. Kavita Rao',
        email: 'kavita.trainer@civiccraft.org',
        specialty: 'First Aid & Emergency Response',
        bio: 'Certified emergency responder teaching CPR, wound care, and neighborhood safety protocols.',
        phone: '+91 98450 11203',
      },
      {
        name: 'Rohan Kulkarni',
        email: 'rohan.trainer@civiccraft.org',
        specialty: 'Communication & Micro-Enterprise',
        bio: 'Small business advisor helping local artisans build pricing models and confident customer communication.',
        phone: '+91 98450 11204',
      },
    ];

    const trainerIds: number[] = [];
    const trainerUserIds: number[] = [];
    for (const t of trainerSpecs) {
      const uRes = insertUser.run(t.name, t.email, '', 'trainer', now);
      const userId = Number(uRes.lastInsertRowid);
      trainerUserIds.push(userId);
      const tRes = insertTrainer.run(userId, t.specialty, t.bio, t.phone, now);
      trainerIds.push(Number(tRes.lastInsertRowid));
    }

    // Seed Workshops
    const workshopSpecs = [
      {
        title: 'Garment Tailoring & Pattern Making',
        category: 'Tailoring',
        description:
          'Hands-on training covering body measurements, basic pattern drafting, straight and zigzag stitching, and garment finishing for self-employment.',
        trainerId: trainerIds[0],
        location: 'Room B2 · West Community Hall',
        scheduleDate: '2026-12-18',
        startTime: '10:00',
        endTime: '13:00',
        totalSessions: 8,
        capacity: 18,
        status: 'Active',
        imageUrl: '/src/assets/images/workshop_tailoring_1797520971709.jpg',
      },
      {
        title: 'Essential Computer & Office Literacy',
        category: 'Computer Usage',
        description:
          'Practical digital skills workshop covering document formatting, spreadsheets, safe web browsing, email communication, and digital citizen portals.',
        trainerId: trainerIds[1],
        location: 'Digital Lab 1 · Central Library',
        scheduleDate: '2026-12-19',
        startTime: '14:00',
        endTime: '16:30',
        totalSessions: 6,
        capacity: 16,
        status: 'Active',
        imageUrl: '/src/assets/images/workshop_computer_1797520971245.jpg',
      },
      {
        title: 'Community First Aid & CPR Certification',
        category: 'First Aid',
        description:
          'Practical life-saving response training including adult CPR, choking relief, burn management, bleeding control, and emergency triage.',
        trainerId: trainerIds[2],
        location: 'Health Annex · Main Wing',
        scheduleDate: '2026-12-23',
        startTime: '09:30',
        endTime: '12:30',
        totalSessions: 4,
        capacity: 20,
        status: 'Upcoming',
        imageUrl: '/src/assets/images/workshop_first_aid_1797520972257.jpg',
      },
      {
        title: 'Workplace Communication & Public Speaking',
        category: 'Communication Skills',
        description:
          'Interactive practice in active listening, interview confidence, customer service clarity, and concise team presentations.',
        trainerId: trainerIds[3],
        location: 'Studio 3 · Civic Center',
        scheduleDate: '2026-12-20',
        startTime: '11:00',
        endTime: '13:30',
        totalSessions: 6,
        capacity: 15,
        status: 'Active',
        imageUrl: '/src/assets/images/workshop_communication_1797520972090.jpg',
      },
      {
        title: 'Micro-Enterprise & Small Business Foundations',
        category: 'Entrepreneurship',
        description:
          'Step-by-step guidance on unit pricing, weekly bookkeeping, inventory planning, and local market outreach for neighborhood entrepreneurs.',
        trainerId: trainerIds[3],
        location: 'Seminar Room A · Enterprise Hub',
        scheduleDate: '2026-12-28',
        startTime: '15:00',
        endTime: '17:30',
        totalSessions: 5,
        capacity: 20,
        status: 'Upcoming',
        imageUrl: '/src/assets/images/workshop_entrepreneurship_1797520972861.jpg',
      },
      {
        title: 'Digital Bookkeeping & Mobile Banking',
        category: 'Other',
        description:
          'Foundational workshop on tracking household and micro-shop cashflow safely using digital ledgers and UPI payment reconciliation.',
        trainerId: trainerIds[1],
        location: 'Seminar Room B · Enterprise Hub',
        scheduleDate: '2026-12-05',
        startTime: '10:00',
        endTime: '12:00',
        totalSessions: 4,
        capacity: 10,
        status: 'Completed',
        imageUrl: '/src/assets/images/workshop_entrepreneurship_1797520972861.jpg',
      },
    ];

    const workshopIds: number[] = [];
    for (const w of workshopSpecs) {
      const res = insertWorkshop.run(
        w.title,
        w.category,
        w.description,
        w.trainerId,
        w.location,
        w.scheduleDate,
        w.startTime,
        w.endTime,
        w.totalSessions,
        w.capacity,
        w.status,
        w.imageUrl,
        now
      );
      workshopIds.push(Number(res.lastInsertRowid));
    }

    // Seed 12 Participants
    const participantSpecs = [
      {
        name: 'Ananya Sharma',
        email: 'ananya.participant@civiccraft.org',
        phone: '+91 99001 44101',
        neighborhood: 'Indiranagar Ward 4',
        skillInterest: 'Tailoring & Small Business',
        emergencyContact: 'Rajesh Sharma (+91 99001 44100)',
      },
      {
        name: 'Deepak Verma',
        email: 'deepak.verma@community.org',
        phone: '+91 99001 44102',
        neighborhood: 'KR Puram East',
        skillInterest: 'Computer Usage',
        emergencyContact: 'Sunita Verma (+91 99001 44199)',
      },
      {
        name: 'Fatima Begum',
        email: 'fatima.begum@community.org',
        phone: '+91 99001 44103',
        neighborhood: 'Shivajinagar North',
        skillInterest: 'Tailoring',
        emergencyContact: 'Imran Ali (+91 99001 44198)',
      },
      {
        name: 'Siddharth Nair',
        email: 'siddharth.nair@community.org',
        phone: '+91 99001 44104',
        neighborhood: 'Malleshwaram',
        skillInterest: 'Communication Skills',
        emergencyContact: 'Lakshmi Nair (+91 99001 44197)',
      },
      {
        name: 'Priya Krishnan',
        email: 'priya.krishnan@community.org',
        phone: '+91 99001 44105',
        neighborhood: 'Jayanagar Block 3',
        skillInterest: 'First Aid & Community Care',
        emergencyContact: 'Arvind Krishnan (+91 99001 44196)',
      },
      {
        name: 'Manoj Gowda',
        email: 'manoj.gowda@community.org',
        phone: '+91 99001 44106',
        neighborhood: 'Whitefield South',
        skillInterest: 'Entrepreneurship',
        emergencyContact: 'Rekha Gowda (+91 99001 44195)',
      },
      {
        name: 'Nandini Patel',
        email: 'nandini.patel@community.org',
        phone: '+91 99001 44107',
        neighborhood: 'Yelahanka New Town',
        skillInterest: 'Tailoring & Bookkeeping',
        emergencyContact: 'Kiran Patel (+91 99001 44194)',
      },
      {
        name: 'Arjun Shetty',
        email: 'arjun.shetty@community.org',
        phone: '+91 99001 44108',
        neighborhood: 'Basavanagudi',
        skillInterest: 'Computer Usage',
        emergencyContact: 'Meena Shetty (+91 99001 44193)',
      },
      {
        name: 'Zoya Khan',
        email: 'zoya.khan@community.org',
        phone: '+91 99001 44109',
        neighborhood: 'Frazer Town',
        skillInterest: 'Communication & Enterprise',
        emergencyContact: 'Tariq Khan (+91 99001 44192)',
      },
      {
        name: 'Harish Babu',
        email: 'harish.babu@community.org',
        phone: '+91 99001 44110',
        neighborhood: 'Hebbal',
        skillInterest: 'First Aid',
        emergencyContact: 'Geetha Babu (+91 99001 44191)',
      },
      {
        name: 'Lakshmi Devi',
        email: 'lakshmi.devi@community.org',
        phone: '+91 99001 44111',
        neighborhood: 'Marathahalli',
        skillInterest: 'Tailoring',
        emergencyContact: 'Suresh Kumar (+91 99001 44190)',
      },
      {
        name: 'Vikram Joshi',
        email: 'vikram.joshi@community.org',
        phone: '+91 99001 44112',
        neighborhood: 'Koramangala Ward 6',
        skillInterest: 'Computer Usage & Business',
        emergencyContact: 'Anita Joshi (+91 99001 44189)',
      },
    ];

    const participantIds: number[] = [];
    for (let i = 0; i < participantSpecs.length; i++) {
      const p = participantSpecs[i];
      const createdTs = new Date(Date.now() - (15 - i) * 86400000).toISOString();
      const uRes = insertUser.run(p.name, p.email, '', 'participant', createdTs);
      const userId = Number(uRes.lastInsertRowid);
      const pRes = insertParticipant.run(
        userId,
        p.phone,
        p.neighborhood,
        p.skillInterest,
        p.emergencyContact,
        createdTs
      );
      participantIds.push(Number(pRes.lastInsertRowid));
    }

    // Seed Registrations across workshops
    const enrollmentPairs: Array<[number, number, number]> = [
      // Workshop 0 (Tailoring): 7 participants
      [0, 0, 12],
      [0, 2, 11],
      [0, 4, 10],
      [0, 6, 9],
      [0, 8, 8],
      [0, 10, 7],
      [0, 1, 6],
      // Workshop 1 (Computer Usage): 8 participants
      [1, 1, 11],
      [1, 3, 10],
      [1, 5, 9],
      [1, 7, 8],
      [1, 9, 7],
      [1, 11, 5],
      [1, 0, 4],
      [1, 6, 3],
      // Workshop 2 (First Aid Upcoming): 6 participants
      [2, 0, 4],
      [2, 4, 3],
      [2, 5, 3],
      [2, 9, 2],
      [2, 10, 2],
      [2, 11, 1],
      // Workshop 3 (Communication Skills): 6 participants
      [3, 0, 9],
      [3, 2, 8],
      [3, 3, 7],
      [3, 8, 5],
      [3, 7, 4],
      [3, 11, 2],
      // Workshop 4 (Entrepreneurship Upcoming): 5 participants
      [4, 0, 3],
      [4, 5, 3],
      [4, 6, 2],
      [4, 8, 1],
      [4, 11, 1],
      // Workshop 5 (Completed Bookkeeping - 10/10 full!): 10 participants
      [5, 0, 20],
      [5, 1, 20],
      [5, 2, 19],
      [5, 3, 19],
      [5, 4, 19],
      [5, 5, 18],
      [5, 6, 18],
      [5, 7, 18],
      [5, 8, 17],
      [5, 9, 17],
    ];

    for (const [wIdx, pIdx, daysAgo] of enrollmentPairs) {
      const regTs = new Date(Date.now() - daysAgo * 86400000).toISOString();
      insertRegistration.run(workshopIds[wIdx], participantIds[pIdx], 'Confirmed', regTs);
    }

    // Seed Attendance sessions for Active & Completed workshops
    const sessionDatesW0 = ['2026-12-08', '2026-12-10', '2026-12-14', '2026-12-16'];
    const w0Roster = [0, 2, 4, 6, 8, 10, 1];
    const w0Pattern: Array<Array<'Present' | 'Late' | 'Absent'>> = [
      ['Present', 'Present', 'Present', 'Present'],
      ['Present', 'Late', 'Present', 'Present'],
      ['Present', 'Present', 'Absent', 'Present'],
      ['Late', 'Present', 'Present', 'Present'],
      ['Present', 'Present', 'Present', 'Late'],
      ['Absent', 'Present', 'Present', 'Present'],
      ['Present', 'Absent', 'Late', 'Present'],
    ];

    for (let rIdx = 0; rIdx < w0Roster.length; rIdx++) {
      const pId = participantIds[w0Roster[rIdx]];
      for (let sIdx = 0; sIdx < sessionDatesW0.length; sIdx++) {
        const st = w0Pattern[rIdx][sIdx];
        insertAttendance.run(
          workshopIds[0],
          pId,
          sessionDatesW0[sIdx],
          st,
          st === 'Late' ? 'Arrived 10 mins after start' : st === 'Absent' ? 'Notified trainer' : '',
          trainerUserIds[0],
          now
        );
      }
    }

    const sessionDatesW1 = ['2026-12-09', '2026-12-12', '2026-12-15'];
    const w1Roster = [1, 3, 5, 7, 9, 11, 0, 6];
    const w1Pattern: Array<Array<'Present' | 'Late' | 'Absent'>> = [
      ['Present', 'Present', 'Present'],
      ['Present', 'Present', 'Late'],
      ['Late', 'Present', 'Present'],
      ['Present', 'Absent', 'Present'],
      ['Present', 'Present', 'Present'],
      ['Absent', 'Absent', 'Present'],
      ['Present', 'Present', 'Present'],
      ['Present', 'Late', 'Present'],
    ];

    for (let rIdx = 0; rIdx < w1Roster.length; rIdx++) {
      const pId = participantIds[w1Roster[rIdx]];
      for (let sIdx = 0; sIdx < sessionDatesW1.length; sIdx++) {
        const st = w1Pattern[rIdx][sIdx];
        insertAttendance.run(
          workshopIds[1],
          pId,
          sessionDatesW1[sIdx],
          st,
          '',
          trainerUserIds[1],
          now
        );
      }
    }

    const sessionDatesW3 = ['2026-12-11', '2026-12-14', '2026-12-16'];
    const w3Roster = [0, 2, 3, 8, 7, 11];
    const w3Pattern: Array<Array<'Present' | 'Late' | 'Absent'>> = [
      ['Present', 'Present', 'Present'],
      ['Present', 'Late', 'Present'],
      ['Present', 'Present', 'Absent'],
      ['Present', 'Present', 'Present'],
      ['Late', 'Present', 'Present'],
      ['Present', 'Absent', 'Present'],
    ];

    for (let rIdx = 0; rIdx < w3Roster.length; rIdx++) {
      const pId = participantIds[w3Roster[rIdx]];
      for (let sIdx = 0; sIdx < sessionDatesW3.length; sIdx++) {
        const st = w3Pattern[rIdx][sIdx];
        insertAttendance.run(
          workshopIds[3],
          pId,
          sessionDatesW3[sIdx],
          st,
          '',
          trainerUserIds[3],
          now
        );
      }
    }

    const sessionDatesW5 = ['2026-12-01', '2026-12-03', '2026-12-05'];
    for (let pIdx = 0; pIdx < 10; pIdx++) {
      for (let sIdx = 0; sIdx < sessionDatesW5.length; sIdx++) {
        const st: 'Present' | 'Late' | 'Absent' =
          (pIdx + sIdx) % 7 === 0 ? 'Absent' : (pIdx + sIdx) % 5 === 0 ? 'Late' : 'Present';
        insertAttendance.run(
          workshopIds[5],
          participantIds[pIdx],
          sessionDatesW5[sIdx],
          st,
          '',
          trainerUserIds[1],
          now
        );
      }
    }

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
```

---

## `server/auth.ts`

```ts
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
```

---

## `server/routes.ts`

```ts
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
```

